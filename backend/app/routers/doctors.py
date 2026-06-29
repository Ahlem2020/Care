import json

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/api/doctors", tags=["doctors"])


@router.get("", response_model=list[schemas.UserOut])
def list_doctors(db: Session = Depends(get_db), user: models.User = Depends(security.get_current_user)):
    return db.query(models.User).filter(models.User.role == "doctor").all()


# ---------------- Prescription templates (per doctor) ----------------
@router.get("/me/templates", response_model=list[schemas.TemplateOut])
def my_templates(db: Session = Depends(get_db), user: models.User = Depends(security.get_current_user)):
    rows = db.query(models.PrescriptionTemplate).filter(
        models.PrescriptionTemplate.doctor_id == user.id).all()
    return [{"id": t.id, "name": t.name, "lines": json.loads(t.lines)} for t in rows]


@router.post("/me/templates", response_model=schemas.TemplateOut, status_code=201)
def create_template(data: schemas.TemplateCreate, db: Session = Depends(get_db),
                    user: models.User = Depends(security.get_current_user)):
    t = models.PrescriptionTemplate(doctor_id=user.id, name=data.name, lines=json.dumps(data.lines))
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id, "name": t.name, "lines": json.loads(t.lines)}
