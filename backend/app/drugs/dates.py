"""Expiry-date parsing for GS1 DataMatrix values and manual month input."""
from __future__ import annotations

import calendar
import re
from datetime import date

_MONTH = re.compile(r"^(\d{4})[-/](\d{1,2})$")
_DAY = re.compile(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$")
_SLASHED_MONTH = re.compile(r"^(\d{1,2})[-/](\d{4})$")


def parse_expiry(value: str | None) -> date | None:
    """Parse ``YYYY-MM``, ``YYYY-MM-DD`` or ``MM/YYYY``.

    A month-only expiry is stored on the last day of that month, which is how
    printed medicine expiries are read in practice.
    """
    if value is None:
        return None
    text = value.strip()
    if not text:
        return None
    match = _DAY.match(text)
    if match:
        year, month, day = (int(part) for part in match.groups())
        return _checked_date(year, month, day)
    match = _MONTH.match(text)
    if match:
        year, month = (int(part) for part in match.groups())
        return _last_day(year, month)
    match = _SLASHED_MONTH.match(text)
    if match:
        month, year = (int(part) for part in match.groups())
        return _last_day(year, month)
    raise ValueError("Date invalide. Utilisez AAAA-MM ou AAAA-MM-JJ.")


def _checked_date(year: int, month: int, day: int) -> date:
    if not 1990 <= year <= 2100:
        raise ValueError("Année hors limites.")
    try:
        return date(year, month, day)
    except ValueError as exc:
        raise ValueError("Date invalide.") from exc


def _last_day(year: int, month: int) -> date:
    if not 1990 <= year <= 2100 or not 1 <= month <= 12:
        raise ValueError("Date invalide.")
    return date(year, month, calendar.monthrange(year, month)[1])


def format_expiry(value: date | None) -> str | None:
    return value.isoformat() if value else None


def parse_gs1_expiry(value: str) -> date | None:
    """GS1 AI 17 uses YYMMDD; day ``00`` means the last day of the month."""
    if len(value) != 6 or not value.isdigit():
        return None
    year_2, month, day = int(value[:2]), int(value[2:4]), int(value[4:])
    year = 2000 + year_2 if year_2 < 50 else 1900 + year_2
    if not 1 <= month <= 12:
        return None
    if day == 0:
        return _last_day(year, month)
    try:
        return date(year, month, day)
    except ValueError:
        return None
