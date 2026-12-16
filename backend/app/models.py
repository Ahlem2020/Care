from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160))
    avatar_gender: Mapped[str | None] = mapped_column(String(1), nullable=True)
    avatar_accent: Mapped[str | None] = mapped_column(String(12), nullable=True)
    avatar_variant: Mapped[int] = mapped_column(SmallInteger, default=1, server_default="1")
    country: Mapped[str | None] = mapped_column(String(2), nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    # admin | doctor | doctor_pending | patient
    role: Mapped[str] = mapped_column(String(20), default="doctor")
    specialty: Mapped[str | None] = mapped_column(String(80), nullable=True)
    # pending | interview | verified | rejected — doctor verification (ADM-01/MED-02)
    verification_status: Mapped[str] = mapped_column(String(20), default="verified")
    verification_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    address: Mapped[str | None] = mapped_column(String(255), nullable=True)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0)
    lockout_until: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    patients: Mapped[list["Patient"]] = relationship(back_populates="doctor")


class Patient(Base):
    __tablename__ = "patients"
    id: Mapped[int] = mapped_column(primary_key=True)
    first_name: Mapped[str] = mapped_column(String(80))
    last_name: Mapped[str] = mapped_column(String(80))
    birth_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    sex: Mapped[str | None] = mapped_column(String(1), nullable=True)  # M | F
    condition: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(40), default="active")
    doctor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    doctor: Mapped["User"] = relationship(back_populates="patients")
    clinical: Mapped[list["ClinicalRecord"]] = relationship(back_populates="patient", cascade="all,delete")
    documents: Mapped[list["Document"]] = relationship(back_populates="patient", cascade="all,delete")
    exams: Mapped[list["Exam"]] = relationship(back_populates="patient", cascade="all,delete")
    history: Mapped[list["HistoryEntry"]] = relationship(back_populates="patient", cascade="all,delete")
    prescriptions: Mapped[list["Prescription"]] = relationship(back_populates="patient", cascade="all,delete")
    medical_docs: Mapped[list["MedicalDocument"]] = relationship(
        back_populates="patient", cascade="all,delete",
    )


class ClinicalRecord(Base):
    __tablename__ = "clinical_records"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[int] = mapped_column(ForeignKey("patients.id"))
    metric: Mapped[str] = mapped_column(String(40))
    value: Mapped[float] = mapped_column(Float)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient"] = relationship(back_populates="clinical")


class Specialty(Base):
    __tablename__ = "specialties"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)


class ExamType(Base):
    __tablename__ = "exam_types"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    specialty: Mapped[str] = mapped_column(String(80))


class Exam(Base):
    __tablename__ = "exams"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[int] = mapped_column(ForeignKey("patients.id"))
    exam_type: Mapped[str] = mapped_column(String(120))
    specialty: Mapped[str] = mapped_column(String(80))
    assigned_doctor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="to_do")
    is_complementary: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient"] = relationship(back_populates="exams")


class Document(Base):
    __tablename__ = "documents"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[int] = mapped_column(ForeignKey("patients.id"))
    filename: Mapped[str] = mapped_column(String(255))
    stored_path: Mapped[str] = mapped_column(String(255))
    ocr_doctor_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    ocr_exam_date: Mapped[str | None] = mapped_column(String(40), nullable=True)
    ocr_status: Mapped[str] = mapped_column(String(20), default="pending")
    uploaded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient"] = relationship(back_populates="documents")


class HistoryEntry(Base):
    __tablename__ = "history_entries"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[int] = mapped_column(ForeignKey("patients.id"))
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(200))
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_draft: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient"] = relationship(back_populates="history")


class Prescription(Base):
    __tablename__ = "prescriptions"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[int] = mapped_column(ForeignKey("patients.id"))
    doctor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    template_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    lines: Mapped[str] = mapped_column(Text)  # JSON-encoded list of lines
    is_draft: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient"] = relationship(back_populates="prescriptions")


class PrescriptionTemplate(Base):
    __tablename__ = "prescription_templates"
    id: Mapped[int] = mapped_column(primary_key=True)
    doctor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(120))
    lines: Mapped[str] = mapped_column(Text)  # JSON-encoded
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class MedicalDocument(Base):
    """Structured medical documents: certificats, arrêts de travail, attestations, ordonnances libres."""
    __tablename__ = "medical_documents"
    id: Mapped[int] = mapped_column(primary_key=True)
    doctor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    patient_id: Mapped[int | None] = mapped_column(ForeignKey("patients.id"), nullable=True)
    # ordonnance_libre | certificat_medical | arret_travail | attestation_soins | compte_rendu
    doc_type: Mapped[str] = mapped_column(String(60))
    title: Mapped[str] = mapped_column(String(200))
    content: Mapped[str] = mapped_column(Text)  # JSON-encoded document fields
    is_draft: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    patient: Mapped["Patient | None"] = relationship(back_populates="medical_docs")


class Message(Base):
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    recipient_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    patient_id: Mapped[int | None] = mapped_column(ForeignKey("patients.id"), nullable=True)
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(80), index=True)
    target: Mapped[str | None] = mapped_column(String(160), nullable=True)
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)


class CareThread(Base):
    __tablename__ = "care_threads"
    __table_args__ = (UniqueConstraint("doctor_id", "member_id", name="uq_care_pair"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    doctor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    member_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[str] = mapped_column(String(12), default="none")
    record_id: Mapped[int | None] = mapped_column(ForeignKey("patients.id"), unique=True)


class CareEvent(Base):
    __tablename__ = "care_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    thread_id: Mapped[int] = mapped_column(ForeignKey("care_threads.id"), index=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    kind: Mapped[str] = mapped_column(String(12))
    body: Mapped[str] = mapped_column(Text)
    seen: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


# ─────────────────────────────────────────────────────────────────────────────
# Medicine registry / verification (MDC-01 … MDC-10)
# ─────────────────────────────────────────────────────────────────────────────

class DrugCatalogue(Base):
    """Import metadata for one country's public medicines registry."""
    __tablename__ = "drug_catalogues"
    id: Mapped[int] = mapped_column(primary_key=True)
    country: Mapped[str] = mapped_column(String(2), unique=True, index=True)
    source: Mapped[str] = mapped_column(String(120))
    source_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    license: Mapped[str] = mapped_column(String(80), default="MIT")
    edition: Mapped[str | None] = mapped_column(String(40), nullable=True)
    checksum: Mapped[str | None] = mapped_column(String(64), nullable=True)
    product_count: Mapped[int] = mapped_column(Integer, default=0)
    imported_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DrugProduct(Base):
    """One presentation published in a national nomenclature (reference data)."""
    __tablename__ = "drug_products"
    __table_args__ = (
        UniqueConstraint("country", "presentation_key", name="uq_drug_product_presentation"),
        Index("ix_drug_products_country_brand", "country", "brand_name"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    country: Mapped[str] = mapped_column(String(2), index=True)
    source: Mapped[str] = mapped_column(String(40), default="dz_nomenclature")
    source_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    registration_number: Mapped[str] = mapped_column(String(80))
    registration_key: Mapped[str] = mapped_column(String(80), index=True)
    presentation_key: Mapped[str] = mapped_column(String(200), index=True)
    code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    code_key: Mapped[str | None] = mapped_column(String(40), index=True, nullable=True)
    brand_name: Mapped[str] = mapped_column(String(160))
    brand_key: Mapped[str] = mapped_column(String(160), index=True)
    dci: Mapped[str] = mapped_column(String(255))
    dci_key: Mapped[str] = mapped_column(String(255), index=True)
    form: Mapped[str | None] = mapped_column(String(160), nullable=True)
    dosage: Mapped[str | None] = mapped_column(String(120), nullable=True)
    packaging: Mapped[str | None] = mapped_column(String(120), nullable=True)
    lab: Mapped[str | None] = mapped_column(String(200), nullable=True)
    lab_country: Mapped[str | None] = mapped_column(String(80), nullable=True)
    schedule: Mapped[str | None] = mapped_column(String(40), nullable=True)
    medicine_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    origin: Mapped[str | None] = mapped_column(String(4), nullable=True)
    shelf_life: Mapped[str | None] = mapped_column(String(40), nullable=True)
    initial_registration_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    final_registration_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # Accent-folded, uppercase search corpus: brand + DCI + AMM + lab + dosage.
    search_text: Mapped[str] = mapped_column(String(700), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DrugAlert(Base):
    """WHO / national medicines alert matched against product, lot and expiry."""
    __tablename__ = "drug_alerts"
    __table_args__ = (
        UniqueConstraint("source", "reference", name="uq_drug_alert_source_reference"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    # NULL = global (WHO). Otherwise the alert only applies to that country.
    country: Mapped[str | None] = mapped_column(String(2), index=True, nullable=True)
    source: Mapped[str] = mapped_column(String(40))
    reference: Mapped[str] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(255))
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    registration_number: Mapped[str | None] = mapped_column(String(80), nullable=True)
    brand_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    dci: Mapped[str | None] = mapped_column(String(255), nullable=True)
    lot_pattern: Mapped[str | None] = mapped_column(String(120), nullable=True)
    expires_before: Mapped[date | None] = mapped_column(Date, nullable=True)
    published_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class DrugCheck(Base):
    """Audit trail of a verification attempt. No raw IP and no account required."""
    __tablename__ = "drug_checks"
    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    country: Mapped[str] = mapped_column(String(2), index=True)
    submitted_code: Mapped[str] = mapped_column(String(160))
    gtin: Mapped[str | None] = mapped_column(String(14), nullable=True)
    lot: Mapped[str | None] = mapped_column(String(80), nullable=True)
    expires_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("drug_products.id", ondelete="SET NULL"), nullable=True, index=True)
    registry_match: Mapped[bool] = mapped_column(Boolean, default=False)
    # authenticated | not_verifiable | suspect
    verdict: Mapped[str] = mapped_column(String(24), index=True)
    reason: Mapped[str] = mapped_column(String(48))
    auth_provider: Mapped[str | None] = mapped_column(String(40), nullable=True)
    auth_outcome: Mapped[str | None] = mapped_column(String(24), nullable=True)
    auth_reference: Mapped[str | None] = mapped_column(String(120), nullable=True)
    alert_id: Mapped[int | None] = mapped_column(
        ForeignKey("drug_alerts.id", ondelete="SET NULL"), nullable=True)
    checks_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Salted SHA-256 of the network address, used only for abuse investigation.
    ip_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    product: Mapped["DrugProduct | None"] = relationship()
    alert: Mapped["DrugAlert | None"] = relationship()


class DrugReport(Base):
    """Anonymous suspect-medicine report. Purchase location is city-level only."""
    __tablename__ = "drug_reports"
    id: Mapped[int] = mapped_column(primary_key=True)
    reference: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    check_id: Mapped[int | None] = mapped_column(
        ForeignKey("drug_checks.id", ondelete="SET NULL"), nullable=True, index=True)
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("drug_products.id", ondelete="SET NULL"), nullable=True, index=True)
    country: Mapped[str] = mapped_column(String(2), index=True)
    anonymous: Mapped[bool] = mapped_column(Boolean, default=True)
    reporter_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    scanned_code: Mapped[str | None] = mapped_column(String(160), nullable=True)
    lot: Mapped[str | None] = mapped_column(String(80), nullable=True)
    expires_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    brand_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    dci: Mapped[str | None] = mapped_column(String(255), nullable=True)
    purchase_city: Mapped[str] = mapped_column(String(80))
    # pharmacie | marche | ambulant | autre
    purchase_channel: Mapped[str] = mapped_column(String(30))
    purchase_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    photo_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # received | queued | transmitted | failed
    status: Mapped[str] = mapped_column(String(20), default="received", index=True)
    authority_reference: Mapped[str | None] = mapped_column(String(120), nullable=True)
    transmitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    product: Mapped["DrugProduct | None"] = relationship()
    check: Mapped["DrugCheck | None"] = relationship()


class Appointment(Base):
    """Fixed 30-minute UTC intervals. A null member means the slot is open."""
    __tablename__ = "appointments"
    __table_args__ = (
        UniqueConstraint("doctor_id", "starts_at", name="uq_doctor_start"),
        UniqueConstraint("member_id", "starts_at", name="uq_member_start"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    doctor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    member_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    starts_at: Mapped[datetime] = mapped_column(DateTime, index=True)
