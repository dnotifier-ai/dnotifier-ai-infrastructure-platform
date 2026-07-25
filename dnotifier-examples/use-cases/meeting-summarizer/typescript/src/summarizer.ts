import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildSummarizerMessages } from "./prompts.js";

function extractContent(response: unknown): string {
  const r = response as { data?: { content?: string }; content?: string };
  return r?.data?.content ?? r?.content ?? JSON.stringify(response);
}

function sessionIdFromResponse(response: unknown): string | undefined {
  const r = response as {
    metadata?: { packet?: { id?: string }; id?: string };
  };
  return r?.metadata?.packet?.id ?? r?.metadata?.id;
}

export async function summarizeMeeting(
  notifier: DNotifier,
  transcript: string,
  options: { senderId: string; sessionId?: string },
): Promise<{ summary: string; sessionId?: string; raw: unknown }> {
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: true,
    message: {
      messages: buildSummarizerMessages(transcript),
    },
  } as Parameters<DNotifier["sendAI"]>[0] & {
    sessionId?: string;
    saveHistory?: boolean;
  });

  return {
    summary: extractContent(response),
    sessionId: options.sessionId ?? sessionIdFromResponse(response),
    raw: response,
  };
}
