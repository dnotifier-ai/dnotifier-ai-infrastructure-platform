import { DNotifier } from "@dnotifier-realtime/dnotifier";
import WebSocket from "ws";

export type InboundMessage = {
  metadata: { sender?: string; type?: string } & Record<string, unknown>;
  payload: { toJSON: (encoding?: string) => unknown };
};

/**
 * Realtime client for teammate-to-teammate messages.
 * Node has no built-in WebSocket for this transport, so `ws` is passed as WebSocketImpl.
 */
export function createRealtimeClient(options: {
  appId: string;
  secret: string;
  userId: string;
  onInbound: (message: InboundMessage) => void;
}): DNotifier {
  return new DNotifier({
    appId: options.appId,
    secret: options.secret,
    transport: "ws",
    userId: options.userId,
    logs: true,
    url: undefined,
    WebSocketImpl: WebSocket,
    onConnected: () => {
      console.log("Realtime channel connected (ws)");
    },
    onMessage: (message: unknown) => {
      options.onInbound(message as InboundMessage);
    },
    onDisconnected: () => {
      console.log("Realtime channel disconnected");
    },
  });
}

/**
 * Separate HTTP client for AI + knowledge-base calls.
 * Request/response work is simpler over HTTP, and it keeps the socket free for messages.
 */
export function createAiClient(options: {
  appId: string;
  secret: string;
  userId: string;
}): DNotifier {
  return new DNotifier({
    appId: options.appId,
    secret: options.secret,
    transport: "http",
    userId: options.userId,
    logs: true,
    url: undefined,
    WebSocketImpl: undefined,
    onConnected: () => {
      console.log("AI channel connected (http)");
    },
    onMessage: () => {},
    onDisconnected: () => {},
  });
}

export async function disconnectClient(notifier: DNotifier): Promise<void> {
  const maybe = notifier as DNotifier & {
    disconnect?: () => void | Promise<void>;
  };
  if (typeof maybe.disconnect === "function") {
    await maybe.disconnect();
  }
}
