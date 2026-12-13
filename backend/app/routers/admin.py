from datetime import datetime

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db
from ..uploads import save_upload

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
                    specialty=data.specialty,
                    hashed_password=security.hash_password(data.password))
    db.add(u)
    db.commit()
    db.refresh(u)
    security.audit(db, user_id=actor.id, action="admin.user_create",
                   target=f"user:{u.id}", request=request)
    return u


# ---------------- Subscriptions ----------------
@router.get("/subscriptions", response_model=list[schemas.SubscriptionOut])
def list_subs(db: Session = Depends(get_db), _: models.User = Depends(security.require_admin)):
    return db.query(models.Subscription).all()


# ---------------- Insurance companies + documents ----------------
@router.get("/insurance", response_model=list[schemas.InsuranceOut])
def list_insurance(db: Session = Depends(get_db), user: models.User = Depends(security.get_current_user)):
    return db.query(models.InsuranceCompany).all()


@router.get("/insurance/{cid}/documents", response_model=list[schemas.InsuranceDocOut])
def insurance_docs(cid: int, db: Session = Depends(get_db),
                   user: models.User = Depends(security.get_current_user)):
    return db.query(models.InsuranceDocument).filter(
        models.InsuranceDocument.company_id == cid).all()


@router.post("/insurance/{cid}/documents", response_model=schemas.InsuranceDocOut, status_code=201)
async def upload_insurance_doc(cid: int, file: UploadFile = File(...),
                               specialty: str = Form(None), case_type: str = Form(None),
                               db: Session = Depends(get_db),
                               _: models.User = Depends(security.require_admin)):
    if not db.get(models.InsuranceCompany, cid):
        raise HTTPException(404, "Compagnie introuvable")
    stored_path, original, _size = await save_upload(file, prefix=f"ins{cid}")
    doc = models.InsuranceDocument(company_id=cid, filename=original,
                                   stored_path=stored_path,
                                   specialty=specialty, case_type=case_type)
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


# ---------------- Dashboard stats ----------------
@router.get("/stats")
def stats(db: Session = Depends(get_db), _: models.User = Depends(security.require_admin)):
    doctors = db.query(models.User).filter(models.User.role == "doctor").count()
    patients = db.query(models.Patient).count()
    exams = db.query(models.Exam).count()
    assigned = db.query(models.Exam).filter(models.Exam.assigned_doctor_id.isnot(None)).count()
    subs = db.query(models.Subscription).filter(models.Subscription.status == "active").count()
    return {
        "doctors": doctors,
        "patients": patients,
        "patient_accounts": db.query(models.User).filter_by(role="patient").count(),
        "pending_doctors": db.query(models.User).filter_by(role="doctor_pending").count(),
        "assigned_exams": assigned,
        "exams": exams,
        "assignment_rate": round((assigned / exams * 100) if exams else 0),
        "active_subscriptions": subs,
    }


# ---------------- Admin Wallet ----------------
@router.get("/wallet")
def wallet(db: Session = Depends(get_db), _: models.User = Depends(security.require_admin)):
    """Revenue summary and transaction history for the admin wallet."""

    payments = (db.query(models.Payment)
                .filter(models.Payment.status == "paid")
                .order_by(models.Payment.created_at.desc()).all())

    total_revenue = sum(p.amount for p in payments)
    this_month_revenue = sum(
        p.amount for p in payments
        if p.created_at.month == datetime.utcnow().month
        and p.created_at.year == datetime.utcnow().year
    )

    # Monthly breakdown (last 6 months)
    from collections import defaultdict
    monthly: dict[str, float] = defaultdict(float)
    for p in payments:
        key = p.created_at.strftime("%Y-%m")
        monthly[key] += p.amount
    monthly_series = [
        {"month": k, "revenue": round(v, 2)}
        for k, v in sorted(monthly.items())[-6:]
    ]

    # Method breakdown
    method_totals: dict[str, float] = defaultdict(float)
    for p in payments:
        method_totals[p.method] += p.amount

    # Transactions
    transactions = []
    for p in payments[:20]:
        doctor = db.get(models.User, p.doctor_id)
        plan   = db.get(models.SubscriptionPlan, p.plan_id) if p.plan_id else None
        transactions.append({
            "id": p.id,
            "doctor_name": doctor.full_name if doctor else "—",
            "plan_name": plan.name if plan else "—",
            "amount": p.amount,
            "currency": p.currency,
            "method": p.method,
            "status": p.status,
            "ref": p.ref,
            "description": p.description,
            "created_at": p.created_at,
        })

    # Active doctor subscriptions count
    active_subs = db.query(models.DoctorSubscription).filter(
        models.DoctorSubscription.status == "active").count()

    return {
        "balance": round(total_revenue, 2),
        "this_month": round(this_month_revenue, 2),
        "total_transactions": len(payments),
        "active_subs": active_subs,
        "monthly_series": monthly_series,
        "method_breakdown": [
            {"method": m, "total": round(v, 2)}
            for m, v in method_totals.items()
        ],
        "transactions": transactions,
    }
