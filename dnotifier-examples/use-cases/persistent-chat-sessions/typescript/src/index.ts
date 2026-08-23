import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createSessionClient, disconnectClient } from "./client.js";
import {
  clearPersistedSessionId,
  deleteSessionMessage,
  fetchSessionHistory,
  loadPersistedSessionId,
  persistSessionId,
  sendChatTurn,
  summarizeHistory,
} from "./session-chat.js";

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
  /session                      Print the active sessionId
  /reset                        Start a new session (clears .session)
  /resume <sessionId>           Continue an existing session
  /history                      Fetch full AI history (JSON)
  /messages                     List message ids from history (for /delete)
  /delete <messageId>           Remove one message from AI history
  /save on|off                  Toggle saveHistory for the next turns
  /quit                         Exit

Type any other text to chat. Follow-ups use the same sessionId so context carries over.
Restart the CLI — with PERSIST_SESSION=true the last sessionId is loaded from .session.
`);
}

async function resolveInitialSessionId(): Promise<string | undefined> {
  const fromEnv = process.env.DNOTIFIER_SESSION_ID?.trim();
  if (fromEnv) return fromEnv;
  if (!envFlag("PERSIST_SESSION", true)) return undefined;
  return loadPersistedSessionId();
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId = process.env.DNOTIFIER_USER_ID?.trim() || "persistent-chat-demo";
  const persistSession = envFlag("PERSIST_SESSION", true);

  let saveHistory = envFlag("SAVE_HISTORY", true);
  let sessionId = await resolveInitialSessionId();

  const notifier = createSessionClient({ appId, secret, userId });
  await notifier.connect();

  printHelp();
  console.log(
    `Ready. userId=${userId}  sessionId=${sessionId ?? "(new)"}  saveHistory=${saveHistory}`,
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
      if (line === "/session") {
        console.log(`sessionId=${sessionId ?? "(none — next message starts one)"}`);
        continue;
      }
      if (line === "/reset") {
        sessionId = undefined;
        if (persistSession) await clearPersistedSessionId();
        console.log("Started a new session.");
        continue;
      }
      if (line.startsWith("/resume ")) {
        const id = line.slice(8).trim();
        if (!id) {
          console.log("Usage: /resume <sessionId>");
          continue;
        }
        sessionId = id;
        if (persistSession) await persistSessionId(id);
        console.log(`Resumed sessionId=${sessionId}`);
        continue;
      }
      if (line === "/history") {
        console.log(
          JSON.stringify(await fetchSessionHistory(notifier, userId), null, 2),
        );
        continue;
      }
      if (line === "/messages") {
        const history = await fetchSessionHistory(notifier, userId);
        const entries = summarizeHistory(history);
        if (entries.length === 0) {
          console.log("No message ids found. Try /history for raw JSON.");
        } else {
          for (const entry of entries) {
            console.log(
              `${entry.messageId}\t${entry.role ?? "?"}\t${entry.preview ?? ""}`,
            );
          }
        }
        continue;
      }
      if (line.startsWith("/delete ")) {
        const messageId = line.slice(8).trim();
        if (!messageId) {
          console.log("Usage: /delete <messageId>");
          continue;
        }
        const result = await deleteSessionMessage(notifier, userId, messageId);
        console.log("Deleted:", JSON.stringify(result, null, 2));
        continue;
      }
      if (line.startsWith("/save ")) {
        const arg = line.slice(6).trim();
        if (arg !== "on" && arg !== "off") {
          console.log("Usage: /save on|off");
          continue;
        }
        saveHistory = arg === "on";
        console.log(`saveHistory=${saveHistory}`);
        continue;
      }

      const result = await sendChatTurn(notifier, line, {
        senderId: userId,
        sessionId,
        saveHistory,
      });

      if (result.sessionId) {
        sessionId = result.sessionId;
        if (persistSession) await persistSessionId(sessionId);
      }

      console.log(`\nassistant> ${result.answer}`);
      console.log(`sessionId=${sessionId ?? "(unknown)"}\n`);
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
