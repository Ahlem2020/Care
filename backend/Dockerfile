FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install -r requirements.txt

COPY alembic.ini alembic_platform.ini alembic_health.ini alembic_audit.ini ./
COPY migrations ./migrations
COPY migrations_platform ./migrations_platform
COPY migrations_health ./migrations_health
COPY migrations_audit ./migrations_audit
COPY app ./app

RUN groupadd --system --gid 1001 carelink \
 && useradd  --system --uid 1001 --gid carelink --home-dir /app carelink \
 && mkdir -p /var/lib/carelink/uploads \
 && chown -R carelink:carelink /app /var/lib/carelink

USER carelink

ENV UPLOAD_DIR=/var/lib/carelink/uploads \
    PORT=8000

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/api/health || exit 1

CMD ["sh", "-c", "alembic upgrade head && alembic -c alembic_platform.ini upgrade head && alembic -c alembic_health.ini upgrade head && alembic -c alembic_audit.ini upgrade head && gunicorn -k uvicorn.workers.UvicornWorker -w ${WEB_CONCURRENCY:-2} -b 0.0.0.0:${PORT} --access-logfile - --error-logfile - app.main:app"]
