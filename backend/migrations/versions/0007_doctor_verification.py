"""Doctor verification workflow: status + rejection reason (ADM-01, MED-02)."""
import sqlalchemy as sa
from alembic import op

revision = "0007_doctor_verification"
down_revision = "0006_remove_billing"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("verification_status", sa.String(20),
                                     nullable=False, server_default="verified"))
    op.add_column("users", sa.Column("verification_note", sa.Text(), nullable=True))
    op.execute("UPDATE users SET verification_status = 'pending' WHERE role = 'doctor_pending'")


def downgrade() -> None:
    op.drop_column("users", "verification_note")
    op.drop_column("users", "verification_status")
