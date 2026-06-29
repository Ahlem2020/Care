def test_login_success(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    assert r.status_code == 200
    j = r.json()
    assert j["token_type"] == "bearer"
    assert j["access_token"]
    assert j["refresh_token"]
    assert j["user"]["email"] == "doctor@example.com"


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
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    j = r.json()
    rt = j["refresh_token"]
    r2 = client.post("/api/auth/refresh", json={"refresh_token": rt})
    assert r2.status_code == 200
    j2 = r2.json()
    # Refresh token MUST rotate (old one revoked).
    assert j2["refresh_token"] != rt
    assert j2["access_token"]
    # Old refresh token must now be rejected
    r3 = client.post("/api/auth/refresh", json={"refresh_token": rt})
    assert r3.status_code == 401


def test_logout_revokes_refresh(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    j = r.json()
    headers = {"Authorization": f"Bearer {j['access_token']}"}
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    r2 = client.post("/api/auth/refresh", json={"refresh_token": j["refresh_token"]})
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
