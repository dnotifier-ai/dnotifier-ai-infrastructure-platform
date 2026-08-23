# Persistent chat sessions

Multi-turn AI chat where **session identity and history** are the main story — not RAG or realtime.

Every other chat example passes `sessionId` in passing. This one teaches the full lifecycle:

| API | Used for |
|-----|----------|
| `sendAI` + `sessionId` | Continue a thread; follow-ups share context |
| `saveHistory` | Persist each turn server-side (toggle with `/save`) |
| `fetchAIHistory` | Inspect stored conversation (`/history`) |
| `deleteAIHistoryMessage` | Remove one message — e.g. PII (`/delete`) |

## What you'll see

1. **Same session, multiple turns** — ask a question, then "what did I just ask?" — the assistant recalls the thread.
2. **Resume across CLI restarts** — with `PERSIST_SESSION=true`, the last `sessionId` is written to `.session` and loaded on the next run.
3. **Explicit resume** — `/resume <sessionId>` or set `DNOTIFIER_SESSION_ID` in `.env`.
4. **History hygiene** — `/messages` lists message ids from history; `/delete <id>` removes one.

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

Try: `My favourite colour is teal.` → `What colour did I say?` → quit and restart → `What was my favourite colour?`

## Languages

| Language | Path | Run |
|----------|------|-----|
| TypeScript | [typescript/](./typescript) | `npm start` |
| Python | [python/](./python) | `python main.py` |
| Dart | [dart/](./dart) | `dart run bin/main.dart` |
