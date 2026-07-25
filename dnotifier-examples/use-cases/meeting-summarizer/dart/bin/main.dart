import 'dart:io';

import 'package:dnotifier_meeting_summarizer/client.dart';
import 'package:dnotifier_meeting_summarizer/env.dart';
import 'package:dnotifier_meeting_summarizer/prompts.dart';
import 'package:dnotifier_meeting_summarizer/summarizer.dart';

Future<void> main() async {
  loadEnvFile();

  final appId = requireEnv('DNOTIFIER_APP_ID');
  final secret = requireEnv('DNOTIFIER_SECRET');
  final userId = env('DNOTIFIER_USER_ID') ?? 'meeting-summarizer-demo';
  var sessionId = env('DNOTIFIER_SESSION_ID');
  var buffer = '';

  final notifier = createSummarizerClient(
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

  _printHelp();
  print('Ready. userId=$userId  Tip: /sample then /summarize');

  try {
    while (true) {
      stdout.write('you> ');
      final line = stdin.readLineSync();
      if (line == null) break;
      final trimmed = line.trim();

      try {
        if (trimmed == '/quit' || trimmed == '/exit') break;
        if (trimmed == '/help') {
          _printHelp();
          continue;
        }
        if (trimmed == '/sample') {
          buffer = sampleTranscript;
          print('Sample transcript loaded. Run /summarize (or /show).');
          continue;
        }
        if (trimmed == '/show') {
          print(buffer.isEmpty ? '(buffer empty)' : buffer);
          continue;
        }
        if (trimmed == '/clear') {
          buffer = '';
          print('Buffer cleared.');
          continue;
        }
        if (trimmed == '/summarize') {
          if (buffer.trim().isEmpty) {
            print('Buffer is empty. Use /sample or paste notes first.');
            continue;
          }
          final result = await summarizeMeeting(
            notifier,
            buffer,
            senderId: userId,
            sessionId: sessionId,
          );
          if (result.sessionId != null) sessionId = result.sessionId;
          print('\n${result.summary}\n');
          continue;
        }

        buffer = buffer.isEmpty ? line : '$buffer\n$line';
        if (trimmed.isNotEmpty) {
          print('Buffered (${buffer.length} chars). /summarize when ready.');
        }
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
  /help              Show this help
  /sample            Load the sample meeting transcript into the buffer
  /show              Show the current transcript buffer
  /clear             Clear the transcript buffer
  /summarize         Summarize the current buffer with DNotifier AI
  /quit              Exit

Or paste transcript lines, then /summarize.
''');
}
