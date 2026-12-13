import pytest
from starlette.websockets import WebSocketDisconnect

from app.routers import medgemma


@pytest.mark.parametrize(("account", "expected"), [("patient", "patient"), ("applicant", "doctor_pending")])
def test_public_registration_is_isolated(client, account, expected):
    email = f"{account}@example.org"
    data = {"account": account, "email": email, "full_name": "Compte Test", "password": "Test-account1"}
    if account == "applicant":
        data["specialty"] = "Pédiatrie"
    assert client.post("/api/auth/register", json={**data, "role": "doctor"}).status_code == 422
    created = client.post("/api/auth/register", json=data)
    assert created.status_code == 201 and created.json()["role"] == expected
    assert client.post("/api/auth/register", json=data).status_code == 409
    token = client.post("/api/auth/login", data={"username": email, "password": data["password"]}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/auth/me", headers=headers).json()["role"] == expected
    for path in ("patients", "admin/stats", "files/documents/1", "medgemma/status", "exams/assigned/me"):
        assert client.get(f"/api/{path}", headers=headers).status_code == 403
    with pytest.raises(WebSocketDisconnect), client.websocket_connect(f"/api/messages/ws?token={token}"):
        pytest.fail("Expected staff-only socket")
    assert client.post("/api/auth/logout", headers=headers).status_code == 204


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
