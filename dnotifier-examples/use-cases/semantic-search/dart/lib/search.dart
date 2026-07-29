import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

class KnowledgeDoc {
  KnowledgeDoc({
    required this.title,
    required this.content,
    this.type = 'docs',
    this.metadata = const {},
    this.recordId,
  });

  final String title;
  final String content;
  final String type;
  final Map<String, dynamic> metadata;
  final String? recordId;
}

Future<dynamic> addKnowledgeBase(
  DNotifier notifier,
  String senderId,
  KnowledgeDoc doc,
) async {
  final recordId = (doc.recordId ?? '').trim().isNotEmpty
      ? doc.recordId!.trim()
      : DateTime.now().microsecondsSinceEpoch.toString();
  final content = '# ${doc.title}\n\n${doc.content}'.trim();

  return notifier.addDocument(
    senderId: senderId,
    recordId: recordId,
    content: content,
    type: doc.type,
    metadata: {
      'title': doc.title,
      'source': 'semantic-search',
      ...doc.metadata,
    },
  );
}

final sampleSearchDocs = <KnowledgeDoc>[
  KnowledgeDoc(
    recordId: 'search-vector-overview',
    title: 'Vector search overview',
    type: 'guide',
    content:
        'Semantic search finds documents by meaning, not exact keywords. Embeddings map text into vectors; similar meaning yields higher similarity scores. Use minSimilarity to filter weak matches.',
  ),
  KnowledgeDoc(
    recordId: 'search-indexing',
    title: 'Indexing documents',
    type: 'howto',
    content:
        'Index with addDocument. Provide a stable recordId when you may update the same doc later. Keep documents focused on one topic for better retrieval precision.',
  ),
  KnowledgeDoc(
    recordId: 'search-filters',
    title: 'Search parameters',
    type: 'guide',
    content:
        'search accepts query, limit, minSimilarity, and filterbySource. Start with limit 5 and minSimilarity 0.2, then tighten. filterbySource matches document metadata.source when set.',
  ),
  KnowledgeDoc(
    recordId: 'search-vs-rag',
    title: 'Search vs RAG chat',
    type: 'faq',
    content:
        'Semantic search returns ranked chunks. RAG chat (sendAI with useKnowledgeBase) answers in natural language using retrieved context. Use search when you need raw hits; use RAG when you need an answer.',
  ),
];

Future<void> seedSearchDocs(DNotifier notifier, String senderId) async {
  for (final doc in sampleSearchDocs) {
    final result = await addKnowledgeBase(notifier, senderId, doc);
    print('Indexed: ${doc.title} ${jsonEncode(result)}');
  }
}

Future<dynamic> semanticSearch(
  DNotifier notifier,
  String senderId,
  String query, {
  int limit = 5,
  double minSimilarity = 0.2,
  String? filterbySource,
}) {
  return notifier.search(
    senderId: senderId,
    query: query,
    limit: limit,
    minSimilarity: minSimilarity,
    filterbySource: filterbySource,
  );
}

Future<dynamic> listDocs(DNotifier notifier, String senderId) {
  return notifier.listDocuments(senderId: senderId, limit: 50);
}
