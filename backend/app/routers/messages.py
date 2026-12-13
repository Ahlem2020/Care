import json

import jwt
from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..config import settings
from ..database import SessionLocal, get_db

router = APIRouter(prefix="/api/messages", tags=["messages"])


@router.get("/with/{other_id}", response_model=list[schemas.MessageOut])
def conversation(other_id: int, db: Session = Depends(get_db),
                 user: models.User = Depends(security.get_current_user)):
    return (db.query(models.Message)
            .filter(models.Message.sender_id.in_([user.id, other_id]),
                    models.Message.recipient_id.in_([user.id, other_id]))
            .order_by(models.Message.created_at).all())


@router.post("", response_model=schemas.MessageOut, status_code=201)
async def send_message(data: schemas.MessageCreate, db: Session = Depends(get_db),
                       user: models.User = Depends(security.get_current_user)):
    m = models.Message(sender_id=user.id, recipient_id=data.recipient_id,
                       patient_id=data.patient_id, body=data.body)
    db.add(m)
    db.commit()
    db.refresh(m)
    await manager.push(data.recipient_id, _msg_dict(m))
    return m


def _msg_dict(m: models.Message) -> dict:
    return {"id": m.id, "sender_id": m.sender_id, "recipient_id": m.recipient_id,
            "patient_id": m.patient_id, "body": m.body, "created_at": m.created_at.isoformat()}


# ---------------- WebSocket real-time ----------------
class ConnectionManager:
    def __init__(self):
        self.active: dict[int, list[WebSocket]] = {}

    async def connect(self, uid: int, ws: WebSocket):
        await ws.accept()
        self.active.setdefault(uid, []).append(ws)

    def disconnect(self, uid: int, ws: WebSocket):
        if uid in self.active and ws in self.active[uid]:
            self.active[uid].remove(ws)

    async def push(self, uid: int, payload: dict):
        for ws in list(self.active.get(uid, [])):
            try:
                await ws.send_json(payload)
            except Exception:  # noqa: BLE001, S110, S112 - drop messages for closed sockets
                continue


manager = ConnectionManager()


@router.websocket("/ws")
async def ws_endpoint(ws: WebSocket, token: str = Query(...)):
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        if payload.get("type") != security.ACCESS_TOKEN_TYPE:
            raise ValueError("wrong token type")
        uid = int(payload["sub"])
    except Exception:
        await ws.close(code=1008)
        return
    db = SessionLocal()
    try:
        user = db.get(models.User, uid)
        if not user or not user.is_active or user.role not in {"doctor", "admin"}:
            await ws.close(code=1008)
            return
    finally:
        db.close()
    await manager.connect(uid, ws)
    try:
        while True:
            raw = await ws.receive_text()
            data = json.loads(raw)
            db = SessionLocal()
            try:
                m = models.Message(sender_id=uid, recipient_id=data["recipient_id"],
                                   patient_id=data.get("patient_id"), body=data["body"])
                db.add(m)
                db.commit()
                db.refresh(m)
                out = _msg_dict(m)
            finally:
                db.close()
            await manager.push(data["recipient_id"], out)
            await manager.push(uid, out)
    except WebSocketDisconnect:
        manager.disconnect(uid, ws)
