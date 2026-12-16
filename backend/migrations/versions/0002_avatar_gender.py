"""Optional account portrait preference, independent of clinical records."""
import sqlalchemy as sa
from alembic import op

revision = "0002_avatar_gender"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("avatar_gender", sa.String(1), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "avatar_gender")
