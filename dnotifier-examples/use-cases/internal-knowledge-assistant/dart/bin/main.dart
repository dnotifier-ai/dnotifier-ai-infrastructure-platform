import 'dart:convert';
import 'dart:io';

import 'package:dnotifier/dnotifier.dart';
import 'package:dnotifier_internal_knowledge_assistant/assistant.dart';
import 'package:dnotifier_internal_knowledge_assistant/clients.dart';
import 'package:dnotifier_internal_knowledge_assistant/env.dart';
import 'package:dnotifier_internal_knowledge_assistant/knowledge_base.dart';

const _json = JsonEncoder.withIndent('  ');

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'alex';
  var teammateId = env('TEAMMATE_ID') ?? 'jordan';

  var useKnowledgeBase = envFlag('USE_KNOWLEDGE_BASE', true);
  String? sessionId;

  final realtime = createRealtimeClient(
    appId: appId,
    secret: secret,
    userId: userId,
    onInbound: (message) {
      print('\n${_formatInbound(message)}');
      stdout.write('you> ');
    },
  );
  final ai = createAiClient(appId: appId, secret: secret, userId: userId);

  await realtime.connect();
  await ai.connect();

  if (envFlag('SEED_KB', true)) {
    print('Indexing sample handbook…');
    await seedHandbook(ai, userId);
  }

  _printHelp();
  print(
    'Ready. userId=$userId  teammate=$teammateId  knowledgeBase=$useKnowledgeBase',
  );

  // Async stdin stream, so inbound realtime messages keep printing while you type.
  final lines = stdin.transform(utf8.decoder).transform(const LineSplitter());

  try {
    stdout.write('you> ');
    await for (final raw in lines) {
      final line = raw.trim();
      if (line.isEmpty) {
        stdout.write('you> ');
        continue;
      }

      try {
        if (line == '/quit' || line == '/exit') break;
        if (line == '/help') {
          _printHelp();
        } else if (line == '/seed') {
          await seedHandbook(ai, userId);
        } else if (line == '/list') {
          print(_json.convert(await listHandbookDocs(ai, userId)));
        } else if (line == '/history') {
          print(
            _json.convert(await fetchTeamHistory(realtime, userId, teammateId)),
          );
        } else if (line == '/reset') {
          sessionId = null;
          print('Started a new session.');
        } else if (line.startsWith('/kb ')) {
          final arg = line.substring(4).trim();
          if (arg != 'on' && arg != 'off') {
            print('Usage: /kb on|off');
          } else {
            useKnowledgeBase = arg == 'on';
            print('knowledgeBase=$useKnowledgeBase');
          }
        } else if (line.startsWith('/to ')) {
          final next = line.substring(4).trim();
          if (next.isEmpty) {
            print('Usage: /to <userId>');
          } else {
            teammateId = next;
            print('teammate=$teammateId');
          }
        } else if (line.startsWith('/dm ')) {
          final text = line.substring(4).trim();
          if (text.isEmpty) {
            print('Usage: /dm <text>');
          } else {
            await sendTeamMessage(
              realtime,
              senderId: userId,
              receiverId: teammateId,
              text: text,
            );
            print('sent → $teammateId');
          }
        } else if (line.startsWith('/add ')) {
          final payload = line.substring(5);
          final sep = payload.indexOf('|');
          if (sep == -1) {
            print('Usage: /add <title> | <content>');
          } else {
            final title = payload.substring(0, sep).trim();
            final content = payload.substring(sep + 1).trim();
            if (title.isEmpty || content.isEmpty) {
              print('Usage: /add <title> | <content>');
            } else {
              final result = await addKnowledgeBase(
                ai,
                userId,
                KnowledgeDoc(title: title, content: content),
              );
              print('Handbook page added: ${_json.convert(result)}');
            }
          }
        } else if (line.startsWith('/search ')) {
          final query = line.substring(8).trim();
          if (query.isEmpty) {
            print('Usage: /search <query>');
          } else {
            print(_json.convert(await searchHandbook(ai, userId, query)));
          }
        } else if (line.startsWith('/share ')) {
          final question = line.substring(7).trim();
          if (question.isEmpty) {
            print('Usage: /share <question>');
          } else {
            final result = await askInternal(
              ai,
              question,
              senderId: userId,
              sessionId: sessionId,
              useKnowledgeBase: useKnowledgeBase,
            );
            sessionId = result.sessionId ?? sessionId;
            print('\nassistant> ${result.answer}\n');
            await sendTeamMessage(
              realtime,
              senderId: userId,
              receiverId: teammateId,
              text: 'Q: $question\nA: ${result.answer}',
            );
            print('shared with $teammateId');
          }
        } else {
          final result = await askInternal(
            ai,
            line,
            senderId: userId,
            sessionId: sessionId,
            useKnowledgeBase: useKnowledgeBase,
          );
          sessionId = result.sessionId ?? sessionId;
          print('\nassistant> ${result.answer}\n');
        }
      } catch (err) {
        stderr.writeln('Error: $err');
      }

      stdout.write('you> ');
    }
  } finally {
    disconnectClient(realtime);
    disconnectClient(ai);
  }
}

String _formatInbound(DNotifierMessage message) {
  final sender = message.metadata.sender.isEmpty
      ? 'teammate'
      : message.metadata.sender;

  dynamic body;
  try {
    body = message.payload.toJSON();
  } catch (_) {
    body = null;
  }

  final String text;
  if (body is Map && body['text'] != null) {
    text = body['text'].toString();
  } else if (body is String) {
    text = body;
  } else {
    text = jsonEncode(body);
  }

  return '[$sender] $text';
}

void _printHelp() {
  print('''
Commands:
  /help                        Show this help
  /seed                        Index the sample handbook
  /add <title> | <content>     Add one handbook page
  /list                        List indexed handbook pages
  /search <query>              Show raw retrieval hits
  /dm <text>                   Message your teammate over realtime
  /to <userId>                 Change which teammate you message
  /history                     Realtime chat history with that teammate
  /share <question>            Ask the handbook, then send the answer to the teammate
  /kb on|off                   Toggle handbook grounding
  /reset                       Start a new AI session
  /quit                        Exit

Type any other text to ask the internal knowledge assistant.
''');
}
