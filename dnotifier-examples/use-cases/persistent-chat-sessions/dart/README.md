# Persistent chat sessions — Dart

## Run

```bash
cd dnotifier-examples/use-cases/persistent-chat-sessions/dart
cp .env.example .env
dart pub get
dart run bin/main.dart
```

Then chat, or try `/session` / `/history` / `/reset` / `/quit`.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `sendAI` with current `sessionId` |
| `/session` | Print active session id |
| `/reset` | New session; clears `.session` |
| `/resume <sessionId>` | Switch to an existing session |
| `/history` | `fetchAIHistory` (raw JSON) |
| `/messages` | List message ids extracted from history |
| `/delete <messageId>` | `deleteAIHistoryMessage` |
| `/save on\|off` | Toggle `saveHistory` |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `lib/client.dart` | HTTP client setup |
| `lib/prompts.dart` | Multi-turn system prompt |
| `lib/session_chat.dart` | `sendAI`, history, delete, `.session` persistence |
| `lib/env.dart` | Minimal `.env` loader |
| `bin/main.dart` | CLI |

## Env

| Var | Default | Purpose |
|-----|---------|---------|
| `DNOTIFIER_APP_ID` | — | Required |
| `DNOTIFIER_SECRET` | — | Required |
| `DNOTIFIER_USER_ID` | `persistent-chat-demo` | Sender id |
| `DNOTIFIER_SESSION_ID` | — | Optional resume on startup |
| `PERSIST_SESSION` | `true` | Write/read `.session` file |
| `SAVE_HISTORY` | `true` | Default for `saveHistory` |

## Docs

See the [use-case README](../README.md).
