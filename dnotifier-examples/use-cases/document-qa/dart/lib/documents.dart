import 'dart:io';

import 'package:dnotifier/dnotifier.dart';
import 'package:path/path.dart' as p;

const supportedExtensions = {'.md', '.txt', '.markdown'};
const source = 'document-qa';

class IngestedDoc {
  IngestedDoc({
    required this.recordId,
    required this.title,
    required this.file,
    required this.words,
    required this.result,
  });

  final String recordId;
  final String title;
  final String file;
  final int words;
  final dynamic result;
}

/// Stable recordId derived from the file name, so re-ingesting updates in place.
String recordIdForFile(String filePath) {
  final stem = p.basenameWithoutExtension(filePath).toLowerCase();
  return stem.replaceAll(RegExp(r'[^a-z0-9]+'), '-').replaceAll(
        RegExp(r'^-|-$'),
        '',
      );
}

/// First markdown heading, falling back to a humanised file name.
String _titleFor(String filePath, String body) {
  for (final line in body.split('\n')) {
    if (line.startsWith('# ')) return line.substring(2).trim();
  }
  final stem = p.basenameWithoutExtension(filePath).replaceAll(
        RegExp(r'[-_]+'),
        ' ',
      );
  if (stem.isEmpty) return stem;
  return stem[0].toUpperCase() + stem.substring(1);
}

Future<IngestedDoc> ingestFile(
  DNotifier notifier,
  String senderId,
  String filePath,
) async {
  final absolute = p.normalize(p.absolute(filePath));
  final body = (await File(absolute).readAsString()).trim();
  if (body.isEmpty) {
    throw StateError('File is empty: $filePath');
  }

  final title = _titleFor(absolute, body);
  final recordId = recordIdForFile(absolute);
  final content = body.startsWith('# ') ? body : '# $title\n\n$body';

  final result = await notifier.addDocument(
    senderId: senderId,
    recordId: recordId,
    content: content,
    type: 'file',
    metadata: {
      'title': title,
      'source': source,
      'file': p.basename(absolute),
      'ingestedAt': DateTime.now().toUtc().toIso8601String(),
    },
  );

  return IngestedDoc(
    recordId: recordId,
    title: title,
    file: p.basename(absolute),
    words: content.split(RegExp(r'\s+')).length,
    result: result,
  );
}

/// Ingest every supported file in a folder (non-recursive).
Future<List<IngestedDoc>> ingestDirectory(
  DNotifier notifier,
  String senderId,
  String dirPath,
) async {
  final files = Directory(dirPath)
      .listSync()
      .whereType<File>()
      .where((f) => supportedExtensions.contains(p.extension(f.path).toLowerCase()))
      .map((f) => f.path)
      .toList()
    ..sort();

  if (files.isEmpty) {
    throw StateError('No .md or .txt files found in $dirPath');
  }

  final ingested = <IngestedDoc>[];
  for (final file in files) {
    final doc = await ingestFile(notifier, senderId, file);
    print('Indexed ${doc.file} → recordId=${doc.recordId} (${doc.words} words)');
    ingested.add(doc);
  }
  return ingested;
}

/// Ingest a file or a whole folder, whichever the path points at.
Future<List<IngestedDoc>> ingestPath(
  DNotifier notifier,
  String senderId,
  String target,
) async {
  if (Directory(target).existsSync()) {
    return ingestDirectory(notifier, senderId, target);
  }
  final doc = await ingestFile(notifier, senderId, target);
  print('Indexed ${doc.file} → recordId=${doc.recordId} (${doc.words} words)');
  return [doc];
}

Future<dynamic> listDocs(DNotifier notifier, String senderId) {
  return notifier.listDocuments(senderId: senderId, limit: 50);
}

Future<dynamic> getDoc(DNotifier notifier, String senderId, String recordId) {
  return notifier.getDocument(senderId: senderId, recordId: recordId);
}

/// Re-index an existing recordId with fresh content from disk.
Future<dynamic> updateDocFromFile(
  DNotifier notifier,
  String senderId,
  String recordId,
  String filePath,
) async {
  final absolute = p.normalize(p.absolute(filePath));
  final body = (await File(absolute).readAsString()).trim();
  final title = _titleFor(absolute, body);

  return notifier.updateDocument(
    senderId: senderId,
    recordId: recordId,
    content: body.startsWith('# ') ? body : '# $title\n\n$body',
    type: 'file',
    metadata: {
      'title': title,
      'source': source,
      'file': p.basename(absolute),
      'updatedAt': DateTime.now().toUtc().toIso8601String(),
    },
  );
}

Future<dynamic> deleteDoc(
  DNotifier notifier,
  String senderId,
  String recordId,
) {
  return notifier.deleteDocument(senderId: senderId, recordId: recordId);
}
