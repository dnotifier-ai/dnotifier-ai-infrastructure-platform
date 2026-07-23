"""Knowledge-base helpers: addKnowledgeBase + sample FAQ seed."""

from __future__ import annotations

import json
import uuid
from dataclasses import dataclass, field
from typing import Any, Optional

from dnotifier import DNotifier


@dataclass
class KnowledgeDoc:
    title: str
    content: str
    type: str = "support"
    metadata: dict[str, Any] = field(default_factory=dict)
    record_id: Optional[str] = None


async def add_knowledge_base(
    notifier: DNotifier,
    sender_id: str,
    doc: KnowledgeDoc,
) -> Any:
    """Index one support document into DNotifier RAG via add_document.

    Python SDK requires record_id — generate one when omitted.
    """
    record_id = (doc.record_id or "").strip() or str(uuid.uuid4())
    content = f"# {doc.title}\n\n{doc.content}".strip()

    return await notifier.add_document(
        sender_id=sender_id,
        record_id=record_id,
        content=content,
        doc_type=doc.type or "support",
        metadata={
            "title": doc.title,
            "source": "customer-support-agent",
            **doc.metadata,
        },
    )


SAMPLE_SUPPORT_DOCS: list[KnowledgeDoc] = [
    KnowledgeDoc(
        record_id="support-faq-password-reset",
        title="Password reset",
        type="faq",
        content="""Customers can reset their password from the sign-in page:

1. Open https://example-acme.com/login
2. Click "Forgot password"
3. Enter the email on the account
4. Open the reset link (valid for 30 minutes)
5. Choose a new password (min 8 characters)

If the email does not arrive within 10 minutes, check spam/junk. Agents must never ask for the current password. For suspected account takeover, escalate to Security.""",
    ),
    KnowledgeDoc(
        record_id="support-faq-refunds",
        title="Refunds and returns",
        type="policy",
        content="""Return window: 30 days from delivery for most items in original condition.

Refund method: original payment method within 5–10 business days after the warehouse receives the return.

How to start a return:
1. Go to Orders → select the order → Request return
2. Print the prepaid label (eligible regions)
3. Drop off the package within 14 days of creating the return

Non-returnable: digital gift cards, personalized items, opened hygiene products.
Damaged or wrong item: photo evidence required; full refund or replacement at customer choice.""",
    ),
    KnowledgeDoc(
        record_id="support-faq-shipping",
        title="Shipping and delivery",
        type="howto",
        content="""Standard shipping: 3–7 business days after fulfillment.
Express shipping: 1–2 business days where available.

Tracking appears under Orders → Track once the carrier scans the package.
If tracking shows no movement for 7 business days after the first scan, open a shipping investigation (escalate with order ID + tracking number).
PO boxes: standard shipping only; express is not available.""",
    ),
    KnowledgeDoc(
        record_id="support-faq-contact-hours",
        title="Contact and support hours",
        type="faq",
        content="""Live chat and this AI agent: 24/7 for FAQs and how-tos.
Human specialists: Monday–Friday, 09:00–18:00 local store time (excluding public holidays).

Billing and fraud escalations are handled by the Payments team during specialist hours.
Privacy / data deletion requests: email privacy@example-acme.com — do not process deletions over chat without verification.""",
    ),
]


async def seed_support_knowledge_base(notifier: DNotifier, sender_id: str) -> None:
    for doc in SAMPLE_SUPPORT_DOCS:
        result = await add_knowledge_base(notifier, sender_id, doc)
        print(f"Indexed: {doc.title}", _summarize_result(result))


def _summarize_result(result: Any) -> str:
    if result is None:
        return ""
    if isinstance(result, str):
        return result
    try:
        return json.dumps(result)
    except TypeError:
        return str(result)
