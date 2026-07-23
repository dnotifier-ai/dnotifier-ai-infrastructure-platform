# Knowledge base chat — Python

Runnable CLI for RAG chat and semantic search with DNotifier.

## Prerequisites

- Python 3.9+
- DNotifier app with AI enabled — [app.dnotifier.com](https://app.dnotifier.com)
- `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET`

## Run

```bash
cd dnotifier-examples/use-cases/knowledge-base-chat/python
cp .env.example .env
# edit .env — set DNOTIFIER_APP_ID and DNOTIFIER_SECRET

python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

Expected startup:

```text
Connected to DNotifier (knowledge-base chat ready)
Seeding sample knowledge base…
Indexed: Getting started with Acme Docs …
…
Ready. user_id=kb-chat-demo  use_knowledge_base=True  session_id=(new)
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
| *(any text)* | Ask with RAG (`send_ai` + `useKnowledgeBase`) |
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
prompts.py           KB_SYSTEM_PROMPT + KB_KNOWLEDGE_PROMPT
knowledge_base.py    add_knowledge_base + seed_knowledge_base
kb_chat.py           ask_knowledge_base / semantic_search / list
client.py            DNotifier client factory
main.py              CLI entry
```

## Docs

See the [use-case README](../README.md) and [DNotifier product docs](https://dnotifier.gitbook.io/product-docs).
