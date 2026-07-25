# Meeting summarizer — Dart

## Run

```bash
cd dnotifier-examples/use-cases/meeting-summarizer/dart
cp .env.example .env
dart pub get
dart run bin/main.dart
```

Then: `/sample` → `/summarize` → `/quit`

## Commands

| Command | Action |
|---------|--------|
| `/sample` | Load demo transcript |
| `/show` | Show buffer |
| `/clear` | Clear buffer |
| `/summarize` | Summarize with `sendAI` |
| `/help` | Help |
| `/quit` | Exit |
| *(other text)* | Append to buffer |

## Docs

See the [use-case README](../README.md).
