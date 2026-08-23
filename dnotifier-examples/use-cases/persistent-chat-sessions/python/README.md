# Persistent chat sessions — Python

## Run

```bash
cd dnotifier-examples/use-cases/persistent-chat-sessions/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

Then chat, or try `/session` / `/history` / `/reset` / `/quit`.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `send_ai` with current `session_id` |
| `/session` | Print active session id |
| `/reset` | New session; clears `.session` |
| `/resume <sessionId>` | Switch to an existing session |
| `/history` | `fetch_ai_history` (raw JSON) |
| `/messages` | List message ids extracted from history |
| `/delete <messageId>` | `delete_ai_history_message` |
| `/save on\|off` | Toggle `save_history` |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `client.py` | HTTP client setup |
| `prompts.py` | Multi-turn system prompt |
| `session_chat.py` | `send_ai`, history, delete, `.session` persistence |
| `main.py` | CLI |

## Env

| Var | Default | Purpose |
|-----|---------|---------|
| `DNOTIFIER_APP_ID` | — | Required |
| `DNOTIFIER_SECRET` | — | Required |
| `DNOTIFIER_USER_ID` | `persistent-chat-demo` | Sender id |
| `DNOTIFIER_SESSION_ID` | — | Optional resume on startup |
| `PERSIST_SESSION` | `true` | Write/read `.session` file |
| `SAVE_HISTORY` | `true` | Default for `save_history` |

## Docs

See the [use-case README](../README.md).
