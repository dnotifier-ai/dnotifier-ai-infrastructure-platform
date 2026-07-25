from __future__ import annotations

import json
from typing import Any, Optional

from dnotifier import DNotifier

from prompts import build_summarizer_messages


def _extract_content(response: Any) -> str:
    if isinstance(response, dict):
        data = response.get("data")
        if isinstance(data, dict) and data.get("content") is not None:
            return str(data["content"])
        if response.get("content") is not None:
            return str(response["content"])
    return json.dumps(response) if response is not None else ""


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


async def summarize_meeting(
    notifier: DNotifier,
    transcript: str,
    *,
    sender_id: str,
    session_id: Optional[str] = None,
) -> dict[str, Any]:
    response = await notifier.send_ai(
        sender_id=sender_id,
        session_id=session_id,
        save_history=True,
        message={"messages": build_summarizer_messages(transcript)},
    )
    return {
        "summary": _extract_content(response),
        "session_id": session_id or _session_id_from_response(response),
        "raw": response,
    }
