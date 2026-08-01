"""Ask / message / history helpers for the internal knowledge assistant."""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Optional

from dnotifier import DNotifier

from prompts import build_internal_messages


@dataclass
class AskInternalResult:
    answer: str
    session_id: Optional[str]
    raw: Any


def _extract_content(response: Any) -> str:
    if isinstance(response, dict):
        data = response.get("data")
        if isinstance(data, dict) and data.get("content") is not None:
            return str(data["content"])
        if response.get("content") is not None:
            return str(response["content"])
    return json.dumps(response, default=str) if response is not None else ""


def _session_id_from_response(response: Any) -> Optional[str]:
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


async def ask_internal(
    notifier: DNotifier,
    question: str,
    *,
    sender_id: str,
    session_id: Optional[str] = None,
    use_knowledge_base: bool = True,
    save_history: bool = True,
) -> AskInternalResult:
    """Ask the handbook assistant over the HTTP client."""
    response = await notifier.send_ai(
        sender_id=sender_id,
        session_id=session_id,
        save_history=save_history,
        message={
            "useKnowledgeBase": use_knowledge_base,
            "messages": build_internal_messages(
                question, use_knowledge_base=use_knowledge_base
            ),
        },
    )

    return AskInternalResult(
        answer=_extract_content(response),
        session_id=session_id or _session_id_from_response(response),
        raw=response,
    )


async def send_team_message(
    realtime: DNotifier, *, sender_id: str, receiver_id: str, text: str
) -> Any:
    """Send a chat message to a teammate over the realtime (ws) client."""
    return await realtime.send(
        sender_id=sender_id,
        receiver_id=receiver_id,
        data={
            "text": text,
            "from": sender_id,
            "sentAt": datetime.now(timezone.utc).isoformat(),
        },
        save_history=True,
    )


async def fetch_team_history(
    realtime: DNotifier, sender_id: str, receiver_id: str
) -> Any:
    """Persisted 1:1 history for the realtime conversation."""
    return await realtime.fetch_chat_history(
        sender_id=sender_id, receiver_ids=[receiver_id]
    )


async def search_handbook(
    notifier: DNotifier, sender_id: str, query: str, limit: int = 5
) -> Any:
    return await notifier.search(
        sender_id=sender_id, query=query, limit=limit, min_similarity=0.2
    )


async def list_handbook_docs(notifier: DNotifier, sender_id: str) -> Any:
    return await notifier.list_documents(sender_id=sender_id, limit=50)
