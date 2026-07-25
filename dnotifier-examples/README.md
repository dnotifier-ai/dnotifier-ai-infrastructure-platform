# DNotifier Examples

Runnable examples for integrating [DNotifier](https://dnotifier.com) — AI agents, knowledge base (RAG), workflows, and realtime.

## Languages in scope

| Folder | Runtime | SDK |
|--------|---------|-----|
| `typescript/` | Node.js | `@dnotifier-realtime/dnotifier` |
| `python/` | Python 3.9+ | `dnotifier` |
| `dart/` | Dart | `dnotifier` |

## Available examples

| Use case | Languages | Path |
|----------|-----------|------|
| Customer support agent | TypeScript, Python, Dart | [use-cases/customer-support-agent](./use-cases/customer-support-agent) |
| Knowledge base chat | TypeScript, Python, Dart | [use-cases/knowledge-base-chat](./use-cases/knowledge-base-chat) |
| Meeting summarizer | TypeScript, Python, Dart | [use-cases/meeting-summarizer](./use-cases/meeting-summarizer) |
| AI workflow automation | TypeScript, Python, Dart | [use-cases/ai-workflow-automation](./use-cases/ai-workflow-automation) |

## Run examples

Create an app at [app.dnotifier.com](https://app.dnotifier.com). In each project, copy `.env.example` → `.env` and set `DNOTIFIER_APP_ID` / `DNOTIFIER_SECRET`.

### Customer support agent

```bash
cd use-cases/customer-support-agent/typescript && cp .env.example .env && npm install && npm start
# python: …/python && python main.py
# dart: …/dart && dart run bin/main.dart
```

### Knowledge base chat

```bash
cd use-cases/knowledge-base-chat/typescript && cp .env.example .env && npm install && npm start
```

### Meeting summarizer

```bash
cd use-cases/meeting-summarizer/typescript && cp .env.example .env && npm install && npm start
# then: /sample → /summarize
```

### AI workflow automation

```bash
cd use-cases/ai-workflow-automation/typescript && cp .env.example .env && npm install && npm start
# then: /demo
```

Full Python/Dart run blocks live in each use-case README.

Docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs).

## How to implement from a use case

1. Open the use-case `README.md` for goals, prompts, and API mapping.
2. Pick a language folder and follow its **Run** section.
3. Copy the pattern into your app.
