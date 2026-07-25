# Meeting summarizer

Turn meeting notes or transcripts into structured summaries with decisions and action items.

## What you get

- **Summarizer system prompt** — fixed output sections (summary, decisions, actions, open questions)
- **Sample transcript** — `/sample` then `/summarize`
- **Buffer paste flow** — paste notes, then summarize via `sendAI`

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

Example session:

```text
you> /sample
you> /summarize
### Summary
…
```

## Languages

| Language | Path | Run |
|----------|------|-----|
| TypeScript | [typescript/](./typescript) | `npm start` |
| Python | [python/](./python) | `python main.py` |
| Dart | [dart/](./dart) | `dart run bin/main.dart` |
