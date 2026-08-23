import 'dart:convert';
import 'dart:io';

import 'package:dnotifier_persistent_chat_sessions/client.dart';
import 'package:dnotifier_persistent_chat_sessions/env.dart';
import 'package:dnotifier_persistent_chat_sessions/session_chat.dart';

const _json = JsonEncoder.withIndent('  ');

String? _resolveInitialSessionId() {
  final fromEnv = env('DNOTIFIER_SESSION_ID');
  if (fromEnv != null && fromEnv.isNotEmpty) return fromEnv;
  if (!envFlag('PERSIST_SESSION', true)) return null;
  return loadPersistedSessionId();
}

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'persistent-chat-demo';
  final persistSession = envFlag('PERSIST_SESSION', true);

  var saveHistory = envFlag('SAVE_HISTORY', true);
  var sessionId = _resolveInitialSessionId();

  final notifier = createSessionClient(
    appId: appId,
    secret: secret,
    userId: userId,
  );
  await notifier.connect();

  _printHelp();
  print(
    'Ready. userId=$userId  sessionId=${sessionId ?? "(new)"}  saveHistory=$saveHistory',
  );

  try {
    while (true) {
      stdout.write('you> ');
      final line = stdin.readLineSync()?.trim();
      if (line == null) break;
      if (line.isEmpty) continue;

      try {
        if (line == '/quit' || line == '/exit') break;
        if (line == '/help') {
          _printHelp();
          continue;
        }
        if (line == '/session') {
          print('sessionId=${sessionId ?? "(none — next message starts one)"}');
          continue;
        }
        if (line == '/reset') {
          sessionId = null;
          if (persistSession) clearPersistedSessionId();
          print('Started a new session.');
          continue;
        }
        if (line.startsWith('/resume ')) {
          final id = line.substring(8).trim();
          if (id.isEmpty) {
            print('Usage: /resume <sessionId>');
            continue;
          }
          sessionId = id;
          if (persistSession) persistSessionId(id);
          print('Resumed sessionId=$sessionId');
          continue;
        }
        if (line == '/history') {
          print(_json.convert(await fetchSessionHistory(notifier, userId)));
          continue;
        }
        if (line == '/messages') {
          final history = await fetchSessionHistory(notifier, userId);
          final entries = summarizeHistory(history);
          if (entries.isEmpty) {
            print('No message ids found. Try /history for raw JSON.');
          } else {
            for (final entry in entries) {
              print(
                '${entry.messageId}\t${entry.role ?? "?"}\t${entry.preview ?? ""}',
              );
            }
          }
          continue;
        }
        if (line.startsWith('/delete ')) {
          final messageId = line.substring(8).trim();
          if (messageId.isEmpty) {
            print('Usage: /delete <messageId>');
            continue;
          }
          final result = await deleteSessionMessage(
            notifier,
            userId,
            messageId,
          );
          print('Deleted: ${_json.convert(result)}');
          continue;
        }
        if (line.startsWith('/save ')) {
          final arg = line.substring(6).trim();
          if (arg != 'on' && arg != 'off') {
            print('Usage: /save on|off');
            continue;
          }
          saveHistory = arg == 'on';
          print('saveHistory=$saveHistory');
          continue;
        }

        final result = await sendChatTurn(
          notifier,
          line,
          senderId: userId,
          sessionId: sessionId,
          saveHistory: saveHistory,
        );
        if (result.sessionId != null) {
          sessionId = result.sessionId;
          if (persistSession) persistSessionId(sessionId!);
        }

        print('\nassistant> ${result.answer}');
        print('sessionId=${sessionId ?? "(unknown)"}\n');
      } catch (err) {
        stderr.writeln('Error: $err');
      }
    }
  } finally {
    disconnectClient(notifier);
  }
}

void _printHelp() {
  print('''
Commands:
  /help                         Show this help
  /session                      Print the active sessionId
  /reset                        Start a new session (clears .session)
  /resume <sessionId>           Continue an existing session
  /history                      Fetch full AI history (JSON)
  /messages                     List message ids from history (for /delete)
  /delete <messageId>           Remove one message from AI history
  /save on|off                  Toggle saveHistory for the next turns
  /quit                         Exit

Type any other text to chat. Follow-ups use the same sessionId so context carries over.
Restart the CLI — with PERSIST_SESSION=true the last sessionId is loaded from .session.
''');
}
