import 'package:dnotifier/dnotifier.dart';

/// HTTP transport is recommended for AI + knowledge-base request/response flows.
DNotifier createSupportClient({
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
    onConnected: () =>
        print('Connected to DNotifier (AI support agent ready)'),
    onMessage: (_) {},
    onDisconnected: ({int? code, String? reason}) =>
        print('Disconnected from DNotifier'),
  );
}

void disconnectClient(DNotifier notifier) {
  notifier.disconnect();
}
