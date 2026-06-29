import io


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_list_patients_requires_auth(client):
    assert client.get("/api/patients").status_code == 401


def test_doctor_patient_crud_and_isolation(client, doctor_token, admin_token):
    p = client.post("/api/patients", headers=_auth(doctor_token), json={
        "first_name": "Alice", "last_name": "Test",
    })
    assert p.status_code == 201, p.text
    pid = p.json()["id"]

    listed = client.get("/api/patients", headers=_auth(doctor_token)).json()
    assert any(x["id"] == pid for x in listed)

    # Other doctor cannot access this patient. Create one.
    admin_h = _auth(admin_token)
    new_doc = client.post("/api/admin/users", headers=admin_h, json={
        "email": "other@example.com", "full_name": "Other",
        "password": "Strong-Pass-2026!", "role": "doctor", "specialty": "Radiologie",
    })
    assert new_doc.status_code == 201
    other_login = client.post("/api/auth/login",
                              data={"username": "other@example.com", "password": "Strong-Pass-2026!"})
    other_token = other_login.json()["access_token"]
    r = client.get(f"/api/patients/{pid}", headers=_auth(other_token))
    assert r.status_code == 403


def test_upload_rejects_disallowed_mime(client, doctor_token):
    p = client.post("/api/patients", headers=_auth(doctor_token), json={
        "first_name": "Bob", "last_name": "Up",
    })
    pid = p.json()["id"]
    files = {"file": ("evil.exe", io.BytesIO(b"MZ\x90\x00"), "application/x-msdownload")}
    r = client.post(f"/api/patients/{pid}/documents",
                    headers=_auth(doctor_token), files=files)
    assert r.status_code == 415


def test_upload_rejects_mime_spoofing(client, doctor_token):
    p = client.post("/api/patients", headers=_auth(doctor_token), json={
        "first_name": "Charlie", "last_name": "Spoof",
    })
    pid = p.json()["id"]
    # Claims PDF but content is not a PDF
    files = {"file": ("fake.pdf", io.BytesIO(b"not a pdf"), "application/pdf")}
    r = client.post(f"/api/patients/{pid}/documents",
                    headers=_auth(doctor_token), files=files)
    assert r.status_code == 415


def test_upload_accepts_valid_pdf(client, doctor_token):
    p = client.post("/api/patients", headers=_auth(doctor_token), json={
        "first_name": "Dana", "last_name": "Good",
    })
    pid = p.json()["id"]
    pdf_bytes = b"%PDF-1.4\n%fake but magic-valid\n"
    files = {"file": ("scan.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    r = client.post(f"/api/patients/{pid}/documents",
                    headers=_auth(doctor_token), files=files)
    assert r.status_code == 201, r.text
    doc = r.json()
    # Download must require auth and succeed for the owning doctor
    dl = client.get(f"/api/files/documents/{doc['id']}", headers=_auth(doctor_token))
    assert dl.status_code == 200
    assert dl.headers.get("Content-Disposition", "").startswith("attachment")
