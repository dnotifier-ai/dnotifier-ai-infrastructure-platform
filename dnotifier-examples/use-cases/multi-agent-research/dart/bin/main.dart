import 'dart:convert';
import 'dart:io';

import 'package:dnotifier_multi_agent_research/client.dart';
import 'package:dnotifier_multi_agent_research/env.dart';
import 'package:dnotifier_multi_agent_research/workflow.dart';

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'multi-agent-research-demo';

  final notifier = createResearchClient(
    appId: appId,
    secret: secret,
    userId: userId,
  );
  await notifier.connect();

  if (!notifier.aiEnabled) {
    stderr.writeln(
      'Warning: aiEnabled is false on this app/plan. Workflow AI steps may fail until AI is enabled.',
    );
  }

  _printHelp();
  print('Ready. userId=$userId');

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
        if (line == '/demo') {
          await _runOnce(
            notifier,
            'Should we build a lightweight AI support agent on DNotifier for mid-market SaaS?',
          );
          continue;
        }
        await _runOnce(notifier, line);
      } catch (err) {
        stderr.writeln('Error: $err');
      }
    }
  } finally {
    disconnectClient(notifier);
  }
}

Future<void> _runOnce(dynamic notifier, String question) async {
  print('Running multi-agent research: market → technical → synthesize …');
  final run = await notifier.runWorkflow(
    workflow: multiAgentResearchWorkflow,
    input: question,
  );
  print(
    const JsonEncoder.withIndent('  ').convert({
      'executionId': run.executionId,
      'result': run.result,
    }),
  );
  print('');
}

void _printHelp() {
  print('''
Commands:
  /help     Show this help
  /demo     Run a sample research question
  /quit     Exit

Type any other text as a research question (market + technical agents → brief).
''');
}
