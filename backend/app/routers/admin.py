from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from pydantic import BaseModel, ConfigDict, StringConstraints

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/api/admin", tags=["admin"])


# ---------------- Users management ----------------
@router.get("/users", response_model=list[schemas.UserOut])
def list_users(db: Session = Depends(get_db), _: models.User = Depends(security.require_admin)):
    return db.query(models.User).all()


@router.post("/users", response_model=schemas.UserOut, status_code=201)
def create_user(data: schemas.UserCreate, request: Request,
                db: Session = Depends(get_db),
                actor: models.User = Depends(security.require_admin)):
    email = data.email.lower()
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(400, "Email déjà utilisé")
    if data.role not in {"admin", "doctor"}:
        raise HTTPException(400, "Rôle invalide")
    security.validate_password_strength(data.password)
    u = models.User(email=email, full_name=data.full_name, role=data.role,
                    specialty=data.specialty, avatar_gender=data.avatar_gender,
                    avatar_variant=data.avatar_variant, avatar_accent=data.avatar_accent,
                    country=data.country,
                    hashed_password=security.hash_password(data.password))
    db.add(u)
    db.commit()
    db.refresh(u)
    security.audit(db, user_id=actor.id, action="admin.user_create",
                   target=f"user:{u.id}", request=request)
    return u


# ---------------- Doctor verification (ADM-01) ----------------
class VerificationDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: Literal["interview", "approve", "reject"]
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] | None = None


@router.post("/users/{user_id}/verification", response_model=schemas.UserOut)
def verify_doctor(user_id: int, data: VerificationDecision, request: Request,
                  db: Session = Depends(get_db),
                  actor: models.User = Depends(security.require_admin)):
    user = db.get(models.User, user_id)
    if not user or user.role not in {"doctor", "doctor_pending"}:
        raise HTTPException(404, "Candidature introuvable")
    if data.decision == "reject" and not data.note:
        raise HTTPException(400, "Précisez le motif du refus.")
    user.verification_status = {"interview": "interview",
                                "approve": "verified", "reject": "rejected"}[data.decision]
    user.verification_note = data.note
    if data.decision == "approve":
        user.role = "doctor"
    db.commit()
    db.refresh(user)
    security.audit(db, user_id=actor.id, action=f"admin.doctor_{data.decision}",
                   target=f"user:{user.id}", detail=data.note, request=request)
    return user


# ---------------- Dashboard stats ----------------
@router.get("/stats")
def stats(db: Session = Depends(get_db), _: models.User = Depends(security.require_admin)):
    doctors = db.query(models.User).filter(models.User.role == "doctor").count()
    patients = db.query(models.Patient).count()
    exams = db.query(models.Exam).count()
    assigned = db.query(models.Exam).filter(models.Exam.assigned_doctor_id.isnot(None)).count()
    return {
        "doctors": doctors,
        "patients": patients,
        "patient_accounts": db.query(models.User).filter_by(role="patient").count(),
        "pending_doctors": db.query(models.User).filter_by(role="doctor_pending").count(),
        "assigned_exams": assigned,
        "exams": exams,
        "assignment_rate": round((assigned / exams * 100) if exams else 0),
        "verified_doctors": db.query(models.User).filter_by(
            role="doctor", is_active=True).count(),
        "countries": db.query(models.User.country).filter(
            models.User.country.isnot(None)).distinct().count(),
    }
