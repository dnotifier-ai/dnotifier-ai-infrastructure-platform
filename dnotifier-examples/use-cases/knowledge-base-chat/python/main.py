"""CLI entry: seed knowledge base, search, and chat."""

from __future__ import annotations

import asyncio
import json
import os
import sys

from dotenv import load_dotenv

from client import create_kb_client, disconnect_client
from knowledge_base import KnowledgeDoc, add_knowledge_base, seed_knowledge_base
from kb_chat import (
    ask_knowledge_base,
    fetch_kb_history,
    list_knowledge_docs,
    semantic_search,
)

load_dotenv()


def require_env(name: str) -> str:
    value = (os.getenv(name) or "").strip()
    if not value:
        print(f"Missing required env var: {name}", file=sys.stderr)
        print(
            "Copy .env.example to .env and add your DNotifier credentials.",
            file=sys.stderr,
        )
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
  /help                         Show this help
  /seed                         Index sample product docs into the knowledge base
  /add <title> | <content>      Add one knowledge-base document
  /search <query>               Semantic search over indexed docs
  /list                         List indexed documents
  /kb on|off                    Toggle useKnowledgeBase for answers
  /history                      Fetch AI conversation history for this user
  /quit                         Disconnect and exit

Type any other text to ask the knowledge-base assistant.
"""
    )


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "kb-chat-demo").strip()

    use_knowledge_base = env_flag("USE_KNOWLEDGE_BASE", True)
    session_id = (os.getenv("DNOTIFIER_SESSION_ID") or "").strip() or None

    notifier = create_kb_client(app_id=app_id, secret=secret, user_id=user_id)
    await notifier.connect()

    if not notifier.ai_enabled:
        print(
            "Warning: ai_enabled is false on this app/plan. send_ai may fail until AI is enabled."
        )

    if env_flag("SEED_KB", True):
        print("Seeding sample knowledge base…")
        await seed_knowledge_base(notifier, user_id)
        use_knowledge_base = True

    print_help()
    print(
        f"Ready. user_id={user_id}  use_knowledge_base={use_knowledge_base}  "
        f"session_id={session_id or '(new)'}"
    )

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

                if line == "/seed":
                    await seed_knowledge_base(notifier, user_id)
                    use_knowledge_base = True
                    print("Knowledge base seeded. use_knowledge_base=True")
                    continue

                if line == "/list":
                    docs = await list_knowledge_docs(notifier, user_id)
                    print(json.dumps(docs, indent=2, default=str))
                    continue

                if line == "/history":
                    history = await fetch_kb_history(notifier, user_id)
                    print(json.dumps(history, indent=2, default=str))
                    continue

                if line.startswith("/search "):
                    query = line[8:].strip()
                    if not query:
                        print("Usage: /search <query>")
                        continue
                    results = await semantic_search(notifier, user_id, query)
                    print(json.dumps(results, indent=2, default=str))
                    continue

                if line.startswith("/kb "):
                    arg = line[4:].strip().lower()
                    if arg in {"on", "true", "1"}:
                        use_knowledge_base = True
                    elif arg in {"off", "false", "0"}:
                        use_knowledge_base = False
                    else:
                        print("Usage: /kb on|off")
                        continue
                    print(f"use_knowledge_base={use_knowledge_base}")
                    continue

                if line.startswith("/add "):
                    payload = line[5:]
                    sep = payload.find("|")
                    if sep == -1:
                        print("Usage: /add <title> | <content>")
                        continue
                    title = payload[:sep].strip()
                    content = payload[sep + 1 :].strip()
                    if not title or not content:
                        print("Usage: /add <title> | <content>")
                        continue
                    result = await add_knowledge_base(
                        notifier,
                        user_id,
                        KnowledgeDoc(title=title, content=content, type="docs"),
                    )
                    print("Document added:", json.dumps(result, indent=2, default=str))
                    use_knowledge_base = True
                    continue

                result = await ask_knowledge_base(
                    notifier,
                    line,
                    sender_id=user_id,
                    session_id=session_id,
                    use_knowledge_base=use_knowledge_base,
                )
                if result.session_id:
                    session_id = result.session_id
                print(f"agent> {result.answer}\n")
            except Exception as err:  # noqa: BLE001
                print(f"Error: {err}")
    finally:
        await disconnect_client(notifier)


if __name__ == "__main__":
    asyncio.run(main())
