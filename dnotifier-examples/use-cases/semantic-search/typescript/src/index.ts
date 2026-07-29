import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createSearchClient, disconnectClient } from "./client.js";
import {
  addKnowledgeBase,
  listDocs,
  seedSearchDocs,
  semanticSearch,
} from "./search.js";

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
  /help                              Show this help
  /seed                              Index sample docs
  /add <title> | <content>           Add one document
  /list                              List indexed documents
  /limit <n>                         Set search limit
  /min <0-1>                         Set minSimilarity
  /source <name|off>                 Set filterbySource (or off)
  /quit                              Exit

Type any other text as a semantic search query.
`);
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId = process.env.DNOTIFIER_USER_ID?.trim() || "semantic-search-demo";

  let limit = Number(process.env.SEARCH_LIMIT || 5) || 5;
  let minSimilarity = Number(process.env.SEARCH_MIN_SIMILARITY || 0.2) || 0.2;
  let filterbySource: string | undefined;

  const notifier = createSearchClient({ appId, secret, userId });
  await notifier.connect();

  if (envFlag("SEED_KB", true)) {
    console.log("Seeding sample search documents…");
    await seedSearchDocs(notifier, userId);
  }

  printHelp();
  console.log(
    `Ready. userId=${userId}  limit=${limit}  minSimilarity=${minSimilarity}`,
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
        await seedSearchDocs(notifier, userId);
        continue;
      }
      if (line === "/list") {
        console.log(JSON.stringify(await listDocs(notifier, userId), null, 2));
        continue;
      }
      if (line.startsWith("/limit ")) {
        const n = Number(line.slice(7).trim());
        if (!Number.isFinite(n) || n <= 0) {
          console.log("Usage: /limit <positive number>");
          continue;
        }
        limit = n;
        console.log(`limit=${limit}`);
        continue;
      }
      if (line.startsWith("/min ")) {
        const n = Number(line.slice(5).trim());
        if (!Number.isFinite(n) || n < 0 || n > 1) {
          console.log("Usage: /min <0-1>");
          continue;
        }
        minSimilarity = n;
        console.log(`minSimilarity=${minSimilarity}`);
        continue;
      }
      if (line.startsWith("/source ")) {
        const arg = line.slice(8).trim();
        filterbySource = arg === "off" || arg === "" ? undefined : arg;
        console.log(`filterbySource=${filterbySource ?? "(none)"}`);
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
        continue;
      }

      const hits = await semanticSearch(notifier, userId, line, {
        limit,
        minSimilarity,
        filterbySource,
      });
      console.log(JSON.stringify(hits, null, 2));
      console.log("");
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
