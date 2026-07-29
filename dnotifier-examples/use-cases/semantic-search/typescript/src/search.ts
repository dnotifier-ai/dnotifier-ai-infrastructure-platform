import type { DNotifier } from "@dnotifier-realtime/dnotifier";

export type KnowledgeDoc = {
  title: string;
  content: string;
  type?: string;
  metadata?: Record<string, unknown>;
  recordId?: string;
};

export async function addKnowledgeBase(
  notifier: DNotifier,
  senderId: string,
  doc: KnowledgeDoc,
): Promise<unknown> {
  const content = `# ${doc.title}\n\n${doc.content}`.trim();
  return notifier.addDocument({
    senderId,
    recordId: doc.recordId,
    content,
    type: doc.type ?? "docs",
    metadata: {
      title: doc.title,
      source: "semantic-search",
      ...doc.metadata,
    },
  });
}

export const SAMPLE_SEARCH_DOCS: KnowledgeDoc[] = [
  {
    recordId: "search-vector-overview",
    title: "Vector search overview",
    type: "guide",
    content:
      "Semantic search finds documents by meaning, not exact keywords. Embeddings map text into vectors; similar meaning yields higher similarity scores. Use minSimilarity to filter weak matches.",
  },
  {
    recordId: "search-indexing",
    title: "Indexing documents",
    type: "howto",
    content:
      "Index with addDocument. Provide a stable recordId when you may update the same doc later. Keep documents focused on one topic for better retrieval precision.",
  },
  {
    recordId: "search-filters",
    title: "Search parameters",
    type: "guide",
    content:
      "search accepts query, limit, minSimilarity, and filterbySource. Start with limit 5 and minSimilarity 0.2, then tighten. filterbySource matches document metadata.source when set.",
  },
  {
    recordId: "search-vs-rag",
    title: "Search vs RAG chat",
    type: "faq",
    content:
      "Semantic search returns ranked chunks. RAG chat (sendAI with useKnowledgeBase) answers in natural language using retrieved context. Use search when you need raw hits; use RAG when you need an answer.",
  },
];

export async function seedSearchDocs(
  notifier: DNotifier,
  senderId: string,
): Promise<void> {
  for (const doc of SAMPLE_SEARCH_DOCS) {
    const result = await addKnowledgeBase(notifier, senderId, doc);
    console.log(`Indexed: ${doc.title}`, JSON.stringify(result));
  }
}

export async function semanticSearch(
  notifier: DNotifier,
  senderId: string,
  query: string,
  options: { limit?: number; minSimilarity?: number; filterbySource?: string } = {},
): Promise<unknown> {
  return notifier.search({
    senderId,
    query,
    limit: options.limit ?? 5,
    minSimilarity: options.minSimilarity ?? 0.2,
    filterbySource: options.filterbySource,
  });
}

export async function listDocs(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.listDocuments({ senderId, limit: 50 });
}
