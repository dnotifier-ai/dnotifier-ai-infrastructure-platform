import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildSupportMessages } from "./prompts.js";

export type AskSupportOptions = {
  senderId: string;
  sessionId?: string;
  useKnowledgeBase: boolean;
  saveHistory?: boolean;
};

function extractContent(response: unknown): string {
  const r = response as {
    data?: { content?: string };
    content?: string;
  };
  return r?.data?.content ?? r?.content ?? JSON.stringify(response);
}

function sessionIdFromResponse(response: unknown): string | undefined {
  const r = response as {
    metadata?: { packet?: { id?: string }; id?: string };
  };
  return r?.metadata?.packet?.id ?? r?.metadata?.id;
}

export type AskSupportResult = {
  answer: string;
  sessionId?: string;
  raw: unknown;
};

/** Send a customer question through DNotifier AI with support prompts. */
export async function askSupport(
  notifier: DNotifier,
  question: string,
  options: AskSupportOptions,
): Promise<AskSupportResult> {
  // sessionId / saveHistory are supported by the SDK runtime; typings omit them.
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: options.saveHistory ?? true,
    message: {
      useKnowledgeBase: options.useKnowledgeBase,
      messages: buildSupportMessages(question, {
        useKnowledgeBase: options.useKnowledgeBase,
      }),
    },
  } as Parameters<DNotifier["sendAI"]>[0] & {
    sessionId?: string;
    saveHistory?: boolean;
  });

  return {
    answer: extractContent(response),
    sessionId: options.sessionId ?? sessionIdFromResponse(response),
    raw: response,
  };
}

export async function fetchSupportHistory(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.fetchAIHistory({ senderId });
}
