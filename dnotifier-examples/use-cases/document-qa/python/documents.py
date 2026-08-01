"""File ingest and document lifecycle helpers."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dnotifier import DNotifier

SUPPORTED_EXTENSIONS = {".md", ".txt", ".markdown"}
SOURCE = "document-qa"


@dataclass
class IngestedDoc:
    record_id: str
    title: str
    file: str
    words: int
    result: Any


def record_id_for_file(path: Path) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", path.stem.lower())
    return slug.strip("-")


def _title_for(path: Path, body: str) -> str:
    for line in body.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    return path.stem.replace("-", " ").replace("_", " ").capitalize()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def ingest_file(
    notifier: DNotifier, sender_id: str, file_path: str | Path
) -> IngestedDoc:
    path = Path(file_path).resolve()
    body = path.read_text(encoding="utf-8").strip()
    if not body:
        raise ValueError(f"File is empty: {path}")

    title = _title_for(path, body)
    record_id = record_id_for_file(path)
    content = body if body.startswith("# ") else f"# {title}\n\n{body}"

    result = await notifier.add_document(
        sender_id=sender_id,
        record_id=record_id,
        content=content,
        doc_type="file",
        metadata={
            "title": title,
            "source": SOURCE,
            "file": path.name,
            "ingestedAt": _now(),
        },
    )

    return IngestedDoc(
        record_id=record_id,
        title=title,
        file=path.name,
        words=len(content.split()),
        result=result,
    )


async def ingest_directory(
    notifier: DNotifier, sender_id: str, dir_path: str | Path
) -> list[IngestedDoc]:
    directory = Path(dir_path)
    files = sorted(
        p for p in directory.iterdir() if p.suffix.lower() in SUPPORTED_EXTENSIONS
    )
    if not files:
        raise ValueError(f"No .md or .txt files found in {directory}")

    ingested: list[IngestedDoc] = []
    for path in files:
        doc = await ingest_file(notifier, sender_id, path)
        print(f"Indexed {doc.file} → record_id={doc.record_id} ({doc.words} words)")
        ingested.append(doc)
    return ingested


async def ingest_path(
    notifier: DNotifier, sender_id: str, target: str | Path
) -> list[IngestedDoc]:
    path = Path(target)
    if path.is_dir():
        return await ingest_directory(notifier, sender_id, path)
    doc = await ingest_file(notifier, sender_id, path)
    print(f"Indexed {doc.file} → record_id={doc.record_id} ({doc.words} words)")
    return [doc]


async def list_docs(notifier: DNotifier, sender_id: str) -> Any:
    return await notifier.list_documents(sender_id=sender_id, limit=50)


async def get_doc(notifier: DNotifier, sender_id: str, record_id: str) -> Any:
    return await notifier.get_document(sender_id=sender_id, record_id=record_id)


async def update_doc_from_file(
    notifier: DNotifier, sender_id: str, record_id: str, file_path: str | Path
) -> Any:
    path = Path(file_path).resolve()
    body = path.read_text(encoding="utf-8").strip()
    title = _title_for(path, body)

    return await notifier.update_document(
        sender_id=sender_id,
        record_id=record_id,
        content=body if body.startswith("# ") else f"# {title}\n\n{body}",
        doc_type="file",
        metadata={
            "title": title,
            "source": SOURCE,
            "file": path.name,
            "updatedAt": _now(),
        },
    )


async def delete_doc(notifier: DNotifier, sender_id: str, record_id: str) -> Any:
    return await notifier.delete_document(sender_id=sender_id, record_id=record_id)
