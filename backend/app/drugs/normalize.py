"""Text normalisation shared by the drug registry, search and alert matching."""
from __future__ import annotations

import re
import unicodedata

_WHITESPACE = re.compile(r"\s+")
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def strip_control(value: str) -> str:
    return _CONTROL.sub(" ", value or "").strip()


def fold(value: str | None) -> str:
    """Uppercase, accent-folded text suitable for display-independent matching."""
    if not value:
        return ""
    decomposed = unicodedata.normalize("NFKD", value)
    without_marks = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return _WHITESPACE.sub(" ", without_marks).strip().upper()


def search_key(value: str | None) -> str:
    """Compact key used for exact registration / brand / DCI lookups."""
    return _WHITESPACE.sub("", fold(value)).replace("–", "-").replace("—", "-")


def display_text(value: str | None, limit: int | None = None) -> str:
    text = _WHITESPACE.sub(" ", strip_control(value or "")).strip()
    return text[:limit] if limit else text


def search_corpus(*values: str | None) -> str:
    return fold(" ".join(v for v in values if v))
