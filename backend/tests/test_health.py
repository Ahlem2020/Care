def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert "env" in body


def test_ready(client):
    r = client.get("/api/ready")
    assert r.status_code == 200
    body = r.json()
    assert body["database"] is True


def test_request_id_header(client):
    r = client.get("/api/health")
    assert r.headers.get("X-Request-ID")


def test_security_headers(client):
    r = client.get("/api/health")
    assert r.headers.get("X-Content-Type-Options") == "nosniff"
    assert r.headers.get("X-Frame-Options") == "DENY"
    assert r.headers.get("Referrer-Policy") == "no-referrer"
