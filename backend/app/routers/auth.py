"""Auth endpoints: login, refresh, logout, me. Includes lockout + audit hooks."""
import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..config import settings
from ..database import get_db
from ..rate_limit import limiter

log = logging.getLogger("carelink.auth")
router = APIRouter(prefix="/api/auth", tags=["auth"])

_GENERIC_AUTH_ERROR = "Email ou mot de passe incorrect."


class RefreshIn(BaseModel):
    refresh_token: str


class TokenPair(schemas.Token):
    refresh_token: str


class Registration(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr = Field(max_length=160)
    password: SecretStr
    account: Literal["patient", "applicant"] = "patient"
    specialty: str | None = Field(default=None, min_length=1, max_length=80)


@router.post("/register", response_model=schemas.UserOut, status_code=201)
@limiter.limit(settings.rate_limit_login)
def register(data: Registration, request: Request, response: Response, db: Session = Depends(get_db)):
    password = data.password.get_secret_value()
    security.validate_password_strength(password)
    if len(password.encode()) > 72:
        raise HTTPException(400, "Mot de passe trop long (72 octets maximum).")
    if data.account == "applicant" and not data.specialty:
        raise HTTPException(400, "Précisez votre spécialité.")
    user = models.User(
        email=data.email.lower(),
        full_name=data.full_name,
        role="patient" if data.account == "patient" else "doctor_pending",
        specialty=data.specialty if data.account == "applicant" else None,
        hashed_password=security.hash_password(password),
    )
    db.add(user)
    try:
        db.flush()
        security.audit(db, user_id=user.id, action="auth.register", request=request)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Cette adresse est déjà utilisée. Connectez-vous.") from exc
    return user


@router.post("/login", response_model=TokenPair)
@limiter.limit(settings.rate_limit_login)
def login(request: Request, response: Response,
          form: OAuth2PasswordRequestForm = Depends(),
          db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.email == form.username.lower()).first()

    if not user or not user.is_active:
        security.audit(db, user_id=None, action="auth.login_failed",
                       detail=f"unknown:{form.username}", request=request)
        raise HTTPException(status_code=401, detail=_GENERIC_AUTH_ERROR)

    if security.is_locked(user):
        security.audit(db, user_id=user.id, action="auth.login_locked", request=request)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Compte temporairement verrouillé. Réessayez plus tard.",
        )

    if not security.verify_password(form.password, user.hashed_password):
        security.register_failed_login(db, user)
        security.audit(db, user_id=user.id, action="auth.login_failed", request=request)
        raise HTTPException(status_code=401, detail=_GENERIC_AUTH_ERROR)

    security.register_successful_login(db, user)
    security.audit(db, user_id=user.id, action="auth.login_ok", request=request)

    access = security.create_access_token(user.id)
    refresh = security.issue_refresh_token(db, user.id)
    return {
        "access_token": access,
        "refresh_token": refresh,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/refresh", response_model=TokenPair)
@limiter.limit(settings.rate_limit_login)
def refresh(body: RefreshIn, request: Request, response: Response,
            db: Session = Depends(get_db)):
    user, access, new_refresh = security.rotate_refresh_token(db, body.refresh_token)
    security.audit(db, user_id=user.id, action="auth.refresh", request=request)
    return {
        "access_token": access,
        "refresh_token": new_refresh,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/logout", status_code=204)
def logout(request: Request,
           user: models.User = Depends(security.get_account),
           db: Session = Depends(get_db)):
    security.revoke_all_user_tokens(db, user.id)
    security.audit(db, user_id=user.id, action="auth.logout", request=request)


@router.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(security.get_account)):
    return user
