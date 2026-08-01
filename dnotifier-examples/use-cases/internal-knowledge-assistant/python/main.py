from __future__ import annotations

import asyncio
import json
import os
import sys
from typing import Any

from dotenv import load_dotenv

from assistant import (
    ask_internal,
    fetch_team_history,
    list_handbook_docs,
    search_handbook,
    send_team_message,
)
from clients import create_ai_client, create_realtime_client, disconnect_client
from knowledge_base import KnowledgeDoc, add_knowledge_base, seed_handbook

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


def dump(value: object) -> str:
    return json.dumps(value, indent=2, default=str)


def format_inbound(message: Any) -> str:
    metadata = getattr(message, "metadata", None)
    sender = getattr(metadata, "sender", None) or "teammate"

    payload = getattr(message, "payload", None)
    body: Any = None
    if payload is not None:
        try:
            body = payload.to_json()
        except Exception:  # noqa: BLE001
            body = None

    if isinstance(body, dict) and body.get("text") is not None:
        text = str(body["text"])
    elif isinstance(body, str):
        text = body
    else:
        text = json.dumps(body, default=str)

    return f"[{sender}] {text}"


def print_help() -> None:
    print(
        """
Commands:
  /help                        Show this help
  /seed                        Index the sample handbook
  /add <title> | <content>     Add one handbook page
  /list                        List indexed handbook pages
  /search <query>              Show raw retrieval hits
  /dm <text>                   Message your teammate over realtime
  /to <userId>                 Change which teammate you message
  /history                     Realtime chat history with that teammate
  /share <question>            Ask the handbook, then send the answer to the teammate
  /kb on|off                   Toggle handbook grounding
  /reset                       Start a new AI session
  /quit                        Exit

Type any other text to ask the internal knowledge assistant.
"""
    )


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "alex").strip()
    teammate_id = (os.getenv("TEAMMATE_ID") or "jordan").strip()

    use_knowledge_base = env_flag("USE_KNOWLEDGE_BASE", True)
    session_id: str | None = None

    def on_inbound(message: Any) -> None:
        print(f"\n{format_inbound(message)}")
        print("you> ", end="", flush=True)

    realtime = create_realtime_client(
        app_id=app_id, secret=secret, user_id=user_id, on_inbound=on_inbound
    )
    ai = create_ai_client(app_id=app_id, secret=secret, user_id=user_id)

    await realtime.connect()
    await ai.connect()

    if env_flag("SEED_KB", True):
        print("Indexing sample handbook…")
        await seed_handbook(ai, user_id)

    print_help()
    print(
        f"Ready. user_id={user_id}  teammate={teammate_id}  "
        f"knowledge_base={use_knowledge_base}"
    )

    try:
        while True:
            # Read in a thread so inbound realtime messages keep printing while you type.
            try:
                line = (await asyncio.to_thread(input, "you> ")).strip()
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
                    await seed_handbook(ai, user_id)
                    continue
                if line == "/list":
                    print(dump(await list_handbook_docs(ai, user_id)))
                    continue
                if line == "/history":
                    print(dump(await fetch_team_history(realtime, user_id, teammate_id)))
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
                if line.startswith("/to "):
                    nxt = line[4:].strip()
                    if not nxt:
                        print("Usage: /to <userId>")
                        continue
                    teammate_id = nxt
                    print(f"teammate={teammate_id}")
                    continue
                if line.startswith("/dm "):
                    text = line[4:].strip()
                    if not text:
                        print("Usage: /dm <text>")
                        continue
                    await send_team_message(
                        realtime,
                        sender_id=user_id,
                        receiver_id=teammate_id,
                        text=text,
                    )
                    print(f"sent → {teammate_id}")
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
                        ai, user_id, KnowledgeDoc(title=title, content=content)
                    )
                    print("Handbook page added:", dump(result))
                    continue
                if line.startswith("/search "):
                    query = line[8:].strip()
                    if not query:
                        print("Usage: /search <query>")
                        continue
                    print(dump(await search_handbook(ai, user_id, query)))
                    continue
                if line.startswith("/share "):
                    question = line[7:].strip()
                    if not question:
                        print("Usage: /share <question>")
                        continue
                    result = await ask_internal(
                        ai,
                        question,
                        sender_id=user_id,
                        session_id=session_id,
                        use_knowledge_base=use_knowledge_base,
                    )
                    session_id = result.session_id or session_id
                    print(f"\nassistant> {result.answer}\n")
                    await send_team_message(
                        realtime,
                        sender_id=user_id,
                        receiver_id=teammate_id,
                        text=f"Q: {question}\nA: {result.answer}",
                    )
                    print(f"shared with {teammate_id}")
                    continue

                result = await ask_internal(
                    ai,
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
        await disconnect_client(realtime)
        await disconnect_client(ai)


if __name__ == "__main__":
    asyncio.run(main())
