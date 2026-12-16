"""Drop out-of-scope billing and insurance tables (v1 is free of charge)."""
import sqlalchemy as sa
from alembic import op

revision = "0006_remove_billing"
down_revision = "0005_user_country"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_table("payments")
    op.drop_table("doctor_subscriptions")
    op.drop_table("subscription_plans")
    op.drop_table("subscriptions")
    op.drop_table("insurance_documents")
    op.drop_table("insurance_companies")
    op.drop_column("patients", "insurance_regime")


def downgrade() -> None:
    op.add_column("patients", sa.Column("insurance_regime", sa.String(80), nullable=True))
    op.create_table(
        "insurance_companies",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("regime", sa.String(40), nullable=False, server_default="private"),
    )
    op.create_table(
        "insurance_documents",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("company_id", sa.Integer(), sa.ForeignKey("insurance_companies.id"), nullable=False),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("stored_path", sa.String(255), nullable=False),
        sa.Column("specialty", sa.String(80), nullable=True),
        sa.Column("case_type", sa.String(80), nullable=True),
        sa.Column("uploaded_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "subscriptions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("plan", sa.String(60), nullable=False),
        sa.Column("seats", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("status", sa.String(30), nullable=False, server_default="active"),
        sa.Column("renews_on", sa.Date(), nullable=True),
    )
    op.create_table(
        "subscription_plans",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(30), nullable=False, unique=True),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("price_monthly", sa.Float(), nullable=False),
        sa.Column("price_yearly", sa.Float(), nullable=False),
        sa.Column("max_patients", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("max_templates", sa.Integer(), nullable=False, server_default="5"),
        sa.Column("features", sa.Text(), nullable=False),
    )
    op.create_table(
        "doctor_subscriptions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("doctor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False, unique=True),
        sa.Column("plan_id", sa.Integer(), sa.ForeignKey("subscription_plans.id"), nullable=True),
        sa.Column("billing", sa.String(20), nullable=False, server_default="monthly"),
        sa.Column("status", sa.String(30), nullable=False, server_default="trial"),
        sa.Column("started_at", sa.DateTime(), nullable=False),
        sa.Column("expires_at", sa.Date(), nullable=True),
        sa.Column("auto_renew", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_table(
        "payments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("doctor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("plan_id", sa.Integer(), sa.ForeignKey("subscription_plans.id"), nullable=True),
        sa.Column("amount", sa.Float(), nullable=False),
        sa.Column("currency", sa.String(10), nullable=False, server_default="TND"),
        sa.Column("method", sa.String(40), nullable=False, server_default="konnect"),
        sa.Column("status", sa.String(20), nullable=False, server_default="paid"),
        sa.Column("ref", sa.String(100), nullable=True),
        sa.Column("description", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
