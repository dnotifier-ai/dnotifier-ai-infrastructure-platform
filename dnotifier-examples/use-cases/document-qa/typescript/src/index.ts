import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createDocQaClient, disconnectClient } from "./client.js";
import {
  deleteDoc,
  getDoc,
  ingestPath,
  listDocs,
  updateDocFromFile,
} from "./documents.js";
import { askDocuments, fetchQaHistory, searchDocuments } from "./qa.js";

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
  /help                        Show this help
  /ingest <path>               Index a file or folder (.md / .txt)
  /list                        List indexed documents
  /get <recordId>              Fetch one document
  /update <recordId> <path>    Re-index a recordId from a file
  /delete <recordId>           Remove a document
  /search <query>              Show raw retrieval hits
  /kb on|off                   Toggle document grounding
  /history                     Show AI conversation history
  /reset                       Start a new session
  /quit                        Exit

Type any other text to ask a question about the indexed documents.
`);
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId = process.env.DNOTIFIER_USER_ID?.trim() || "document-qa-demo";
  const docsDir = process.env.DOCS_DIR?.trim() || "../sample-docs";

  let useKnowledgeBase = envFlag("USE_KNOWLEDGE_BASE", true);
  let sessionId: string | undefined;

  const notifier = createDocQaClient({ appId, secret, userId });
  await notifier.connect();

  if (envFlag("INGEST_ON_START", true)) {
    console.log(`Ingesting documents from ${docsDir}…`);
    await ingestPath(notifier, userId, docsDir);
  }

  printHelp();
  console.log(`Ready. userId=${userId}  knowledgeBase=${useKnowledgeBase}`);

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
      if (line === "/list") {
        console.log(JSON.stringify(await listDocs(notifier, userId), null, 2));
        continue;
      }
      if (line === "/history") {
        console.log(
          JSON.stringify(await fetchQaHistory(notifier, userId), null, 2),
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
      if (line.startsWith("/ingest ")) {
        const target = line.slice(8).trim();
        if (!target) {
          console.log("Usage: /ingest <path>");
          continue;
        }
        await ingestPath(notifier, userId, target);
        continue;
      }
      if (line.startsWith("/get ")) {
        const recordId = line.slice(5).trim();
        if (!recordId) {
          console.log("Usage: /get <recordId>");
          continue;
        }
        console.log(
          JSON.stringify(await getDoc(notifier, userId, recordId), null, 2),
        );
        continue;
      }
      if (line.startsWith("/update ")) {
        const [recordId, ...rest] = line.slice(8).trim().split(/\s+/);
        const filePath = rest.join(" ");
        if (!recordId || !filePath) {
          console.log("Usage: /update <recordId> <path>");
          continue;
        }
        const result = await updateDocFromFile(
          notifier,
          userId,
          recordId,
          filePath,
        );
        console.log("Document updated:", JSON.stringify(result, null, 2));
        continue;
      }
      if (line.startsWith("/delete ")) {
        const recordId = line.slice(8).trim();
        if (!recordId) {
          console.log("Usage: /delete <recordId>");
          continue;
        }
        const result = await deleteDoc(notifier, userId, recordId);
        console.log("Document deleted:", JSON.stringify(result, null, 2));
        continue;
      }
      if (line.startsWith("/search ")) {
        const query = line.slice(8).trim();
        if (!query) {
          console.log("Usage: /search <query>");
          continue;
        }
        console.log(
          JSON.stringify(
            await searchDocuments(notifier, userId, query),
            null,
            2,
          ),
        );
        continue;
      }

      const result = await askDocuments(notifier, line, {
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
