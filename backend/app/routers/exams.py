from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/api/exams", tags=["exams"])


@router.get("/types", response_model=list[dict])
def exam_types(db: Session = Depends(get_db), user: models.User = Depends(security.get_current_user)):
    return [{"id": t.id, "name": t.name, "specialty": t.specialty}
            for t in db.query(models.ExamType).all()]


@router.post("", response_model=schemas.ExamOut, status_code=201)
def create_exam(data: schemas.ExamCreate, db: Session = Depends(get_db),
                user: models.User = Depends(security.get_current_user)):
    p = db.get(models.Patient, data.patient_id)
    if not p:
        raise HTTPException(404, "Patient introuvable")
    e = models.Exam(**data.model_dump())
    db.add(e)
    db.commit()
    db.refresh(e)
    return e


@router.get("/patient/{pid}", response_model=list[schemas.ExamOut])
def exams_for_patient(pid: int, db: Session = Depends(get_db),
                      user: models.User = Depends(security.get_current_user)):
    return db.query(models.Exam).filter(models.Exam.patient_id == pid).all()


# ---------------- AI doctor suggestion (rule-based stub) ----------------
@router.get("/{exam_id}/suggest", response_model=list[schemas.DoctorSuggestion])
def suggest_doctor(exam_id: int, db: Session = Depends(get_db),
                   user: models.User = Depends(security.get_current_user)):
    """Rule-based matching as a stand-in for the LLM affectation engine.
    Swap this for a call to your vLLM/llama.cpp service to score doctors
    against the full patient case. Today: specialty match + current load."""
    exam = db.get(models.Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Examen introuvable")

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
            doctor_id=d.id, full_name=d.full_name, specialty=d.specialty,
            active_cases=active, match=match, reason=reason))
    suggestions.sort(key=lambda s: s.match, reverse=True)
    return suggestions[:5]


@router.post("/{exam_id}/assign", response_model=schemas.ExamOut)
def assign_exam(exam_id: int, data: schemas.AssignIn, db: Session = Depends(get_db),
                user: models.User = Depends(security.get_current_user)):
    exam = db.get(models.Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Examen introuvable")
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
    return exam


# ---------------- Notifications (assigned exams for current doctor) ----------------
@router.get("/assigned/me", response_model=list[schemas.ExamOut])
def my_assigned(db: Session = Depends(get_db), user: models.User = Depends(security.get_current_user)):
    return db.query(models.Exam).filter(models.Exam.assigned_doctor_id == user.id).all()
