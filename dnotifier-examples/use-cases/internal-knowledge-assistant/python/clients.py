from __future__ import annotations

from typing import Any, Callable

from dnotifier import DNotifier


def create_realtime_client(
    *,
    app_id: str,
    secret: str,
    user_id: str,
    on_inbound: Callable[[Any], None],
) -> DNotifier:
    """Realtime client for teammate-to-teammate messages (WebSocket transport)."""
    return DNotifier(
        app_id=app_id,
        secret=secret,
        transport="ws",
        user_id=user_id,
        logs=True,
        on_connected=lambda: print("Realtime channel connected (ws)"),
        on_message=on_inbound,
        on_disconnected=lambda **_kwargs: print("Realtime channel disconnected"),
    )


def create_ai_client(*, app_id: str, secret: str, user_id: str) -> DNotifier:
    """Separate HTTP client for AI + knowledge-base calls."""
    return DNotifier(
        app_id=app_id,
        secret=secret,
        transport="http",
        user_id=user_id,
        logs=True,
        on_connected=lambda: print("AI channel connected (http)"),
        on_message=lambda _msg: None,
        on_disconnected=lambda **_kwargs: None,
    )


async def disconnect_client(notifier: DNotifier) -> None:
    await notifier.disconnect()
