from sqlalchemy.orm import DeclarativeBase


class PlatformBase(DeclarativeBase):
    pass


class HealthBase(DeclarativeBase):
    pass


class AuditBase(DeclarativeBase):
    pass
