import { DNotifier } from "@dnotifier-realtime/dnotifier";

export function createResearchClient(options: {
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
      console.log("Connected to DNotifier (multi-agent research ready)");
    },
    onMessage: () => {},
    onDisconnected: () => {
      console.log("Disconnected from DNotifier");
    },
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
