# dnotifier-ai-infrastructure-platform

Unified AI Infrastructure Platform combining agent orchestration, real-time messaging, multi-model AI routing, and semantic memory into a single production-grade runtime. Learn more at [dnotifier.com](https://dnotifier.com).

## Examples

Runnable integration examples live in [`dnotifier-examples/`](./dnotifier-examples).

| Use case | Path |
|----------|------|
| Customer support agent | [dnotifier-examples/use-cases/customer-support-agent](./dnotifier-examples/use-cases/customer-support-agent) |
| Knowledge base chat | [dnotifier-examples/use-cases/knowledge-base-chat](./dnotifier-examples/use-cases/knowledge-base-chat) |

### Run — customer support agent

```bash
# TypeScript
cd dnotifier-examples/use-cases/customer-support-agent/typescript
cp .env.example .env && npm install && npm start

# Python
cd dnotifier-examples/use-cases/customer-support-agent/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python main.py

# Dart
cd dnotifier-examples/use-cases/customer-support-agent/dart
cp .env.example .env && dart pub get && dart run bin/main.dart
```

### Run — knowledge base chat

```bash
# TypeScript
cd dnotifier-examples/use-cases/knowledge-base-chat/typescript
cp .env.example .env && npm install && npm start

# Python
cd dnotifier-examples/use-cases/knowledge-base-chat/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python main.py

# Dart
cd dnotifier-examples/use-cases/knowledge-base-chat/dart
cp .env.example .env && dart pub get && dart run bin/main.dart
```

Set `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET` in each `.env` (from [app.dnotifier.com](https://app.dnotifier.com)).

Product docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs)
