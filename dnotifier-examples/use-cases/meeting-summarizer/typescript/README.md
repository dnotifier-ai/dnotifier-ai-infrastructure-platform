# Meeting summarizer — TypeScript (Node)

## Run

```bash
cd dnotifier-examples/use-cases/meeting-summarizer/typescript
cp .env.example .env
npm install
npm start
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
