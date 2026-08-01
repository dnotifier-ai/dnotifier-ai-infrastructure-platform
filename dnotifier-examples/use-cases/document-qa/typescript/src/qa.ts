import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildDocQaMessages } from "./prompts.js";

export type AskDocsOptions = {
  senderId: string;
  sessionId?: string;
  useKnowledgeBase: boolean;
  saveHistory?: boolean;
};

export type AskDocsResult = {
  answer: string;
  sessionId?: string;
  raw: unknown;
};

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

export async function askDocuments(
  notifier: DNotifier,
  question: string,
  options: AskDocsOptions,
): Promise<AskDocsResult> {
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: options.saveHistory ?? true,
    message: {
      useKnowledgeBase: options.useKnowledgeBase,
      messages: buildDocQaMessages(question, {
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

/** Raw retrieval hits — useful for debugging why an answer looks wrong. */
export async function searchDocuments(
  notifier: DNotifier,
  senderId: string,
  query: string,
  limit = 5,
): Promise<unknown> {
  return notifier.search({ senderId, query, limit, minSimilarity: 0.2 });
}

export async function fetchQaHistory(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.fetchAIHistory({ senderId });
}
