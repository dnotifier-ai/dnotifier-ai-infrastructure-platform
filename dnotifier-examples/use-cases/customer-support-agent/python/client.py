"""DNotifier client setup for the customer support agent."""

from __future__ import annotations

from dnotifier import DNotifier


def create_support_client(*, app_id: str, secret: str, user_id: str) -> DNotifier:
    """HTTP transport is recommended for AI + knowledge-base request/response flows."""
    return DNotifier(
        app_id=app_id,
        secret=secret,
        transport="http",
        user_id=user_id,
        logs=True,
        on_connected=lambda: print("Connected to DNotifier (AI support agent ready)"),
        on_message=lambda _msg: None,
        on_disconnected=lambda **_kwargs: print("Disconnected from DNotifier"),
    )


async def disconnect_client(notifier: DNotifier) -> None:
    await notifier.disconnect()
