from datetime import datetime, timezone
from uuid import UUID, uuid4

import pytest
from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.medinafrica.audit_models import AuditEvent
from app.medinafrica.bases import AuditBase, HealthBase
from app.medinafrica.health_models import ConsentRecord, PatientRecord


@pytest.fixture()
def sqlite_engine():
    engine = create_engine("sqlite://")
    HealthBase.metadata.create_all(engine)
    AuditBase.metadata.create_all(engine)
    yield engine
    AuditBase.metadata.drop_all(engine)
    HealthBase.metadata.drop_all(engine)
    engine.dispose()


def test_health_and_audit_metadata_create_on_sqlite(sqlite_engine):
    health_tables = set(inspect(sqlite_engine).get_table_names())
    assert {"patient_records", "consent_records", "audit_events"} <= health_tables

    patient_columns = {
        column["name"]: column for column in inspect(sqlite_engine).get_columns("patient_records")
    }
    assert patient_columns["id"]["primary_key"] == 1
    assert patient_columns["encrypted_demographic_payload"]["nullable"] is False
    assert patient_columns["encryption_key_version"]["nullable"] is False
    assert patient_columns["platform_account_id"]["nullable"] is False
    assert patient_columns["country"]["nullable"] is False

    consent_fks = inspect(sqlite_engine).get_foreign_keys("consent_records")
    assert [fk["referred_table"] for fk in consent_fks] == ["patient_records"]
    assert inspect(sqlite_engine).get_foreign_keys("patient_records") == []
    assert inspect(sqlite_engine).get_foreign_keys("audit_events") == []

    assert PatientRecord.__table__.c.id.type.python_type is UUID
    assert PatientRecord.__table__.c.platform_account_id.type.python_type is UUID
    assert PatientRecord.__table__.c.encrypted_demographic_payload.type.python_type is bytes
    assert PatientRecord.__table__.c.created_at.type.timezone is True
    assert ConsentRecord.__table__.c.granted_at.type.timezone is True
    assert AuditEvent.__table__.c.timestamp.type.timezone is True


def test_consent_can_be_revoked(sqlite_engine):
    granted_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    revoked_at = datetime(2026, 2, 1, tzinfo=timezone.utc)
    platform_account_id = uuid4()
    with Session(sqlite_engine) as session:
        patient = PatientRecord(
            platform_account_id=platform_account_id,
            encrypted_demographic_payload=b"ciphertext",
            encryption_key_version="v1",
            country="KE",
        )
        session.add(patient)
        session.flush()
        consent = ConsentRecord(
            patient_id=patient.id,
            consent_type="ai_processing",
            scope="clinical decision support",
            policy_version="ai-2026-01",
            granted_at=granted_at,
        )
        data_consent = ConsentRecord(
            patient_id=patient.id,
            consent_type="data_processing",
            scope="care coordination",
            policy_version="privacy-2026-01",
            granted_at=granted_at,
        )
        session.add_all((consent, data_consent))
        session.commit()

        consent.revoked_at = revoked_at
        session.commit()
        session.refresh(consent)
        session.refresh(data_consent)
        session.refresh(patient)

        assert patient.platform_account_id == platform_account_id
        assert patient.created_at is not None
        assert consent.consent_type == "ai_processing"
        assert consent.scope == "clinical decision support"
        assert consent.policy_version == "ai-2026-01"
        assert consent.revoked_at is not None
        assert consent.revoked_at.replace(tzinfo=timezone.utc) == revoked_at
        assert data_consent.consent_type == "data_processing"
        assert data_consent.scope == "care coordination"
        assert data_consent.policy_version == "privacy-2026-01"
        assert data_consent.revoked_at is None

        session.add(
            ConsentRecord(
                patient_id=patient.id,
                consent_type="ai_processing",
                scope=" ",
                policy_version="ai-2026-01",
                granted_at=granted_at,
            )
        )
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()


@pytest.mark.parametrize("operation", ("update", "delete"))
def test_audit_events_reject_orm_mutation(sqlite_engine, operation):
    with Session(sqlite_engine) as session:
        audit_event = AuditEvent(
            actor_id="user-1",
            resource_type="patient",
            resource_id="patient-1",
            action="read",
            reason="care coordination",
            ip_address="192.0.2.10",
        )
        session.add(audit_event)
        session.commit()

        if operation == "update":
            audit_event.action = "delete"
        else:
            session.delete(audit_event)

        with pytest.raises(ValueError, match="immutable"):
            session.flush()
