"""Patient-initiated conversations and follow-up requests."""
import sqlalchemy as sa
from alembic import op

revision = "0008_care_threads"
down_revision = "0007_doctor_verification"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "care_threads",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("doctor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("member_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False, index=True),
        sa.Column("status", sa.String(12), nullable=False),
        sa.Column("record_id", sa.Integer(), sa.ForeignKey("patients.id"), unique=True),
        sa.UniqueConstraint("doctor_id", "member_id", name="uq_care_pair"),
    )
    op.create_table(
        "care_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("thread_id", sa.Integer(), sa.ForeignKey("care_threads.id"), nullable=False, index=True),
        sa.Column("sender_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("kind", sa.String(12), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("seen", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )


def downgrade():
    op.drop_table("care_events")
    op.drop_table("care_threads")
