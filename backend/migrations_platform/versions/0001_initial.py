"""Create the Med'in Africa platform schema.

Revision ID: 0001_initial
Revises:
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


_PHONE_NON_DIGITS = "phone"
for _digit in "0123456789":
    _PHONE_NON_DIGITS = f"replace({_PHONE_NON_DIGITS}, '{_digit}', '')"


def upgrade() -> None:
    op.create_table(
        "countries",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("code", sa.String(length=2), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("length(code) = 2", name="ck_countries_code_length"),
        sa.CheckConstraint("length(trim(name)) > 0", name="ck_countries_name_nonempty"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code", name="uq_countries_code"),
    )
    op.create_table(
        "accounts",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=True),
        sa.Column("phone", sa.String(length=16), nullable=True),
        sa.Column("display_name", sa.String(length=160), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column("preferred_language", sa.String(length=16), server_default="en", nullable=False),
        sa.Column("home_country_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("two_factor_enabled", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="active", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "email IS NOT NULL OR phone IS NOT NULL",
            name="ck_accounts_email_or_phone_required",
        ),
        sa.CheckConstraint(
            "email IS NULL OR length(trim(email)) > 0",
            name="ck_accounts_email_nonempty_when_present",
        ),
        sa.CheckConstraint(
            "phone IS NULL OR (length(phone) BETWEEN 2 AND 16 "
            "AND substr(phone, 1, 1) = '+' "
            "AND substr(phone, 2, 1) BETWEEN '1' AND '9' "
            f"AND length({_PHONE_NON_DIGITS}) = 1)",
            name="ck_accounts_phone_e164",
        ),
        sa.CheckConstraint(
            "password_hash IS NULL OR length(trim(password_hash)) > 0",
            name="ck_accounts_password_hash_nonempty_when_present",
        ),
        sa.CheckConstraint("length(trim(display_name)) > 0", name="ck_accounts_display_name_nonempty"),
        sa.CheckConstraint(
            "status IN ('active', 'disabled', 'locked')",
            name="ck_accounts_status",
        ),
        sa.ForeignKeyConstraint(["home_country_id"], ["countries.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email", name="uq_accounts_email"),
        sa.UniqueConstraint("phone", name="uq_accounts_phone"),
    )
    op.create_index("ix_accounts_status", "accounts", ["status"], unique=False)
    op.create_table(
        "account_roles",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("account_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("role", sa.String(length=40), nullable=False),
        sa.Column("country_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "role IN ('visitor', 'patient', 'caregiver', 'doctor_pending', "
            "'doctor_verified', 'country_verifier', 'admin')",
            name="ck_account_roles_role",
        ),
        sa.ForeignKeyConstraint(["account_id"], ["accounts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["country_id"], ["countries.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("account_id", "role", "country_id", name="uq_account_roles_account_role_country"),
    )
    op.create_index(
        "uq_account_roles_global_scope",
        "account_roles",
        ["account_id", "role"],
        unique=True,
        postgresql_where=sa.text("country_id IS NULL"),
    )
    op.create_index(
        "ix_account_roles_country_role",
        "account_roles",
        ["country_id", "role"],
        unique=False,
    )
    op.create_table(
        "practitioner_profiles",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("account_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("country_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("professional_license_number", sa.String(length=100), nullable=True),
        sa.Column("specialty", sa.String(length=120), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="pending", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('pending', 'verified', 'rejected', 'suspended')",
            name="ck_practitioner_profiles_status",
        ),
        sa.ForeignKeyConstraint(["account_id"], ["accounts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["country_id"], ["countries.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("account_id", name="uq_practitioner_profiles_account"),
        sa.UniqueConstraint(
            "country_id",
            "professional_license_number",
            name="uq_practitioner_profiles_country_license",
        ),
    )
    op.create_index(
        "ix_practitioner_profiles_country_status",
        "practitioner_profiles",
        ["country_id", "status"],
        unique=False,
    )
    op.create_table(
        "verification_decisions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("practitioner_profile_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("reviewer_account_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("decision", sa.String(length=24), nullable=False),
        sa.Column("reason_code", sa.String(length=60), nullable=True),
        sa.Column("decided_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "decision IN ('approved', 'rejected', 'changes_requested')",
            name="ck_verification_decisions_decision",
        ),
        sa.ForeignKeyConstraint(
            ["practitioner_profile_id"],
            ["practitioner_profiles.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["reviewer_account_id"], ["accounts.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_verification_decisions_profile_created",
        "verification_decisions",
        ["practitioner_profile_id", "created_at"],
        unique=False,
    )
    op.create_index(
        "ix_verification_decisions_reviewer",
        "verification_decisions",
        ["reviewer_account_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_verification_decisions_reviewer", table_name="verification_decisions")
    op.drop_index(
        "ix_verification_decisions_profile_created",
        table_name="verification_decisions",
    )
    op.drop_table("verification_decisions")
    op.drop_index(
        "ix_practitioner_profiles_country_status",
        table_name="practitioner_profiles",
    )
    op.drop_table("practitioner_profiles")
    op.drop_index("ix_account_roles_country_role", table_name="account_roles")
    op.drop_index("uq_account_roles_global_scope", table_name="account_roles")
    op.drop_table("account_roles")
    op.drop_index("ix_accounts_status", table_name="accounts")
    op.drop_table("accounts")
    op.drop_table("countries")
