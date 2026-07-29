# Semantic search — TypeScript (Node)

## Run

```bash
cd dnotifier-examples/use-cases/semantic-search/typescript
cp .env.example .env
npm install
npm start
```

Then type a query, or `/list` / `/seed` / `/quit`.

## Commands

| Command | Action |
|---------|--------|
| *(any text)* | `search({ query })` |
| `/seed` | Index sample docs |
| `/add Title \| content` | Add a document |
| `/list` | List documents |
| `/limit n` | Set result limit |
| `/min 0-1` | Set minSimilarity |
| `/source name\|off` | Set filterbySource |
| `/quit` | Exit |

## Docs

See the [use-case README](../README.md).
