"""Shared SlowAPI limiter instance — imported by both `main` and routers
that need per-endpoint limits (e.g. /auth/login)."""
from slowapi import Limiter
from slowapi.util import get_remote_address

from .config import settings

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[settings.rate_limit_default],
    headers_enabled=True,
)
