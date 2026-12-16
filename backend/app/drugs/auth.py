"""Manufacturer-authentication adapter (MDC-02).

No public, self-serve mPedigree / Sproxil / PharmaSecure endpoint is connected in
this deployment. The adapter therefore exposes a single documented contract and
returns ``not_configured`` until an operator adds a signed partner endpoint and
credentials. It never guesses an authenticity result.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date
from typing import Literal

import httpx

from ..config import settings

log = logging.getLogger("drugs.auth")

AuthOutcome = Literal["authenticated", "suspect", "unknown", "unavailable", "not_configured"]

PROVIDER_LABELS = {
    "mpedigree": "mPedigree",
    "sproxil": "Sproxil",
    "pharmasecure": "PharmaSecure",
}
_STATUS_MAP: dict[str, AuthOutcome] = {
    "authentic": "authenticated",
    "authenticated": "authenticated",
    "genuine": "authenticated",
    "verified": "authenticated",
    "suspect": "suspect",
    "counterfeit": "suspect",
    "falsified": "suspect",
    "unknown": "unknown",
    "not_found": "unknown",
    "unavailable": "unavailable",
}


@dataclass(frozen=True)
class AuthResult:
    outcome: AuthOutcome
    provider: str | None
    reference: str | None = None
    message: str | None = None


def provider_label(provider: str | None = None) -> str | None:
    name = provider or settings.drug_auth_provider
    return PROVIDER_LABELS.get(name)


def authentication_available(country: str) -> bool:
    return bool(
        settings.drug_auth_configured
        and country.lower() in settings.drug_auth_country_codes
    )


def verify_with_partner(
    *,
    country: str,
    code: str,
    gtin: str | None,
    lot: str | None,
    expires_on: date | None,
    transport: httpx.BaseTransport | None = None,
) -> AuthResult:
    country = country.lower()
    if not authentication_available(country):
        return AuthResult(
            outcome="not_configured",
            provider=provider_label(),
            message="Aucun partenaire d'authentification n'est connecté pour ce pays.",
        )

    payload = {
        "country": country,
        "code": code,
        "gtin": gtin,
        "lot": lot,
        "expiry": expires_on.isoformat() if expires_on else None,
    }
    headers = {
        "Authorization": f"Bearer {settings.drug_auth_api_key}",
        "X-Auth-Provider": settings.drug_auth_provider,
    }
    url = settings.drug_auth_base_url.rstrip("/") + "/verify"
    try:
        with httpx.Client(
            timeout=settings.drug_auth_timeout_seconds,
            transport=transport,
        ) as client:
            response = client.post(url, json=payload, headers=headers)
        if response.status_code == 404:
            return AuthResult("unknown", provider_label(), message="Code inconnu du partenaire.")
        response.raise_for_status()
        body = response.json()
    except (httpx.HTTPError, ValueError, TypeError) as exc:
        log.warning("drug_auth_unavailable", extra={"error": type(exc).__name__})
        return AuthResult(
            outcome="unavailable",
            provider=provider_label(),
            message="Le service d'authentification est momentanément indisponible.",
        )
    if not isinstance(body, dict):
        log.warning("drug_auth_invalid_payload")
        return AuthResult(
            outcome="unavailable",
            provider=provider_label(),
            message="Réponse inattendue du service d'authentification.",
        )

    raw_status = str(body.get("status") or body.get("result") or "").strip().lower()
    outcome = _STATUS_MAP.get(raw_status, "unavailable")
    reference = body.get("reference") or body.get("verification_id")
    message = body.get("message")
    return AuthResult(
        outcome=outcome,
        provider=provider_label(),
        reference=str(reference)[:120] if reference else None,
        message=str(message)[:300] if message else None,
    )
