import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildKbMessages } from "./prompts.js";

export type AskKbOptions = {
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

export type AskKbResult = {
  answer: string;
  sessionId?: string;
  raw: unknown;
};

export async function askKnowledgeBase(
  notifier: DNotifier,
  question: string,
  options: AskKbOptions,
): Promise<AskKbResult> {
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: options.saveHistory ?? true,
    message: {
      useKnowledgeBase: options.useKnowledgeBase,
      messages: buildKbMessages(question, {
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

export async function semanticSearch(
  notifier: DNotifier,
  senderId: string,
  query: string,
  limit = 5,
): Promise<unknown> {
  return notifier.search({
    senderId,
    query,
    limit,
    minSimilarity: 0.2,
  });
}

export async function listKnowledgeDocs(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.listDocuments({ senderId, limit: 50 });
}

export async function fetchKbHistory(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.fetchAIHistory({ senderId });
}
