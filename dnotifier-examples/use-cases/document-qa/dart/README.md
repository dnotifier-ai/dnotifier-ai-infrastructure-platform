# Document Q&A — Dart

## Run

```bash
cd dnotifier-examples/use-cases/document-qa/dart
cp .env.example .env
dart pub get
dart run bin/main.dart
```

`../sample-docs` is ingested on startup. Then ask a question, or try `/list` / `/get refund-policy` / `/quit`.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `sendAI` with `useKnowledgeBase` |
| `/ingest <path>` | `addDocument` for a file or folder |
| `/list` | `listDocuments` |
| `/get <recordId>` | `getDocument` |
| `/update <recordId> <path>` | `updateDocument` from a file |
| `/delete <recordId>` | `deleteDocument` |
| `/search <query>` | `search` — raw retrieval hits |
| `/kb on\|off` | Toggle grounding |
| `/history` | `fetchAIHistory` |
| `/reset` | New session id |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `lib/client.dart` | HTTP client setup |
| `lib/documents.dart` | File ingest + document lifecycle |
| `lib/prompts.dart` | System + grounding prompts |
| `lib/qa.dart` | `sendAI` / `search` wrappers |
| `lib/env.dart` | Minimal `.env` loader |
| `bin/main.dart` | CLI |

## Env

| Var | Default | Purpose |
|-----|---------|---------|
| `DNOTIFIER_APP_ID` | — | Required |
| `DNOTIFIER_SECRET` | — | Required |
| `DNOTIFIER_USER_ID` | `document-qa-demo` | Owns the indexed documents |
| `DOCS_DIR` | `../sample-docs` | Folder ingested on startup |
| `INGEST_ON_START` | `true` | Skip startup ingest when `false` |
| `USE_KNOWLEDGE_BASE` | `true` | Ground answers in the documents |

## Docs

See the [use-case README](../README.md).
