from __future__ import annotations

import asyncio
import json
import os
import sys

from dotenv import load_dotenv

from client import create_doc_qa_client, disconnect_client
from documents import (
    delete_doc,
    get_doc,
    ingest_path,
    list_docs,
    update_doc_from_file,
)
from qa import ask_documents, fetch_qa_history, search_documents

load_dotenv()


def require_env(name: str) -> str:
    value = (os.getenv(name) or "").strip()
    if not value:
        print(f"Missing required env var: {name}", file=sys.stderr)
        print("Copy .env.example to .env and add your DNotifier credentials.", file=sys.stderr)
        sys.exit(1)
    return value


def env_flag(name: str, default: bool) -> bool:
    raw = (os.getenv(name) or "").strip().lower()
    if not raw:
        return default
    return raw in {"1", "true", "yes"}


def print_help() -> None:
    print(
        """
Commands:
  /help                        Show this help
  /ingest <path>               Index a file or folder (.md / .txt)
  /list                        List indexed documents
  /get <recordId>              Fetch one document
  /update <recordId> <path>    Re-index a recordId from a file
  /delete <recordId>           Remove a document
  /search <query>              Show raw retrieval hits
  /kb on|off                   Toggle document grounding
  /history                     Show AI conversation history
  /reset                       Start a new session
  /quit                        Exit

Type any other text to ask a question about the indexed documents.
"""
    )


def dump(value: object) -> str:
    return json.dumps(value, indent=2, default=str)


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "document-qa-demo").strip()
    docs_dir = (os.getenv("DOCS_DIR") or "../sample-docs").strip()

    use_knowledge_base = env_flag("USE_KNOWLEDGE_BASE", True)
    session_id: str | None = None

    notifier = create_doc_qa_client(app_id=app_id, secret=secret, user_id=user_id)
    await notifier.connect()

    if env_flag("INGEST_ON_START", True):
        print(f"Ingesting documents from {docs_dir}…")
        await ingest_path(notifier, user_id, docs_dir)

    print_help()
    print(f"Ready. user_id={user_id}  knowledge_base={use_knowledge_base}")

    try:
        while True:
            try:
                line = input("you> ").strip()
            except EOFError:
                break
            if not line:
                continue
            try:
                if line in {"/quit", "/exit"}:
                    break
                if line == "/help":
                    print_help()
                    continue
                if line == "/list":
                    print(dump(await list_docs(notifier, user_id)))
                    continue
                if line == "/history":
                    print(dump(await fetch_qa_history(notifier, user_id)))
                    continue
                if line == "/reset":
                    session_id = None
                    print("Started a new session.")
                    continue
                if line.startswith("/kb "):
                    arg = line[4:].strip()
                    if arg not in {"on", "off"}:
                        print("Usage: /kb on|off")
                        continue
                    use_knowledge_base = arg == "on"
                    print(f"knowledge_base={use_knowledge_base}")
                    continue
                if line.startswith("/ingest "):
                    target = line[8:].strip()
                    if not target:
                        print("Usage: /ingest <path>")
                        continue
                    await ingest_path(notifier, user_id, target)
                    continue
                if line.startswith("/get "):
                    record_id = line[5:].strip()
                    if not record_id:
                        print("Usage: /get <recordId>")
                        continue
                    print(dump(await get_doc(notifier, user_id, record_id)))
                    continue
                if line.startswith("/update "):
                    parts = line[8:].strip().split(maxsplit=1)
                    if len(parts) != 2:
                        print("Usage: /update <recordId> <path>")
                        continue
                    result = await update_doc_from_file(
                        notifier, user_id, parts[0], parts[1]
                    )
                    print("Document updated:", dump(result))
                    continue
                if line.startswith("/delete "):
                    record_id = line[8:].strip()
                    if not record_id:
                        print("Usage: /delete <recordId>")
                        continue
                    print("Document deleted:", dump(await delete_doc(notifier, user_id, record_id)))
                    continue
                if line.startswith("/search "):
                    query = line[8:].strip()
                    if not query:
                        print("Usage: /search <query>")
                        continue
                    print(dump(await search_documents(notifier, user_id, query)))
                    continue

                result = await ask_documents(
                    notifier,
                    line,
                    sender_id=user_id,
                    session_id=session_id,
                    use_knowledge_base=use_knowledge_base,
                )
                session_id = result.session_id or session_id
                print(f"\nassistant> {result.answer}\n")
            except Exception as err:  # noqa: BLE001
                print(f"Error: {err}")
    finally:
        await disconnect_client(notifier)


if __name__ == "__main__":
    asyncio.run(main())
