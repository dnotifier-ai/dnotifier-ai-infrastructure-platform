"""Session id persistence, sendAI, fetchAIHistory, deleteAIHistoryMessage."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

from dnotifier import DNotifier

from prompts import build_session_messages

SESSION_FILE = Path(".session")


@dataclass
class ChatTurnResult:
    answer: str
    session_id: Optional[str]
    raw: Any


@dataclass
class HistoryEntry:
    message_id: Optional[str]
    role: Optional[str]
    preview: Optional[str]


def _extract_content(response: Any) -> str:
    if isinstance(response, dict):
        data = response.get("data")
        if isinstance(data, dict) and data.get("content") is not None:
            return str(data["content"])
        if response.get("content") is not None:
            return str(response["content"])
    return json.dumps(response, default=str) if response is not None else ""


def session_id_from_response(response: Any) -> Optional[str]:
    if not isinstance(response, dict):
        return None
    meta = response.get("metadata")
    if not isinstance(meta, dict):
        return None
    packet = meta.get("packet")
    if isinstance(packet, dict) and packet.get("id"):
        return str(packet["id"])
    if meta.get("id"):
        return str(meta["id"])
    return None


async def send_chat_turn(
    notifier: DNotifier,
    user_message: str,
    *,
    sender_id: str,
    session_id: Optional[str] = None,
    save_history: bool = True,
) -> ChatTurnResult:
    response = await notifier.send_ai(
        sender_id=sender_id,
        session_id=session_id,
        save_history=save_history,
        message={"messages": build_session_messages(user_message)},
    )

    return ChatTurnResult(
        answer=_extract_content(response),
        session_id=session_id or session_id_from_response(response),
        raw=response,
    )


async def fetch_session_history(notifier: DNotifier, sender_id: str) -> Any:
    return await notifier.fetch_ai_history(sender_id=sender_id)


async def delete_session_message(
    notifier: DNotifier, sender_id: str, message_id: str
) -> Any:
    return await notifier.delete_ai_history_message(
        sender_id=sender_id, message_id=message_id
    )


def _preview(value: Any) -> str:
    text = value if isinstance(value, str) else json.dumps(value, default=str)
    return text if len(text) <= 80 else f"{text[:77]}…"


def summarize_history(history: Any) -> list[HistoryEntry]:
    seen: set[str] = set()
    items: list[HistoryEntry] = []

    def walk(node: Any) -> None:
        if isinstance(node, list):
            for child in node:
                walk(child)
            return
        if not isinstance(node, dict):
            return

        message_id = node.get("messageId") or node.get("message_id") or node.get("id")
        role = node.get("role") or node.get("sender") or node.get("type")
        content = (
            node.get("content")
            or node.get("text")
            or node.get("message")
            or node.get("data")
        )

        if message_id is not None and str(message_id).strip():
            mid = str(message_id)
            if mid not in seen:
                seen.add(mid)
                items.append(
                    HistoryEntry(
                        message_id=mid,
                        role=str(role) if role is not None else None,
                        preview=_preview(content) if content is not None else None,
                    )
                )

        for value in node.values():
            walk(value)

    walk(history)
    return items


def load_persisted_session_id() -> Optional[str]:
    try:
        raw = SESSION_FILE.read_text(encoding="utf-8").strip()
        return raw or None
    except OSError:
        return None


def persist_session_id(session_id: str) -> None:
    SESSION_FILE.write_text(f"{session_id}\n", encoding="utf-8")


def clear_persisted_session_id() -> None:
    try:
        SESSION_FILE.unlink()
    except OSError:
        pass
