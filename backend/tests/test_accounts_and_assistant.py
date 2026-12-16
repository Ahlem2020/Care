import pytest
from starlette.websockets import WebSocketDisconnect

from app.routers import medgemma


@pytest.mark.parametrize(("account", "expected"), [("patient", "patient"), ("applicant", "doctor_pending")])
def test_public_registration_is_isolated(client, account, expected):
    email = f"{account}@example.org"
    data = {"account": account, "email": email, "full_name": "Compte Test", "password": " Test-account1 "}
    if account == "applicant":
        data["specialty"] = "Pédiatrie"
    invalid = client.post("/api/auth/register", json={**data, "role": "doctor"})
    assert invalid.status_code == 422 and data["password"] not in invalid.text
    data["avatar_gender"] = "M"
    data["avatar_variant"] = 3
    data["avatar_accent"] = "teal"
    bad_color = {**data, "avatar_accent": "unknown"}
    assert client.post("/api/auth/register", json=bad_color).status_code == 422
    created = client.post("/api/auth/register", json=data)
    assert created.status_code == 201 and created.json()["role"] == expected
    assert client.post("/api/auth/register", json=data).status_code == 409
    token = client.post("/api/auth/login", data={"username": email, "password": data["password"]}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/auth/me", headers=headers).json()["role"] == expected
    assert created.json()["avatar_gender"] == "M"
    assert created.json()["avatar_variant"] == 3
    url = "/api/auth/me/avatar"
    assert client.patch(url, headers=headers, json={"avatar_gender": "X"}).status_code == 422
    assert client.patch(url, headers=headers, json={"avatar_gender": "F", "role": "admin"}).status_code == 422
    for variant in (0, 5, True):
        bad = {"avatar_gender": "F", "avatar_variant": variant}
        assert client.patch(url, headers=headers, json=bad).status_code == 422
    chosen = {"avatar_gender": "F", "avatar_variant": 4}
    assert client.patch(url, headers=headers, json=chosen).status_code == 200
    assert client.get("/api/auth/me", headers=headers).json()["avatar_variant"] == 4
    for value in ("F", None):
        assert client.patch(url, headers=headers, json={"avatar_gender": value}).status_code == 200
        account_data = client.get("/api/auth/me", headers=headers).json()
        assert account_data["avatar_accent"] == "teal"
        assert account_data["avatar_gender"] == value and account_data["avatar_variant"] == 1
    for path in ("patients", "admin/stats", "files/documents/1", "medgemma/status", "exams/assigned/me"):
        assert client.get(f"/api/{path}", headers=headers).status_code == 403
    with pytest.raises(WebSocketDisconnect), client.websocket_connect(f"/api/messages/ws?token={token}"):
        pytest.fail("Expected staff-only socket")
    assert client.post("/api/auth/logout", headers=headers).status_code == 204


def test_registration_stores_gender_and_country(client):
    data = {"account": "applicant", "email": "dr.country@example.org", "full_name": "Dr. Awa Diop",
            "password": "Country-test1!", "specialty": "Pédiatrie",
            "avatar_gender": "F", "country": "SN"}
    created = client.post("/api/auth/register", json=data)
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["avatar_gender"] == "F"
    assert body["country"] == "sn"

    outside_africa = {**data, "email": "dr.paris@example.org", "country": "fr"}
    assert client.post("/api/auth/register", json=outside_africa).status_code == 422


def test_drafts_are_doctor_only_and_complete(client, admin_token, doctor_token, monkeypatch):
    notes = {"notes": "Entretien de démonstration."}
    url = "/api/medgemma/draft"
    assert client.post(url, json=notes).status_code == 401
    assert client.post(url, json=notes, headers={"Authorization": f"Bearer {admin_token}"}).status_code == 403
    doctor = {"Authorization": f"Bearer {doctor_token}"}
    result = {"done": True, "message": {"content": "Résumé", "thinking": "private"}}
    monkeypatch.setattr(medgemma, "ollama", lambda path, payload: result)
    draft = client.post(url, json=notes, headers=doctor)
    assert draft.json()["draft"] == "Résumé" and "private" not in draft.text
    assert draft.headers["cache-control"] == "no-store"
    result["done_reason"] = "length"
    assert client.post(url, json=notes, headers=doctor).status_code == 502


def test_model_status_and_validation(client, doctor_token, monkeypatch):
    headers = {"Authorization": f"Bearer {doctor_token}"}
    notes = "private notes " * 400
    invalid = client.post("/api/medgemma/draft", json={"notes": notes}, headers=headers)
    assert invalid.status_code == 422 and "private notes" not in invalid.text
    monkeypatch.setattr(medgemma.settings, "medgemma_enabled", False)
    assert client.get("/api/medgemma/status", headers=headers).json()["status"] == "disabled"
    assert client.post("/api/medgemma/draft", json={"notes": "example"}, headers=headers).status_code == 503
    monkeypatch.setattr(medgemma.settings, "medgemma_enabled", True)
    models = []
    monkeypatch.setattr(medgemma, "ollama", lambda path: {"models": models})
    assert client.get("/api/medgemma/status", headers=headers).json()["status"] == "missing"
    models.append({"name": medgemma.settings.medgemma_model})
    assert client.get("/api/medgemma/status", headers=headers).json()["status"] == "installed"
