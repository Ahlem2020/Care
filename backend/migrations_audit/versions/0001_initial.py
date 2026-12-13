"""Create the Med'in Africa audit schema and immutability trigger.

Revision ID: 0001_initial
Revises:
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "audit_events",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("actor_id", sa.String(length=128), nullable=False),
        sa.Column("resource_type", sa.String(length=80), nullable=False),
        sa.Column("resource_id", sa.String(length=128), nullable=False),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("timestamp", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.CheckConstraint("length(trim(actor_id)) > 0", name="ck_audit_events_actor_nonempty"),
        sa.CheckConstraint(
            "length(trim(resource_type)) > 0",
            name="ck_audit_events_resource_type_nonempty",
        ),
        sa.CheckConstraint("length(trim(resource_id)) > 0", name="ck_audit_events_resource_id_nonempty"),
        sa.CheckConstraint("length(trim(action)) > 0", name="ck_audit_events_action_nonempty"),
        sa.PrimaryKeyConstraint("id"),
    )

    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute(
            text(
                """
                CREATE OR REPLACE FUNCTION prevent_audit_events_mutation()
                RETURNS trigger
                LANGUAGE plpgsql
                AS $function$
                BEGIN
                    RAISE EXCEPTION 'audit_events are immutable';
                END;
                $function$
                """
            )
        )
        op.execute(
            text(
                """
                CREATE TRIGGER prevent_audit_events_mutation
                BEFORE UPDATE OR DELETE ON audit_events
                FOR EACH ROW
                EXECUTE FUNCTION prevent_audit_events_mutation()
                """
            )
        )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute(text("DROP TRIGGER IF EXISTS prevent_audit_events_mutation ON audit_events"))
        op.execute(text("DROP FUNCTION IF EXISTS prevent_audit_events_mutation()"))

    op.drop_table("audit_events")
