# DNotifier examples

Runnable examples for [DNotifier](https://www.dnotifier.com), the AI agent platform: agents, multi-agent workflows, the knowledge base (RAG) and realtime messaging.

[Website](https://www.dnotifier.com) · [Features](https://www.dnotifier.com/features/) · [Pricing](https://www.dnotifier.com/pricing/) · [Docs](https://dnotifier.gitbook.io/product-docs) · [Blog](https://www.dnotifier.com/blog/) · [YouTube](https://www.youtube.com/@dnotifier)

## Languages

Each use case ships the same three implementations:

| Folder | Runtime | SDK |
|--------|---------|-----|
| `typescript/` | Node.js 18+ | `@dnotifier-realtime/dnotifier` ^1.1.42 |
| `python/` | Python 3.9+ | `dnotifier` >=1.0.18 |
| `dart/` | Dart 3 | `dnotifier` ^1.1.27 |

## Available examples

| Use case | Path |
|----------|------|
| Multi-agent research | [use-cases/multi-agent-research](./use-cases/multi-agent-research) |
| AI workflow automation | [use-cases/ai-workflow-automation](./use-cases/ai-workflow-automation) |
| Customer support agent | [use-cases/customer-support-agent](./use-cases/customer-support-agent) |
| Knowledge base chat | [use-cases/knowledge-base-chat](./use-cases/knowledge-base-chat) |
| Document Q&A | [use-cases/document-qa](./use-cases/document-qa) |
| Semantic search | [use-cases/semantic-search](./use-cases/semantic-search) |
| Internal knowledge assistant | [use-cases/internal-knowledge-assistant](./use-cases/internal-knowledge-assistant) |
| Meeting summarizer | [use-cases/meeting-summarizer](./use-cases/meeting-summarizer) |
| Persistent chat sessions | [use-cases/persistent-chat-sessions](./use-cases/persistent-chat-sessions) |

Open a use case README for what it does and which SDK calls it uses, then open `typescript/`, `python/` or `dart/` for the run steps.

## Getting started

1. Create a project at [app.dnotifier.com](https://app.dnotifier.com) and copy its App ID and Secret.
2. Pick a use case and a language folder.
3. Copy `.env.example` to `.env` and set `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET`.
4. Follow that folder's README to install and run.

AI calls use `sendAI` with `input` (a string, or `{ messages, useKnowledgeBase }`). The older `message` field still works but is deprecated.

Keep the app secret on your server. Never put it in browser or mobile code.

Docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs)
