# Persistent chat sessions — TypeScript (Node)

## Run

```bash
cd dnotifier-examples/use-cases/persistent-chat-sessions/typescript
cp .env.example .env
npm install
npm start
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
| `src/client.ts` | HTTP client setup |
| `src/prompts.ts` | Multi-turn system prompt |
| `src/session-chat.ts` | `sendAI`, history, delete, `.session` persistence |
| `src/index.ts` | CLI |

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
