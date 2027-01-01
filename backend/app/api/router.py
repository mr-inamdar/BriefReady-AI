"""Central API router aggregating versioned endpoints."""

from fastapi import APIRouter

from app.api.routes import briefs, health

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(briefs.router)
