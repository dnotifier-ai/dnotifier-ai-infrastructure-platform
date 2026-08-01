# Document Q&A

Ingest local files (`.md` / `.txt`), manage them through the full document lifecycle, and ask grounded questions about them.

This is the example to read for **document management**: `addDocument`, `getDocument`, `updateDocument`, `deleteDocument`, and `listDocuments`. Files are indexed under a stable `recordId` derived from the file name, so re-ingesting a file updates the same record instead of creating duplicates.

## DNotifier building blocks

| API | Used for |
|-----|----------|
| `addDocument` | Index a file's contents with title/file metadata |
| `getDocument` | Read one indexed record back |
| `updateDocument` | Re-index a `recordId` after the file changes |
| `deleteDocument` | Remove a record from the index |
| `listDocuments` | See everything currently indexed |
| `search` | Inspect raw retrieval hits when an answer looks wrong |
| `sendAI` with `useKnowledgeBase` | Answer questions grounded in the ingested files |

## Sample corpus

[`sample-docs/`](./sample-docs) holds three files (refund policy, API rate limits, deployment runbook) that are ingested on startup, so questions like *"What is the meal cap while travelling?"* or *"How long does rollback take?"* have real answers to find.

## Run examples

Create an app at [app.dnotifier.com](https://app.dnotifier.com), copy `.env.example` → `.env`, set credentials.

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
python3 -m venv .venv && source .venv/bin/activate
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

Then try: `What is the refund window for annual plans?`, `/list`, or `/get refund-policy`.

## Languages

| Language | Path | Run |
|----------|------|-----|
| TypeScript | [typescript/](./typescript) | `npm start` |
| Python | [python/](./python) | `python main.py` |
| Dart | [dart/](./dart) | `dart run bin/main.dart` |
