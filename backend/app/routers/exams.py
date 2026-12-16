from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db
from .patients import _get_patient

router = APIRouter(prefix="/api/exams", tags=["exams"])


@router.get("/types", response_model=list[dict])
def exam_types(db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    return [{"id": t.id, "name": t.name, "specialty": t.specialty}
            for t in db.query(models.ExamType).all()]


@router.post("", response_model=schemas.ExamOut, status_code=201)
def create_exam(data: schemas.ExamCreate, request: Request, db: Session = Depends(get_db),
                user: models.User = Depends(security.require_doctor)):
    _get_patient(data.patient_id, db, user)
    e = models.Exam(**data.model_dump())
    db.add(e)
    db.commit()
    db.refresh(e)
    security.audit(db, user_id=user.id, action="exam.created", target=str(e.id), request=request)
    return e


@router.get("/patient/{pid}", response_model=list[schemas.ExamOut])
def exams_for_patient(pid: int, db: Session = Depends(get_db),
                      user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    return db.query(models.Exam).filter(models.Exam.patient_id == pid).all()


# ---------------- AI doctor suggestion (rule-based stub) ----------------
@router.get("/{exam_id}/suggest", response_model=list[schemas.DoctorSuggestion])
def suggest_doctor(exam_id: int, db: Session = Depends(get_db),
                   user: models.User = Depends(security.require_doctor)):
    """Rule-based matching as a stand-in for the LLM affectation engine.
    Swap this for a call to your vLLM/llama.cpp service to score doctors
    against the full patient case. Today: specialty match + current load."""
    exam = db.get(models.Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Examen introuvable")
    _get_patient(exam.patient_id, db, user)

    doctors = db.query(models.User).filter(models.User.role == "doctor",
                                           models.User.is_active.is_(True)).all()
    suggestions = []
    for d in doctors:
        active = db.query(models.Exam).filter(
            models.Exam.assigned_doctor_id == d.id,
            models.Exam.status != "done").count()
        specialty_match = (d.specialty or "").lower() == exam.specialty.lower()
        # score: specialty is the dominant signal, load lightly penalised
        base = 92 if specialty_match else 40
        load_penalty = min(active * 4, 20)
        match = max(base - load_penalty, 5)
        if specialty_match:
            reason = f"Spécialité exacte ({d.specialty}), {active} cas en cours."
        else:
            reason = f"Spécialité différente ({d.specialty or 'n/c'}) — correspondance partielle."
        suggestions.append(schemas.DoctorSuggestion(
            doctor_id=d.id, full_name=d.full_name, avatar_gender=d.avatar_gender,
            avatar_variant=d.avatar_variant, avatar_accent=d.avatar_accent, specialty=d.specialty,
            active_cases=active, match=match, reason=reason))
    suggestions.sort(key=lambda s: s.match, reverse=True)
    return suggestions[:5]


@router.post("/{exam_id}/assign", response_model=schemas.ExamOut)
def assign_exam(exam_id: int, data: schemas.AssignIn, request: Request, db: Session = Depends(get_db),
                user: models.User = Depends(security.require_doctor)):
    exam = db.get(models.Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Examen introuvable")
    _get_patient(exam.patient_id, db, user)
    doctor = db.get(models.User, data.doctor_id)
    if not doctor or doctor.role != "doctor":
        raise HTTPException(400, "Médecin invalide")
    exam.assigned_doctor_id = doctor.id
    exam.status = "in_progress"
    # trace in patient history + notify (notification = history entry here)
    db.add(models.HistoryEntry(
        patient_id=exam.patient_id, author_id=user.id,
        title=f"Affectation au {doctor.full_name} ({doctor.specialty})",
        detail=f"Examen « {exam.exam_type} » assigné. Médecin notifié."))
    db.commit()
    db.refresh(exam)
    security.audit(db, user_id=user.id, action="exam.assigned", target=str(exam_id), request=request)
    return exam


# ---------------- Notifications (assigned exams for current doctor) ----------------
@router.get("/assigned/me", response_model=list[schemas.ExamOut])
def my_assigned(db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    return db.query(models.Exam).filter(models.Exam.assigned_doctor_id == user.id).all()
