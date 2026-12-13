from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, String, Text, Uuid, event, func
from sqlalchemy.orm import Mapped, mapped_column

from .bases import AuditBase


class AuditEvent(AuditBase):
    __tablename__ = "audit_events"
    __table_args__ = (
        CheckConstraint("length(trim(actor_id)) > 0", name="ck_audit_events_actor_nonempty"),
        CheckConstraint("length(trim(resource_type)) > 0", name="ck_audit_events_resource_type_nonempty"),
        CheckConstraint("length(trim(resource_id)) > 0", name="ck_audit_events_resource_id_nonempty"),
        CheckConstraint("length(trim(action)) > 0", name="ck_audit_events_action_nonempty"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    actor_id: Mapped[str] = mapped_column(String(128), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(80), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(128), nullable=False)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        server_default=func.now(),
    )
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)


def _reject_audit_mutation(_mapper, _connection, _target) -> None:
    raise ValueError("AuditEvent records are immutable")


event.listen(AuditEvent, "before_update", _reject_audit_mutation)
event.listen(AuditEvent, "before_delete", _reject_audit_mutation)
