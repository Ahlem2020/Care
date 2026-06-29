"""Doctor subscription management + Konnect payment (mock-ready)."""
import json
import secrets
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, security
from ..database import get_db

router = APIRouter(prefix="/api/subscriptions", tags=["subscriptions"])


@router.get("/plans")
def list_plans(db: Session = Depends(get_db)):
    plans = db.query(models.SubscriptionPlan).all()
    return [
        {
            "id": p.id, "slug": p.slug, "name": p.name,
            "price_monthly": p.price_monthly,
            "price_yearly": p.price_yearly,
            "max_patients": p.max_patients,
            "max_templates": p.max_templates,
            "features": json.loads(p.features),
        }
        for p in plans
    ]


@router.get("/me")
def my_subscription(db: Session = Depends(get_db),
                    user: models.User = Depends(security.get_current_user)):
    sub = db.query(models.DoctorSubscription).filter(
        models.DoctorSubscription.doctor_id == user.id).first()
    if not sub:
        return {"status": "none", "plan": None}
    plan = db.get(models.SubscriptionPlan, sub.plan_id) if sub.plan_id else None
    return {
        "id": sub.id,
        "status": sub.status,
        "billing": sub.billing,
        "auto_renew": sub.auto_renew,
        "started_at": sub.started_at,
        "expires_at": sub.expires_at,
        "plan": {
            "id": plan.id, "slug": plan.slug, "name": plan.name,
            "price_monthly": plan.price_monthly,
            "price_yearly": plan.price_yearly,
            "features": json.loads(plan.features),
        } if plan else None,
    }


@router.get("/payments/me")
def my_payments(db: Session = Depends(get_db),
                user: models.User = Depends(security.get_current_user)):
    rows = (db.query(models.Payment)
            .filter(models.Payment.doctor_id == user.id)
            .order_by(models.Payment.created_at.desc()).all())
    return [
        {
            "id": r.id, "amount": r.amount, "currency": r.currency,
            "method": r.method, "status": r.status, "ref": r.ref,
            "description": r.description, "created_at": r.created_at,
        }
        for r in rows
    ]


@router.post("/initiate-payment")
def initiate_payment(
    body: dict,
    db: Session = Depends(get_db),
    user: models.User = Depends(security.get_current_user),
):
    """
    Mock Konnect payment initiation.
    In production, call:
      POST https://api.konnect.network/api/v2/payments/init-payment
      with { receiverWalletId, amount, currency, description, ... }
    and redirect user to the returned payUrl.
    """
    plan_slug = body.get("plan_slug")
    billing   = body.get("billing", "monthly")  # monthly | yearly
    method    = body.get("method", "konnect")   # konnect | d17 | orange_money

    plan = db.query(models.SubscriptionPlan).filter(
        models.SubscriptionPlan.slug == plan_slug).first()
    if not plan:
        raise HTTPException(400, "Plan introuvable")

    amount = plan.price_yearly if billing == "yearly" else plan.price_monthly
    ref    = f"KNT-{secrets.token_hex(5).upper()}"

    # In production: call Konnect API here
    # For demo: simulate immediate success
    payment = models.Payment(
        doctor_id=user.id, plan_id=plan.id,
        amount=amount, currency="TND",
        method=method, status="paid",
        ref=ref,
        description=f"Abonnement {plan.name} — {billing}",
    )
    db.add(payment)

    # Update or create DoctorSubscription
    sub = db.query(models.DoctorSubscription).filter(
        models.DoctorSubscription.doctor_id == user.id).first()
    expires = (
        date.today() + timedelta(days=365)
        if billing == "yearly"
        else date.today() + timedelta(days=31)
    )
    if sub:
        sub.plan_id    = plan.id
        sub.billing    = billing
        sub.status     = "active"
        sub.expires_at = expires
        sub.auto_renew = True
    else:
        sub = models.DoctorSubscription(
            doctor_id=user.id, plan_id=plan.id,
            billing=billing, status="active",
            expires_at=expires, auto_renew=True,
        )
        db.add(sub)
    db.commit()

    return {
        "success": True,
        "ref": ref,
        "amount": amount,
        "plan": plan.name,
        "expires_at": expires.isoformat(),
        # In production: return { "payUrl": "https://pay.konnect.network/..." }
    }


@router.post("/cancel")
def cancel_subscription(db: Session = Depends(get_db),
                        user: models.User = Depends(security.get_current_user)):
    sub = db.query(models.DoctorSubscription).filter(
        models.DoctorSubscription.doctor_id == user.id).first()
    if not sub:
        raise HTTPException(404, "Abonnement introuvable")
    sub.status     = "cancelled"
    sub.auto_renew = False
    db.commit()
    return {"success": True}
