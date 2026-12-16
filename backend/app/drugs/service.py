"""Verification and report orchestration.

Result vocabulary is fixed by the specification:
  * authenticated  → « Authentifié par le fabricant »
  * not_verifiable → « Non vérifiable »
  * suspect        → « Suspect » (never "signalement transmis" here)

"The report was transmitted" is only ever returned by the report endpoint after
the authority webhook acknowledged receipt.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import secrets
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any

from fastapi import Request
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import models, schemas
from ..config import settings
from .alerts import find_matching_alert
from .auth import authentication_available, provider_label, verify_with_partner
from .authority import TransmissionResult, transmit_report
from .catalog import catalogue_meta, country_name
from .gs1 import parse_gs1
from .normalize import display_text, search_key

log = logging.getLogger("drugs.service")

VERDICT_LABELS = {
    "authenticated": "Authentifié par le fabricant",
    "not_verifiable": "Non vérifiable",
    "suspect": "Suspect",
}
REPORT_LABELS = {
    "queued": "Signalement enregistré — transmission en attente",
    "transmitted": "Suspect, signalement transmis",
    "failed": "Signalement enregistré — transmission à reprendre",
}
DISCLAIMER = (
    "Seule l'autorité nationale du médicament peut confirmer qu'un produit est "
    "authentique ou falsifié. En cas de doute, ne prenez pas le médicament et "
    "consultez un pharmacien ou un médecin."
)
MAX_PHOTO_BYTES = 4 * 1024 * 1024


def _serialise_product(product: models.DrugProduct | None) -> dict | None:
    if product is None:
        return None
    return schemas.DrugProductOut.model_validate(product).model_dump(mode="json")


def _find_products(
    db: Session,
    *,
    country: str,
    code: str,
    product_id: int | None = None,
) -> list[models.DrugProduct]:
    if product_id:
        product = (
            db.query(models.DrugProduct)
            .filter_by(id=product_id, country=country)
            .first()
        )
        return [product] if product else []
    key = search_key(code)
    if not key:
        return []
    return (
        db.query(models.DrugProduct)
        .filter(models.DrugProduct.country == country)
        .filter(
            or_(
                models.DrugProduct.registration_key == key,
                models.DrugProduct.code_key == key,
            )
        )
        .order_by(models.DrugProduct.brand_name.asc(), models.DrugProduct.id.asc())
        .all()
    )


def _find_product(
    db: Session,
    *,
    country: str,
    code: str,
    product_id: int | None = None,
) -> models.DrugProduct | None:
    products = _find_products(
        db, country=country, code=code, product_id=product_id
    )
    return products[0] if products else None


def _request_ip_hash(request: Request | None) -> str | None:
    if request is None:
        return None
    forwarded = request.headers.get("x-forwarded-for")
    ip = (forwarded.split(",")[0].strip() if forwarded else "") or (
        request.client.host if request.client else ""
    )
    if not ip:
        return None
    return hmac.new(settings.secret_key.encode(), ip.encode(), hashlib.sha256).hexdigest()


def _alert_payload(alert: models.DrugAlert | None) -> dict | None:
    if alert is None:
        return None
    return {
        "source": alert.source,
        "reference": alert.reference,
        "title": alert.title,
        "url": alert.url,
        "published_at": alert.published_at.isoformat() if alert.published_at else None,
    }


def verify(
    db: Session,
    data: schemas.DrugVerifyIn,
    request: Request | None = None,
) -> dict[str, Any]:
    country = data.country.lower()
    code = display_text(data.code, 160)
    parsed = parse_gs1(code)
    lot = display_text(data.lot, 80) or (parsed.lot if parsed else None)
    expires_on = data.expiry_date or (parsed.expires_on if parsed else None)
    products = _find_products(
        db, country=country, code=code, product_id=data.product_id
    )
    product = products[0] if products else None
    alert = find_matching_alert(
        db, country=country, product=product, code=code,
        lot=lot, expires_on=expires_on,
    )
    auth = verify_with_partner(
        country=country,
        code=code,
        gtin=parsed.gtin if parsed else None,
        lot=lot,
        expires_on=expires_on,
    )

    registry_check = {
        "id": "registry",
        "label": "Registre national",
        "state": "pass" if product else "fail",
        "detail": (
            f"AMM {product.registration_number} — {product.brand_name} "
            f"{product.dosage or ''} ({product.form or 'forme non précisée'})."
            + (
                f" {len(products)} présentations partagent cette AMM : "
                "précisez le conditionnement."
                if len(products) > 1
                else ""
            )
            if product
            else "Aucune correspondance dans le registre national importé."
        ),
    }
    alert_check = {
        "id": "alerts",
        "label": "Alertes OMS / autorité nationale",
        "state": "fail" if alert else "pass",
        "detail": (
            f"{alert.source} · {alert.reference} — {alert.title}"
            if alert
            else "Aucune alerte active ne correspond à ce produit, ce lot et cette date."
        ),
    }
    if auth.outcome == "authenticated":
        manufacturer_check = {
            "id": "manufacturer",
            "label": "Authentification fabricant",
            "state": "pass",
            "detail": auth.message or f"Code confirmé par {auth.provider or 'le fabricant'}.",
        }
    elif auth.outcome == "suspect":
        manufacturer_check = {
            "id": "manufacturer",
            "label": "Authentification fabricant",
            "state": "fail",
            "detail": auth.message or "Le fabricant signale ce code comme suspect.",
        }
    elif auth.outcome == "unknown":
        manufacturer_check = {
            "id": "manufacturer",
            "label": "Authentification fabricant",
            "state": "warn",
            "detail": auth.message or "Le partenaire ne reconnaît pas ce code.",
        }
    elif auth.outcome == "unavailable":
        manufacturer_check = {
            "id": "manufacturer",
            "label": "Authentification fabricant",
            "state": "warn",
            "detail": auth.message or "Service partenaire indisponible.",
        }
    else:
        manufacturer_check = {
            "id": "manufacturer",
            "label": "Authentification fabricant",
            "state": "unavailable",
            "detail": (
                "Aucun partenaire d'authentification n'est connecté pour ce pays. "
                "L'authenticité ne peut pas être confirmée."
            ),
        }

    if expires_on is None:
        expiry_check = {
            "id": "expiry",
            "label": "Date de péremption",
            "state": "unknown",
            "detail": "Date non renseignée : vérifiez-la sur l'emballage.",
        }
    elif expires_on < date.today():
        expiry_check = {
            "id": "expiry",
            "label": "Date de péremption",
            "state": "warn",
            "detail": f"Médicament périmé depuis le {expires_on.strftime('%d/%m/%Y')}.",
        }
    else:
        expiry_check = {
            "id": "expiry",
            "label": "Date de péremption",
            "state": "pass",
            "detail": f"Péremption {expires_on.strftime('%m/%Y')} non dépassée.",
        }
    checks = [registry_check, alert_check, manufacturer_check, expiry_check]

    if alert:
        verdict, reason = "suspect", "alert_match"
        summary = (
            f"Ce produit correspond à une alerte {alert.source} ({alert.reference}). "
            "Ne le prenez pas. Signalez-le pour que l'autorité nationale puisse agir."
        )
    elif auth.outcome == "suspect":
        verdict, reason = "suspect", "partner_suspect"
        summary = (
            "Le partenaire d'authentification signale ce code comme suspect. "
            "Ne prenez pas ce médicament et signalez-le."
        )
    elif auth.outcome == "authenticated" and product:
        verdict, reason = "authenticated", "partner_authenticated"
        summary = "Le fabricant confirme ce code et ce lot."
        if expires_on and expires_on < date.today():
            summary += " Attention : la date de péremption est dépassée, ne le prenez pas."
    elif auth.outcome == "authenticated" and not product:
        verdict, reason = "not_verifiable", "not_in_registry"
        summary = (
            "Le fabricant reconnaît ce code, mais la présentation n'est pas inscrite "
            "au registre national importé. L'authenticité ne peut pas être confirmée."
        )
    elif auth.outcome == "unavailable":
        verdict, reason = "not_verifiable", "partner_unavailable"
        summary = (
            "Le service d'authentification du fabricant est momentanément indisponible. "
            "Réessayez plus tard ; ne considérez pas ce médicament comme vérifié."
        )
    elif auth.outcome == "unknown":
        verdict, reason = "not_verifiable", "partner_unknown"
        summary = (
            "Le partenaire ne reconnaît pas ce code. Cela ne prouve pas à lui seul "
            "que le médicament est falsifié : vérifiez l'emballage et signalez un doute."
        )
    elif product:
        verdict, reason = "not_verifiable", "partner_not_configured"
        summary = (
            "Cette présentation figure au registre national, mais aucun partenaire "
            "d'authentification n'est connecté pour ce pays. L'authenticité ne peut "
            "pas être confirmée par la plateforme."
        )
    else:
        verdict, reason = "not_verifiable", (
            "gtin_not_in_registry" if parsed else "code_not_found"
        )
        summary = (
            "Aucune correspondance dans le registre national. Cela ne prouve pas que "
            "le médicament est falsifié, mais l'authenticité ne peut pas être confirmée."
        )

    public_id = secrets.token_urlsafe(18)
    check = models.DrugCheck(
        public_id=public_id,
        country=country,
        submitted_code=code,
        gtin=parsed.gtin if parsed else None,
        lot=lot,
        expires_on=expires_on,
        product_id=product.id if product else None,
        registry_match=bool(product),
        verdict=verdict,
        reason=reason,
        auth_provider=auth.provider,
        auth_outcome=auth.outcome,
        auth_reference=auth.reference,
        alert_id=alert.id if alert else None,
        checks_json=json.dumps(checks, ensure_ascii=False),
        ip_hash=_request_ip_hash(request),
    )
    db.add(check)
    db.commit()
    db.refresh(check)

    return {
        "check_id": public_id,
        "verdict": verdict,
        "verdict_label": VERDICT_LABELS[verdict],
        "reason": reason,
        "summary": summary,
        "product": _serialise_product(product),
        "checks": checks,
        "report_suggested": verdict == "suspect",
        "report_allowed": True,
        "authentication": {
            "available": authentication_available(country),
            "provider": auth.provider,
            "outcome": auth.outcome,
        },
        "alert": _alert_payload(alert),
        "checked_at": check.created_at,
        "disclaimer": DISCLAIMER,
    }


def _new_reference(db: Session) -> str:
    for _ in range(8):
        reference = f"SIG-{date.today():%Y%m%d}-{secrets.token_hex(3).upper()}"
        exists = db.query(models.DrugReport.id).filter_by(reference=reference).first()
        if not exists:
            return reference
    raise RuntimeError("Impossible de générer une référence de signalement.")


def _sniff_photo(content: bytes, content_type: str | None) -> str:
    if content.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        return ".webp"
    if len(content) > 12 and content[4:8] == b"ftyp" and content[8:12] in {
        b"heic", b"heix", b"hevc", b"mif1", b"msf1"
    }:
        return ".heic"
    raise ValueError("Photo invalide : formats acceptés JPEG, PNG, WebP ou HEIC.")


def save_report_photo(content: bytes, content_type: str | None) -> str:
    if not content:
        raise ValueError("Photo vide.")
    if len(content) > MAX_PHOTO_BYTES:
        raise ValueError("Photo trop volumineuse (maximum 4 Mo).")
    extension = _sniff_photo(content, content_type)
    folder = Path(settings.upload_dir).resolve() / "drug-reports"
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{uuid.uuid4().hex}{extension}"
    try:
        target.write_bytes(content)
    except OSError as exc:
        raise ValueError("La photo n'a pas pu être enregistrée. Réessayez.") from exc
    return str(target)


def create_report(
    db: Session,
    data: schemas.DrugReportIn,
    *,
    photo: bytes | None = None,
    photo_content_type: str | None = None,
    request: Request | None = None,
    user_id: int | None = None,
) -> dict[str, Any]:
    country = data.country.lower()
    check = None
    if data.check_id:
        check = (
            db.query(models.DrugCheck)
            .filter_by(public_id=data.check_id, country=country)
            .first()
        )
    product = None
    if check and check.product_id:
        product = db.get(models.DrugProduct, check.product_id)
    if product is None and data.code:
        product = _find_product(db, country=country, code=data.code)

    photo_path = None
    if photo:
        photo_path = save_report_photo(photo, photo_content_type)

    anonymous = bool(data.anonymous) or user_id is None
    report = models.DrugReport(
        reference=_new_reference(db),
        check_id=check.id if check else None,
        product_id=product.id if product else None,
        country=country,
        anonymous=anonymous,
        reporter_user_id=user_id if not anonymous else None,
        scanned_code=data.code or (check.submitted_code if check else None),
        lot=data.lot or (check.lot if check else None),
        expires_on=data.expiry_date or (check.expires_on if check else None),
        brand_name=data.brand_name or (product.brand_name if product else None),
        dci=data.dci or (product.dci if product else None),
        purchase_city=data.city,
        purchase_channel=data.channel,
        purchase_date=data.purchase_date,
        notes=data.notes,
        photo_path=photo_path,
        status="received",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    try:
        transmission = transmit_report(report)
    except Exception:  # noqa: BLE001 - the report is stored, never lose its reference
        log.exception("drug_report_transmission_crashed")
        transmission = TransmissionResult(
            status="failed",
            reference=None,
            message=(
                "Signalement enregistré, mais la transmission à l'autorité a échoué. "
                "La référence reste disponible pour un nouvel envoi."
            ),
        )
    report.status = transmission.status
    report.authority_reference = transmission.reference
    report.transmitted_at = datetime.utcnow() if transmission.status == "transmitted" else None
    db.commit()
    db.refresh(report)
    log.info(
        "drug_report_recorded",
        extra={
            "reference": report.reference,
            "status": report.status,
            "country": country,
            "has_photo": bool(photo_path),
        },
    )
    return {
        "reference": report.reference,
        "status": report.status,
        "status_label": REPORT_LABELS[report.status],
        "message": transmission.message,
        "authority": settings.drug_report_authority,
        "city": report.purchase_city,
        "photo_received": bool(report.photo_path),
        "created_at": report.created_at,
    }


def meta(db: Session) -> dict[str, Any]:
    countries = []
    for code in sorted(settings.drug_activated_country_codes):
        catalogue = catalogue_meta(db, code)
        auth_ready = authentication_available(code)
        countries.append({
            "code": code,
            "name": country_name(code),
            "activated": True,
            "registry": catalogue,
            "authentication": {
                "available": auth_ready,
                "provider": provider_label() if auth_ready else None,
                "note": (
                    "Partenaire fabricant connecté."
                    if auth_ready
                    else "Aucun partenaire fabricant connecté : les résultats restent « non vérifiable »."
                ),
            },
            "reporting": {
                "available": True,
                "transmission": (
                    "webhook" if settings.drug_report_webhook_configured else "queue"
                ),
                "authority": settings.drug_report_authority,
                "note": (
                    "Signalements transmis à l'autorité par API."
                    if settings.drug_report_webhook_configured
                    else "Signalements conservés dans la file d'envoi de la plateforme."
                ),
            },
        })
    return {
        "countries": countries,
        "labels": VERDICT_LABELS,
        "report_labels": REPORT_LABELS,
        "disclaimer": DISCLAIMER,
        "limits": {
            "search": settings.rate_limit_drug_search,
            "verify": settings.rate_limit_drug_verify,
            "report": settings.rate_limit_drug_report,
        },
    }
