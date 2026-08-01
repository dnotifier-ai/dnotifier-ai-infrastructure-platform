import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildInternalMessages } from "./prompts.js";

export type AskInternalOptions = {
  senderId: string;
  sessionId?: string;
  useKnowledgeBase: boolean;
  saveHistory?: boolean;
};

export type AskInternalResult = {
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

/** Ask the handbook assistant over the HTTP client. */
export async function askInternal(
  notifier: DNotifier,
  question: string,
  options: AskInternalOptions,
): Promise<AskInternalResult> {
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: options.saveHistory ?? true,
    message: {
      useKnowledgeBase: options.useKnowledgeBase,
      messages: buildInternalMessages(question, {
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

/** Send a chat message to a teammate over the realtime (ws) client. */
export async function sendTeamMessage(
  realtime: DNotifier,
  options: { senderId: string; receiverId: string; text: string },
): Promise<unknown> {
  return realtime.send({
    senderId: options.senderId,
    receiverId: options.receiverId,
    receiverIds: undefined,
    data: {
      text: options.text,
      from: options.senderId,
      sentAt: new Date().toISOString(),
    },
    saveHistory: true,
  });
}

/** Persisted 1:1 history for the realtime conversation. */
export async function fetchTeamHistory(
  realtime: DNotifier,
  senderId: string,
  receiverId: string,
): Promise<unknown> {
  return realtime.fetchChatHistory({
    senderId,
    receiverIds: [receiverId],
  } as Parameters<DNotifier["fetchChatHistory"]>[0] & {
    receiverIds: string[];
  });
}

export async function searchHandbook(
  notifier: DNotifier,
  senderId: string,
  query: string,
  limit = 5,
): Promise<unknown> {
  return notifier.search({ senderId, query, limit, minSimilarity: 0.2 });
}

export async function listHandbookDocs(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.listDocuments({ senderId, limit: 50 });
}
