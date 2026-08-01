import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import {
  createAiClient,
  createRealtimeClient,
  disconnectClient,
  type InboundMessage,
} from "./clients.js";
import { addKnowledgeBase, seedHandbook } from "./knowledge-base.js";
import {
  askInternal,
  fetchTeamHistory,
  listHandbookDocs,
  searchHandbook,
  sendTeamMessage,
} from "./assistant.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    console.error("Copy .env.example to .env and add your DNotifier credentials.");
    process.exit(1);
  }
  return value;
}

function envFlag(name: string, defaultValue: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (raw == null || raw === "") return defaultValue;
  return raw === "1" || raw === "true" || raw === "yes";
}

function formatInbound(message: InboundMessage): string {
  const sender = message.metadata?.sender ?? "teammate";
  let body: unknown = null;
  try {
    body = message.payload?.toJSON();
  } catch {
    body = null;
  }
  const text =
    typeof body === "string"
      ? body
      : ((body as { text?: string } | null)?.text ?? JSON.stringify(body));
  return `[${sender}] ${text}`;
}

function printHelp(): void {
  console.log(`
Commands:
  /help                        Show this help
  /seed                        Index the sample handbook
  /add <title> | <content>     Add one handbook page
  /list                        List indexed handbook pages
  /search <query>              Show raw retrieval hits
  /dm <text>                   Message your teammate over realtime
  /to <userId>                 Change which teammate you message
  /history                     Realtime chat history with that teammate
  /share <question>            Ask the handbook, then send the answer to the teammate
  /kb on|off                   Toggle handbook grounding
  /reset                       Start a new AI session
  /quit                        Exit

Type any other text to ask the internal knowledge assistant.
`);
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId = process.env.DNOTIFIER_USER_ID?.trim() || "alex";
  let teammateId = process.env.TEAMMATE_ID?.trim() || "jordan";

  let useKnowledgeBase = envFlag("USE_KNOWLEDGE_BASE", true);
  let sessionId: string | undefined;

  const realtime = createRealtimeClient({
    appId,
    secret,
    userId,
    onInbound: (message) => {
      console.log(`\n${formatInbound(message)}`);
      output.write("you> ");
    },
  });
  const ai = createAiClient({ appId, secret, userId });

  await realtime.connect();
  await ai.connect();

  if (envFlag("SEED_KB", true)) {
    console.log("Indexing sample handbook…");
    await seedHandbook(ai, userId);
  }

  printHelp();
  console.log(
    `Ready. userId=${userId}  teammate=${teammateId}  knowledgeBase=${useKnowledgeBase}`,
  );

  const rl = readline.createInterface({ input, output, terminal: true });
  const shutdown = async () => {
    rl.close();
    await disconnectClient(realtime);
    await disconnectClient(ai);
    process.exit(0);
  };
  process.on("SIGINT", () => {
    void shutdown();
  });

  while (true) {
    const line = (await rl.question("you> ")).trim();
    if (!line) continue;

    try {
      if (line === "/quit" || line === "/exit") {
        await shutdown();
        return;
      }
      if (line === "/help") {
        printHelp();
        continue;
      }
      if (line === "/seed") {
        await seedHandbook(ai, userId);
        continue;
      }
      if (line === "/list") {
        console.log(
          JSON.stringify(await listHandbookDocs(ai, userId), null, 2),
        );
        continue;
      }
      if (line === "/history") {
        console.log(
          JSON.stringify(
            await fetchTeamHistory(realtime, userId, teammateId),
            null,
            2,
          ),
        );
        continue;
      }
      if (line === "/reset") {
        sessionId = undefined;
        console.log("Started a new session.");
        continue;
      }
      if (line.startsWith("/kb ")) {
        const arg = line.slice(4).trim();
        if (arg !== "on" && arg !== "off") {
          console.log("Usage: /kb on|off");
          continue;
        }
        useKnowledgeBase = arg === "on";
        console.log(`knowledgeBase=${useKnowledgeBase}`);
        continue;
      }
      if (line.startsWith("/to ")) {
        const next = line.slice(4).trim();
        if (!next) {
          console.log("Usage: /to <userId>");
          continue;
        }
        teammateId = next;
        console.log(`teammate=${teammateId}`);
        continue;
      }
      if (line.startsWith("/dm ")) {
        const text = line.slice(4).trim();
        if (!text) {
          console.log("Usage: /dm <text>");
          continue;
        }
        await sendTeamMessage(realtime, {
          senderId: userId,
          receiverId: teammateId,
          text,
        });
        console.log(`sent → ${teammateId}`);
        continue;
      }
      if (line.startsWith("/add ")) {
        const payload = line.slice(5);
        const sep = payload.indexOf("|");
        if (sep === -1) {
          console.log("Usage: /add <title> | <content>");
          continue;
        }
        const title = payload.slice(0, sep).trim();
        const content = payload.slice(sep + 1).trim();
        if (!title || !content) {
          console.log("Usage: /add <title> | <content>");
          continue;
        }
        const result = await addKnowledgeBase(ai, userId, { title, content });
        console.log("Handbook page added:", JSON.stringify(result, null, 2));
        continue;
      }
      if (line.startsWith("/search ")) {
        const query = line.slice(8).trim();
        if (!query) {
          console.log("Usage: /search <query>");
          continue;
        }
        console.log(
          JSON.stringify(await searchHandbook(ai, userId, query), null, 2),
        );
        continue;
      }
      if (line.startsWith("/share ")) {
        const question = line.slice(7).trim();
        if (!question) {
          console.log("Usage: /share <question>");
          continue;
        }
        const result = await askInternal(ai, question, {
          senderId: userId,
          sessionId,
          useKnowledgeBase,
        });
        sessionId = result.sessionId ?? sessionId;
        console.log(`\nassistant> ${result.answer}\n`);
        await sendTeamMessage(realtime, {
          senderId: userId,
          receiverId: teammateId,
          text: `Q: ${question}\nA: ${result.answer}`,
        });
        console.log(`shared with ${teammateId}`);
        continue;
      }

      const result = await askInternal(ai, line, {
        senderId: userId,
        sessionId,
        useKnowledgeBase,
      });
      sessionId = result.sessionId ?? sessionId;
      console.log(`\nassistant> ${result.answer}\n`);
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
