# Knowledge base chat — TypeScript (Node)

Runnable CLI for RAG chat and semantic search with DNotifier.

## Prerequisites

- Node.js 18+
- DNotifier app with AI enabled — [app.dnotifier.com](https://app.dnotifier.com)
- `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET`

## Run

```bash
cd dnotifier-examples/use-cases/knowledge-base-chat/typescript
cp .env.example .env
# edit .env — set DNOTIFIER_APP_ID and DNOTIFIER_SECRET

npm install
npm start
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
src/
  prompts.ts          KB_SYSTEM_PROMPT + KB_KNOWLEDGE_PROMPT
  knowledge-base.ts   addKnowledgeBase + seedKnowledgeBase
  kb-chat.ts          askKnowledgeBase / semanticSearch / list
  client.ts           DNotifier client factory
  index.ts            CLI entry
```

## Docs

See the [use-case README](../README.md) and [DNotifier product docs](https://dnotifier.gitbook.io/product-docs).
