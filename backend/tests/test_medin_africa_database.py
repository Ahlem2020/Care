import pytest
from pydantic import ValidationError
from sqlalchemy.engine import make_url

from app.config import Settings
from app.medinafrica.database import (
    AuditSessionLocal,
    HealthSessionLocal,
    PlatformSessionLocal,
    audit_engine,
    health_engine,
    platform_engine,
)


def build_settings(**overrides) -> Settings:
    values = {
        "secret_key": "x" * 48,
        "refresh_secret_key": "y" * 48,
        "database_url": "postgresql+psycopg://carelink:carelink@localhost:5432/carelink",
        "platform_database_url": None,
        "health_database_url": None,
        "audit_database_url": None,
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


def test_default_medin_africa_urls_use_distinct_databases():
    config = build_settings()

    database_names = {
        make_url(config.resolved_platform_database_url).database,
        make_url(config.resolved_health_database_url).database,
        make_url(config.resolved_audit_database_url).database,
    }

    assert database_names == {
        "carelink_platform",
        "carelink_health",
        "carelink_audit",
    }


def test_medin_africa_urls_can_be_configured_independently():
    config = build_settings(
        platform_database_url="postgresql+psycopg://app:pw@db:5432/platform",
        health_database_url="postgresql+psycopg://app:pw@health-db:5432/clinical",
        audit_database_url="postgresql+psycopg://audit:pw@audit-db:5432/events",
    )

    assert make_url(config.resolved_platform_database_url).database == "platform"
    assert make_url(config.resolved_health_database_url).database == "clinical"
    assert make_url(config.resolved_audit_database_url).database == "events"


def test_medin_africa_databases_must_not_share_a_database():
    with pytest.raises(ValidationError, match="three distinct databases"):
        build_settings(
            platform_database_url="postgresql+psycopg://app:pw@db:5432/shared",
            health_database_url="postgresql+psycopg://app:pw@db:5432/shared",
            audit_database_url="postgresql+psycopg://app:pw@db:5432/audit",
        )


def test_medin_africa_databases_must_not_target_the_legacy_database():
    with pytest.raises(ValidationError, match="must not target the legacy database"):
        build_settings(
            platform_database_url="postgresql+psycopg://carelink:carelink@localhost:5432/carelink",
        )


def test_medin_africa_database_urls_reject_non_postgresql_schemes():
    with pytest.raises(ValidationError, match="must point to PostgreSQL"):
        build_settings(
            platform_database_url="sqlite:///platform.sqlite",
        )


def test_database_sessions_bind_to_independent_engines():
    engines = {platform_engine, health_engine, audit_engine}

    assert len(engines) == 3
    assert PlatformSessionLocal.kw["bind"] is platform_engine
    assert HealthSessionLocal.kw["bind"] is health_engine
    assert AuditSessionLocal.kw["bind"] is audit_engine
