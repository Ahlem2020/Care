"""Test fixtures: temporary SQLite DB + FastAPI TestClient with seeded users.

Note: for production we run PostgreSQL, but the test suite uses SQLite for speed
and isolation. The schema is created from SQLAlchemy metadata (not Alembic),
which is acceptable for unit/smoke tests of HTTP behaviour.
"""
from __future__ import annotations

import os
import tempfile

# Required env vars BEFORE importing the app. Use a postgres-shaped URL so the
# settings validator passes; the actual engine is overridden to SQLite below.
os.environ["ENVIRONMENT"] = "development"
os.environ["SECRET_KEY"] = "test-secret-key-please-ignore-" + "x" * 32
os.environ["REFRESH_SECRET_KEY"] = "test-refresh-key-please-ignore-" + "y" * 32
os.environ["DATABASE_URL"] = "postgresql+psycopg://test:test@localhost:5432/test"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"
os.environ["SEED_DEMO"] = "false"
os.environ["RATE_LIMIT_LOGIN"] = "1000/minute"
os.environ["RATE_LIMIT_DEFAULT"] = "10000/minute"
os.environ["RATE_LIMIT_DRUG_SEARCH"] = "10000/minute"
os.environ["RATE_LIMIT_DRUG_VERIFY"] = "10000/minute"
os.environ["RATE_LIMIT_DRUG_REPORT"] = "10000/hour"
# Tests import a tiny fixture catalogue instead of the 5k-row production export.
os.environ["DRUG_CATALOG_AUTOLOAD"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

_tmp_db = tempfile.NamedTemporaryFile(suffix=".sqlite", delete=False)
_tmp_db.close()
_SQLITE_URL = f"sqlite:///{_tmp_db.name}"

from app import database as _db  # noqa: E402

_test_engine = create_engine(_SQLITE_URL, connect_args={"check_same_thread": False})
_db.engine = _test_engine
_db.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_test_engine)

# ping_db() uses the module-level engine; nothing else to patch.

from app import (
    models,  # noqa: F401, E402  - register tables
    security,  # noqa: E402
)
from app.database import Base  # noqa: E402
from app.drugs.catalog import import_catalog  # noqa: E402
from app.main import app  # noqa: E402

_CATALOGUE = os.path.join(os.path.dirname(__file__), "data", "drug-catalogue.csv")


def _seed_catalogue(db) -> None:
    if db.query(models.DrugCatalogue).first():
        return
    import_catalog(db, _CATALOGUE, country="dz", edition="test-edition")


def _seed_users(db) -> None:
    if db.query(models.User).first():
        return
    db.add_all([
        models.User(email="admin@example.com", full_name="Admin Test", role="admin",
                    hashed_password=security.hash_password("Admin12345!")),
        models.User(email="doctor@example.com", full_name="Dr. Test", role="doctor",
                    specialty="Cardiologie",
                    hashed_password=security.hash_password("Doctor12345!")),
    ])
    db.commit()


@pytest.fixture(scope="session", autouse=True)
def _bootstrap_db():
    Base.metadata.create_all(bind=_test_engine)
    with _db.SessionLocal() as db:
        _seed_users(db)
        _seed_catalogue(db)
    yield
    Base.metadata.drop_all(bind=_test_engine)


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def admin_token(client):
    r = client.post("/api/auth/login",
                    data={"username": "admin@example.com", "password": "Admin12345!"})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture()
def doctor_token(client):
    r = client.post("/api/auth/login",
                    data={"username": "doctor@example.com", "password": "Doctor12345!"})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]
