from datetime import datetime, timezone

from fastapi import APIRouter
from sqlalchemy import text

from app.core.config import get_settings
from app.db.session import engine

router = APIRouter(tags=["health"])
settings = get_settings()


@router.get("/health")
def api_health() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
    }


@router.get("/ping")
def api_ping() -> dict:
    return {
        "pong": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/ready")
async def api_ready() -> dict:
    db_status = "skip"
    if settings.database_url:
        try:
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
            db_status = "ok"
        except Exception:
            db_status = "error"

    status = "ready" if db_status in ("ok", "skip") else "degraded"
    return {"status": status, "db": db_status}
