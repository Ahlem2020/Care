"""Medical document creation: ordonnances libres, certificats, arrêts de travail, attestations."""
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, security
from ..database import get_db

router = APIRouter(prefix="/api/medical-docs", tags=["medical-docs"])

DOC_TYPES = {
    "ordonnance_libre",
    "certificat_medical",
    "arret_travail",
    "attestation_soins",
    "compte_rendu",
}


@router.get("")
def list_docs(db: Session = Depends(get_db),
              user: models.User = Depends(security.get_current_user)):
    rows = (db.query(models.MedicalDocument)
            .filter(models.MedicalDocument.doctor_id == user.id)
            .order_by(models.MedicalDocument.created_at.desc()).all())
    return [_out(r) for r in rows]


@router.post("", status_code=201)
def create_doc(body: dict, db: Session = Depends(get_db),
               user: models.User = Depends(security.get_current_user)):
    doc_type = body.get("doc_type")
    if doc_type not in DOC_TYPES:
        raise HTTPException(400, f"Type invalide. Valeurs acceptées : {', '.join(DOC_TYPES)}")

    patient_id = body.get("patient_id")
    if patient_id:
        p = db.get(models.Patient, patient_id)
        if not p or (user.role == "doctor" and p.doctor_id != user.id):
            raise HTTPException(403, "Patient introuvable ou accès refusé")

    doc = models.MedicalDocument(
        doctor_id=user.id,
        patient_id=patient_id,
        doc_type=doc_type,
        title=body.get("title", "Document médical"),
        content=json.dumps(body.get("content", {})),
        is_draft=body.get("is_draft", False),
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return _out(doc)


@router.get("/{doc_id}")
def get_doc(doc_id: int, db: Session = Depends(get_db),
            user: models.User = Depends(security.get_current_user)):
    doc = db.get(models.MedicalDocument, doc_id)
    if not doc or doc.doctor_id != user.id:
        raise HTTPException(404, "Document introuvable")
    return _out(doc)


@router.put("/{doc_id}")
def update_doc(doc_id: int, body: dict, db: Session = Depends(get_db),
               user: models.User = Depends(security.get_current_user)):
    doc = db.get(models.MedicalDocument, doc_id)
    if not doc or doc.doctor_id != user.id:
        raise HTTPException(404, "Document introuvable")
    if "title" in body:
        doc.title = body["title"]
    if "content" in body:
        doc.content = json.dumps(body["content"])
    if "is_draft" in body:
        doc.is_draft = body["is_draft"]
    db.commit()
    db.refresh(doc)
    return _out(doc)


@router.delete("/{doc_id}", status_code=204)
def delete_doc(doc_id: int, db: Session = Depends(get_db),
               user: models.User = Depends(security.get_current_user)):
    doc = db.get(models.MedicalDocument, doc_id)
    if not doc or doc.doctor_id != user.id:
        raise HTTPException(404, "Document introuvable")
    db.delete(doc)
    db.commit()


def _out(doc: models.MedicalDocument) -> dict:
    return {
        "id": doc.id,
        "doctor_id": doc.doctor_id,
        "patient_id": doc.patient_id,
        "doc_type": doc.doc_type,
        "title": doc.title,
        "content": json.loads(doc.content) if doc.content else {},
        "is_draft": doc.is_draft,
        "created_at": doc.created_at,
    }
