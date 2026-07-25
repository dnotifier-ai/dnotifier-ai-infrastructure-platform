import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createSummarizerClient, disconnectClient } from "./client.js";
import { SAMPLE_TRANSCRIPT } from "./sample-transcript.js";
import { summarizeMeeting } from "./summarizer.js";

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
  /help              Show this help
  /sample            Load the sample meeting transcript into the buffer
  /show              Show the current transcript buffer
  /clear             Clear the transcript buffer
  /summarize         Summarize the current buffer with DNotifier AI
  /quit              Exit

Or paste transcript lines. End a multi-line paste with a blank line, then /summarize.
`);
}

async function main(): Promise<void> {
  const appId = requireEnv("DNOTIFIER_APP_ID");
  const secret = requireEnv("DNOTIFIER_SECRET");
  const userId =
    process.env.DNOTIFIER_USER_ID?.trim() || "meeting-summarizer-demo";
  let sessionId = process.env.DNOTIFIER_SESSION_ID?.trim() || undefined;
  let buffer = "";

  const notifier = createSummarizerClient({ appId, secret, userId });
  await notifier.connect();

  if (!notifier.aiEnabled) {
    console.warn(
      "Warning: aiEnabled is false on this app/plan. sendAI may fail until AI is enabled.",
    );
  }

  printHelp();
  console.log(`Ready. userId=${userId}  Tip: /sample then /summarize`);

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
    const line = await rl.question("you> ");
    const trimmed = line.trim();

    try {
      if (trimmed === "/quit" || trimmed === "/exit") {
        await shutdown();
        return;
      }
      if (trimmed === "/help") {
        printHelp();
        continue;
      }
      if (trimmed === "/sample") {
        buffer = SAMPLE_TRANSCRIPT;
        console.log("Sample transcript loaded. Run /summarize (or /show).");
        continue;
      }
      if (trimmed === "/show") {
        console.log(buffer || "(buffer empty)");
        continue;
      }
      if (trimmed === "/clear") {
        buffer = "";
        console.log("Buffer cleared.");
        continue;
      }
      if (trimmed === "/summarize") {
        if (!buffer.trim()) {
          console.log("Buffer is empty. Use /sample or paste notes first.");
          continue;
        }
        const result = await summarizeMeeting(notifier, buffer, {
          senderId: userId,
          sessionId,
        });
        if (result.sessionId) sessionId = result.sessionId;
        console.log(`\n${result.summary}\n`);
        continue;
      }

      // Append pasted / typed transcript content
      buffer = buffer ? `${buffer}\n${line}` : line;
      if (trimmed) {
        console.log(`Buffered (${buffer.length} chars). /summarize when ready.`);
      }
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
