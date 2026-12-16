"""WHO / national alert ingestion and matching (MDC-04)."""
from __future__ import annotations

import logging
from datetime import date, datetime
from typing import Any

from sqlalchemy.orm import Session

from .. import models
from .normalize import display_text, search_key

log = logging.getLogger("drugs.alerts")


def _date(value: Any) -> date | None:
    if value in (None, ""):
        return None
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if isinstance(value, datetime):
        return value.date()
    try:
        return datetime.fromisoformat(str(value)[:10]).date()
    except ValueError:
        return None


def import_alerts(
    db: Session,
    rows: list[dict[str, Any]],
    *,
    source: str = "ANPP",
    country: str | None = None,
) -> dict[str, int]:
    created = updated = 0
    for row in rows:
        reference = display_text(row.get("reference"), 120)
        title = display_text(row.get("title"), 255)
        if not reference or not title:
            continue
        alert = (
            db.query(models.DrugAlert)
            .filter_by(source=source, reference=reference)
            .first()
        )
        values = {
            "country": (row.get("country") or country or "").lower()[:2] or None,
            "title": title,
            "detail": display_text(row.get("detail"), 4000) or None,
            "registration_number": display_text(row.get("registration_number"), 80) or None,
            "brand_name": display_text(row.get("brand_name"), 160) or None,
            "dci": display_text(row.get("dci"), 255) or None,
            "lot_pattern": display_text(row.get("lot_pattern"), 120) or None,
            "expires_before": _date(row.get("expires_before")),
            "published_at": _date(row.get("published_at")),
            "url": display_text(row.get("url"), 500) or None,
            "active": bool(row.get("active", True)),
        }
        if alert is None:
            db.add(models.DrugAlert(source=source, reference=reference, **values))
            created += 1
        else:
            for field, value in values.items():
                setattr(alert, field, value)
            updated += 1
    db.commit()
    log.info("drug_alerts_imported", extra={"source": source, "created_count": created, "updated_count": updated})
    return {"created": created, "updated": updated}


def _lot_matches(pattern: str | None, lot: str | None) -> bool:
    if not pattern:
        return True
    if not lot:
        return False
    expected = search_key(pattern)
    actual = search_key(lot)
    return bool(expected) and actual.startswith(expected)


def find_matching_alert(
    db: Session,
    *,
    country: str,
    product: models.DrugProduct | None,
    code: str | None = None,
    lot: str | None,
    expires_on: date | None,
) -> models.DrugAlert | None:
    """Return the most specific active alert matching this presentation.

    An alert can also target an AMM that is no longer in the registry, so the
    submitted code is compared even when ``product`` is ``None``.
    """
    candidates = (
        db.query(models.DrugAlert)
        .filter(models.DrugAlert.active.is_(True))
        .filter(
            (models.DrugAlert.country.is_(None))
            | (models.DrugAlert.country == country)
        )
        .order_by(models.DrugAlert.published_at.desc().nullslast())
        .all()
    )
    product_registration = search_key(product.registration_number) if product else ""
    product_brand = search_key(product.brand_name) if product else ""
    submitted = search_key(code)
    for alert in candidates:
        registration = search_key(alert.registration_number)
        brand = search_key(alert.brand_name)
        if registration:
            if registration != product_registration and registration != submitted:
                continue
        elif brand:
            if brand != product_brand:
                continue
        else:
            continue
        if not _lot_matches(alert.lot_pattern, lot):
            continue
        if alert.expires_before and (expires_on is None or expires_on > alert.expires_before):
            continue
        return alert
    return None
