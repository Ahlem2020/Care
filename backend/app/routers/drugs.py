"""Public drug registry, verification and anonymous reporting endpoints."""
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile
from pydantic import ValidationError
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..config import settings
from ..database import get_db
from ..drugs import service
from ..drugs.catalog import catalogue_meta, country_name, search_products
from ..rate_limit import limiter

router = APIRouter(prefix="/api/drugs", tags=["drugs"])


def _ensure_country(country: str) -> str:
    code = country.strip().lower()
    if code not in settings.drug_activated_country_codes:
        raise HTTPException(
            400,
            "Ce pays n'est pas encore activé pour la vérification des médicaments.",
        )
    return code


@router.get("/meta")
def drug_meta(db: Session = Depends(get_db)):
    return service.meta(db)


@router.get("/search")
@limiter.limit(settings.rate_limit_drug_search)
def search_drugs(
    request: Request,
    response: Response,
    q: str = Query(min_length=2, max_length=80),
    country: str = Query(default="dz", min_length=2, max_length=2),
    limit: int = Query(default=12, ge=1, le=20),
    offset: int = Query(default=0, ge=0, le=1000),
    db: Session = Depends(get_db),
):
    code = _ensure_country(country)
    catalogue = catalogue_meta(db, code)
    if not catalogue:
        return {
            "country": code,
            "country_name": country_name(code),
            "catalogue": None,
            "authentication": {"available": False, "provider": None},
            "reporting": {
                "available": True,
                "transmission": (
                    "webhook" if settings.drug_report_webhook_configured else "queue"
                ),
                "authority": settings.drug_report_authority,
            },
            "results": [],
            "total": 0,
            "limit": limit,
            "offset": offset,
            "notice": "Le registre national n'est pas encore importé pour ce pays.",
        }
    rows, total = search_products(
        db, country=code, query=q.strip(), limit=limit, offset=offset
    )
    auth_ready = (
        settings.drug_auth_configured and code in settings.drug_auth_country_codes
    )
    return {
        "country": code,
        "country_name": country_name(code),
        "catalogue": catalogue,
        "authentication": {
            "available": auth_ready,
            "provider": service.provider_label() if auth_ready else None,
        },
        "reporting": {
            "available": True,
            "transmission": (
                "webhook" if settings.drug_report_webhook_configured else "queue"
            ),
            "authority": settings.drug_report_authority,
        },
        "results": [
            schemas.DrugProductOut.model_validate(row).model_dump(mode="json")
            for row in rows
        ],
        "total": total,
        "limit": limit,
        "offset": offset,
        "notice": (
            "Registre national consultable. Aucune authentification fabricant "
            "n'est connectée : une correspondance ne vaut pas authenticité."
            if not auth_ready
            else "Registre national et partenaire fabricant connectés."
        ),
    }


@router.post("/verify", response_model=schemas.DrugVerifyOut)
@limiter.limit(settings.rate_limit_drug_verify)
def verify_drug(
    request: Request,
    response: Response,
    data: schemas.DrugVerifyIn,
    db: Session = Depends(get_db),
):
    _ensure_country(data.country)
    return service.verify(db, data, request)


@router.post("/reports", response_model=schemas.DrugReportOut, status_code=201)
@limiter.limit(settings.rate_limit_drug_report)
async def create_drug_report(
    request: Request,
    response: Response,
    city: str = Form(..., min_length=2, max_length=80),
    country: str = Form("dz", min_length=2, max_length=2),
    channel: str = Form("pharmacie"),
    check_id: str | None = Form(None),
    code: str | None = Form(None),
    lot: str | None = Form(None),
    expires: str | None = Form(None),
    brand_name: str | None = Form(None),
    dci: str | None = Form(None),
    purchase_date: str | None = Form(None),
    notes: str | None = Form(None),
    anonymous: bool = Form(True),
    photo: UploadFile = File(None),
    db: Session = Depends(get_db),
    user: models.User | None = Depends(security.get_optional_account),
):
    code_country = _ensure_country(country)
    try:
        data = schemas.DrugReportIn.model_validate({
            "country": code_country,
            "check_id": check_id,
            "code": code,
            "lot": lot,
            "expires": expires,
            "brand_name": brand_name,
            "dci": dci,
            "city": city,
            "channel": channel,
            "purchase_date": purchase_date or None,
            "notes": notes,
            "anonymous": anonymous,
        })
    except ValidationError as exc:
        raise HTTPException(
            422,
            detail={
                "message": "Données de signalement invalides",
                "errors": [
                    {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
                    for error in exc.errors()
                ],
            },
        ) from None

    photo_bytes = None
    photo_type = None
    if photo is not None:
        photo_bytes = await photo.read(service.MAX_PHOTO_BYTES + 1)
        photo_type = photo.content_type
        if len(photo_bytes) > service.MAX_PHOTO_BYTES:
            raise HTTPException(413, "Photo trop volumineuse (maximum 4 Mo).")
    try:
        return service.create_report(
            db,
            data,
            photo=photo_bytes,
            photo_content_type=photo_type,
            request=request,
            user_id=user.id if user else None,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from None
