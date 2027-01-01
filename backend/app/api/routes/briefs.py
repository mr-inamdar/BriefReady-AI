"""Project brief and AI review endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.brief import (
    BriefCreate,
    BriefListResponse,
    BriefResponse,
    BriefReviewResponse,
)
from app.schemas.common import ErrorResponse
from app.services.brief_service import BriefService

router = APIRouter(prefix="/briefs", tags=["Project Briefs"])


def get_brief_service() -> BriefService:
    """Dependency provider for BriefService."""
    return BriefService()


@router.post(
    "",
    response_model=BriefResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a project brief",
    responses={422: {"model": ErrorResponse, "description": "Validation Error"}},
)
def create_brief(
    payload: BriefCreate,
    db: Session = Depends(get_db),
    service: BriefService = Depends(get_brief_service),
) -> BriefResponse:
    """Submit a new EnCode 2027 project brief for storage and later review."""
    brief = service.create_brief(db, payload)
    return BriefResponse.model_validate(brief)


@router.get(
    "",
    response_model=BriefListResponse,
    summary="List project briefs",
)
def list_briefs(
    skip: int = Query(default=0, ge=0, description="Number of records to skip."),
    limit: int = Query(default=20, ge=1, le=100, description="Max records to return."),
    db: Session = Depends(get_db),
    service: BriefService = Depends(get_brief_service),
) -> BriefListResponse:
    """Retrieve a paginated list of submitted project briefs."""
    items, total = service.list_briefs(db, skip=skip, limit=limit)
    return BriefListResponse(
        items=[BriefResponse.model_validate(item) for item in items],
        total=total,
    )


@router.get(
    "/{brief_id}",
    response_model=BriefResponse,
    summary="Get a project brief by ID",
    responses={404: {"model": ErrorResponse, "description": "Brief Not Found"}},
)
def get_brief(
    brief_id: int,
    db: Session = Depends(get_db),
    service: BriefService = Depends(get_brief_service),
) -> BriefResponse:
    """Fetch a single project brief and its associated AI reviews."""
    brief = service.get_brief(db, brief_id)
    return BriefResponse.model_validate(brief)


@router.post(
    "/{brief_id}/review",
    response_model=BriefReviewResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate an AI review for a project brief",
    responses={
        404: {"model": ErrorResponse, "description": "Brief Not Found"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def review_brief(
    brief_id: int,
    db: Session = Depends(get_db),
    service: BriefService = Depends(get_brief_service),
) -> BriefReviewResponse:
    """Evaluate a project brief with the configured LLM and store structured JSON feedback."""
    review = await service.review_brief(db, brief_id)
    return BriefReviewResponse.model_validate(review)
