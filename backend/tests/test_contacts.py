from app import database, models


def test_private_contact_and_consent(client, doctor_token, admin_token):
    base = "/api/contacts"
    doctor = {"Authorization": "Bearer " + doctor_token}
    admin = {"Authorization": "Bearer " + admin_token}
    with database.SessionLocal() as db:
        db.add(models.User(email="otherdoctor@example.org", full_name="Unverified", role="doctor",
                           verification_status="pending", hashed_password="unused"))
        db.commit()
    directory = client.get(base + "/directory").json()
    assert not any(d["name"] == "Unverified" for d in directory)
    doc = next(d for d in directory if d["name"] == "Dr. Test")
    assert not {"email", "phone", "address"} & doc.keys()
    assert client.get(base).status_code == 401
    assert client.get(base, headers=admin).status_code == 403

    def member(email):
        data = dict(email=email, full_name="Test Contact", password="Example-security1!")
        uid = client.post("/api/auth/register", json=data).json()["id"]
        token = client.post("/api/auth/login", data={"username": email, "password": data["password"]})
        return uid, {"Authorization": "Bearer " + token.json()["access_token"]}

    uid, patient = member("contact@example.org")
    _, stranger = member("stranger@example.org")
    to_patient = f"{base}/{uid}"
    to_doctor = f"{base}/{doc['id']}"
    msg = {"kind": "message", "body": "Bonjour"}
    assert client.post(to_patient, headers=doctor, json=msg).status_code == 403
    assert client.post(to_doctor, headers=patient, json={**msg, "body": " "}).status_code == 422
    assert client.post(to_doctor, headers=patient, json=msg).status_code == 201
    assert client.get(to_doctor, headers=stranger).status_code == 404
    assert client.get(base, headers=stranger).json() == []
    assert client.get(base, headers=doctor).json()[0]["status"] == "none"
    assert client.post(to_patient, headers=doctor, json=msg).status_code == 201
    ask = {"kind": "request"}
    assert client.post(to_doctor, headers=patient, json=ask).status_code == 201
    assert client.post(to_doctor, headers=patient, json=ask).status_code == 409
    thread = client.get(base, headers=doctor).json()[0]
    assert thread["unread"] == 2
    assert client.get(to_patient, headers=doctor).json()["items"][0]["body"] == "Bonjour"
    assert client.post(f"{to_patient}/read/{thread['last']}", headers=doctor).status_code == 200
    assert client.get(base, headers=doctor).json()[0]["unread"] == 0
    accept = {"kind": "accepted"}
    assert client.post(to_doctor, headers=patient, json=accept).status_code == 403
    assert client.post(to_patient, headers=doctor, json={"kind": "declined"}).status_code == 201
    assert client.post(to_patient, headers=doctor, json=accept).status_code == 409
    assert client.post(to_doctor, headers=patient, json=ask).status_code == 201
    assert client.post(to_patient, headers=doctor, json=accept).status_code == 201
    assert client.post(to_patient, headers=doctor, json=accept).status_code == 409
    assert client.get(base, headers=patient).json()[0]["status"] == "accepted"
    records = client.get("/api/patients", headers=doctor).json()
    assert len([r for r in records if r["last_name"] == "Contact"]) == 1
    assert client.get("/api/patients", headers=patient).status_code == 403
