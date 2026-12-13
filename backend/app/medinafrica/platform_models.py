"""Platform-domain models.

These tables contain account and practitioner-verification metadata only. Clinical
records and uploaded identity documents belong to their respective data stores.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .bases import PlatformBase


def _utc_now() -> datetime:
    return datetime.now(UTC)


class Country(PlatformBase):
    __tablename__ = "countries"
    __table_args__ = (
        UniqueConstraint("code", name="uq_countries_code"),
        CheckConstraint("length(code) = 2", name="ck_countries_code_length"),
        CheckConstraint("length(trim(name)) > 0", name="ck_countries_name_nonempty"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    code: Mapped[str] = mapped_column(String(2), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
        onupdate=_utc_now,
        server_default=func.now(),
    )

    account_roles: Mapped[list[AccountRole]] = relationship(back_populates="country")
    home_accounts: Mapped[list[Account]] = relationship(back_populates="home_country")
    practitioner_profiles: Mapped[list[PractitionerProfile]] = relationship(back_populates="country")


_PHONE_NON_DIGITS = "phone"
for _digit in "0123456789":
    _PHONE_NON_DIGITS = f"replace({_PHONE_NON_DIGITS}, '{_digit}', '')"


class Account(PlatformBase):
    __tablename__ = "accounts"
    __table_args__ = (
        UniqueConstraint("email", name="uq_accounts_email"),
        UniqueConstraint("phone", name="uq_accounts_phone"),
        CheckConstraint(
            "email IS NOT NULL OR phone IS NOT NULL",
            name="ck_accounts_email_or_phone_required",
        ),
        CheckConstraint(
            "email IS NULL OR length(trim(email)) > 0",
            name="ck_accounts_email_nonempty_when_present",
        ),
        CheckConstraint(
            "phone IS NULL OR (length(phone) BETWEEN 2 AND 16 "
            "AND substr(phone, 1, 1) = '+' "
            "AND substr(phone, 2, 1) BETWEEN '1' AND '9' "
            f"AND length({_PHONE_NON_DIGITS}) = 1)",
            name="ck_accounts_phone_e164",
        ),
        CheckConstraint(
            "password_hash IS NULL OR length(trim(password_hash)) > 0",
            name="ck_accounts_password_hash_nonempty_when_present",
        ),
        CheckConstraint("length(trim(display_name)) > 0", name="ck_accounts_display_name_nonempty"),
        CheckConstraint(
            "status IN ('active', 'disabled', 'locked')",
            name="ck_accounts_status",
        ),
        Index("ix_accounts_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(16), nullable=True)
    display_name: Mapped[str] = mapped_column(String(160), nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    preferred_language: Mapped[str] = mapped_column(
        String(16), nullable=False, default="en", server_default="en"
    )
    home_country_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("countries.id", ondelete="RESTRICT"), nullable=True
    )
    two_factor_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active", server_default="active")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
        onupdate=_utc_now,
        server_default=func.now(),
    )

    roles: Mapped[list[AccountRole]] = relationship(back_populates="account", cascade="all, delete-orphan")
    practitioner_profile: Mapped[PractitionerProfile | None] = relationship(
        back_populates="account", cascade="all, delete-orphan", uselist=False
    )
    verification_decisions: Mapped[list[VerificationDecision]] = relationship(
        back_populates="reviewer", foreign_keys="VerificationDecision.reviewer_account_id"
    )
    home_country: Mapped[Country | None] = relationship(back_populates="home_accounts")


class AccountRole(PlatformBase):
    __tablename__ = "account_roles"
    __table_args__ = (
        UniqueConstraint("account_id", "role", "country_id", name="uq_account_roles_account_role_country"),
        CheckConstraint(
            "role IN ('visitor', 'patient', 'caregiver', 'doctor_pending', "
            "'doctor_verified', 'country_verifier', 'admin')",
            name="ck_account_roles_role",
        ),
        Index(
            "uq_account_roles_global_scope",
            "account_id",
            "role",
            unique=True,
            sqlite_where=text("country_id IS NULL"),
            postgresql_where=text("country_id IS NULL"),
        ),
        Index("ix_account_roles_country_role", "country_id", "role"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    account_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False
    )
    role: Mapped[str] = mapped_column(String(40), nullable=False)
    country_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("countries.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )

    account: Mapped[Account] = relationship(back_populates="roles")
    country: Mapped[Country | None] = relationship(back_populates="account_roles")


class PractitionerProfile(PlatformBase):
    __tablename__ = "practitioner_profiles"
    __table_args__ = (
        UniqueConstraint("account_id", name="uq_practitioner_profiles_account"),
        UniqueConstraint(
            "country_id", "professional_license_number", name="uq_practitioner_profiles_country_license"
        ),
        CheckConstraint(
            "status IN ('pending', 'verified', 'rejected', 'suspended')",
            name="ck_practitioner_profiles_status",
        ),
        Index("ix_practitioner_profiles_country_status", "country_id", "status"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    account_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False
    )
    country_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("countries.id", ondelete="RESTRICT"), nullable=False
    )
    professional_license_number: Mapped[str | None] = mapped_column(String(100), nullable=True)
    specialty: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending", server_default="pending"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
        onupdate=_utc_now,
        server_default=func.now(),
    )

    account: Mapped[Account] = relationship(back_populates="practitioner_profile")
    country: Mapped[Country] = relationship(back_populates="practitioner_profiles")
    verification_decisions: Mapped[list[VerificationDecision]] = relationship(
        back_populates="practitioner_profile", cascade="all, delete-orphan"
    )


class VerificationDecision(PlatformBase):
    __tablename__ = "verification_decisions"
    __table_args__ = (
        CheckConstraint(
            "decision IN ('approved', 'rejected', 'changes_requested')",
            name="ck_verification_decisions_decision",
        ),
        Index(
            "ix_verification_decisions_profile_created",
            "practitioner_profile_id",
            "created_at",
        ),
        Index("ix_verification_decisions_reviewer", "reviewer_account_id"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    practitioner_profile_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("practitioner_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    reviewer_account_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("accounts.id", ondelete="RESTRICT"), nullable=False
    )
    decision: Mapped[str] = mapped_column(String(24), nullable=False)
    reason_code: Mapped[str | None] = mapped_column(String(60), nullable=True)
    decided_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, server_default=func.now()
    )

    practitioner_profile: Mapped[PractitionerProfile] = relationship(back_populates="verification_decisions")
    reviewer: Mapped[Account] = relationship(
        back_populates="verification_decisions", foreign_keys=[reviewer_account_id]
    )
