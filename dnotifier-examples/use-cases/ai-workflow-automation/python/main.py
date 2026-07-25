from __future__ import annotations

import asyncio
import json
import os
import sys

from dotenv import load_dotenv

from client import create_workflow_client, disconnect_client
from workflow import request_automation_workflow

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
  /help     Show this help
  /demo     Run a sample support request through the workflow
  /quit     Exit

Type any other text to run the classify → draft → polish workflow.
"""
    )


async def run_once(notifier, text: str) -> None:
    print("Running workflow: classify → draft → polish …")
    run = await notifier.run_workflow(
        workflow=request_automation_workflow,
        input_data=text,
    )
    print(json.dumps(run, indent=2, default=str))
    print()


async def main() -> None:
    app_id = require_env("DNOTIFIER_APP_ID")
    secret = require_env("DNOTIFIER_SECRET")
    user_id = (os.getenv("DNOTIFIER_USER_ID") or "workflow-automation-demo").strip()

    notifier = create_workflow_client(app_id=app_id, secret=secret, user_id=user_id)
    await notifier.connect()

    if not notifier.ai_enabled:
        print(
            "Warning: ai_enabled is false on this app/plan. Workflow AI steps may fail until AI is enabled."
        )

    print_help()
    print(f"Ready. user_id={user_id}")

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
                if line == "/demo":
                    await run_once(
                        notifier,
                        "Customer cannot reset their password and needs help before a demo tomorrow morning.",
                    )
                    continue
                await run_once(notifier, line)
            except Exception as err:  # noqa: BLE001
                print(f"Error: {err}")
    finally:
        await disconnect_client(notifier)


if __name__ == "__main__":
    asyncio.run(main())
