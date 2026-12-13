import logging
from collections.abc import Iterator

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from ..config import settings

log = logging.getLogger("medinafrica.database")


def _create_connection(database_url: str) -> tuple[Engine, sessionmaker[Session]]:
    engine = create_engine(
        database_url,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_recycle=settings.db_pool_recycle,
        pool_pre_ping=True,
    )
    factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return engine, factory


platform_engine, PlatformSessionLocal = _create_connection(settings.resolved_platform_database_url)
health_engine, HealthSessionLocal = _create_connection(settings.resolved_health_database_url)
audit_engine, AuditSessionLocal = _create_connection(settings.resolved_audit_database_url)


def get_platform_db() -> Iterator[Session]:
    with PlatformSessionLocal() as db:
        yield db


def get_health_db() -> Iterator[Session]:
    with HealthSessionLocal() as db:
        yield db


def get_audit_db() -> Iterator[Session]:
    with AuditSessionLocal() as db:
        yield db


def ping_database(name: str, engine: Engine) -> bool:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError as exc:
        log.error(
            "database_ping_failed",
            extra={"database": name, "error_type": type(exc).__name__},
        )
        return False


def ping_medin_africa_databases() -> dict[str, bool]:
    return {
        "platform": ping_database("platform", platform_engine),
        "health": ping_database("health", health_engine),
        "audit": ping_database("audit", audit_engine),
    }
