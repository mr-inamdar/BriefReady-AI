"""FastAPI application entrypoint for BriefReady."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.api.routes import analyze as analyze_routes
from app.api.routes import frontend_compat as frontend_compat_routes
from app.api.routes import health as health_routes
from app.api.routes import projects as project_routes
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.database.session import init_db

OPENAPI_TAGS = [
    {
        "name": "Health",
        "description": "Service and database health-check endpoints.",
    },
    {
        "name": "Analysis",
        "description": "AI requirement extraction and brief intelligence endpoints.",
    },
    {
        "name": "Projects",
        "description": "Project workspaces, saved analyses, and 14-section generated briefs.",
    },
    {
        "name": "Project Briefs",
        "description": "Create, retrieve, and run AI-powered structured reviews on project briefs.",
    },
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database tables on application startup."""
    init_db()
    yield


def create_app() -> FastAPI:
    """Application factory creating and configuring the FastAPI instance."""
    settings = get_settings()
    configure_logging(debug=settings.DEBUG)

    app = FastAPI(
        title=settings.APP_NAME,
        description=(
            "AI-powered project brief review platform for **EnCode 2027**. "
            "Provides structured JSON feedback, scoring rubrics, and brief management."
        ),
        version=settings.APP_VERSION,
        openapi_tags=OPENAPI_TAGS,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    # Expose root /health, /api/health, /api/analyze/*, /api/projects/*, /api/briefs/*, and /api/v1/*
    app.include_router(health_routes.router)
    app.include_router(health_routes.router, prefix="/api")
    app.include_router(analyze_routes.router, prefix="/api")
    app.include_router(project_routes.router, prefix="/api")
    app.include_router(project_routes.briefs_direct_router, prefix="/api")
    app.include_router(frontend_compat_routes.router, prefix="/api")
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    return app


app = create_app()
