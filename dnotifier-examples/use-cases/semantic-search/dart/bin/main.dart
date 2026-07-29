import 'dart:convert';
import 'dart:io';

import 'package:dnotifier_semantic_search/client.dart';
import 'package:dnotifier_semantic_search/env.dart';
import 'package:dnotifier_semantic_search/search.dart';

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'semantic-search-demo';

  var limit = int.tryParse(env('SEARCH_LIMIT') ?? '') ?? 5;
  var minSimilarity = double.tryParse(env('SEARCH_MIN_SIMILARITY') ?? '') ?? 0.2;
  String? filterbySource;

  final notifier = createSearchClient(
    appId: appId,
    secret: secret,
    userId: userId,
  );
  await notifier.connect();

  if (envFlag('SEED_KB', true)) {
    print('Seeding sample search documents…');
    await seedSearchDocs(notifier, userId);
  }

  _printHelp();
  print('Ready. userId=$userId  limit=$limit  minSimilarity=$minSimilarity');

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
          await seedSearchDocs(notifier, userId);
          continue;
        }
        if (line == '/list') {
          final docs = await listDocs(notifier, userId);
          print(const JsonEncoder.withIndent('  ').convert(docs));
          continue;
        }
        if (line.startsWith('/limit ')) {
          final n = int.tryParse(line.substring(7).trim());
          if (n == null || n <= 0) {
            print('Usage: /limit <positive number>');
            continue;
          }
          limit = n;
          print('limit=$limit');
          continue;
        }
        if (line.startsWith('/min ')) {
          final n = double.tryParse(line.substring(5).trim());
          if (n == null || n < 0 || n > 1) {
            print('Usage: /min <0-1>');
            continue;
          }
          minSimilarity = n;
          print('minSimilarity=$minSimilarity');
          continue;
        }
        if (line.startsWith('/source ')) {
          final arg = line.substring(8).trim();
          filterbySource = (arg.isEmpty || arg == 'off') ? null : arg;
          print('filterbySource=${filterbySource ?? '(none)'}');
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
            KnowledgeDoc(title: title, content: content, type: 'docs'),
          );
          print(
            'Document added: ${const JsonEncoder.withIndent('  ').convert(result)}',
          );
          continue;
        }

        final hits = await semanticSearch(
          notifier,
          userId,
          line,
          limit: limit,
          minSimilarity: minSimilarity,
          filterbySource: filterbySource,
        );
        print(const JsonEncoder.withIndent('  ').convert(hits));
        print('');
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
  /help                              Show this help
  /seed                              Index sample docs
  /add <title> | <content>           Add one document
  /list                              List indexed documents
  /limit <n>                         Set search limit
  /min <0-1>                         Set minSimilarity
  /source <name|off>                 Set filterbySource (or off)
  /quit                              Exit

Type any other text as a semantic search query.
''');
}
