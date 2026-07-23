import { DNotifier } from "@dnotifier-realtime/dnotifier";

export type ClientOptions = {
  appId: string;
  secret: string;
  userId: string;
};

/**
 * HTTP transport is recommended for AI + knowledge-base request/response flows.
 * Use WebSocket (`transport: "ws"`) when you need live multi-user chat delivery.
 */
export function createSupportClient(options: ClientOptions): DNotifier {
  // SDK .d.ts marks url / WebSocketImpl as required; both are optional at runtime (especially for http).
  return new DNotifier({
    appId: options.appId,
    secret: options.secret,
    transport: "http",
    userId: options.userId,
    logs: true,
    url: undefined,
    WebSocketImpl: undefined,
    onConnected: () => {
      console.log("Connected to DNotifier (AI support agent ready)");
    },
    onMessage: () => {
      /* AI responses are returned from sendAI; optional inbound hook */
    },
    onDisconnected: () => {
      console.log("Disconnected from DNotifier");
    },
  });
}

/** HTTP clients may not expose disconnect; call only when present. */
export async function disconnectClient(notifier: DNotifier): Promise<void> {
  const maybe = notifier as DNotifier & {
    disconnect?: () => void | Promise<void>;
  };
  if (typeof maybe.disconnect === "function") {
    await maybe.disconnect();
  }
}
