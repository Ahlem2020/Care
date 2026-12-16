"""Minimal GS1 DataMatrix parser (AI 01 GTIN, 10 lot, 17 expiry)."""
from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

from .dates import parse_gs1_expiry

_GS1_FNC1 = "\x1d"
_SYMBOLOGY_PREFIX = re.compile(r"^\](?:d2|Q3|d1)")


@dataclass(frozen=True)
class GS1Code:
    gtin: str
    lot: str | None
    expires_on: date | None


def parse_gs1(raw: str | None) -> GS1Code | None:
    """Return parsed GS1 fields, or ``None`` when the value is not AI 01 data.

    Supports both FNC1-separated and concatenated DataMatrix payloads as read
    by browser ``BarcodeDetector`` implementations.
    """
    if not raw:
        return None
    value = _SYMBOLOGY_PREFIX.sub("", raw.strip())
    value = value.replace("\x1e", _GS1_FNC1)
    if not value.startswith("01") or len(value) < 16:
        return None
    gtin = value[2:16]
    if not gtin.isdigit():
        return None

    rest = value[16:].lstrip(_GS1_FNC1)
    lot = _read_lot(rest)
    expiry = _read_expiry(rest)
    return GS1Code(gtin=gtin, lot=lot, expires_on=expiry)


def _read_expiry(rest: str) -> date | None:
    if _GS1_FNC1 in rest:
        for segment in rest.split(_GS1_FNC1):
            if segment.startswith("17") and len(segment) >= 8:
                return parse_gs1_expiry(segment[2:8])
        return None
    match = re.search(r"17(\d{6})", rest)
    return parse_gs1_expiry(match.group(1)) if match else None


def _read_lot(rest: str) -> str | None:
    if _GS1_FNC1 in rest:
        for segment in rest.split(_GS1_FNC1):
            if segment.startswith("10") and len(segment) > 2:
                return segment[2:].strip()[:80] or None
        return None
    marker = rest.find("10")
    if marker == -1:
        return None
    tail = rest[marker + 2:]
    expiry_at = tail.find("17")
    if expiry_at > 0:
        tail = tail[:expiry_at]
    return tail.strip()[:80] or None
