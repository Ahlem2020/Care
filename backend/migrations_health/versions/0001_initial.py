"""Create the Med'in Africa health schema.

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


def upgrade() -> None:
    op.create_table(
        "patient_records",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("platform_account_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("encrypted_demographic_payload", sa.LargeBinary(), nullable=False),
        sa.Column("encryption_key_version", sa.String(length=64), nullable=False),
        sa.Column("country", sa.String(length=2), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "length(country) = 2",
            name="ck_patient_records_country_code_length",
        ),
        sa.CheckConstraint(
            "length(encryption_key_version) > 0",
            name="ck_patient_records_encryption_key_version_nonempty",
        ),
        sa.CheckConstraint(
            "length(encrypted_demographic_payload) > 0",
            name="ck_patient_records_encrypted_payload_nonempty",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_patient_records_platform_account_id",
        "patient_records",
        ["platform_account_id"],
        unique=False,
    )
    op.create_table(
        "consent_records",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("patient_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("consent_type", sa.String(length=32), nullable=False),
        sa.Column("scope", sa.String(length=255), nullable=False),
        sa.Column("policy_version", sa.String(length=64), nullable=False),
        sa.Column("granted_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "consent_type IN ('data_processing', 'ai_processing')",
            name="ck_consent_records_consent_type",
        ),
        sa.CheckConstraint("length(trim(scope)) > 0", name="ck_consent_records_scope_nonempty"),
        sa.CheckConstraint(
            "length(trim(policy_version)) > 0",
            name="ck_consent_records_policy_version_nonempty",
        ),
        sa.CheckConstraint(
            "revoked_at IS NULL OR revoked_at >= granted_at",
            name="ck_consent_records_revocation_after_grant",
        ),
        sa.ForeignKeyConstraint(
            ["patient_id"],
            ["patient_records.id"],
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_consent_records_patient_id", "consent_records", ["patient_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_consent_records_patient_id", table_name="consent_records")
    op.drop_table("consent_records")
    op.drop_index("ix_patient_records_platform_account_id", table_name="patient_records")
    op.drop_table("patient_records")
