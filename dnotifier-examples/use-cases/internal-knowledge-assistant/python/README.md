# Internal knowledge assistant — Python

## Run

```bash
cd dnotifier-examples/use-cases/internal-knowledge-assistant/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

Then ask a handbook question, or try `/dm hello` / `/history` / `/quit`.

To watch messages flow both ways, open a second terminal with the ids swapped:

```bash
DNOTIFIER_USER_ID=jordan TEAMMATE_ID=alex SEED_KB=false python main.py
```

The prompt is read with `asyncio.to_thread`, so inbound messages print while you type.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `send_ai` with `useKnowledgeBase` |
| `/dm <text>` | `send` over the ws client |
| `/to <userId>` | Change teammate |
| `/history` | `fetch_chat_history` |
| `/share <question>` | Ask, then `send` the answer to the teammate |
| `/seed` | Index the sample handbook |
| `/add Title \| content` | `add_document` |
| `/list` | `list_documents` |
| `/search <query>` | `search` — raw retrieval hits |
| `/kb on\|off` | Toggle grounding |
| `/reset` | New session id |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `clients.py` | ws client + http client |
| `knowledge_base.py` | Handbook pages + `add_document` wrapper |
| `prompts.py` | System + grounding prompts |
| `assistant.py` | `send_ai`, `send`, `fetch_chat_history` wrappers |
| `main.py` | CLI |

## Env

| Var | Default | Purpose |
|-----|---------|---------|
| `DNOTIFIER_APP_ID` | — | Required |
| `DNOTIFIER_SECRET` | — | Required |
| `DNOTIFIER_USER_ID` | `alex` | Who you are on the realtime channel |
| `TEAMMATE_ID` | `jordan` | Who `/dm` messages |
| `SEED_KB` | `true` | Index the sample handbook on startup |
| `USE_KNOWLEDGE_BASE` | `true` | Ground answers in the handbook |

## Docs

See the [use-case README](../README.md).
