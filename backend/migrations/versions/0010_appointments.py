"""Publish and reserve half-hour UTC slots."""
import sqlalchemy as sa
from alembic import op

revision = "0010_appointments"
down_revision = "0009_drug_catalog"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "appointments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("doctor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("member_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("starts_at", sa.DateTime(), nullable=False, index=True),
        sa.UniqueConstraint("doctor_id", "starts_at", name="uq_doctor_start"),
        sa.UniqueConstraint("member_id", "starts_at", name="uq_member_start"),
    )


def downgrade():
    op.drop_table("appointments")
