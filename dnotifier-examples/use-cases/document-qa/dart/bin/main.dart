import 'dart:convert';
import 'dart:io';

import 'package:dnotifier_document_qa/client.dart';
import 'package:dnotifier_document_qa/documents.dart';
import 'package:dnotifier_document_qa/env.dart';
import 'package:dnotifier_document_qa/qa.dart';

const _json = JsonEncoder.withIndent('  ');

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'document-qa-demo';
  final docsDir = env('DOCS_DIR') ?? '../sample-docs';

  var useKnowledgeBase = envFlag('USE_KNOWLEDGE_BASE', true);
  String? sessionId;

  final notifier = createDocQaClient(
    appId: appId,
    secret: secret,
    userId: userId,
  );
  await notifier.connect();

  if (envFlag('INGEST_ON_START', true)) {
    print('Ingesting documents from $docsDir…');
    await ingestPath(notifier, userId, docsDir);
  }

  _printHelp();
  print('Ready. userId=$userId  knowledgeBase=$useKnowledgeBase');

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
        if (line == '/list') {
          print(_json.convert(await listDocs(notifier, userId)));
          continue;
        }
        if (line == '/history') {
          print(_json.convert(await fetchQaHistory(notifier, userId)));
          continue;
        }
        if (line == '/reset') {
          sessionId = null;
          print('Started a new session.');
          continue;
        }
        if (line.startsWith('/kb ')) {
          final arg = line.substring(4).trim();
          if (arg != 'on' && arg != 'off') {
            print('Usage: /kb on|off');
            continue;
          }
          useKnowledgeBase = arg == 'on';
          print('knowledgeBase=$useKnowledgeBase');
          continue;
        }
        if (line.startsWith('/ingest ')) {
          final target = line.substring(8).trim();
          if (target.isEmpty) {
            print('Usage: /ingest <path>');
            continue;
          }
          await ingestPath(notifier, userId, target);
          continue;
        }
        if (line.startsWith('/get ')) {
          final recordId = line.substring(5).trim();
          if (recordId.isEmpty) {
            print('Usage: /get <recordId>');
            continue;
          }
          print(_json.convert(await getDoc(notifier, userId, recordId)));
          continue;
        }
        if (line.startsWith('/update ')) {
          final parts = line.substring(8).trim().split(RegExp(r'\s+'));
          if (parts.length < 2) {
            print('Usage: /update <recordId> <path>');
            continue;
          }
          final result = await updateDocFromFile(
            notifier,
            userId,
            parts.first,
            parts.sublist(1).join(' '),
          );
          print('Document updated: ${_json.convert(result)}');
          continue;
        }
        if (line.startsWith('/delete ')) {
          final recordId = line.substring(8).trim();
          if (recordId.isEmpty) {
            print('Usage: /delete <recordId>');
            continue;
          }
          final result = await deleteDoc(notifier, userId, recordId);
          print('Document deleted: ${_json.convert(result)}');
          continue;
        }
        if (line.startsWith('/search ')) {
          final query = line.substring(8).trim();
          if (query.isEmpty) {
            print('Usage: /search <query>');
            continue;
          }
          print(_json.convert(await searchDocuments(notifier, userId, query)));
          continue;
        }

        final result = await askDocuments(
          notifier,
          line,
          senderId: userId,
          sessionId: sessionId,
          useKnowledgeBase: useKnowledgeBase,
        );
        sessionId = result.sessionId ?? sessionId;
        print('\nassistant> ${result.answer}\n');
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
  /help                        Show this help
  /ingest <path>               Index a file or folder (.md / .txt)
  /list                        List indexed documents
  /get <recordId>              Fetch one document
  /update <recordId> <path>    Re-index a recordId from a file
  /delete <recordId>           Remove a document
  /search <query>              Show raw retrieval hits
  /kb on|off                   Toggle document grounding
  /history                     Show AI conversation history
  /reset                       Start a new session
  /quit                        Exit

Type any other text to ask a question about the indexed documents.
''');
}
