import 'dart:convert';
import 'dart:io';

import 'package:dnotifier_customer_support_agent/client.dart';
import 'package:dnotifier_customer_support_agent/env.dart';
import 'package:dnotifier_customer_support_agent/knowledge_base.dart';
import 'package:dnotifier_customer_support_agent/support_agent.dart';

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'support-agent-demo';

  var useKnowledgeBase = envFlag('USE_KNOWLEDGE_BASE', true);
  var sessionId = env('DNOTIFIER_SESSION_ID');

  final notifier = createSupportClient(
    appId: appId,
    secret: secret,
    userId: userId,
  );
  await notifier.connect();

  if (!notifier.aiEnabled) {
    stderr.writeln(
      'Warning: aiEnabled is false on this app/plan. sendAI may fail until AI is enabled.',
    );
  }

  if (envFlag('SEED_KB', true)) {
    print('Seeding sample customer-support knowledge base…');
    await seedSupportKnowledgeBase(notifier, userId);
    useKnowledgeBase = true;
  }

  _printHelp();
  print(
    'Ready. userId=$userId  useKnowledgeBase=$useKnowledgeBase  '
    'sessionId=${sessionId ?? '(new)'}',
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

        if (line == '/seed') {
          await seedSupportKnowledgeBase(notifier, userId);
          useKnowledgeBase = true;
          print('Knowledge base seeded. useKnowledgeBase=true');
          continue;
        }

        if (line == '/history') {
          final history = await fetchSupportHistory(notifier, userId);
          print(const JsonEncoder.withIndent('  ').convert(history));
          continue;
        }

        if (line.startsWith('/kb ')) {
          final arg = line.substring(4).trim().toLowerCase();
          if (arg == 'on' || arg == 'true' || arg == '1') {
            useKnowledgeBase = true;
          } else if (arg == 'off' || arg == 'false' || arg == '0') {
            useKnowledgeBase = false;
          } else {
            print('Usage: /kb on|off');
            continue;
          }
          print('useKnowledgeBase=$useKnowledgeBase');
          continue;
        }

        if (line.startsWith('/add ')) {
          final payload = line.substring(5);
          final sep = payload.indexOf('|');
          if (sep == -1) {
            print('Usage: /add <title> | <content>');
            continue;
          }
          final title = payload.substring(0, sep).trim();
          final content = payload.substring(sep + 1).trim();
          if (title.isEmpty || content.isEmpty) {
            print('Usage: /add <title> | <content>');
            continue;
          }
          final result = await addKnowledgeBase(
            notifier,
            userId,
            KnowledgeDoc(title: title, content: content, type: 'support'),
          );
          print(
            'Document added: ${const JsonEncoder.withIndent('  ').convert(result)}',
          );
          useKnowledgeBase = true;
          continue;
        }

        final result = await askSupport(
          notifier,
          line,
          senderId: userId,
          sessionId: sessionId,
          useKnowledgeBase: useKnowledgeBase,
        );
        if (result.sessionId != null) {
          sessionId = result.sessionId;
        }
        print('agent> ${result.answer}\n');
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
  /seed                         Index sample support FAQs into the knowledge base
  /add <title> | <content>      Add one knowledge-base document
  /kb on|off                    Toggle useKnowledgeBase for answers
  /history                      Fetch AI conversation history for this user
  /quit                         Disconnect and exit

Type any other text to ask the support agent.
''');
}
