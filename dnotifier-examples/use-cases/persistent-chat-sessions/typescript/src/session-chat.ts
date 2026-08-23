import { readFile, writeFile, unlink } from "node:fs/promises";
import type { DNotifier } from "@dnotifier-realtime/dnotifier";
import { buildSessionMessages } from "./prompts.js";

export const SESSION_FILE = ".session";

export type ChatTurnOptions = {
  senderId: string;
  sessionId?: string;
  saveHistory?: boolean;
};

export type ChatTurnResult = {
  answer: string;
  sessionId?: string;
  raw: unknown;
};

export type HistoryEntry = {
  messageId?: string;
  role?: string;
  preview?: string;
};

function extractContent(response: unknown): string {
  const r = response as { data?: { content?: string }; content?: string };
  return r?.data?.content ?? r?.content ?? JSON.stringify(response);
}

export function sessionIdFromResponse(response: unknown): string | undefined {
  const r = response as {
    metadata?: { packet?: { id?: string }; id?: string };
  };
  return r?.metadata?.packet?.id ?? r?.metadata?.id;
}

export async function sendChatTurn(
  notifier: DNotifier,
  userMessage: string,
  options: ChatTurnOptions,
): Promise<ChatTurnResult> {
  const response = await notifier.sendAI({
    senderId: options.senderId,
    sessionId: options.sessionId,
    saveHistory: options.saveHistory ?? true,
    message: {
      messages: buildSessionMessages(userMessage),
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

export async function fetchSessionHistory(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.fetchAIHistory({ senderId });
}

export async function deleteSessionMessage(
  notifier: DNotifier,
  senderId: string,
  messageId: string,
): Promise<unknown> {
  return notifier.deleteAIHistoryMessage({ senderId, messageId });
}

/** Walk history JSON and collect message ids for /messages. */
export function summarizeHistory(history: unknown): HistoryEntry[] {
  const seen = new Set<string>();
  const items: HistoryEntry[] = [];

  function preview(value: unknown): string {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return text.length > 80 ? `${text.slice(0, 77)}…` : text;
  }

  function walk(node: unknown): void {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== "object") return;

    const o = node as Record<string, unknown>;
    const messageId = o.messageId ?? o.message_id ?? o.id;
    const role = o.role ?? o.sender ?? o.type;
    const content = o.content ?? o.text ?? o.message ?? o.data;

    if (messageId != null && String(messageId).trim()) {
      const id = String(messageId);
      if (!seen.has(id)) {
        seen.add(id);
        items.push({
          messageId: id,
          role: role != null ? String(role) : undefined,
          preview:
            typeof content === "string"
              ? preview(content)
              : content != null
                ? preview(content)
                : undefined,
        });
      }
    }

    for (const value of Object.values(o)) {
      walk(value);
    }
  }

  walk(history);
  return items;
}

export async function loadPersistedSessionId(): Promise<string | undefined> {
  try {
    const raw = (await readFile(SESSION_FILE, "utf8")).trim();
    return raw || undefined;
  } catch {
    return undefined;
  }
}

export async function persistSessionId(sessionId: string): Promise<void> {
  await writeFile(SESSION_FILE, `${sessionId}\n`, "utf8");
}

export async function clearPersistedSessionId(): Promise<void> {
  try {
    await unlink(SESSION_FILE);
  } catch {
    // no file yet
  }
}
