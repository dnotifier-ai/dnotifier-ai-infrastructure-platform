# dnotifier-ai-infrastructure-platform

Unified AI Infrastructure Platform combining agent orchestration, real-time messaging, multi-model AI routing, and semantic memory into a single production-grade runtime. Learn more at [dnotifier.com](https://dnotifier.com).

## Examples

Runnable integration examples live in [`dnotifier-examples/`](./dnotifier-examples).

| Use case | Path |
|----------|------|
| Customer support agent | [dnotifier-examples/use-cases/customer-support-agent](./dnotifier-examples/use-cases/customer-support-agent) |
| Knowledge base chat | [dnotifier-examples/use-cases/knowledge-base-chat](./dnotifier-examples/use-cases/knowledge-base-chat) |
| Meeting summarizer | [dnotifier-examples/use-cases/meeting-summarizer](./dnotifier-examples/use-cases/meeting-summarizer) |
| AI workflow automation | [dnotifier-examples/use-cases/ai-workflow-automation](./dnotifier-examples/use-cases/ai-workflow-automation) |

### Run (TypeScript quick start)

```bash
# Meeting summarizer
cd dnotifier-examples/use-cases/meeting-summarizer/typescript
cp .env.example .env && npm install && npm start

# AI workflow automation
cd dnotifier-examples/use-cases/ai-workflow-automation/typescript
cp .env.example .env && npm install && npm start
```

Set `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET` in each `.env` (from [app.dnotifier.com](https://app.dnotifier.com)). See each use-case README for Python and Dart.

Product docs: [dnotifier.gitbook.io/product-docs](https://dnotifier.gitbook.io/product-docs)
