"""Store the chosen avatar border color without collecting a location."""
import sqlalchemy as sa
from alembic import op

revision = "0004_avatar_accent"
down_revision = "0003_avatar_variant"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("avatar_accent", sa.String(12), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "avatar_accent")
