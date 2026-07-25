# Meeting summarizer — Python

## Run

```bash
cd dnotifier-examples/use-cases/meeting-summarizer/python
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

Then: `/sample` → `/summarize` → `/quit`

## Commands

| Command | Action |
|---------|--------|
| `/sample` | Load demo transcript |
| `/show` | Show buffer |
| `/clear` | Clear buffer |
| `/summarize` | Summarize with `send_ai` |
| `/help` | Help |
| `/quit` | Exit |
| *(other text)* | Append to buffer |

## Docs

See the [use-case README](../README.md).
