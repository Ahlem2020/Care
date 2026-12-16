from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, field_validator

# ---------- Users ----------
AvatarGender = Literal["M", "F"]
AvatarAccent = Literal["azure", "gold", "teal", "coral", "plum", "indigo"]
AvatarVariant = Annotated[int, Field(strict=True, ge=1, le=4)]

# 54 États membres de l'Union africaine (ISO 3166-1 alpha-2).
AFRICAN_COUNTRIES = frozenset(
    "dz ao bj bw bf bi cv cm cf td km ci cd dj eg gq er sz et ga gm gh gn gw ke ls lr "
    "ly mg mw ml mr mu ma mz na ne ng cg rw st sn sc sl so za ss sd tz tg tn ug zm zw".split()
)


def _african_country(value: str) -> str:
    code = value.strip().lower()
    if code not in AFRICAN_COUNTRIES:
        raise ValueError("Choisissez un pays africain.")
    return code


CountryCode = Annotated[str, AfterValidator(_african_country)]


class AvatarUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    avatar_variant: AvatarVariant = 1
    avatar_gender: AvatarGender | None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    avatar_accent: AvatarAccent | None = None
    avatar_variant: AvatarVariant = 1
    avatar_gender: AvatarGender | None = None
    country: CountryCode | None = None
    role: str
    specialty: str | None = None
    verification_status: str = "verified"
    verification_note: str | None = None
    is_active: bool


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    avatar_accent: AvatarAccent | None = None
    avatar_variant: AvatarVariant = 1
    avatar_gender: AvatarGender | None = None
    country: CountryCode | None = None
    password: str
    role: str = "doctor"
    specialty: str | None = None


# ---------- Auth ----------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LoginIn(BaseModel):
    email: EmailStr
    password: str


# ---------- Patients ----------
class PatientBase(BaseModel):
    first_name: str
    last_name: str
    birth_date: date | None = None
    sex: str | None = None
    condition: str | None = None
    status: str = "active"


class PatientCreate(PatientBase):
    pass


class PatientOut(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    doctor_id: int | None = None
    created_at: datetime


# ---------- Clinical ----------
class ClinicalCreate(BaseModel):
    metric: str
    value: float
    unit: str | None = None


class ClinicalOut(ClinicalCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    recorded_at: datetime


# ---------- Exams ----------
class ExamCreate(BaseModel):
    patient_id: int
    exam_type: str
    specialty: str
    is_complementary: bool = False
    notes: str | None = None


class ExamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: int
    exam_type: str
    specialty: str
    assigned_doctor_id: int | None
    status: str
    is_complementary: bool
    notes: str | None
    created_at: datetime


class AssignIn(BaseModel):
    doctor_id: int


# ---------- AI suggestion ----------
class DoctorSuggestion(BaseModel):
    doctor_id: int
    full_name: str
    avatar_accent: AvatarAccent | None = None
    avatar_variant: AvatarVariant = 1
    avatar_gender: AvatarGender | None = None
    specialty: str | None
    active_cases: int
    match: int          # 0-100
    reason: str


# ---------- History ----------
class HistoryCreate(BaseModel):
    title: str
    detail: str | None = None
    is_draft: bool = False


class HistoryOut(HistoryCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_id: int | None
    created_at: datetime


# ---------- Documents ----------
class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: int
    filename: str
    ocr_doctor_name: str | None
    ocr_exam_date: str | None
    ocr_status: str
    uploaded_at: datetime


# ---------- Prescriptions ----------
class PrescriptionCreate(BaseModel):
    patient_id: int
    template_name: str | None = None
    lines: list[str]
    is_draft: bool = False


class PrescriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_id: int
    doctor_id: int | None
    template_name: str | None
    lines: list[str]
    is_draft: bool
    created_at: datetime


class TemplateCreate(BaseModel):
    name: str
    lines: list[str]


class TemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    lines: list[str]


# ---------- Messages ----------
class MessageCreate(BaseModel):
    recipient_id: int
    patient_id: int | None = None
    body: str


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    sender_id: int
    recipient_id: int
    patient_id: int | None
    body: str
    created_at: datetime


# ---------- Drug registry / verification (MDC-01 … MDC-10) ----------
_DRUG_TEXT = Annotated[str, Field(min_length=2, max_length=160)]


class DrugProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    country: str
    registration_number: str
    code: str | None = None
    brand_name: str
    dci: str
    form: str | None = None
    dosage: str | None = None
    packaging: str | None = None
    lab: str | None = None
    lab_country: str | None = None
    schedule: str | None = None
    medicine_type: str | None = None
    origin: str | None = None
    shelf_life: str | None = None
    final_registration_date: date | None = None


class DrugVerifyIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    country: CountryCode = "dz"
    code: _DRUG_TEXT
    product_id: Annotated[int, Field(ge=1)] | None = None
    lot: Annotated[str, Field(max_length=80)] | None = None
    expires: Annotated[str, Field(max_length=10)] | None = None

    @field_validator("code", "lot", "expires")
    @classmethod
    def _clean(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned):
            raise ValueError("Caractères de contrôle interdits.")
        return cleaned or None

    @field_validator("expires")
    @classmethod
    def _valid_expiry(cls, value: str | None) -> str | None:
        if value:
            from .drugs.dates import parse_expiry

            parse_expiry(value)
        return value

    @property
    def expiry_date(self) -> date | None:
        from .drugs.dates import parse_expiry

        return parse_expiry(self.expires)


class DrugReportIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    country: CountryCode = "dz"
    check_id: Annotated[str, Field(max_length=32)] | None = None
    code: Annotated[str, Field(max_length=160)] | None = None
    lot: Annotated[str, Field(max_length=80)] | None = None
    expires: Annotated[str, Field(max_length=10)] | None = None
    brand_name: Annotated[str, Field(max_length=160)] | None = None
    dci: Annotated[str, Field(max_length=255)] | None = None
    city: Annotated[str, Field(min_length=2, max_length=80)]
    channel: Literal["pharmacie", "marche", "ambulant", "autre"] = "pharmacie"
    purchase_date: date | None = None
    notes: Annotated[str, Field(max_length=1000)] | None = None
    anonymous: bool = True

    @field_validator("code", "lot", "expires", "brand_name", "dci", "city", "notes")
    @classmethod
    def _clean(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = " ".join(value.replace("\x00", " ").split())
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned):
            raise ValueError("Caractères de contrôle interdits.")
        return cleaned or None

    @field_validator("expires")
    @classmethod
    def _valid_expiry(cls, value: str | None) -> str | None:
        if value:
            from .drugs.dates import parse_expiry

            parse_expiry(value)
        return value

    @field_validator("purchase_date")
    @classmethod
    def _not_future(cls, value: date | None) -> date | None:
        if value and value > date.today():
            raise ValueError("La date d'achat ne peut pas être dans le futur.")
        return value

    @property
    def expiry_date(self) -> date | None:
        from .drugs.dates import parse_expiry

        return parse_expiry(self.expires)


class DrugCheckItemOut(BaseModel):
    id: str
    label: str
    state: Literal["pass", "warn", "fail", "unavailable", "unknown"]
    detail: str


class DrugVerifyOut(BaseModel):
    check_id: str
    verdict: Literal["authenticated", "not_verifiable", "suspect"]
    verdict_label: str
    reason: str
    summary: str
    product: DrugProductOut | None = None
    checks: list[DrugCheckItemOut]
    report_suggested: bool
    report_allowed: bool
    authentication: dict
    alert: dict | None = None
    checked_at: datetime
    disclaimer: str


class DrugReportOut(BaseModel):
    reference: str
    status: Literal["queued", "transmitted", "failed"]
    status_label: str
    message: str
    authority: str
    city: str
    photo_received: bool = False
    created_at: datetime
