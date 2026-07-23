import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createKbClient, disconnectClient } from "./client.js";
import { addKnowledgeBase, seedKnowledgeBase } from "./knowledge-base.js";
import {
  askKnowledgeBase,
  fetchKbHistory,
  listKnowledgeDocs,
  semanticSearch,
} from "./kb-chat.js";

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

function printHelp(): void {
  console.log(`
Commands:
  /help                         Show this help
  /seed                         Index sample product docs into the knowledge base
  /add <title> | <content>      Add one knowledge-base document
  /search <query>               Semantic search over indexed docs
  /list                         List indexed documents
  /kb on|off                    Toggle useKnowledgeBase for answers
  /history                      Fetch AI conversation history for this user
  /quit                         Disconnect and exit

Type any other text to ask the knowledge-base assistant.
`);
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId = process.env.DNOTIFIER_USER_ID?.trim() || "kb-chat-demo";

  let useKnowledgeBase = envFlag("USE_KNOWLEDGE_BASE", true);
  let sessionId = process.env.DNOTIFIER_SESSION_ID?.trim() || undefined;

  const notifier = createKbClient({ appId, secret, userId });
  await notifier.connect();

  if (!notifier.aiEnabled) {
    console.warn(
      "Warning: aiEnabled is false on this app/plan. sendAI may fail until AI is enabled.",
    );
  }

  if (envFlag("SEED_KB", true)) {
    console.log("Seeding sample knowledge base…");
    await seedKnowledgeBase(notifier, userId);
    useKnowledgeBase = true;
  }

  printHelp();
  console.log(
    `Ready. userId=${userId}  useKnowledgeBase=${useKnowledgeBase}  sessionId=${sessionId ?? "(new)"}`,
  );

  const rl = readline.createInterface({ input, output, terminal: true });

  const shutdown = async () => {
    rl.close();
    await disconnectClient(notifier);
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
        await seedKnowledgeBase(notifier, userId);
        useKnowledgeBase = true;
        console.log("Knowledge base seeded. useKnowledgeBase=true");
        continue;
      }

      if (line === "/list") {
        const docs = await listKnowledgeDocs(notifier, userId);
        console.log(JSON.stringify(docs, null, 2));
        continue;
      }

      if (line === "/history") {
        const history = await fetchKbHistory(notifier, userId);
        console.log(JSON.stringify(history, null, 2));
        continue;
      }

      if (line.startsWith("/search ")) {
        const query = line.slice(8).trim();
        if (!query) {
          console.log("Usage: /search <query>");
          continue;
        }
        const results = await semanticSearch(notifier, userId, query);
        console.log(JSON.stringify(results, null, 2));
        continue;
      }

      if (line.startsWith("/kb ")) {
        const arg = line.slice(4).trim().toLowerCase();
        if (arg === "on" || arg === "true" || arg === "1") {
          useKnowledgeBase = true;
        } else if (arg === "off" || arg === "false" || arg === "0") {
          useKnowledgeBase = false;
        } else {
          console.log("Usage: /kb on|off");
          continue;
        }
        console.log(`useKnowledgeBase=${useKnowledgeBase}`);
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
        const result = await addKnowledgeBase(notifier, userId, {
          title,
          content,
          type: "docs",
        });
        console.log("Document added:", JSON.stringify(result, null, 2));
        useKnowledgeBase = true;
        continue;
      }

      const result = await askKnowledgeBase(notifier, line, {
        senderId: userId,
        sessionId,
        useKnowledgeBase,
      });

      if (result.sessionId) {
        sessionId = result.sessionId;
      }

      console.log(`agent> ${result.answer}\n`);
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
