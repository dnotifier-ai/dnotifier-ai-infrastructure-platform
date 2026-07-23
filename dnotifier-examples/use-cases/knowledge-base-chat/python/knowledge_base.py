"""Knowledge-base helpers: add_knowledge_base + sample doc seed."""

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
    type: str = "docs"
    metadata: dict[str, Any] = field(default_factory=dict)
    record_id: Optional[str] = None


async def add_knowledge_base(
    notifier: DNotifier,
    sender_id: str,
    doc: KnowledgeDoc,
) -> Any:
    record_id = (doc.record_id or "").strip() or str(uuid.uuid4())
    content = f"# {doc.title}\n\n{doc.content}".strip()

    return await notifier.add_document(
        sender_id=sender_id,
        record_id=record_id,
        content=content,
        doc_type=doc.type or "docs",
        metadata={
            "title": doc.title,
            "source": "knowledge-base-chat",
            **doc.metadata,
        },
    )


SAMPLE_KB_DOCS: list[KnowledgeDoc] = [
    KnowledgeDoc(
        record_id="kb-getting-started",
        title="Getting started with Acme Docs",
        type="guide",
        content="""Install the Acme CLI:

```bash
npm install -g @acme/cli
acme login
```

Create a project: `acme init my-app`
Run locally: `acme dev`
Deploy: `acme deploy --env production`

Default region is `us-east-1`. Override with `ACME_REGION`.""",
    ),
    KnowledgeDoc(
        record_id="kb-auth",
        title="Authentication",
        type="guide",
        content="""Acme uses API keys for server apps and OAuth for browsers.

Create an API key in Dashboard → Settings → API keys.
Pass it as header: `Authorization: Bearer <key>`.

Keys never expire unless revoked. Rotate keys every 90 days in production.
OAuth redirect URLs must be HTTPS except `http://localhost` for local dev.""",
    ),
    KnowledgeDoc(
        record_id="kb-rate-limits",
        title="Rate limits",
        type="policy",
        content="""Free plan: 100 requests/minute, 10,000/day.
Pro plan: 1,000 requests/minute, 1,000,000/day.

When limited, the API returns HTTP 429 with `Retry-After` (seconds).
Burst allowance is 2× the per-minute limit for 10 seconds.
Webhooks are not counted against the request quota.""",
    ),
    KnowledgeDoc(
        record_id="kb-troubleshooting",
        title="Troubleshooting",
        type="howto",
        content="""Error ACME_AUTH_INVALID: check the API key and Authorization header format.
Error ACME_REGION_UNSUPPORTED: use us-east-1, eu-west-1, or ap-south-1.
Slow deploys: large asset bundles; enable `acme deploy --cache`.
Local `acme dev` port conflict: set `PORT=3001`.""",
    ),
]


async def seed_knowledge_base(notifier: DNotifier, sender_id: str) -> None:
    for doc in SAMPLE_KB_DOCS:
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
