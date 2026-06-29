from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr


# ---------- Users ----------
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    role: str
    specialty: str | None = None
    is_active: bool


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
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
    insurance_regime: str | None = None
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


# ---------- Insurance ----------
class InsuranceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    regime: str


class InsuranceDocOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    company_id: int
    filename: str
    specialty: str | None
    case_type: str | None


# ---------- Subscriptions ----------
class SubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    plan: str
    seats: int
    status: str
    renews_on: date | None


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
