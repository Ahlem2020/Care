"""Calendar shared between a verified practitioner and the booking patient."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import AwareDatetime, BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import security
from ..database import get_db
from ..models import Appointment, CareEvent, CareThread, User
from ..rate_limit import limiter
from .contacts import participant

router = APIRouter(prefix="/api/appointments", tags=["appointments"])


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def stamp(slot):
    return slot.starts_at.isoformat() + "Z"


def conflict():
    return HTTPException(409, "Créneau indisponible ou déjà réservé. Actualisez votre agenda.")


def doctor(db, doctor_id):
    row = db.query(User).filter_by(id=doctor_id, is_active=True, role="doctor",
                                   verification_status="verified").first()
    if not row:
        raise HTTPException(404, "Médecin indisponible.")
    return row


@router.get("/available/{doctor_id}")
def available(doctor_id: int, response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    doctor(db, doctor_id)
    slots = db.query(Appointment).filter_by(doctor_id=doctor_id, member_id=None)
    return [{"id": slot.id, "start": stamp(slot)} for slot in
            slots.filter(Appointment.starts_at > utc_now()).order_by(Appointment.starts_at)]


@router.get("")
def agenda(db: Session = Depends(get_db), user: User = Depends(participant)):
    owner, peer = Appointment.doctor_id, Appointment.member_id
    if user.role == "patient":
        owner, peer = peer, owner
    rows = (db.query(Appointment, User.full_name).outerjoin(User, User.id == peer)
            .filter(owner == user.id, Appointment.starts_at >= utc_now() - timedelta(days=90))
            .order_by(Appointment.starts_at))
    return [{"id": slot.id, "start": stamp(slot), "name": name,
             "peer": slot.member_id if user.role == "doctor" else slot.doctor_id,
             "booked": slot.member_id is not None} for slot, name in rows]


class Availability(BaseModel):
    starts: list[AwareDatetime] = Field(min_length=1, max_length=200)


def commit(db, request, user, action, target):
    try:
        db.flush()
        security.audit(db, user_id=user.id, action="appointment." + action,
                       target=str(target), request=request)
    except IntegrityError as exc:
        db.rollback()
        raise conflict() from exc


@router.post("", status_code=201)
@limiter.limit("20/minute")
def publish(data: Availability, request: Request, response: Response,
            db: Session = Depends(get_db), user: User = Depends(participant)):
    if user.role != "doctor":
        raise HTTPException(403, "Seul le médecin peut publier des disponibilités.")
    now = utc_now()
    for value in data.starts:
        start = value.astimezone(timezone.utc).replace(tzinfo=None)
        if not now < start <= now + timedelta(days=180) or start.minute % 30 or start.second or start.microsecond:
            raise HTTPException(422, "Choisissez une demi-heure à venir dans les 180 prochains jours.")
        db.add(Appointment(doctor_id=user.id, starts_at=start))
    commit(db, request, user, "publish", user.id)
    return {"created": len(data.starts)}


def notify(db, slot, user, kind):
    ids = {"doctor_id": slot.doctor_id, "member_id": slot.member_id}
    thread = db.query(CareThread).filter_by(**ids).first()
    if not thread:
        thread = CareThread(**ids)
        db.add(thread)
        try:
            db.flush()
        except IntegrityError as exc:
            db.rollback()
            raise conflict() from exc
    db.add(CareEvent(thread_id=thread.id, sender_id=user.id, kind=kind, body=stamp(slot)))


class Booking(BaseModel):
    replace_id: int | None = None
    doctor_id: int | None = None
    start: AwareDatetime | None = None


@router.post("/{slot_id}/book")
@limiter.limit("15/minute")
def book(slot_id: int, data: Booking, request: Request, response: Response,
         db: Session = Depends(get_db), user: User = Depends(participant)):
    if user.role != "patient":
        raise HTTPException(403, "Réservation réservée aux patients.")
    ids = [slot_id] if data.replace_id is None else [slot_id, data.replace_id]
    # Lock both rows in a consistent order. A failed move preserves the old booking.
    slots = (db.query(Appointment).filter(Appointment.id.in_(ids))
             .order_by(Appointment.id).with_for_update().all())
    indexed = {slot.id: slot for slot in slots}
    slot = indexed.get(slot_id)
    if not slot or slot.member_id is not None or slot.starts_at <= utc_now():
        raise conflict()
    if data.doctor_id is not None and slot.doctor_id != data.doctor_id:
        raise conflict()
    if data.start is not None and slot.starts_at != data.start.astimezone(timezone.utc).replace(tzinfo=None):
        raise conflict()
    doctor(db, slot.doctor_id)
    if data.replace_id is not None:
        old = indexed.get(data.replace_id)
        if not old or old.member_id != user.id or old.doctor_id != slot.doctor_id or old.starts_at <= utc_now():
            raise conflict()
        notify(db, old, user, "cancelled")
        old.member_id = None
    slot.member_id = user.id
    notify(db, slot, user, "booked")
    commit(db, request, user, "book", slot.id)
    return {"start": stamp(slot)}


@router.delete("/{slot_id}")
def cancel(slot_id: int, request: Request, expected: int | None = None, db: Session = Depends(get_db), user: User = Depends(participant)):
    owner = Appointment.doctor_id if user.role == "doctor" else Appointment.member_id
    slot = db.query(Appointment).filter(Appointment.id == slot_id, owner == user.id).with_for_update().first()
    if not slot or slot.starts_at <= utc_now():
        raise conflict()
    if user.role == "doctor" and slot.member_id != expected:
        raise conflict()
    if slot.member_id is not None:
        notify(db, slot, user, "cancelled")
    if user.role == "patient":
        slot.member_id = None
    else:
        db.delete(slot)
    commit(db, request, user, "cancel", slot_id)
    return {"ok": True}
