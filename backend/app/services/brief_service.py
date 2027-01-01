"""Service layer for managing project briefs and generating AI reviews."""

from typing import Tuple, List

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundException
from app.models.brief import BriefReview, ProjectBrief
from app.schemas.brief import BriefCreate
from app.services.llm_service import LLMService


class BriefService:
    """Encapsulates project brief persistence and review workflows."""

    def __init__(self, llm_service: LLMService | None = None) -> None:
        self.llm_service = llm_service or LLMService()

    def create_brief(self, db: Session, payload: BriefCreate) -> ProjectBrief:
        """Persist a new project brief."""
        brief = ProjectBrief(**payload.model_dump())
        db.add(brief)
        db.commit()
        db.refresh(brief)
        return brief

    def list_briefs(
        self, db: Session, skip: int = 0, limit: int = 20
    ) -> Tuple[List[ProjectBrief], int]:
        """Return paginated project briefs and total count."""
        total = db.scalar(select(func.count()).select_from(ProjectBrief)) or 0
        stmt = (
            select(ProjectBrief)
            .options(selectinload(ProjectBrief.reviews))
            .order_by(ProjectBrief.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        items = list(db.scalars(stmt).all())
        return items, total

    def get_brief(self, db: Session, brief_id: int) -> ProjectBrief:
        """Fetch a single project brief by ID or raise NotFoundException."""
        stmt = (
            select(ProjectBrief)
            .options(selectinload(ProjectBrief.reviews))
            .where(ProjectBrief.id == brief_id)
        )
        brief = db.scalar(stmt)
        if brief is None:
            raise NotFoundException("ProjectBrief", brief_id)
        return brief

    async def review_brief(self, db: Session, brief_id: int) -> BriefReview:
        """Run structured AI evaluation on a brief and persist the review."""
        brief = self.get_brief(db, brief_id)
        result = await self.llm_service.evaluate_brief(brief)

        review = BriefReview(
            brief_id=brief.id,
            overall_score=result.overall_score,
            readiness_level=result.readiness_level,
            summary=result.summary,
            strengths=result.strengths,
            gaps=result.gaps,
            recommendations=result.recommendations,
            section_scores=result.section_scores.model_dump(),
            model_used=self.llm_service.settings.LLM_MODEL,
        )
        brief.status = "reviewed"
        db.add(review)
        db.commit()
        db.refresh(review)
        return review
