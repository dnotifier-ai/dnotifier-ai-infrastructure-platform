# Knowledge base chat — Dart

Runnable CLI for RAG chat and semantic search with DNotifier.

## Prerequisites

- Dart SDK 3.0+
- DNotifier app with AI enabled — [app.dnotifier.com](https://app.dnotifier.com)
- `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET`

## Run

```bash
cd dnotifier-examples/use-cases/knowledge-base-chat/dart
cp .env.example .env
# edit .env — set DNOTIFIER_APP_ID and DNOTIFIER_SECRET

dart pub get
dart run bin/main.dart
```

Expected startup:

```text
Connected to DNotifier (knowledge-base chat ready)
Seeding sample knowledge base…
Indexed: Getting started with Acme Docs …
…
Ready. userId=kb-chat-demo  useKnowledgeBase=true  sessionId=(new)
you>
```

Example session:

```text
you> How do I authenticate API requests?
agent> …

you> /search rate limit
{ … }

you> /add Caching | Responses are cached for 60 seconds by default.
Document added: …

you> How long are responses cached?
agent> …

you> /quit
```

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | Ask with RAG (`sendAI` + `useKnowledgeBase`) |
| `/seed` | Re-index sample docs |
| `/add Title \| content…` | Add one document |
| `/search <query>` | Semantic search |
| `/list` | List indexed documents |
| `/kb on` / `/kb off` | Toggle RAG |
| `/history` | Fetch AI history |
| `/help` | Show commands |
| `/quit` | Exit |

## Project layout

```text
lib/
  prompts.dart          kbSystemPrompt + kbKnowledgePrompt
  knowledge_base.dart   addKnowledgeBase + seedKnowledgeBase
  kb_chat.dart          askKnowledgeBase / semanticSearch / list
  client.dart           DNotifier client factory
  env.dart              .env loader
bin/
  main.dart             CLI entry
```

## Docs

See the [use-case README](../README.md) and [DNotifier product docs](https://dnotifier.gitbook.io/product-docs).
