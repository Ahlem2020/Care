"""Medicine registry, verification states, alerts and reporting (MDC-01…10)."""
from __future__ import annotations

from datetime import date, timedelta

import httpx
import pytest

from app import models
from app.config import settings
from app.database import SessionLocal
from app.drugs import service
from app.drugs.alerts import import_alerts
from app.drugs.auth import AuthResult, verify_with_partner
from app.drugs.authority import TransmissionResult, transmit_report
from app.drugs.catalog import import_catalog
from app.drugs.dates import parse_expiry
from app.drugs.gs1 import parse_gs1

AMM = "352/01 A 003/06/22"
OTHER_AMM = "352/01 A 004/06/22"


def _verify(client, **overrides):
    payload = {"country": "dz", "code": AMM}
    payload.update(overrides)
    return client.post("/api/drugs/verify", json=payload)


def test_meta_lists_activated_country(client):
    response = client.get("/api/drugs/meta")
    assert response.status_code == 200, response.text
    body = response.json()
    country = next(item for item in body["countries"] if item["code"] == "dz")
    assert country["activated"] is True
    assert country["registry"]["product_count"] == 3
    assert country["authentication"]["available"] is False
    assert country["reporting"]["available"] is True
    assert body["labels"] == {
        "authenticated": "Authentifié par le fabricant",
        "not_verifiable": "Non vérifiable",
        "suspect": "Suspect",
    }
    assert body["report_labels"]["transmitted"] == "Suspect, signalement transmis"
    assert "autorité nationale" in body["disclaimer"]


def test_search_by_brand_amm_and_accent_folding(client):
    branded = client.get("/api/drugs/search", params={"q": "amoxicilline", "limit": 5})
    assert branded.status_code == 200, branded.text
    assert branded.json()["total"] == 1
    assert branded.json()["results"][0]["registration_number"] == OTHER_AMM

    accented = client.get("/api/drugs/search", params={"q": "paracétamol"})
    plain = client.get("/api/drugs/search", params={"q": "paracetamol"})
    assert accented.status_code == plain.status_code == 200
    assert accented.json()["total"] == plain.json()["total"] == 1
    assert plain.json()["results"][0]["brand_name"] == "PARACETAMOL TEST"

    by_amm = client.get("/api/drugs/search", params={"q": AMM})
    assert by_amm.status_code == 200
    assert by_amm.json()["results"][0]["brand_name"] == "PARACETAMOL TEST"

    paged = client.get("/api/drugs/search", params={"q": "test", "limit": 1, "offset": 0})
    assert paged.json()["total"] == 3
    assert len(paged.json()["results"]) == 1


def test_search_rejects_unactivated_country(client):
    response = client.get("/api/drugs/search", params={"q": "paracetamol", "country": "fr"})
    assert response.status_code == 400
    assert "activ" in response.json()["detail"]


def test_empty_registry_export_is_rejected(client, tmp_path):
    empty = tmp_path / "empty.csv"
    empty.write_text(
        "registration_number,brand_name,international_common_name,form,dosage,"
        "packaging,laboratories_holding_the_registration_decision\n",
        encoding="utf-8",
    )
    with SessionLocal() as db:
        with pytest.raises(ValueError, match="vide"):
            import_catalog(db, str(empty), country="dz")
        assert db.query(models.DrugProduct).filter_by(country="dz").count() == 3


def test_registry_match_without_partner_is_not_verifiable(client):
    response = _verify(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["verdict"] == "not_verifiable"
    assert body["verdict_label"] == "Non vérifiable"
    assert body["reason"] == "partner_not_configured"
    assert body["report_suggested"] is False
    assert body["product"]["registration_number"] == AMM
    assert body["authentication"] == {
        "available": False,
        "provider": None,
        "outcome": "not_configured",
    }
    checks = {check["id"]: check for check in body["checks"]}
    assert checks["registry"]["state"] == "pass"
    assert checks["manufacturer"]["state"] == "unavailable"
    assert checks["alerts"]["state"] == "pass"
    assert body["check_id"]


def test_unknown_code_is_not_verifiable_never_authentic(client):
    response = _verify(client, code="00000000000000")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["verdict"] == "not_verifiable"
    assert body["reason"] == "code_not_found"
    assert body["product"] is None
    assert body["report_suggested"] is False


def test_gs1_data_matrix_prefills_lot_expiry_and_never_authenticates(client):
    raw = "]d201012345678901281726053110LOT42"
    response = _verify(client, code=raw)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["verdict"] == "not_verifiable"
    assert body["reason"] == "gtin_not_in_registry"
    checks = {check["id"]: check for check in body["checks"]}
    assert checks["expiry"]["state"] == "warn"  # expiry in the past
    assert "31/05/2026" in checks["expiry"]["detail"]

    with SessionLocal() as db:
        check = db.query(models.DrugCheck).filter_by(public_id=body["check_id"]).one()
        assert check.gtin == "01234567890128"
        assert check.lot == "LOT42"
        assert check.expires_on == date(2026, 5, 31)


def test_active_alert_on_lot_makes_suspect(client):
    reference = "TEST-ALERT-LOT"
    with SessionLocal() as db:
        db.query(models.DrugAlert).filter_by(reference=reference).delete()
        db.add(models.DrugAlert(
            country="dz",
            source="ANPP",
            reference=reference,
            title="Lot falsifié signalé",
            registration_number=AMM,
            lot_pattern="L23",
            published_at=date.today(),
            active=True,
        ))
        db.commit()
    try:
        matched = _verify(client, lot="L23A")
        assert matched.status_code == 200, matched.text
        body = matched.json()
        assert body["verdict"] == "suspect"
        assert body["verdict_label"] == "Suspect"
        assert body["reason"] == "alert_match"
        assert body["report_suggested"] is True
        assert body["alert"]["reference"] == reference

        without_lot = _verify(client)
        assert without_lot.json()["verdict"] == "not_verifiable"

        other_lot = _verify(client, lot="X990")
        assert other_lot.json()["verdict"] == "not_verifiable"
    finally:
        with SessionLocal() as db:
            db.query(models.DrugAlert).filter_by(reference=reference).delete()
            db.commit()


def test_alert_on_amm_absent_from_registry_still_marks_suspect(client):
    reference = "TEST-ALERT-REMOVED"
    missing_amm = "999/99 A 999/99"
    with SessionLocal() as db:
        db.query(models.DrugAlert).filter_by(reference=reference).delete()
        db.add(models.DrugAlert(
            country="dz",
            source="ANPP",
            reference=reference,
            title="AMM retirée du registre",
            registration_number=missing_amm,
            published_at=date.today(),
            active=True,
        ))
        db.commit()
    try:
        response = _verify(client, code=missing_amm)
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["product"] is None
        assert body["verdict"] == "suspect"
        assert body["reason"] == "alert_match"
        assert body["alert"]["reference"] == reference
        checks = {check["id"]: check for check in body["checks"]}
        assert checks["registry"]["state"] == "fail"
        assert checks["alerts"]["state"] == "fail"
    finally:
        with SessionLocal() as db:
            db.query(models.DrugAlert).filter_by(reference=reference).delete()
            db.commit()


def test_partner_authentication_drives_verdict(client, monkeypatch):
    monkeypatch.setattr(settings, "drug_auth_provider", "mpedigree")
    monkeypatch.setattr(settings, "drug_auth_base_url", "https://partner.test")
    monkeypatch.setattr(settings, "drug_auth_api_key", "secret")
    monkeypatch.setattr(settings, "drug_auth_countries", "dz")
    monkeypatch.setattr(
        service,
        "verify_with_partner",
        lambda **_: AuthResult("authenticated", "mPedigree", reference="V-42"),
    )

    authenticated = _verify(client, lot="L2310A")
    body = authenticated.json()
    assert body["verdict"] == "authenticated"
    assert body["verdict_label"] == "Authentifié par le fabricant"
    assert body["reason"] == "partner_authenticated"
    assert body["authentication"]["available"] is True
    assert body["authentication"]["provider"] == "mPedigree"

    monkeypatch.setattr(
        service,
        "verify_with_partner",
        lambda **_: AuthResult("suspect", "mPedigree", message="Code déjà utilisé."),
    )
    suspect = _verify(client, lot="L2310A").json()
    assert suspect["verdict"] == "suspect"
    assert suspect["reason"] == "partner_suspect"
    assert suspect["report_suggested"] is True


def test_partner_adapter_maps_responses(monkeypatch):
    monkeypatch.setattr(settings, "drug_auth_provider", "sproxil")
    monkeypatch.setattr(settings, "drug_auth_base_url", "https://partner.test/")
    monkeypatch.setattr(settings, "drug_auth_api_key", "secret")
    monkeypatch.setattr(settings, "drug_auth_countries", "dz")

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/verify"
        assert request.headers["X-Auth-Provider"] == "sproxil"
        assert request.headers["Authorization"] == "Bearer secret"
        return httpx.Response(200, json={"status": "authentic", "reference": "SP-1"})

    result = verify_with_partner(
        country="dz", code=AMM, gtin=None, lot=None, expires_on=None,
        transport=httpx.MockTransport(handler),
    )
    assert result.outcome == "authenticated"
    assert result.provider == "Sproxil"
    assert result.reference == "SP-1"

    def failing(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"status": "unavailable"})

    unavailable = verify_with_partner(
        country="dz", code=AMM, gtin=None, lot=None, expires_on=None,
        transport=httpx.MockTransport(failing),
    )
    assert unavailable.outcome == "unavailable"


def test_partner_adapter_is_disabled_without_country_agreement(monkeypatch):
    monkeypatch.setattr(settings, "drug_auth_provider", "sproxil")
    monkeypatch.setattr(settings, "drug_auth_base_url", "https://partner.test")
    monkeypatch.setattr(settings, "drug_auth_api_key", "secret")
    monkeypatch.setattr(settings, "drug_auth_countries", "ng")
    result = verify_with_partner(
        country="dz", code=AMM, gtin=None, lot=None, expires_on=None,
    )
    assert result.outcome == "not_configured"


def test_import_alerts_is_idempotent():
    with SessionLocal() as db:
        rows = [{
            "reference": "TEST-IMPORT-1",
            "title": "Alerte de test",
            "country": "dz",
            "brand_name": "PARACETAMOL TEST",
            "published_at": "2026-01-05",
        }]
        try:
            first = import_alerts(db, rows, source="ANPP", country="dz")
            second = import_alerts(db, rows, source="ANPP", country="dz")
            assert first["created"] == 1
            assert second["created"] == 0
            alert = db.query(models.DrugAlert).filter_by(reference="TEST-IMPORT-1").one()
            assert alert.published_at == date(2026, 1, 5)
        finally:
            db.query(models.DrugAlert).filter_by(reference="TEST-IMPORT-1").delete()
            db.commit()


def test_report_is_queued_anonymously_at_city_level(client, monkeypatch):
    monkeypatch.setattr(settings, "drug_report_webhook_url", "")
    response = client.post(
        "/api/drugs/reports",
        data={
            "country": "dz",
            "city": "Alger",
            "channel": "marche",
            "code": AMM,
            "anonymous": "false",
            "notes": "Boîte douteuse",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "queued"
    assert body["status_label"] == "Signalement enregistré — transmission en attente"
    assert body["reference"].startswith("SIG-")
    assert body["city"] == "Alger"
    assert body["photo_received"] is False

    with SessionLocal() as db:
        report = db.query(models.DrugReport).filter_by(reference=body["reference"]).one()
        assert report.anonymous is True
        assert report.reporter_user_id is None
        assert report.purchase_city == "Alger"


def test_report_with_photo_and_transmitted_acknowledgement(client, monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    monkeypatch.setattr(
        service,
        "transmit_report",
        lambda report: TransmissionResult("transmitted", "AUTH-9", "Signalement transmis."),
    )
    response = client.post(
        "/api/drugs/reports",
        data={
            "country": "dz",
            "city": "Oran",
            "channel": "pharmacie",
            "code": AMM,
            "anonymous": "true",
        },
        files={"photo": ("boite.jpg", b"\xff\xd8\xff\xe0" + b"0" * 64, "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "transmitted"
    assert body["status_label"] == "Suspect, signalement transmis"
    assert body["photo_received"] is True
    with SessionLocal() as db:
        report = db.query(models.DrugReport).filter_by(reference=body["reference"]).one()
        assert report.status == "transmitted"
        assert report.authority_reference == "AUTH-9"
        assert report.transmitted_at is not None
        assert report.photo_path and report.photo_path.startswith(str(tmp_path))


def test_report_rejects_invalid_photo_and_future_date(client, monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    monkeypatch.setattr(settings, "drug_report_webhook_url", "")
    invalid_photo = client.post(
        "/api/drugs/reports",
        data={"country": "dz", "city": "Blida", "channel": "autre"},
        files={"photo": ("note.txt", b"not an image", "text/plain")},
    )
    assert invalid_photo.status_code == 400
    assert "Photo invalide" in invalid_photo.json()["detail"]

    future = (date.today() + timedelta(days=1)).isoformat()
    future_date = client.post(
        "/api/drugs/reports",
        data={
            "country": "dz", "city": "Blida", "channel": "autre",
            "purchase_date": future,
        },
    )
    assert future_date.status_code == 422


def test_authority_transmission_contract(monkeypatch):
    monkeypatch.setattr(settings, "drug_report_webhook_url", "https://authority.test/reports")
    monkeypatch.setattr(settings, "drug_report_webhook_token", "token-123")
    monkeypatch.setattr(settings, "drug_report_authority", "ANPP")
    report = models.DrugReport(
        reference="SIG-TEST-1",
        country="dz",
        anonymous=True,
        purchase_city="Constantine",
        purchase_channel="pharmacie",
        scanned_code=AMM,
        status="received",
    )

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/reports"
        assert request.headers["Authorization"] == "Bearer token-123"
        return httpx.Response(200, json={"case_id": "CASE-77"})

    result = transmit_report(report, transport=httpx.MockTransport(handler))
    assert result.status == "transmitted"
    assert result.reference == "CASE-77"

    def failing(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500)

    failed = transmit_report(report, transport=httpx.MockTransport(failing))
    assert failed.status == "failed"
    assert "échoué" in failed.message


def test_search_limit_validation(client):
    assert client.get("/api/drugs/search", params={"q": "a"}).status_code == 422
    assert client.get("/api/drugs/search", params={"q": "test", "limit": 21}).status_code == 422


def test_catalog_import_is_idempotent():
    path = __file__.replace("test_drugs.py", "data/drug-catalogue.csv")
    with SessionLocal() as db:
        result = import_catalog(db, path, country="dz", edition="test-edition")
    assert result["created"] == 0
    assert result["updated"] == 0
    assert result["product_count"] == 3


def test_expiry_and_gs1_parsing():
    assert parse_expiry("2026-02") == date(2026, 2, 28)
    assert parse_expiry("02/2026") == date(2026, 2, 28)
    assert parse_expiry("2026-02-12") == date(2026, 2, 12)
    with pytest.raises(ValueError):
        parse_expiry("2026-13")

    parsed = parse_gs1("]d201012345678901281726053110LOT42")
    assert parsed is not None
    assert parsed.gtin == "01234567890128"
    assert parsed.lot == "LOT42"
    assert parsed.expires_on == date(2026, 5, 31)
    assert parse_gs1("not-a-gs1-code") is None
