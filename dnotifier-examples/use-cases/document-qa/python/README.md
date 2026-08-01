# Document Q&A — Python

## Run

```bash
cd dnotifier-examples/use-cases/document-qa/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

`../sample-docs` is ingested on startup. Then ask a question, or try `/list` / `/get refund-policy` / `/quit`.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `send_ai` with `useKnowledgeBase` |
| `/ingest <path>` | `add_document` for a file or folder |
| `/list` | `list_documents` |
| `/get <recordId>` | `get_document` |
| `/update <recordId> <path>` | `update_document` from a file |
| `/delete <recordId>` | `delete_document` |
| `/search <query>` | `search` — raw retrieval hits |
| `/kb on\|off` | Toggle grounding |
| `/history` | `fetch_ai_history` |
| `/reset` | New session id |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `client.py` | HTTP client setup |
| `documents.py` | File ingest + document lifecycle |
| `prompts.py` | System + grounding prompts |
| `qa.py` | `send_ai` / `search` wrappers |
| `main.py` | CLI |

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
