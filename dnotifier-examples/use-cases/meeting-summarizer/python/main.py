from __future__ import annotations

import asyncio
import os
import sys

from dotenv import load_dotenv

from client import create_summarizer_client, disconnect_client
from sample_transcript import SAMPLE_TRANSCRIPT
from summarizer import summarize_meeting

load_dotenv()


def require_env(name: str) -> str:
    value = (os.getenv(name) or "").strip()
    if not value:
        print(f"Missing required env var: {name}", file=sys.stderr)
        print("Copy .env.example to .env and add your DNotifier credentials.", file=sys.stderr)
        sys.exit(1)
    return value


def print_help() -> None:
    print(
        """
Commands:
  /help              Show this help
  /sample            Load the sample meeting transcript into the buffer
  /show              Show the current transcript buffer
  /clear             Clear the transcript buffer
  /summarize         Summarize the current buffer with DNotifier AI
  /quit              Exit

Or paste transcript lines, then /summarize.
"""
    )


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "meeting-summarizer-demo").strip()
    session_id = (os.getenv("DNOTIFIER_SESSION_ID") or "").strip() or None
    buffer = ""

    notifier = create_summarizer_client(app_id=app_id, secret=secret, user_id=user_id)
    await notifier.connect()

    if not notifier.ai_enabled:
        print("Warning: ai_enabled is false on this app/plan. send_ai may fail until AI is enabled.")

    print_help()
    print(f"Ready. user_id={user_id}  Tip: /sample then /summarize")

    try:
        while True:
            try:
                line = input("you> ")
            except EOFError:
                break

            trimmed = line.strip()
            try:
                if trimmed in {"/quit", "/exit"}:
                    break
                if trimmed == "/help":
                    print_help()
                    continue
                if trimmed == "/sample":
                    buffer = SAMPLE_TRANSCRIPT
                    print("Sample transcript loaded. Run /summarize (or /show).")
                    continue
                if trimmed == "/show":
                    print(buffer or "(buffer empty)")
                    continue
                if trimmed == "/clear":
                    buffer = ""
                    print("Buffer cleared.")
                    continue
                if trimmed == "/summarize":
                    if not buffer.strip():
                        print("Buffer is empty. Use /sample or paste notes first.")
                        continue
                    result = await summarize_meeting(
                        notifier,
                        buffer,
                        sender_id=user_id,
                        session_id=session_id,
                    )
                    if result.get("session_id"):
                        session_id = result["session_id"]
                    print(f"\n{result['summary']}\n")
                    continue

                buffer = f"{buffer}\n{line}" if buffer else line
                if trimmed:
                    print(f"Buffered ({len(buffer)} chars). /summarize when ready.")
            except Exception as err:  # noqa: BLE001
                print(f"Error: {err}")
    finally:
        await disconnect_client(notifier)


if __name__ == "__main__":
    asyncio.run(main())
