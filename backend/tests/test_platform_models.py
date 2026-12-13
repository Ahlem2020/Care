from __future__ import annotations

from uuid import uuid4

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.medinafrica.bases import PlatformBase
from app.medinafrica.platform_models import (
    Account,
    AccountRole,
    Country,
    PractitionerProfile,
    VerificationDecision,
)


@pytest.fixture()
def platform_engine():
    engine = create_engine("sqlite://")

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    PlatformBase.metadata.create_all(engine)
    yield engine
    PlatformBase.metadata.drop_all(engine)
    engine.dispose()


def test_platform_metadata_creates_domain_tables(platform_engine):
    assert set(PlatformBase.metadata.tables) == {
        "countries",
        "accounts",
        "account_roles",
        "practitioner_profiles",
        "verification_decisions",
    }

    for table in PlatformBase.metadata.tables.values():
        for foreign_key in table.foreign_keys:
            assert foreign_key.column.table.metadata is PlatformBase.metadata
        for column in table.columns:
            if column.name.endswith("_at"):
                assert column.type.timezone


def test_account_roles_are_unique_per_global_or_country_scope(platform_engine):
    with Session(platform_engine) as session:
        account = Account(email="doctor@example.test", display_name="Dr Test", password_hash="hash")
        country_a = Country(code="AA", name="Country A")
        country_b = Country(code="BB", name="Country B")
        session.add_all([account, country_a, country_b])
        session.commit()

        session.add(AccountRole(account_id=account.id, role="doctor_verified"))
        session.commit()
        session.add(AccountRole(account_id=account.id, role="doctor_verified"))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(AccountRole(account_id=account.id, role="doctor_verified", country_id=country_a.id))
        session.commit()
        session.add(AccountRole(account_id=account.id, role="doctor_verified", country_id=country_a.id))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(AccountRole(account_id=account.id, role="doctor_verified", country_id=country_b.id))
        session.commit()


def test_phone_first_account_and_contact_constraints(platform_engine):
    with Session(platform_engine) as session:
        country = Country(code="AA", name="Country A")
        session.add(country)
        session.commit()

        patient = Account(
            phone="+21612345678",
            display_name="Phone Patient",
            password_hash=None,
            preferred_language="fr",
            home_country_id=country.id,
            two_factor_enabled=True,
        )
        session.add(patient)
        session.commit()
        assert patient.email is None
        assert patient.password_hash is None
        assert patient.preferred_language == "fr"
        assert patient.home_country_id == country.id
        assert patient.two_factor_enabled is True

        shortest_e164 = Account(
            phone="+1",
            display_name="Short E.164 Patient",
            password_hash=None,
        )
        session.add(shortest_e164)
        session.commit()

        invalid_accounts = [
            Account(display_name="No contact", password_hash=None),
            Account(email="   ", display_name="Blank email", password_hash=None),
            Account(phone="", display_name="Blank phone", password_hash=None),
            Account(phone="+", display_name="Phone without digits", password_hash=None),
            Account(phone="21612345678", display_name="Missing plus", password_hash=None),
            Account(phone="+0123456789", display_name="Invalid country prefix", password_hash=None),
            Account(phone="+21612345678", display_name="Duplicate phone", password_hash=None),
        ]
        for invalid_account in invalid_accounts:
            session.add(invalid_account)
            with pytest.raises(IntegrityError):
                session.commit()
            session.rollback()


def test_account_roles_only_accept_cahier_values(platform_engine):
    allowed_roles = {
        "visitor",
        "patient",
        "caregiver",
        "doctor_pending",
        "doctor_verified",
        "country_verifier",
        "admin",
    }
    with Session(platform_engine) as session:
        account = Account(email="roles@example.test", display_name="Roles", password_hash="hash")
        session.add(account)
        session.commit()

        session.add_all(AccountRole(account_id=account.id, role=role) for role in allowed_roles)
        session.commit()
        session.add(AccountRole(account_id=account.id, role="practitioner"))
        with pytest.raises(IntegrityError):
            session.commit()


def test_practitioner_profile_and_decision_references_are_enforced(platform_engine):
    with Session(platform_engine) as session:
        country = Country(code="AA", name="Country A")
        account = Account(email="doctor@example.test", display_name="Dr Test", password_hash="hash")
        reviewer = Account(email="reviewer@example.test", display_name="Reviewer", password_hash="hash")
        country_check_account = Account(
            email="country-check@example.test",
            display_name="Country check",
            password_hash="hash",
        )
        session.add_all([country, account, reviewer, country_check_account])
        session.commit()

        session.add(
            PractitionerProfile(
                account_id=uuid4(),
                country_id=country.id,
            )
        )
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(
            PractitionerProfile(
                account_id=country_check_account.id,
                country_id=uuid4(),
            )
        )
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        profile = PractitionerProfile(account_id=account.id, country_id=country.id)
        session.add(profile)
        session.commit()
        session.add(
            VerificationDecision(
                practitioner_profile_id=profile.id,
                reviewer_account_id=reviewer.id,
                decision="approved",
            )
        )
        session.commit()

        session.add(
            VerificationDecision(
                practitioner_profile_id=uuid4(),
                reviewer_account_id=reviewer.id,
                decision="rejected",
            )
        )
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(
            VerificationDecision(
                practitioner_profile_id=profile.id,
                reviewer_account_id=uuid4(),
                decision="rejected",
            )
        )
        with pytest.raises(IntegrityError):
            session.commit()
