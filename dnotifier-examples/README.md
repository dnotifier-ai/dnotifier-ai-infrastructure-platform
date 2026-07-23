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

## Run examples

Create an app at [app.dnotifier.com](https://app.dnotifier.com). In each project, copy `.env.example` → `.env` and set `DNOTIFIER_APP_ID` / `DNOTIFIER_SECRET`.

### Customer support agent

```bash
# TypeScript
cd use-cases/customer-support-agent/typescript && cp .env.example .env && npm install && npm start

# Python
cd use-cases/customer-support-agent/python && cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python main.py

# Dart
cd use-cases/customer-support-agent/dart && cp .env.example .env && dart pub get && dart run bin/main.dart
```

### Knowledge base chat

```bash
# TypeScript
cd use-cases/knowledge-base-chat/typescript && cp .env.example .env && npm install && npm start

# Python
cd use-cases/knowledge-base-chat/python && cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python main.py

# Dart
cd use-cases/knowledge-base-chat/dart && cp .env.example .env && dart pub get && dart run bin/main.dart
```

After start you should see a `you>` prompt. Try a question, then `/quit`.

Docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs).

## How to implement from a use case

1. Open the use-case `README.md` for goals, prompts, and API mapping.
2. Pick a language folder and follow its **Run** section.
3. Copy the pattern (`client` → knowledge base → `sendAI` with prompts) into your app.
