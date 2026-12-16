"""Authentication & access control: password hashing, JWTs, refresh tokens,
account-lockout, audit logging, and FastAPI deps."""
from __future__ import annotations

import hashlib
import logging
import re
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .database import get_db
from .logging_config import user_id_ctx

log = logging.getLogger("carelink.auth")

# bcrypt for new hashes; pbkdf2 kept so legacy seeded hashes still verify
pwd_context = CryptContext(
    schemes=["bcrypt", "pbkdf2_sha256"],
    deprecated="auto",
    bcrypt__rounds=12,
)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
oauth2_optional = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

ACCESS_TOKEN_TYPE = "access"
REFRESH_TOKEN_TYPE = "refresh"

_PASSWORD_RULES = (
    (re.compile(r"[A-Z]"), "une majuscule"),
    (re.compile(r"[a-z]"), "une minuscule"),
    (re.compile(r"\d"), "un chiffre"),
    (re.compile(r"[^A-Za-z0-9]"), "un caractère spécial"),
)


# ---------------- Passwords ----------------
def hash_password(p: str) -> str:
    return pwd_context.hash(p)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False


def validate_password_strength(password: str) -> None:
    if len(password) < settings.password_min_length:
        raise HTTPException(
            status_code=400,
            detail=f"Le mot de passe doit contenir au moins "
                   f"{settings.password_min_length} caractères.",
        )
    missing = [label for pattern, label in _PASSWORD_RULES if not pattern.search(password)]
    if missing:
        raise HTTPException(
            status_code=400,
            detail="Le mot de passe doit contenir : " + ", ".join(missing) + ".",
        )


# ---------------- JWTs ----------------
def _now() -> datetime:
    return datetime.now(timezone.utc)


def create_access_token(user_id: int) -> str:
    payload = {
        "sub": str(user_id),
        "type": ACCESS_TOKEN_TYPE,
        "exp": _now() + timedelta(minutes=settings.access_token_expire_minutes),
        "iat": _now(),
    }
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def _hash_refresh(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def issue_refresh_token(db: Session, user_id: int) -> str:
    raw = secrets.token_urlsafe(48)
    expires = _now() + timedelta(days=settings.refresh_token_expire_days)
    payload = {
        "sub": str(user_id),
        "type": REFRESH_TOKEN_TYPE,
        "jti": raw[:16],
        "exp": expires,
        "iat": _now(),
    }
    jwt_token = jwt.encode(payload, settings.refresh_secret_key, algorithm="HS256")
    db.add(models.RefreshToken(
        user_id=user_id, token_hash=_hash_refresh(jwt_token),
        expires_at=expires.replace(tzinfo=None),
    ))
    db.commit()
    return jwt_token


def rotate_refresh_token(db: Session, presented: str) -> tuple[models.User, str, str]:
    """Validate a refresh token, revoke it, issue a new (access, refresh) pair."""
    try:
        payload = jwt.decode(presented, settings.refresh_secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Refresh token invalide ou expiré") from None
    if payload.get("type") != REFRESH_TOKEN_TYPE:
        raise HTTPException(401, "Type de jeton invalide")

    token_hash = _hash_refresh(presented)
    row = db.query(models.RefreshToken).filter(
        models.RefreshToken.token_hash == token_hash).first()
    if not row or row.revoked or row.expires_at < datetime.utcnow():
        raise HTTPException(401, "Refresh token invalide ou expiré")

    user = db.get(models.User, row.user_id)
    if not user or not user.is_active:
        raise HTTPException(401, "Compte inactif")

    row.revoked = True
    db.commit()

    new_refresh = issue_refresh_token(db, user.id)
    new_access = create_access_token(user.id)
    return user, new_access, new_refresh


def revoke_all_user_tokens(db: Session, user_id: int) -> None:
    (db.query(models.RefreshToken)
       .filter(models.RefreshToken.user_id == user_id,
               models.RefreshToken.revoked.is_(False))
       .update({"revoked": True}))
    db.commit()


# ---------------- Lockout ----------------
def register_failed_login(db: Session, user: models.User) -> None:
    user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
    if user.failed_login_attempts >= settings.max_failed_logins:
        user.lockout_until = datetime.utcnow() + timedelta(minutes=settings.lockout_minutes)
        user.failed_login_attempts = 0
        log.warning("account_locked", extra={"user_id": user.id})
    db.commit()


def register_successful_login(db: Session, user: models.User) -> None:
    user.failed_login_attempts = 0
    user.lockout_until = None
    user.last_login_at = datetime.utcnow()
    db.commit()


def is_locked(user: models.User) -> bool:
    return bool(user.lockout_until and user.lockout_until > datetime.utcnow())


# ---------------- Audit ----------------
def audit(db: Session, *, user_id: int | None, action: str,
          target: str | None = None, detail: str | None = None,
          request: Request | None = None) -> None:
    ip = None
    if request and request.client:
        ip = request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()
    db.add(models.AuditLog(
        user_id=user_id, action=action, target=target, detail=detail, ip=ip,
    ))
    db.commit()


# ---------------- Deps ----------------
def get_account(token: str = Depends(oauth2_scheme),
                     db: Session = Depends(get_db)) -> models.User:
    cred_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Identifiants invalides",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        if payload.get("type") != ACCESS_TOKEN_TYPE:
            raise cred_exc
        user_id = int(payload.get("sub"))
    except (jwt.PyJWTError, TypeError, ValueError):
        raise cred_exc from None
    user = db.get(models.User, user_id)
    if not user or not user.is_active:
        raise cred_exc
    user_id_ctx.set(user.id)
    return user


def get_current_user(user: models.User = Depends(get_account)) -> models.User:
    """The legacy clinical and management routers are staff-only."""
    if user.role not in {"doctor", "admin"}:
        raise HTTPException(403, "Accès réservé aux professionnels autorisés.")
    return user


def get_optional_account(token: str | None = Depends(oauth2_optional),
                         db: Session = Depends(get_db)) -> models.User | None:
    """Public endpoints (drug reports) may enrich a request when signed in."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        if payload.get("type") != ACCESS_TOKEN_TYPE:
            return None
        user = db.get(models.User, int(payload.get("sub")))
    except (jwt.PyJWTError, TypeError, ValueError):
        return None
    return user if user and user.is_active else None


def require_doctor(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "doctor":
        raise HTTPException(403, "Accès réservé aux médecins.")
    return user


def require_admin(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Réservé aux administrateurs")
    return user
