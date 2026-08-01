# Internal knowledge assistant — TypeScript (Node)

## Run

```bash
cd dnotifier-examples/use-cases/internal-knowledge-assistant/typescript
cp .env.example .env
npm install
npm start
```

Then ask a handbook question, or try `/dm hello` / `/history` / `/quit`.

To watch messages flow both ways, open a second terminal with the ids swapped:

```bash
DNOTIFIER_USER_ID=jordan TEAMMATE_ID=alex SEED_KB=false npm start
```

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `sendAI` with `useKnowledgeBase` |
| `/dm <text>` | `send` over the ws client |
| `/to <userId>` | Change teammate |
| `/history` | `fetchChatHistory` |
| `/share <question>` | Ask, then `send` the answer to the teammate |
| `/seed` | Index the sample handbook |
| `/add Title \| content` | `addDocument` |
| `/list` | `listDocuments` |
| `/search <query>` | `search` — raw retrieval hits |
| `/kb on\|off` | Toggle grounding |
| `/reset` | New session id |
| `/quit` | Exit |

## Files

| File | Purpose |
|------|---------|
| `src/clients.ts` | ws client (with `WebSocketImpl`) + http client |
| `src/knowledge-base.ts` | Handbook pages + `addDocument` wrapper |
| `src/prompts.ts` | System + grounding prompts |
| `src/assistant.ts` | `sendAI`, `send`, `fetchChatHistory` wrappers |
| `src/index.ts` | CLI |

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
