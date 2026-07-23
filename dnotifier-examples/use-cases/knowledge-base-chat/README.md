# Knowledge base chat

RAG chat over indexed docs: seed / add documents, ask grounded questions, and run semantic search.

## What you get

- **KB system + knowledge prompts** — answer only from indexed documentation
- **`addKnowledgeBase`** — wraps `addDocument` / `add_document`
- **Sample product docs** — getting started, auth, rate limits, troubleshooting
- **Semantic search** — `/search` via DNotifier `search`
- **List docs** — `/list` via `listDocuments`
- **CLI chat** — session-aware `sendAI` with `useKnowledgeBase`

## Run examples

Create an app at [app.dnotifier.com](https://app.dnotifier.com), then copy `.env.example` → `.env` and set `DNOTIFIER_APP_ID` / `DNOTIFIER_SECRET`.

### TypeScript (Node)

```bash
cd typescript
cp .env.example .env
npm install
npm start
```

### Python

```bash
cd python
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### Dart

```bash
cd dart
cp .env.example .env
dart pub get
dart run bin/main.dart
```

Once running, try:

```text
you> How do I authenticate API requests?
agent> …

you> /search rate limit
…

you> /quit
```

CLI commands: `/seed`, `/add Title | content`, `/search <query>`, `/list`, `/kb on|off`, `/history`, `/help`, `/quit`.

## DNotifier building blocks

| Capability | API |
|------------|-----|
| Connect | `connect()` with `transport: "http"` |
| Index | `addDocument` / `add_document` (`recordId` required in Python/Dart) |
| Chat (RAG) | `sendAI` with `useKnowledgeBase: true` |
| Search | `search({ query, limit, minSimilarity })` |
| List | `listDocuments` |
| History | `fetchAIHistory` |

## Languages

| Language | Status | Path | Run |
|----------|--------|------|-----|
| TypeScript (Node) | Ready | [typescript/](./typescript) | `npm start` |
| Python | Ready | [python/](./python) | `python main.py` |
| Dart | Ready | [dart/](./dart) | `dart run bin/main.dart` |

## Docs

- [Knowledge base / RAG](https://dnotifier.gitbook.io/product-docs)
- [Semantic search](https://dnotifier.gitbook.io/product-docs)
- [Build a RAG Q&A bot](https://dnotifier.gitbook.io/product-docs)
