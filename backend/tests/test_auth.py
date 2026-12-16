def test_login_success(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    assert r.status_code == 200
    j = r.json()
    assert j["token_type"] == "bearer"
    assert j["access_token"]
    assert "refresh_token" not in j  # refresh is an httpOnly cookie now
    assert j["user"]["email"] == "doctor@example.com"
    assert client.cookies.get("cl_refresh")


def test_login_wrong_password(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "wrong-password"})
    assert r.status_code == 401
    assert "incorrect" in r.json()["detail"].lower()


def test_login_unknown_email_is_generic(client):
    r = client.post("/api/auth/login",
                    data={"username": "nope@example.com", "password": "whatever"})
    assert r.status_code == 401
    # Same generic message — never leak account existence
    assert "incorrect" in r.json()["detail"].lower()


def test_me_requires_auth(client):
    assert client.get("/api/auth/me").status_code == 401


def test_me_with_token(client, doctor_token):
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code == 200
    assert r.json()["role"] == "doctor"


def test_refresh_rotates_token(client):
    client.post("/api/auth/login",
                data={"username": "doctor@example.com", "password": "Doctor12345!"})
    rt = client.cookies.get("cl_refresh")
    assert rt
    r2 = client.post("/api/auth/refresh")
    assert r2.status_code == 200
    j2 = r2.json()
    assert j2["access_token"]
    # Refresh token MUST rotate (old one revoked).
    assert client.cookies.get("cl_refresh") != rt
    # Replayed old token must now be rejected.
    client.cookies.set("cl_refresh", rt)
    r3 = client.post("/api/auth/refresh")
    assert r3.status_code == 401


def test_logout_revokes_refresh(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    j = r.json()
    headers = {"Authorization": f"Bearer {j['access_token']}"}
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    assert not client.cookies.get("cl_refresh")
    # Logout must revoke the token server-side too.
    r2 = client.post("/api/auth/refresh")
    assert r2.status_code == 401


def test_admin_user_create_rejects_weak_password(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    r = client.post("/api/admin/users", headers=headers, json={
        "email": "weak@example.com",
        "full_name": "Weak Pass",
        "password": "short",
        "role": "doctor",
    })
    assert r.status_code == 400
    assert "mot de passe" in r.json()["detail"].lower()


def test_admin_user_create_accepts_strong_password(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    r = client.post("/api/admin/users", headers=headers, json={
        "email": "newdoc@example.com",
        "full_name": "Dr. New",
        "password": "Strong-Pass-2026!",
        "role": "doctor",
        "specialty": "Neurologie",
    })
    assert r.status_code == 201


def test_admin_cannot_read_nominative_clinical_data(client, admin_token):
    """An administrator manages accounts/impact, not patient files (RBAC, SEC-04)."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    for path in ("/api/patients", "/api/medical-docs", "/api/exams/assigned/me"):
        assert client.get(path, headers=headers).status_code == 403


def test_doctor_verification_workflow(client, admin_token):
    email = "candidate@example.org"
    registered = client.post("/api/auth/register", json={
        "account": "applicant", "email": email, "full_name": "Dr. Candidate",
        "password": "Candidate1!", "specialty": "Pédiatrie", "country": "sn",
    })
    assert registered.status_code == 201
    uid = registered.json()["id"]
    assert registered.json()["verification_status"] == "pending"

    headers = {"Authorization": f"Bearer {admin_token}"}
    url = f"/api/admin/users/{uid}/verification"
    # A refusal must carry a reason.
    assert client.post(url, headers=headers, json={"decision": "reject"}).status_code == 400
    assert client.post(url, headers=headers, json={"decision": "interview"}).json()[
        "verification_status"] == "interview"
    approved = client.post(url, headers=headers, json={"decision": "approve"})
    assert approved.status_code == 200
    assert approved.json()["role"] == "doctor"
    assert approved.json()["verification_status"] == "verified"

    login = client.post("/api/auth/login", data={"username": email, "password": "Candidate1!"})
    assert login.json()["user"]["role"] == "doctor"
