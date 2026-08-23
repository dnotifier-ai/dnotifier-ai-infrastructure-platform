from __future__ import annotations

import asyncio
import json
import os
import sys

from dotenv import load_dotenv

from client import create_session_client, disconnect_client
from session_chat import (
    clear_persisted_session_id,
    delete_session_message,
    fetch_session_history,
    load_persisted_session_id,
    persist_session_id,
    send_chat_turn,
    summarize_history,
)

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
  /help                         Show this help
  /session                      Print the active sessionId
  /reset                        Start a new session (clears .session)
  /resume <sessionId>           Continue an existing session
  /history                      Fetch full AI history (JSON)
  /messages                     List message ids from history (for /delete)
  /delete <messageId>           Remove one message from AI history
  /save on|off                  Toggle saveHistory for the next turns
  /quit                         Exit

Type any other text to chat. Follow-ups use the same sessionId so context carries over.
Restart the CLI — with PERSIST_SESSION=true the last sessionId is loaded from .session.
"""
    )


def resolve_initial_session_id() -> str | None:
    from_env = (os.getenv("DNOTIFIER_SESSION_ID") or "").strip()
    if from_env:
        return from_env
    if not env_flag("PERSIST_SESSION", True):
        return None
    return load_persisted_session_id()


def dump(value: object) -> str:
    return json.dumps(value, indent=2, default=str)


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "persistent-chat-demo").strip()
    persist_session = env_flag("PERSIST_SESSION", True)

    save_history = env_flag("SAVE_HISTORY", True)
    session_id = resolve_initial_session_id()

    notifier = create_session_client(app_id=app_id, secret=secret, user_id=user_id)
    await notifier.connect()

    print_help()
    print(
        f"Ready. user_id={user_id}  session_id={session_id or '(new)'}  "
        f"save_history={save_history}"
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
                if line == "/session":
                    print(f"session_id={session_id or '(none — next message starts one)'}")
                    continue
                if line == "/reset":
                    session_id = None
                    if persist_session:
                        clear_persisted_session_id()
                    print("Started a new session.")
                    continue
                if line.startswith("/resume "):
                    sid = line[8:].strip()
                    if not sid:
                        print("Usage: /resume <sessionId>")
                        continue
                    session_id = sid
                    if persist_session:
                        persist_session_id(sid)
                    print(f"Resumed session_id={session_id}")
                    continue
                if line == "/history":
                    print(dump(await fetch_session_history(notifier, user_id)))
                    continue
                if line == "/messages":
                    history = await fetch_session_history(notifier, user_id)
                    entries = summarize_history(history)
                    if not entries:
                        print("No message ids found. Try /history for raw JSON.")
                    else:
                        for entry in entries:
                            print(
                                f"{entry.message_id}\t{entry.role or '?'}\t"
                                f"{entry.preview or ''}"
                            )
                    continue
                if line.startswith("/delete "):
                    message_id = line[8:].strip()
                    if not message_id:
                        print("Usage: /delete <messageId>")
                        continue
                    print(
                        "Deleted:",
                        dump(
                            await delete_session_message(
                                notifier, user_id, message_id
                            )
                        ),
                    )
                    continue
                if line.startswith("/save "):
                    arg = line[6:].strip()
                    if arg not in {"on", "off"}:
                        print("Usage: /save on|off")
                        continue
                    save_history = arg == "on"
                    print(f"save_history={save_history}")
                    continue

                result = await send_chat_turn(
                    notifier,
                    line,
                    sender_id=user_id,
                    session_id=session_id,
                    save_history=save_history,
                )
                if result.session_id:
                    session_id = result.session_id
                    if persist_session:
                        persist_session_id(session_id)

                print(f"\nassistant> {result.answer}")
                print(f"session_id={session_id or '(unknown)'}\n")
            except Exception as err:  # noqa: BLE001
                print(f"Error: {err}")
    finally:
        await disconnect_client(notifier)


if __name__ == "__main__":
    asyncio.run(main())
