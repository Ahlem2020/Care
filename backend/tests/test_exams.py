def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_exam_requires_patient_ownership(client, doctor_token, admin_token):
    # Doctor A creates a patient and an exam.
    p = client.post("/api/patients", headers=_auth(doctor_token), json={
        "first_name": "Eve", "last_name": "Idor",
    })
    assert p.status_code == 201, p.text
    pid = p.json()["id"]
    exam = client.post("/api/exams", headers=_auth(doctor_token), json={
        "patient_id": pid, "exam_type": "ECG", "specialty": "Cardiologie",
    })
    assert exam.status_code == 201, exam.text
    eid = exam.json()["id"]

    # A second doctor (created by admin) must not access this patient's exams.
    admin_h = _auth(admin_token)
    new_doc = client.post("/api/admin/users", headers=admin_h, json={
        "email": "other-exam@example.com", "full_name": "Other Exam",
        "password": "Strong-Pass-2026!", "role": "doctor", "specialty": "Radiologie",
    })
    assert new_doc.status_code == 201, new_doc.text
    other_token = client.post("/api/auth/login",
                              data={"username": "other-exam@example.com",
                                    "password": "Strong-Pass-2026!"}).json()["access_token"]

    assert client.get(f"/api/exams/patient/{pid}", headers=_auth(other_token)).status_code == 403
    assert client.post("/api/exams", headers=_auth(other_token), json={
        "patient_id": pid, "exam_type": "ECG", "specialty": "Cardiologie",
    }).status_code == 403
    assert client.get(f"/api/exams/{eid}/suggest", headers=_auth(other_token)).status_code == 403
    assert client.post(f"/api/exams/{eid}/assign", headers=_auth(other_token),
                       json={"doctor_id": 1}).status_code == 403
