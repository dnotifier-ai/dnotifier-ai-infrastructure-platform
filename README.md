# DNotifier examples: AI agents, multi-agent workflows and RAG

DNotifier is an AI agent platform: one SDK and managed services to build, orchestrate, trace and test multi-agent workflows that run in your own app.

This repo has runnable examples for the DNotifier SDK in **TypeScript (Node.js)**, **Python** and **Dart**. Each use case does the same job in all three languages, so you can compare them side by side.

[Website](https://www.dnotifier.com) · [Features](https://www.dnotifier.com/features/) · [Pricing](https://www.dnotifier.com/pricing/) · [Docs](https://dnotifier.gitbook.io/product-docs) · [Blog](https://www.dnotifier.com/blog/) · [YouTube](https://www.youtube.com/@dnotifier)

## Quickstart

1. Create a project at [app.dnotifier.com](https://app.dnotifier.com) and copy its App ID and Secret.
2. Pick a use case and a language folder, then set your credentials:

   ```bash
   cd dnotifier-examples/use-cases/multi-agent-research/typescript
   cp .env.example .env   # set DNOTIFIER_APP_ID and DNOTIFIER_SECRET
   ```

3. Install and run:

   ```bash
   npm install && npm start
   ```

Python and Dart steps are in each use case's README. AI features (agents, workflows, model calls) need a paid plan; the Free plan covers realtime messaging. See [pricing](https://www.dnotifier.com/pricing/).

## Examples

| Use case | What it shows | SDK calls |
|----------|---------------|-----------|
| [Multi-agent research](./dnotifier-examples/use-cases/multi-agent-research) | Two specialist agents (market and technical) and a synthesizer that writes a brief | `defineAgent`, `Workflow`, `registerAgents`, `runAgent`, `runWorkflow` |
| [AI workflow automation](./dnotifier-examples/use-cases/ai-workflow-automation) | A classify, draft and polish workflow | `defineAgent`, `Workflow`, `registerAgents`, `runWorkflow` |
| [Customer support agent](./dnotifier-examples/use-cases/customer-support-agent) | A support agent that answers from your docs, with session-aware chat | `sendAI` with the knowledge base, `addDocument` |
| [Knowledge base chat](./dnotifier-examples/use-cases/knowledge-base-chat) | RAG chat over indexed docs, plus semantic search | `addDocument`, `search`, `sendAI` |
| [Document Q&A](./dnotifier-examples/use-cases/document-qa) | Ingest local files, manage them, ask grounded questions | `addDocument`, `updateDocument`, `deleteDocument`, `search`, `sendAI` |
| [Semantic search](./dnotifier-examples/use-cases/semantic-search) | Meaning-based retrieval with limits and filters | `addDocument`, `search` |
| [Internal knowledge assistant](./dnotifier-examples/use-cases/internal-knowledge-assistant) | A handbook assistant that also messages teammates in realtime | `sendAI`, `send`, `onMessage` over WebSocket, `fetchChatHistory` |
| [Meeting summarizer](./dnotifier-examples/use-cases/meeting-summarizer) | Notes or transcripts turned into decisions and action items | `sendAI` |
| [Persistent chat sessions](./dnotifier-examples/use-cases/persistent-chat-sessions) | Multi-turn chat where session identity and history matter | `sendAI` with `sessionId`, `fetchAIHistory` |

More detail on languages and setup: [dnotifier-examples/README.md](./dnotifier-examples/README.md).

## SDKs

| Language | Package | Install |
|----------|---------|---------|
| TypeScript / JavaScript | [`@dnotifier-realtime/dnotifier`](https://www.npmjs.com/package/@dnotifier-realtime/dnotifier) | `npm install @dnotifier-realtime/dnotifier` |
| Python | [`dnotifier`](https://pypi.org/project/dnotifier/) | `pip install dnotifier` |
| Dart / Flutter | [`dnotifier`](https://pub.dev/packages/dnotifier) | `dart pub add dnotifier` |

## Keep your secret on the server

Every example reads `DNOTIFIER_APP_ID` and `DNOTIFIER_SECRET` from environment variables. Never put the app secret in browser or mobile code: run DNotifier calls on your server and have your web or Flutter app call your own API. See [security best practices](https://dnotifier.gitbook.io/product-docs/production/security).

## Learn more

- [What DNotifier does](https://www.dnotifier.com/features/)
- [Plans and pricing](https://www.dnotifier.com/pricing/)
- [Docs: quickstart, agents, workflows, tracing](https://dnotifier.gitbook.io/product-docs/getting-started/quickstart)
- [Blog: building and testing AI agents](https://www.dnotifier.com/blog/)
- [Video tutorials on YouTube](https://www.youtube.com/@dnotifier)

## License

The example code in this repo is MIT licensed (see [LICENSE](./LICENSE)). The DNotifier SDKs have their own license; see each package page.
