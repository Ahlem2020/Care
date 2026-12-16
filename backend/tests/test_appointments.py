from datetime import datetime, timedelta, timezone


def test_calendar(client, doctor_token, admin_token):
    api = "/api/appointments"
    doctor = {"Authorization": "Bearer " + doctor_token}
    admin = {"Authorization": "Bearer " + admin_token}
    doc = client.get("/api/auth/me", headers=doctor).json()["id"]
    free = f"{api}/available/{doc}"

    def patient(email):
        info = dict(email=email, full_name="Test Calendar", password="Calendar-testing1!")
        uid = client.post("/api/auth/register", json=info).json()["id"]
        token = client.post("/api/auth/login", data={"username": email, "password": info["password"]})
        return uid, {"Authorization": "Bearer " + token.json()["access_token"]}

    member, first = patient("calendar1@example.org")
    _, second = patient("calendar2@example.org")
    start = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) + timedelta(days=1)
    times = [(start + timedelta(minutes=n)).isoformat() for n in [0, 30, 60]]
    data = {"starts": times}
    assert client.get(api, headers=admin).status_code == 403
    assert client.post(api, headers=first, json=data).status_code == 403
    for invalid in [start - timedelta(days=2), start + timedelta(minutes=2), start + timedelta(days=200)]:
        assert client.post(api, headers=doctor, json={"starts": [invalid.isoformat()]}).status_code == 422
    assert client.post(api, headers=doctor, json=data).status_code == 201
    assert client.post(api, headers=doctor, json=data).status_code == 409
    slots = client.get(free).json()
    assert len(slots) == 3 and set(slots[0]) == {"id", "start"}
    one, two, three = [s["id"] for s in slots]

    def book(slot, headers, old=None):
        return client.post(f"{api}/{slot}/book", headers=headers, json={"replace_id": old}).status_code

    assert client.post(f"{api}/{one}/book", headers=first, json={"doctor_id": doc+1}).status_code == 409
    assert client.post(f"{api}/{one}/book", headers=first, json={"start": times[1]}).status_code == 409
    assert book(one, doctor) == 403
    assert book(one, first) == 200
    assert book(one, second) == 409
    assert client.get(api, headers=second).json() == []
    assert client.delete(f"{api}/{one}", headers=second).status_code == 409
    assert client.delete(f"{api}/{one}", headers=doctor).status_code == 409
    assert book(two, second, one) == 409
    assert book(two, second) == 200
    assert book(two, first, one) == 409
    assert client.get(api, headers=first).json()[0]["id"] == one
    assert book(three, first, one) == 200
    assert client.get(free).json()[0]["id"] == one
    assert client.delete(f"{api}/{two}", headers=second).status_code == 200
    assert client.delete(f"{api}/{three}?expected={member}", headers=doctor).status_code == 200
    assert client.get(api, headers=first).json() == []
    assert client.get("/api/contacts", headers=first).json()[0]["kind"] == "cancelled"
    assert client.delete(f"{api}/{one}", headers=doctor).status_code == 200
    assert book(one, first) == 409  # no booking after the doctor withdraws the slot
    assert len(client.get(free).json()) == 1
    assert client.delete(f"{api}/{two}", headers=doctor).status_code == 200
    assert client.get(free).json() == []
    profile = next(d for d in client.get("/api/contacts/directory").json() if d["id"] == doc)
    assert profile["next"] is None
