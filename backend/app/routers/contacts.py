"""Patient-initiated contact. Independent from clinical staff messaging."""
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, case, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import security
from ..config import settings
from ..database import get_db
from ..models import Appointment, CareEvent, CareThread, Patient, User
from ..rate_limit import limiter

router = APIRouter(prefix="/api/contacts", tags=["contacts"])

# Only the local demonstration accounts have sample city and language data.
DEMO = {
    "salma@carelink.tn": ("Tunis", ["Français", "Arabe", "Anglais"]),
    "anis@carelink.tn": ("Sfax", ["Français", "Arabe"]),
    "mehdi@carelink.tn": ("Sousse", ["Arabe", "Français"]),
    "ines@carelink.tn": ("Tunis", ["Arabe", "Français", "Anglais"]),
}


def portrait(user):
    return dict(id=user.id, name=user.full_name, gender=user.avatar_gender,
                variant=user.avatar_variant, accent=user.avatar_accent)


@router.get("/directory")
def directory(db: Session = Depends(get_db)):
    doctors = db.query(User).filter_by(role="doctor", verification_status="verified",
                                       is_active=True).order_by(User.full_name)
    openings = dict(db.query(Appointment.doctor_id, func.min(Appointment.starts_at))
                    .filter(Appointment.member_id.is_(None), Appointment.starts_at > datetime.utcnow())
                    .group_by(Appointment.doctor_id).all())
    result = []
    for doctor in doctors:
        demo = DEMO.get(doctor.email) if settings.seed_demo and not settings.is_production else None
        result.append({
            **portrait(doctor), "specialty": doctor.specialty,
            "country": doctor.country or ("TN" if demo else None),
            "city": demo[0] if demo else None, "languages": demo[1] if demo else [],
            "demo": bool(demo),
            "next": openings[doctor.id].isoformat() + "Z" if doctor.id in openings else None,
        })
    return result


def participant(response: Response, user: User = Depends(security.get_account)):
    response.headers["Cache-Control"] = "private, no-store"
    if user.role == "patient" or (user.role == "doctor" and user.verification_status == "verified"):
        return user
    raise HTTPException(403, "Accès réservé aux patients et médecins vérifiés.")


def pair(user, other_id):
    if user.role == "doctor":
        return {"doctor_id": user.id, "member_id": other_id}
    return {"doctor_id": other_id, "member_id": user.id}


@router.get("")
def inbox(db: Session = Depends(get_db), user: User = Depends(participant)):
    owner, peer = CareThread.member_id, CareThread.doctor_id
    if user.role == "doctor":
        owner, peer = peer, owner
    unread = and_(CareEvent.sender_id != user.id, CareEvent.seen.is_(False))
    summary = (db.query(CareEvent.thread_id, func.max(CareEvent.id).label("last"),
                        func.sum(case((unread, 1), else_=0)).label("count_unread"))
               .join(CareThread).filter(owner == user.id).group_by(CareEvent.thread_id).subquery())
    rows = (db.query(CareThread, User, CareEvent, summary.c.count_unread)
            .join(User, User.id == peer).join(summary, CareThread.id == summary.c.thread_id)
            .join(CareEvent, CareEvent.id == summary.c.last).order_by(CareEvent.id.desc()))
    return [{**portrait(other), "status": thread.status, "unread": count,
             "record": thread.record_id if user.role == "doctor" else None,
             "last": event.id, "mine": event.sender_id == user.id, "kind": event.kind, "date": event.created_at.isoformat() + "Z"}
            for thread, other, event, count in rows]


def existing_thread(db, user, other_id):
    thread = db.query(CareThread).filter_by(**pair(user, other_id)).first()
    if not thread:
        raise HTTPException(404, "Conversation introuvable.")
    return thread


@router.get("/{other_id}")
def history(other_id: int, before: int | None = None,
            db: Session = Depends(get_db), user: User = Depends(participant)):
    thread = existing_thread(db, user, other_id)
    events = db.query(CareEvent).filter_by(thread_id=thread.id)
    if before is not None:
        events = events.filter(CareEvent.id < before)
    page = events.order_by(CareEvent.id.desc()).limit(51).all()
    return {"earlier": len(page) > 50, "items": [
        dict(id=e.id, mine=e.sender_id == user.id, kind=e.kind, body=e.body,
             date=e.created_at.isoformat() + "Z") for e in reversed(page[:50])
    ]}


@router.post("/{other_id}/read/{through}")
def read(other_id: int, through: int, db: Session = Depends(get_db), user: User = Depends(participant)):
    thread = existing_thread(db, user, other_id)
    db.query(CareEvent).filter(CareEvent.thread_id == thread.id, CareEvent.sender_id != user.id,
                               CareEvent.id <= through, CareEvent.seen.is_(False)).update({"seen": True})
    db.commit()
    return {"ok": True}


class ContactAction(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    kind: Literal["message", "request", "accepted", "declined"]
    body: str = Field(default="", max_length=1500)


@router.post("/{other_id}", status_code=201)
@limiter.limit("30/minute")
def send(other_id: int, data: ContactAction, request: Request, response: Response,
         db: Session = Depends(get_db), user: User = Depends(participant)):
    doctor = user.role == "doctor"
    if (data.kind == "request" and doctor) or (data.kind in ("accepted", "declined") and not doctor):
        raise HTTPException(403, "Action non autorisée.")
    if data.kind == "message" and not data.body:
        raise HTTPException(422, "Écrivez un message.")
    other = db.query(User).filter_by(id=other_id, is_active=True,
                                     role="patient" if doctor else "doctor").first()
    if not other or (not doctor and other.verification_status != "verified"):
        raise HTTPException(404, "Destinataire indisponible.")
    ids = pair(user, other_id)
    thread = db.query(CareThread).filter_by(**ids).with_for_update().first()
    try:
        if not thread:
            if doctor:
                raise HTTPException(403, "Le patient doit ouvrir la conversation.")
            thread = CareThread(**ids)
            db.add(thread)
            db.flush()
        if data.kind == "request":
            if thread.status in ("pending", "accepted"):
                raise HTTPException(409, "Une demande est déjà en cours ou acceptée.")
            thread.status = "pending"
        elif data.kind in ("accepted", "declined"):
            if thread.status != "pending":
                raise HTTPException(409, "Aucune demande en attente.")
            thread.status = data.kind
            if data.kind == "accepted":
                name = other.full_name.strip()
                # Keep the full account name even when one component exceeds 80 characters.
                split = name.find(" ")
                if split < 0 or split > 80 or len(name) - split - 1 > 80:
                    split = 80
                record = Patient(first_name=name[:split], last_name=name[split:].strip(), doctor_id=user.id)
                db.add(record)
                db.flush()
                thread.record_id = record.id
        event = CareEvent(thread_id=thread.id, sender_id=user.id, kind=data.kind, body=data.body)
        db.add(event)
        db.flush()
        result = {"id": event.id, "status": thread.status}
        security.audit(db, user_id=user.id, action="contact." + data.kind,
                       target=str(thread.id), request=request)
        return result
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Conversation modifiée. Actualisez puis réessayez.") from exc
