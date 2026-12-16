import json
import re
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db
from ..uploads import save_upload

router = APIRouter(prefix="/api/patients", tags=["patients"])


# ---------------- Patients CRUD ----------------
@router.get("", response_model=list[schemas.PatientOut])
def list_patients(db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    q = db.query(models.Patient)
    if user.role == "doctor":
        q = q.filter(models.Patient.doctor_id == user.id)
    return q.order_by(models.Patient.created_at.desc()).all()


@router.post("", response_model=schemas.PatientOut, status_code=201)
def create_patient(data: schemas.PatientCreate, request: Request, db: Session = Depends(get_db),
                   user: models.User = Depends(security.require_doctor)):
    p = models.Patient(**data.model_dump(), doctor_id=user.id)
    db.add(p)
    db.commit()
    db.refresh(p)
    db.add(models.HistoryEntry(patient_id=p.id, author_id=user.id,
                               title="Création du dossier patient",
                               detail=f"Patient enregistré par {user.full_name}."))
    db.commit()
    security.audit(db, user_id=user.id, action="patient.created", target=str(p.id), request=request)
    return p


def _get_patient(pid: int, db: Session, user: models.User) -> models.Patient:
    p = db.get(models.Patient, pid)
    if not p:
        raise HTTPException(404, "Patient introuvable")
    if user.role == "doctor" and p.doctor_id != user.id:
        raise HTTPException(403, "Accès non autorisé à ce dossier")
    return p


@router.get("/{pid}", response_model=schemas.PatientOut)
def get_patient(pid: int, db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    return _get_patient(pid, db, user)


@router.put("/{pid}", response_model=schemas.PatientOut)
def update_patient(pid: int, data: schemas.PatientCreate, request: Request, db: Session = Depends(get_db),
                   user: models.User = Depends(security.require_doctor)):
    p = _get_patient(pid, db, user)
    for k, v in data.model_dump().items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    security.audit(db, user_id=user.id, action="patient.updated", target=str(pid), request=request)
    return p


# ---------------- Clinical records ----------------
@router.get("/{pid}/clinical", response_model=list[schemas.ClinicalOut])
def list_clinical(pid: int, db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    return (db.query(models.ClinicalRecord)
            .filter(models.ClinicalRecord.patient_id == pid)
            .order_by(models.ClinicalRecord.recorded_at).all())


@router.post("/{pid}/clinical", response_model=schemas.ClinicalOut, status_code=201)
def add_clinical(pid: int, data: schemas.ClinicalCreate, request: Request, db: Session = Depends(get_db),
                 user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    rec = models.ClinicalRecord(patient_id=pid, **data.model_dump())
    db.add(rec)
    db.commit()
    db.refresh(rec)
    security.audit(db, user_id=user.id, action="clinical.added", target=str(pid), request=request)
    return rec


# ---------------- History (with draft system) ----------------
@router.get("/{pid}/history", response_model=list[schemas.HistoryOut])
def list_history(pid: int, db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    return (db.query(models.HistoryEntry)
            .filter(models.HistoryEntry.patient_id == pid)
            .order_by(models.HistoryEntry.created_at.desc()).all())


@router.post("/{pid}/history", response_model=schemas.HistoryOut, status_code=201)
def add_history(pid: int, data: schemas.HistoryCreate, request: Request, db: Session = Depends(get_db),
                user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    h = models.HistoryEntry(patient_id=pid, author_id=user.id, **data.model_dump())
    db.add(h)
    db.commit()
    db.refresh(h)
    security.audit(db, user_id=user.id, action="history.added", target=str(pid), request=request)
    return h


@router.post("/{pid}/history/{hid}/finalize", response_model=schemas.HistoryOut)
def finalize_draft(pid: int, hid: int, request: Request, db: Session = Depends(get_db),
                   user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    h = db.get(models.HistoryEntry, hid)
    if not h or h.patient_id != pid:
        raise HTTPException(404, "Entrée introuvable")
    h.is_draft = False
    db.commit()
    db.refresh(h)
    security.audit(db, user_id=user.id, action="history.finalized", target=str(hid), request=request)
    return h


# ---------------- Documents + OCR stub ----------------
def _fake_ocr(filename: str) -> dict:
    """Placeholder OCR: in production, run Tesseract / a vision model on the file
    and extract the doctor name + exam date. Here we mock the extraction."""
    date_match = re.search(r"(\d{2}[-/]\d{2}[-/]\d{4})", filename)
    return {
        "ocr_doctor_name": "Dr. (détecté automatiquement)",
        "ocr_exam_date": date_match.group(1) if date_match else datetime.utcnow().strftime("%d/%m/%Y"),
        "ocr_status": "indexed",
    }


@router.get("/{pid}/documents", response_model=list[schemas.DocumentOut])
def list_documents(pid: int, db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    return db.query(models.Document).filter(models.Document.patient_id == pid).all()


@router.post("/{pid}/documents", response_model=schemas.DocumentOut, status_code=201)
async def upload_document(pid: int, request: Request, file: UploadFile = File(...), db: Session = Depends(get_db),
                          user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    stored_path, original, _size = await save_upload(file, prefix=f"p{pid}")
    ocr = _fake_ocr(original)
    doc = models.Document(patient_id=pid, filename=original,
                          stored_path=stored_path, **ocr)
    db.add(doc)
    db.commit()
    db.refresh(doc)
    security.audit(db, user_id=user.id, action="document.uploaded", target=str(pid), request=request)
    return doc


# ---------------- Prescriptions ----------------
@router.get("/{pid}/prescriptions", response_model=list[schemas.PrescriptionOut])
def list_prescriptions(pid: int, db: Session = Depends(get_db), user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    rows = db.query(models.Prescription).filter(models.Prescription.patient_id == pid).all()
    return [_rx_out(r) for r in rows]


@router.post("/{pid}/prescriptions", response_model=schemas.PrescriptionOut, status_code=201)
def add_prescription(pid: int, data: schemas.PrescriptionCreate, request: Request, db: Session = Depends(get_db),
                     user: models.User = Depends(security.require_doctor)):
    _get_patient(pid, db, user)
    rx = models.Prescription(patient_id=pid, doctor_id=user.id, template_name=data.template_name,
                             lines=json.dumps(data.lines), is_draft=data.is_draft)
    db.add(rx)
    db.commit()
    db.refresh(rx)
    security.audit(db, user_id=user.id, action="prescription.added", target=str(pid), request=request)
    return _rx_out(rx)


def _rx_out(r: models.Prescription) -> dict:
    return {
        "id": r.id, "patient_id": r.patient_id, "doctor_id": r.doctor_id,
        "template_name": r.template_name, "lines": json.loads(r.lines),
        "is_draft": r.is_draft, "created_at": r.created_at,
    }
