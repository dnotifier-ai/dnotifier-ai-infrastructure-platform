# Customer support agent — TypeScript (Node)

Runnable CLI that connects to DNotifier, seeds a support knowledge base, and chats with a production-style support agent.

## Prerequisites

- Node.js 18+
- DNotifier app with AI enabled — [app.dnotifier.com](https://app.dnotifier.com)
- `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET`

## Run

```bash
cd dnotifier-examples/use-cases/customer-support-agent/typescript
cp .env.example .env
# edit .env — set DNOTIFIER_APP_ID and DNOTIFIER_SECRET

npm install
npm start
```

Expected startup:

```text
Connected to DNotifier (AI support agent ready)
Seeding sample customer-support knowledge base…
Indexed: Password reset …
…
Ready. userId=support-agent-demo  useKnowledgeBase=true  sessionId=(new)
you>
```

Example session:

```text
you> How do I reset my password?
agent> …

you> /add VIP shipping | VIP orders ship in 1 business day.
Document added: …

you> How fast is VIP shipping?
agent> …

you> /quit
```

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | Ask the support agent (`sendAI`) |
| `/seed` | Re-index sample support docs |
| `/add Title \| content…` | Add one knowledge-base document |
| `/kb on` / `/kb off` | Toggle `useKnowledgeBase` |
| `/history` | Fetch AI history for this user |
| `/help` | Show commands |
| `/quit` | Disconnect and exit |

## What runs on startup

1. Connects over **HTTP** with `logs: true`
2. If `SEED_KB=true`, indexes sample FAQs via **`addKnowledgeBase`**
3. Opens an interactive prompt

## Try asking

- How do I reset my password?
- What is your return window?
- How long does standard shipping take?
- When can I talk to a human?

## Project layout

```text
src/
  prompts.ts          SUPPORT_SYSTEM_PROMPT + SUPPORT_KNOWLEDGE_PROMPT
  knowledge-base.ts   addKnowledgeBase + seedSupportKnowledgeBase
  support-agent.ts    askSupport / fetchSupportHistory
  client.ts           DNotifier client factory
  index.ts            CLI entry
```

## Key code

```ts
await addKnowledgeBase(notifier, senderId, {
  title: "Refunds and returns",
  content: "Return window: 30 days…",
  type: "policy",
});

const { answer } = await askSupport(notifier, question, {
  senderId,
  sessionId,
  useKnowledgeBase: true,
});
```

## Docs

See the [use-case README](../README.md) and [DNotifier product docs](https://dnotifier.gitbook.io/product-docs).
