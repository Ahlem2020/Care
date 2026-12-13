from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # ---- runtime ----
    app_name: str = "CareLink Santé API"
    environment: Literal["development", "staging", "production"] = "development"
    log_level: str = "INFO"

    # ---- security ----
    secret_key: str = Field(..., min_length=32)
    refresh_secret_key: str = Field(..., min_length=32)
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 14
    password_min_length: int = 10
    max_failed_logins: int = 5
    lockout_minutes: int = 15

    # ---- database ----
    database_url: str  # required, must be postgres+psycopg
    platform_database_url: str | None = None
    health_database_url: str | None = None
    audit_database_url: str | None = None
    db_pool_size: int = 10
    db_max_overflow: int = 20
    db_pool_recycle: int = 1800

    # ---- files ----
    upload_dir: str = "./uploads"
    max_upload_mb: int = 15
    allowed_upload_mime: str = "application/pdf,image/jpeg,image/png,image/webp,image/heic"

    # ---- http / cors ----
    cors_origins: str = ""  # comma-separated; '*' is rejected in production
    rate_limit_login: str = "10/minute"
    rate_limit_default: str = "120/minute"

    # Local, server-side Ollama. Explicit activation outside development.
    medgemma_model: str = "medgemma2:latest"
    medgemma_enabled: bool | None = None
    ollama_port: int = Field(default=11434, ge=1, le=65535)

    # ---- demo data ----
    seed_demo: bool = False

    @field_validator("database_url")
    @classmethod
    def _require_postgres(cls, v: str) -> str:
        if not (v.startswith("postgresql://") or v.startswith("postgresql+")):
            raise ValueError(
                "DATABASE_URL must point to PostgreSQL " "(e.g. postgresql+psycopg://user:pass@host:5432/db)"
            )
        return v

    @field_validator("platform_database_url", "health_database_url", "audit_database_url")
    @classmethod
    def _require_postgres_for_medin_africa(cls, v: str | None) -> str | None:
        if v is not None and not (v.startswith("postgresql://") or v.startswith("postgresql+")):
            raise ValueError("Med'in Africa database URLs must point to PostgreSQL")
        return v

    def resolved_database_url(self, purpose: Literal["platform", "health", "audit"]) -> str:
        configured_url = getattr(self, f"{purpose}_database_url")
        if configured_url:
            return configured_url

        base_url = make_url(self.database_url)
        database_name = base_url.database or "carelink"
        return base_url.set(database=f"{database_name}_{purpose}").render_as_string(hide_password=False)

    @property
    def resolved_platform_database_url(self) -> str:
        return self.resolved_database_url("platform")

    @property
    def resolved_health_database_url(self) -> str:
        return self.resolved_database_url("health")

    @property
    def resolved_audit_database_url(self) -> str:
        return self.resolved_database_url("audit")

    @model_validator(mode="after")
    def _require_separate_medin_africa_databases(self):
        urls = [
            make_url(self.resolved_platform_database_url),
            make_url(self.resolved_health_database_url),
            make_url(self.resolved_audit_database_url),
        ]
        endpoints = {(url.host, url.port, url.database) for url in urls}
        if len(endpoints) != 3:
            raise ValueError(
                "PLATFORM_DATABASE_URL, HEALTH_DATABASE_URL, and AUDIT_DATABASE_URL "
                "must target three distinct databases"
            )
        legacy_url = make_url(self.database_url)
        legacy_endpoint = (legacy_url.host, legacy_url.port, legacy_url.database)
        if legacy_endpoint in endpoints:
            raise ValueError("Med'in Africa database URLs must not target the legacy database")
        return self

    @field_validator("secret_key", "refresh_secret_key")
    @classmethod
    def _no_placeholders(cls, v: str) -> str:
        if "change-me" in v.lower() or v.lower() in {"secret", "changeme"}:
            raise ValueError("SECRET_KEY / REFRESH_SECRET_KEY must not be a placeholder")
        return v

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def allowed_mime_set(self) -> set[str]:
        return {m.strip().lower() for m in self.allowed_upload_mime.split(",") if m.strip()}


settings = Settings()

if settings.is_production:
    if not settings.cors_origin_list or "*" in settings.cors_origin_list:
        raise RuntimeError(
            "CORS_ORIGINS must be an explicit comma-separated list in production "
            "(wildcard '*' is not allowed)."
        )
    if settings.seed_demo:
        raise RuntimeError("SEED_DEMO=true is not allowed in production.")
