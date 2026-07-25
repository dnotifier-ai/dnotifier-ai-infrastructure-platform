# AI workflow automation — Dart

## Run

```bash
cd dnotifier-examples/use-cases/ai-workflow-automation/dart
cp .env.example .env
dart pub get
dart run bin/main.dart
```

Then: `/demo` or type a request → `/quit`

## Commands

| Command | Action |
|---------|--------|
| `/demo` | Sample support request through the workflow |
| `/help` | Help |
| `/quit` | Exit |
| *(other text)* | Run classify → draft → polish |

## Docs

See the [use-case README](../README.md).
