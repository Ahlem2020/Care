"""File-upload utilities: size + MIME validation, UUID-based storage, atomic write."""
from __future__ import annotations

import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from .config import settings

# Magic bytes for the formats we accept. Cheap defence against MIME spoofing.
_MAGIC: dict[str, list[bytes]] = {
    "application/pdf": [b"%PDF-"],
    "image/jpeg": [b"\xff\xd8\xff"],
    "image/png": [b"\x89PNG\r\n\x1a\n"],
    "image/webp": [b"RIFF"],  # 'RIFF....WEBP'
    "image/heic": [b"ftypheic", b"ftypheix", b"ftyphevc", b"ftypheim"],
}


def _ext_for(mime: str, fallback: str) -> str:
    mapping = {
        "application/pdf": ".pdf",
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/heic": ".heic",
    }
    return mapping.get(mime, fallback or ".bin")


def _check_magic(data: bytes, mime: str) -> bool:
    sigs = _MAGIC.get(mime, [])
    if not sigs:
        return True  # only reject when we know the signature
    head = data[:32]
    if mime == "image/webp":
        return head.startswith(b"RIFF") and data[8:12] == b"WEBP"
    if mime == "image/heic":
        return any(sig in head for sig in sigs)
    return any(head.startswith(sig) for sig in sigs)


async def save_upload(file: UploadFile, *, prefix: str) -> tuple[str, str, int]:
    """Validate and persist an UploadFile. Returns (stored_relative_path, original_name, size)."""
    content_type = (file.content_type or "").lower()
    allowed = settings.allowed_mime_set
    if content_type not in allowed:
        raise HTTPException(415, f"Type de fichier non autorisé ({content_type or 'inconnu'})")

    max_bytes = settings.max_upload_mb * 1024 * 1024
    data = await file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(413, f"Fichier trop volumineux (> {settings.max_upload_mb} Mo)")
    if not data:
        raise HTTPException(400, "Fichier vide")
    if not _check_magic(data, content_type):
        raise HTTPException(415, "Le contenu du fichier ne correspond pas au type déclaré")

    original = (file.filename or "upload").strip().replace("\x00", "")
    original = os.path.basename(original)[:200] or "upload"
    ext = _ext_for(content_type, os.path.splitext(original)[1].lower())

    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    stored_name = f"{prefix}_{uuid.uuid4().hex}{ext}"
    stored_path = Path(settings.upload_dir) / stored_name

    tmp = stored_path.with_suffix(stored_path.suffix + ".part")
    tmp.write_bytes(data)
    os.replace(tmp, stored_path)

    return str(stored_path), original, len(data)
