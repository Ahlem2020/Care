"""National medicines registry import and search.

The registry proves that a presentation is published by the national authority.
It is deliberately *not* an authenticity oracle: without a partner response, the
verification service returns "non vérifiable".
"""
from __future__ import annotations

import csv
import hashlib
import logging
import os
import tempfile
from datetime import date, datetime
from pathlib import Path
from typing import Any

import httpx
from sqlalchemy import func, or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .. import models
from ..config import settings
from ..database import SessionLocal
from .normalize import display_text, fold, search_corpus, search_key

log = logging.getLogger("drugs.catalog")

COUNTRY_NAMES = {"dz": "Algérie"}
COUNTRY_SOURCES = {
    "dz": "Nomenclature nationale des produits pharmaceutiques (MIPH)",
}
BUNDLED_EDITION = "JUIN 2026"
REQUIRED_COLUMNS = {
    "registration_number",
    "brand_name",
    "international_common_name",
    "form",
    "dosage",
    "packaging",
    "laboratories_holding_the_registration_decision",
}


def country_name(code: str) -> str:
    return COUNTRY_NAMES.get(code.lower(), code.upper())


def catalogue_meta(db: Session, country: str) -> dict[str, Any] | None:
    country = country.lower()
    catalogue = db.query(models.DrugCatalogue).filter_by(country=country).first()
    count = db.query(func.count(models.DrugProduct.id)).filter_by(country=country).scalar() or 0
    if not catalogue and not count:
        return None
    return {
        "country": country,
        "country_name": country_name(country),
        "source": catalogue.source if catalogue else COUNTRY_SOURCES.get(country, "Registre national"),
        "source_url": catalogue.source_url if catalogue else None,
        "license": catalogue.license if catalogue else "MIT",
        "edition": catalogue.edition if catalogue else None,
        "checksum": catalogue.checksum if catalogue else None,
        "product_count": count,
        "imported_at": catalogue.imported_at.isoformat() if catalogue and catalogue.imported_at else None,
    }


def _parse_date(value: str | None) -> date | None:
    text = (value or "").strip()
    if not text:
        return None
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
    except ValueError:
        return None


def _read_rows(csv_path: str) -> list[dict[str, str]]:
    with open(csv_path, encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        columns = set(reader.fieldnames or [])
        missing = REQUIRED_COLUMNS - columns
        if missing:
            raise ValueError(f"Colonnes manquantes dans {csv_path}: {', '.join(sorted(missing))}")
        return list(reader)


def import_catalog(
    db: Session,
    csv_path: str | None = None,
    *,
    country: str = "dz",
    source_url: str | None = None,
    edition: str | None = None,
) -> dict[str, Any]:
    """Import or refresh a national catalogue in a single transaction."""
    country = country.lower()
    path = csv_path or settings.resolved_drug_dataset_path
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Fichier de registre introuvable: {path}")

    rows = _read_rows(path)
    if not rows:
        raise ValueError("Le registre importé est vide : import annulé.")
    checksum = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    existing = {
        product.presentation_key: product
        for product in db.query(models.DrugProduct).filter_by(country=country).all()
    }

    seen: set[str] = set()
    created = updated = 0
    for row in rows:
        registration = display_text(row.get("registration_number"), 80)
        registration_key = search_key(registration)
        if not registration_key:
            continue

        brand = display_text(row.get("brand_name"), 160) or "Sans nom"
        dci = display_text(row.get("international_common_name"), 255) or "DCI non renseignée"
        dosage = display_text(row.get("dosage"), 120)
        form = display_text(row.get("form"), 160)
        packaging = display_text(row.get("packaging"), 120)
        presentation_key = search_key(
            "|".join((registration, brand, dosage, packaging))
        )[:200]
        if not presentation_key or presentation_key in seen:
            continue
        seen.add(presentation_key)
        lab = display_text(row.get("laboratories_holding_the_registration_decision"), 200)
        values = {
            "source": "dz_nomenclature" if country == "dz" else "national_nomenclature",
            "source_id": display_text(row.get("id"), 40) or None,
            "registration_number": registration,
            "registration_key": registration_key,
            "presentation_key": presentation_key,
            "code": display_text(row.get("code"), 40) or None,
            "code_key": search_key(row.get("code")) or None,
            "brand_name": brand,
            "brand_key": search_key(brand),
            "dci": dci,
            "dci_key": search_key(dci),
            "form": form or None,
            "dosage": dosage or None,
            "packaging": packaging or None,
            "lab": lab or None,
            "lab_country": display_text(
                row.get("country_of_the_laboratory_holding_the_registration_decision"), 80
            ) or None,
            "schedule": display_text(row.get("list"), 40) or None,
            "medicine_type": display_text(row.get("type"), 20) or None,
            "origin": display_text(row.get("status"), 4) or None,
            "shelf_life": display_text(row.get("shelf_life"), 40) or None,
            "initial_registration_date": _parse_date(row.get("initial_registration_date")),
            "final_registration_date": _parse_date(row.get("final_registration_date")),
            "search_text": search_corpus(
                brand, dci, registration, row.get("code"), lab, dosage, form, packaging
            )[:700],
        }
        product = existing.get(presentation_key)
        if product is None:
            db.add(models.DrugProduct(country=country, **values))
            created += 1
        else:
            changed = False
            for field, value in values.items():
                if getattr(product, field) != value:
                    setattr(product, field, value)
                    changed = True
            if changed:
                updated += 1

    removed = 0
    for key, product in existing.items():
        if key not in seen:
            db.delete(product)
            removed += 1

    count = db.query(func.count(models.DrugProduct.id)).filter_by(country=country).scalar() or 0
    # The count above excludes pending inserts; use the source size after flush.
    db.flush()
    count = db.query(func.count(models.DrugProduct.id)).filter_by(country=country).scalar() or 0
    catalogue = db.query(models.DrugCatalogue).filter_by(country=country).first()
    if catalogue is None:
        catalogue = models.DrugCatalogue(country=country, source=COUNTRY_SOURCES.get(country, "Registre national"))
        db.add(catalogue)
    catalogue.source = COUNTRY_SOURCES.get(country, "Registre national")
    catalogue.source_url = source_url or settings.drug_registry_source_url
    catalogue.license = "MIT"
    catalogue.edition = edition or (BUNDLED_EDITION if country == "dz" else date.today().isoformat())
    catalogue.checksum = checksum
    catalogue.product_count = count
    catalogue.imported_at = datetime.utcnow()
    db.commit()
    log.info(
        "drug_catalog_imported",
        extra={"country": country, "created_count": created, "updated_count": updated,
               "removed_count": removed, "product_total": count},
    )
    return {
        "country": country,
        "created": created,
        "updated": updated,
        "removed": removed,
        "product_count": count,
        "checksum": checksum,
        "edition": catalogue.edition,
    }


def ensure_catalog_loaded(db: Session | None = None) -> dict[str, Any] | None:
    """Populate an empty catalogue from the bundled dataset (idempotent)."""
    owns_session = db is None
    session = db or SessionLocal()
    try:
        count = session.query(func.count(models.DrugProduct.id)).filter_by(country="dz").scalar() or 0
        catalogue = session.query(models.DrugCatalogue).filter_by(country="dz").first()
        if count and (catalogue is None or catalogue.product_count == count):
            return None
        return import_catalog(
            session,
            settings.resolved_drug_dataset_path,
            country="dz",
            source_url=settings.drug_registry_source_url,
            edition=BUNDLED_EDITION,
        )
    except (SQLAlchemyError, OSError, ValueError) as exc:
        session.rollback()
        log.warning("drug_catalog_autoload_skipped", extra={"error": type(exc).__name__})
        return None
    finally:
        if owns_session:
            session.close()


def refresh_catalog(
    country: str = "dz", url: str | None = None, edition: str | None = None
) -> dict[str, Any]:
    """Download a fresh registry export and import it (weekly cron target)."""
    source_url = url or settings.drug_registry_source_url
    with httpx.Client(timeout=60, follow_redirects=True) as client:
        response = client.get(source_url)
        response.raise_for_status()
    payload = response.content
    if len(payload) < 10_000 or b"," not in payload[:10_000]:
        raise ValueError("Le fichier téléchargé ne ressemble pas à un export CSV valide.")

    handle = tempfile.NamedTemporaryFile(suffix=".csv", delete=False)
    try:
        handle.write(payload)
        handle.close()
        incoming = len(_read_rows(handle.name))
        with SessionLocal() as db:
            current = (
                db.query(func.count(models.DrugProduct.id))
                .filter_by(country=country)
                .scalar()
                or 0
            )
            # A truncated upstream export must never wipe the registry.
            if current >= 100 and incoming < current * 0.5:
                raise ValueError(
                    f"Export suspect : {incoming} présentations contre {current} "
                    "en base. Rafraîchissement annulé, registre inchangé."
                )
            return import_catalog(
                db,
                handle.name,
                country=country,
                source_url=source_url,
                edition=edition,
            )
    finally:
        try:
            os.unlink(handle.name)
        except OSError:
            pass


def search_products(
    db: Session,
    *,
    country: str,
    query: str,
    limit: int = 12,
    offset: int = 0,
) -> tuple[list[models.DrugProduct], int]:
    folded = fold(query)
    base = db.query(models.DrugProduct).filter(models.DrugProduct.country == country)
    if folded:
        terms = [term for term in folded.split(" ") if term]
        for term in terms:
            base = base.filter(models.DrugProduct.search_text.ilike(f"%{term}%"))
        exact = search_key(query)
        ranking = or_(
            models.DrugProduct.registration_key == exact,
            models.DrugProduct.brand_key == exact,
            models.DrugProduct.brand_key.like(f"{exact}%"),
        )
    else:
        ranking = models.DrugProduct.brand_key

    total = base.count()
    rows = (
        base.order_by(ranking.desc(), models.DrugProduct.brand_name.asc(), models.DrugProduct.dosage.asc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return rows, total
