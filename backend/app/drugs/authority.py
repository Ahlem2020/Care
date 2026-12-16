"""Transmission of suspect reports to the national authority (MDC-07).

When no authority webhook is configured (or the call fails), the report stays in
the local outbox. The API must never tell a user that a report was transmitted
unless the authority endpoint acknowledged it.
"""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

import httpx

from .. import models
from ..config import settings

log = logging.getLogger("drugs.authority")

ReportStatus = Literal["queued", "transmitted", "failed"]


@dataclass(frozen=True)
class TransmissionResult:
    status: ReportStatus
    reference: str | None
    message: str


def build_payload(report: models.DrugReport) -> dict:
    return {
        "schema": "who-gsms/1.0",
        "reference": report.reference,
        "country": report.country,
        "anonymous": report.anonymous,
        "product": {
            "registration_number": report.product.registration_number if report.product else None,
            "brand_name": report.product.brand_name if report.product else report.brand_name,
            "dci": report.product.dci if report.product else report.dci,
        },
        "scanned_code": report.scanned_code,
        "lot": report.lot,
        "expiry": report.expires_on.isoformat() if report.expires_on else None,
        "purchase": {
            "city": report.purchase_city,
            "channel": report.purchase_channel,
            "date": report.purchase_date.isoformat() if report.purchase_date else None,
        },
        "notes": report.notes,
        "photo_attached": bool(report.photo_path),
        "reported_at": report.created_at.isoformat() if report.created_at else None,
    }


def transmit_report(report: models.DrugReport, *, transport: httpx.BaseTransport | None = None) -> TransmissionResult:
    authority = settings.drug_report_authority
    if not settings.drug_report_webhook_configured:
        return TransmissionResult(
            status="queued",
            reference=None,
            message=(
                f"Signalement enregistré. Transmission à l'autorité ({authority}) "
                "en attente de la convention d'échange."
            ),
        )

    payload = build_payload(report)
    headers = {}
    if settings.drug_report_webhook_token:
        headers["Authorization"] = f"Bearer {settings.drug_report_webhook_token}"
    try:
        with httpx.Client(timeout=12, transport=transport) as client:
            if report.photo_path and Path(report.photo_path).is_file():
                with open(report.photo_path, "rb") as photo:
                    response = client.post(
                        settings.drug_report_webhook_url,
                        data={"payload": json.dumps(payload)},
                        files={"photo": (Path(report.photo_path).name, photo, "application/octet-stream")},
                        headers=headers,
                    )
            else:
                response = client.post(
                    settings.drug_report_webhook_url,
                    json=payload,
                    headers=headers,
                )
        response.raise_for_status()
        body = response.json() if response.content else {}
        if not isinstance(body, dict):
            body = {}
    except (httpx.HTTPError, OSError, ValueError, TypeError) as exc:
        log.warning("drug_report_transmission_failed", extra={"error": type(exc).__name__})
        return TransmissionResult(
            status="failed",
            reference=None,
            message=(
                "Signalement enregistré, mais la transmission à l'autorité a échoué. "
                "La référence reste disponible pour un nouvel envoi."
            ),
        )

    authority_reference = body.get("reference") or body.get("case_id")
    return TransmissionResult(
        status="transmitted",
        reference=str(authority_reference)[:120] if authority_reference else None,
        message=f"Signalement transmis à l'autorité ({authority}).",
    )
