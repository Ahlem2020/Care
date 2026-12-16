import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import settings
from .database import ping_db
from .logging_config import configure_logging, request_id_ctx
from .middleware import RequestContextMiddleware, SecurityHeadersMiddleware
from .rate_limit import limiter
from .routers import (
    admin,
    appointments,
    auth,
    contacts,
    doctors,
    drugs,
    exams,
    files,
    medgemma,
    medical_docs,
    messages,
    patients,
)

configure_logging(settings.log_level)
log = logging.getLogger("carelink")


@asynccontextmanager
async def lifespan(_: FastAPI):
    log.info("startup", extra={"environment": settings.environment})
    if settings.seed_demo and not settings.is_production:
        from . import seed
        from .database import Base, engine
        Base.metadata.create_all(bind=engine)
        seed.run()
    if settings.drug_catalog_autoload:
        from .drugs.catalog import ensure_catalog_loaded
        ensure_catalog_loaded()
    yield
    log.info("shutdown")


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
    openapi_url=None if settings.is_production else "/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(SlowAPIMiddleware)
app.add_middleware(SecurityHeadersMiddleware, is_production=settings.is_production)
app.add_middleware(RequestContextMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID"],
)


@app.exception_handler(StarletteHTTPException)
async def _http_exc(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "request_id": request_id_ctx.get()},
        headers=getattr(exc, "headers", None) or {},
    )


@app.exception_handler(RequestValidationError)
async def _validation_exc(request: Request, exc: RequestValidationError):
    # Never reflect submitted credentials or medical notes into validation responses.
    errors = [{key: error[key] for key in ("loc", "msg", "type")} for error in exc.errors()]
    return JSONResponse(
        status_code=422,
        content={"detail": "Données invalides", "errors": errors,
                 "request_id": request_id_ctx.get()},
    )


@app.exception_handler(Exception)
async def _unhandled(request: Request, exc: Exception):
    log.exception("unhandled_error", extra={"path": request.url.path})
    return JSONResponse(
        status_code=500,
        content={"detail": "Erreur interne", "request_id": request_id_ctx.get()},
    )


app.include_router(auth.router)
app.include_router(medgemma.router)
app.include_router(patients.router)
app.include_router(exams.router)
app.include_router(contacts.router)
app.include_router(appointments.router)
app.include_router(doctors.router)
app.include_router(drugs.router)
app.include_router(admin.router)
app.include_router(messages.router)
app.include_router(medical_docs.router)
app.include_router(files.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "app": settings.app_name, "env": settings.environment}


@app.get("/api/ready", tags=["health"])
def ready():
    db_ok = ping_db()
    status_code = 200 if db_ok else 503
    return JSONResponse(
        status_code=status_code,
        content={"status": "ready" if db_ok else "degraded", "database": db_ok},
    )
