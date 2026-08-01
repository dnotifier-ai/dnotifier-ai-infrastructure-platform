import 'package:dnotifier/dnotifier.dart';

/// Realtime client for teammate-to-teammate messages (WebSocket transport).
DNotifier createRealtimeClient({
  required String appId,
  required String secret,
  required String userId,
  required void Function(DNotifierMessage message) onInbound,
}) {
  return DNotifier(
    appId: appId,
    secret: secret,
    transport: 'ws',
    userId: userId,
    logs: true,
    onConnected: () => print('Realtime channel connected (ws)'),
    onMessage: onInbound,
    onDisconnected: ({int? code, String? reason}) =>
        print('Realtime channel disconnected'),
  );
}

/// Separate HTTP client for AI + knowledge-base calls.
DNotifier createAiClient({
  required String appId,
  required String secret,
  required String userId,
}) {
  return DNotifier(
    appId: appId,
    secret: secret,
    transport: 'http',
    userId: userId,
    logs: true,
    onConnected: () => print('AI channel connected (http)'),
    onMessage: (_) {},
    onDisconnected: ({int? code, String? reason}) {},
  );
}

void disconnectClient(DNotifier notifier) {
  notifier.disconnect();
}
