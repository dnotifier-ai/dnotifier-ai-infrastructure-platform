import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createResearchClient, disconnectClient } from "./client.js";
import { multiAgentResearchWorkflow } from "./workflow.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    console.error("Copy .env.example to .env and add your DNotifier credentials.");
    process.exit(1);
  }
  return value;
}

function printHelp(): void {
  console.log(`
Commands:
  /help     Show this help
  /demo     Run a sample research question
  /quit     Exit

Type any other text as a research question (market + technical agents → brief).
`);
}

async function runOnce(
  notifier: ReturnType<typeof createResearchClient>,
  question: string,
): Promise<void> {
  console.log("Running multi-agent research: market → technical → synthesize …");
  const run = await notifier.runWorkflow({
    workflow: multiAgentResearchWorkflow,
    input: question,
  });
  const result = (run as { result?: unknown; executionId?: string }).result ?? run;
  const executionId = (run as { executionId?: string }).executionId;
  console.log(JSON.stringify({ executionId, result }, null, 2));
  console.log("");
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId =
    process.env.DNOTIFIER_USER_ID?.trim() || "multi-agent-research-demo";

  const notifier = createResearchClient({ appId, secret, userId });
  await notifier.connect();

  if (!notifier.aiEnabled) {
    console.warn(
      "Warning: aiEnabled is false on this app/plan. Workflow AI steps may fail until AI is enabled.",
    );
  }

  printHelp();
  console.log(`Ready. userId=${userId}`);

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
      if (line === "/demo") {
        await runOnce(
          notifier,
          "Should we build a lightweight AI support agent on DNotifier for mid-market SaaS?",
        );
        continue;
      }
      await runOnce(notifier, line);
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
