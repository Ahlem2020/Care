"""Auth endpoints: login, refresh, logout, me. Includes lockout + audit hooks."""
import logging
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, StringConstraints
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..config import settings
from ..database import get_db
from ..rate_limit import limiter

log = logging.getLogger("carelink.auth")
router = APIRouter(prefix="/api/auth", tags=["auth"])

_GENERIC_AUTH_ERROR = "Email ou mot de passe incorrect."


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: schemas.UserOut


REFRESH_COOKIE = "cl_refresh"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=token,
        max_age=settings.refresh_token_expire_days * 86400,
        httponly=True,
        secure=settings.is_production,
        samesite="strict",
        path="/api/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(key=REFRESH_COOKIE, path="/api/auth")


class Registration(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=160)]
    email: EmailStr = Field(max_length=160)
    password: SecretStr
    avatar_accent: schemas.AvatarAccent | None = None
    avatar_variant: schemas.AvatarVariant = 1
    avatar_gender: schemas.AvatarGender | None = None
    country: schemas.CountryCode | None = None
    account: Literal["patient", "applicant"] = "patient"
    specialty: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)] | None = None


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
        avatar_gender=data.avatar_gender,
        avatar_variant=data.avatar_variant,
        avatar_accent=data.avatar_accent,
        country=data.country,
        role="patient" if data.account == "patient" else "doctor_pending",
        verification_status="verified" if data.account == "patient" else "pending",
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


@router.post("/login", response_model=AuthOut)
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
    _set_refresh_cookie(response, refresh)
    return {"access_token": access, "token_type": "bearer", "user": user}


@router.post("/refresh", response_model=AuthOut)
@limiter.limit(settings.rate_limit_login)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise HTTPException(401, "Session expirée. Reconnectez-vous.")
    user, access, new_refresh = security.rotate_refresh_token(db, token)
    security.audit(db, user_id=user.id, action="auth.refresh", request=request)
    _set_refresh_cookie(response, new_refresh)
    return {"access_token": access, "token_type": "bearer", "user": user}


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response,
           user: models.User = Depends(security.get_account),
           db: Session = Depends(get_db)):
    security.revoke_all_user_tokens(db, user.id)
    security.audit(db, user_id=user.id, action="auth.logout", request=request)
    _clear_refresh_cookie(response)


@router.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(security.get_account)):
    return user


@router.patch("/me/avatar", response_model=schemas.UserOut)
def update_avatar(data: schemas.AvatarUpdate, user: models.User = Depends(security.get_account),
                  db: Session = Depends(get_db)):
    user.avatar_gender = data.avatar_gender
    user.avatar_variant = data.avatar_variant
    db.commit()
    db.refresh(user)
    return user
