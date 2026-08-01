import 'package:dnotifier/dnotifier.dart';

DNotifier createDocQaClient({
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
    onConnected: () => print('Connected to DNotifier (document Q&A ready)'),
    onMessage: (_) {},
    onDisconnected: ({int? code, String? reason}) =>
        print('Disconnected from DNotifier'),
  );
}

void disconnectClient(DNotifier notifier) {
  notifier.disconnect();
}
