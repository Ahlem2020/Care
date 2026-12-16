"""Country of practice/registration for accounts (ISO 3166-1 alpha-2, Africa only)."""
import sqlalchemy as sa
from alembic import op

revision = "0005_user_country"
down_revision = "0004_avatar_accent"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("country", sa.String(2), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "country")
