"""Keep existing portraits as the first choice in each set."""
import sqlalchemy as sa
from alembic import op

revision = "0003_avatar_variant"
down_revision = "0002_avatar_gender"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("avatar_variant", sa.SmallInteger(), nullable=False, server_default="1"))


def downgrade() -> None:
    op.drop_column("users", "avatar_variant")
