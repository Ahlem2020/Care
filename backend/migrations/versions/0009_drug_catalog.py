"""Drug registry, manufacturer checks, alerts and anonymous reports (MDC-01…10)."""
import sqlalchemy as sa
from alembic import op

revision = "0009_drug_catalog"
down_revision = "0008_care_threads"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "drug_catalogues",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("country", sa.String(2), nullable=False),
        sa.Column("source", sa.String(120), nullable=False),
        sa.Column("source_url", sa.String(500), nullable=True),
        sa.Column("license", sa.String(80), nullable=False),
        sa.Column("edition", sa.String(40), nullable=True),
        sa.Column("checksum", sa.String(64), nullable=True),
        sa.Column("product_count", sa.Integer(), nullable=False),
        sa.Column("imported_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_drug_catalogues_country", "drug_catalogues", ["country"], unique=True)

    op.create_table(
        "drug_products",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("country", sa.String(2), nullable=False),
        sa.Column("source", sa.String(40), nullable=False),
        sa.Column("source_id", sa.String(40), nullable=True),
        sa.Column("registration_number", sa.String(80), nullable=False),
        sa.Column("registration_key", sa.String(80), nullable=False),
        sa.Column("presentation_key", sa.String(200), nullable=False),
        sa.Column("code", sa.String(40), nullable=True),
        sa.Column("code_key", sa.String(40), nullable=True),
        sa.Column("brand_name", sa.String(160), nullable=False),
        sa.Column("brand_key", sa.String(160), nullable=False),
        sa.Column("dci", sa.String(255), nullable=False),
        sa.Column("dci_key", sa.String(255), nullable=False),
        sa.Column("form", sa.String(160), nullable=True),
        sa.Column("dosage", sa.String(120), nullable=True),
        sa.Column("packaging", sa.String(120), nullable=True),
        sa.Column("lab", sa.String(200), nullable=True),
        sa.Column("lab_country", sa.String(80), nullable=True),
        sa.Column("schedule", sa.String(40), nullable=True),
        sa.Column("medicine_type", sa.String(20), nullable=True),
        sa.Column("origin", sa.String(4), nullable=True),
        sa.Column("shelf_life", sa.String(40), nullable=True),
        sa.Column("initial_registration_date", sa.Date(), nullable=True),
        sa.Column("final_registration_date", sa.Date(), nullable=True),
        sa.Column("search_text", sa.String(700), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("country", "presentation_key", name="uq_drug_product_presentation"),
    )
    for name, columns in (
        ("ix_drug_products_country", ["country"]),
        ("ix_drug_products_registration_key", ["registration_key"]),
        ("ix_drug_products_presentation_key", ["presentation_key"]),
        ("ix_drug_products_code_key", ["code_key"]),
        ("ix_drug_products_brand_key", ["brand_key"]),
        ("ix_drug_products_dci_key", ["dci_key"]),
        ("ix_drug_products_search_text", ["search_text"]),
        ("ix_drug_products_country_brand", ["country", "brand_name"]),
    ):
        op.create_index(name, "drug_products", columns)

    op.create_table(
        "drug_alerts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("country", sa.String(2), nullable=True),
        sa.Column("source", sa.String(40), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("detail", sa.Text(), nullable=True),
        sa.Column("registration_number", sa.String(80), nullable=True),
        sa.Column("brand_name", sa.String(160), nullable=True),
        sa.Column("dci", sa.String(255), nullable=True),
        sa.Column("lot_pattern", sa.String(120), nullable=True),
        sa.Column("expires_before", sa.Date(), nullable=True),
        sa.Column("published_at", sa.Date(), nullable=True),
        sa.Column("url", sa.String(500), nullable=True),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("source", "reference", name="uq_drug_alert_source_reference"),
    )
    op.create_index("ix_drug_alerts_country", "drug_alerts", ["country"])
    op.create_index("ix_drug_alerts_active", "drug_alerts", ["active"])

    op.create_table(
        "drug_checks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("public_id", sa.String(32), nullable=False),
        sa.Column("country", sa.String(2), nullable=False),
        sa.Column("submitted_code", sa.String(160), nullable=False),
        sa.Column("gtin", sa.String(14), nullable=True),
        sa.Column("lot", sa.String(80), nullable=True),
        sa.Column("expires_on", sa.Date(), nullable=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("drug_products.id", ondelete="SET NULL"), nullable=True),
        sa.Column("registry_match", sa.Boolean(), nullable=False),
        sa.Column("verdict", sa.String(24), nullable=False),
        sa.Column("reason", sa.String(48), nullable=False),
        sa.Column("auth_provider", sa.String(40), nullable=True),
        sa.Column("auth_outcome", sa.String(24), nullable=True),
        sa.Column("auth_reference", sa.String(120), nullable=True),
        sa.Column("alert_id", sa.Integer(), sa.ForeignKey("drug_alerts.id", ondelete="SET NULL"), nullable=True),
        sa.Column("checks_json", sa.Text(), nullable=True),
        sa.Column("ip_hash", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_drug_checks_public_id", "drug_checks", ["public_id"], unique=True)
    op.create_index("ix_drug_checks_country", "drug_checks", ["country"])
    op.create_index("ix_drug_checks_product_id", "drug_checks", ["product_id"])
    op.create_index("ix_drug_checks_verdict", "drug_checks", ["verdict"])
    op.create_index("ix_drug_checks_created_at", "drug_checks", ["created_at"])

    op.create_table(
        "drug_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("reference", sa.String(32), nullable=False),
        sa.Column("check_id", sa.Integer(), sa.ForeignKey("drug_checks.id", ondelete="SET NULL"), nullable=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("drug_products.id", ondelete="SET NULL"), nullable=True),
        sa.Column("country", sa.String(2), nullable=False),
        sa.Column("anonymous", sa.Boolean(), nullable=False),
        sa.Column("reporter_user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("scanned_code", sa.String(160), nullable=True),
        sa.Column("lot", sa.String(80), nullable=True),
        sa.Column("expires_on", sa.Date(), nullable=True),
        sa.Column("brand_name", sa.String(160), nullable=True),
        sa.Column("dci", sa.String(255), nullable=True),
        sa.Column("purchase_city", sa.String(80), nullable=False),
        sa.Column("purchase_channel", sa.String(30), nullable=False),
        sa.Column("purchase_date", sa.Date(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("photo_path", sa.String(255), nullable=True),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("authority_reference", sa.String(120), nullable=True),
        sa.Column("transmitted_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_drug_reports_reference", "drug_reports", ["reference"], unique=True)
    op.create_index("ix_drug_reports_check_id", "drug_reports", ["check_id"])
    op.create_index("ix_drug_reports_product_id", "drug_reports", ["product_id"])
    op.create_index("ix_drug_reports_country", "drug_reports", ["country"])
    op.create_index("ix_drug_reports_status", "drug_reports", ["status"])
    op.create_index("ix_drug_reports_created_at", "drug_reports", ["created_at"])


def downgrade():
    for name in (
        "ix_drug_reports_created_at",
        "ix_drug_reports_status",
        "ix_drug_reports_country",
        "ix_drug_reports_product_id",
        "ix_drug_reports_check_id",
        "ix_drug_reports_reference",
    ):
        op.drop_index(name, table_name="drug_reports")
    op.drop_table("drug_reports")

    for name in (
        "ix_drug_checks_created_at",
        "ix_drug_checks_verdict",
        "ix_drug_checks_product_id",
        "ix_drug_checks_country",
        "ix_drug_checks_public_id",
    ):
        op.drop_index(name, table_name="drug_checks")
    op.drop_table("drug_checks")

    op.drop_index("ix_drug_alerts_active", table_name="drug_alerts")
    op.drop_index("ix_drug_alerts_country", table_name="drug_alerts")
    op.drop_table("drug_alerts")

    for name in (
        "ix_drug_products_country_brand",
        "ix_drug_products_search_text",
        "ix_drug_products_dci_key",
        "ix_drug_products_brand_key",
        "ix_drug_products_code_key",
        "ix_drug_products_registration_key",
        "ix_drug_products_presentation_key",
        "ix_drug_products_country",
    ):
        op.drop_index(name, table_name="drug_products")
    op.drop_table("drug_products")

    op.drop_index("ix_drug_catalogues_country", table_name="drug_catalogues")
    op.drop_table("drug_catalogues")
