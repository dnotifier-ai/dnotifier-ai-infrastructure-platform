# DNotifier Examples

Runnable examples for integrating [DNotifier](https://dnotifier.com) — AI agents, knowledge base (RAG), workflows, and realtime.

## Languages

Each use case ships the same three implementations:

| Folder | Runtime | SDK |
|--------|---------|-----|
| `typescript/` | Node.js | `@dnotifier-realtime/dnotifier` |
| `python/` | Python 3.9+ | `dnotifier` |
| `dart/` | Dart | `dnotifier` |

## Available examples

| Use case | Path |
|----------|------|
| Customer support agent | [use-cases/customer-support-agent](./use-cases/customer-support-agent) |
| Knowledge base chat | [use-cases/knowledge-base-chat](./use-cases/knowledge-base-chat) |
| Meeting summarizer | [use-cases/meeting-summarizer](./use-cases/meeting-summarizer) |
| AI workflow automation | [use-cases/ai-workflow-automation](./use-cases/ai-workflow-automation) |
| Multi-agent research | [use-cases/multi-agent-research](./use-cases/multi-agent-research) |
| Semantic search | [use-cases/semantic-search](./use-cases/semantic-search) |
| Document Q&A | [use-cases/document-qa](./use-cases/document-qa) |
| Internal knowledge assistant | [use-cases/internal-knowledge-assistant](./use-cases/internal-knowledge-assistant) |
| Persistent chat sessions | [use-cases/persistent-chat-sessions](./use-cases/persistent-chat-sessions) |

Open a use-case README for goals and API mapping, then open `typescript/`, `python/`, or `dart/` for language-specific **Run** steps.

## Getting started

1. Create an app at [app.dnotifier.com](https://app.dnotifier.com).
2. Pick a use case and language folder.
3. Copy `.env.example` → `.env` and set `DNOTIFIER_APP_ID` / `DNOTIFIER_SECRET`.
4. Follow that folder’s README to install and run.

Docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs).
