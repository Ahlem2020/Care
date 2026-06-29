from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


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

    # ---- demo data ----
    seed_demo: bool = False

    @field_validator("database_url")
    @classmethod
    def _require_postgres(cls, v: str) -> str:
        if not (v.startswith("postgresql://") or v.startswith("postgresql+")):
            raise ValueError(
                "DATABASE_URL must point to PostgreSQL "
                "(e.g. postgresql+psycopg://user:pass@host:5432/db)"
            )
        return v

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
