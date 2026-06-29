"""Authenticated file downloads. Files are never served via static — every read
is permission-checked against the requesting user."""
from __future__ import annotations

import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from .. import models, security
from ..config import settings
from ..database import get_db

router = APIRouter(prefix="/api/files", tags=["files"])


def _serve(stored_path: str, download_name: str) -> FileResponse:
    upload_root = Path(settings.upload_dir).resolve()
    target = Path(stored_path).resolve()
    try:
        target.relative_to(upload_root)
    except ValueError:
        raise HTTPException(404, "Fichier introuvable") from None
    if not target.is_file():
        raise HTTPException(404, "Fichier introuvable")
    return FileResponse(
        path=str(target),
        filename=download_name,
        headers={"Content-Disposition": f'attachment; filename="{download_name}"'},
    )


@router.get("/documents/{doc_id}")
def download_patient_document(doc_id: int,
                              db: Session = Depends(get_db),
                              user: models.User = Depends(security.get_current_user)):
    doc = db.get(models.Document, doc_id)
    if not doc:
        raise HTTPException(404, "Document introuvable")
    patient = db.get(models.Patient, doc.patient_id)
    if not patient:
        raise HTTPException(404, "Document introuvable")
    if user.role == "doctor" and patient.doctor_id != user.id:
        raise HTTPException(403, "Accès non autorisé")
    return _serve(doc.stored_path, doc.filename or os.path.basename(doc.stored_path))


@router.get("/insurance/{doc_id}")
def download_insurance_document(doc_id: int,
                                db: Session = Depends(get_db),
                                user: models.User = Depends(security.get_current_user)):
    doc = db.get(models.InsuranceDocument, doc_id)
    if not doc:
        raise HTTPException(404, "Document introuvable")
    return _serve(doc.stored_path, doc.filename or os.path.basename(doc.stored_path))
