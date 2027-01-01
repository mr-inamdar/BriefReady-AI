"""ORM models for project briefs and AI reviews."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ProjectBrief(Base):
    """Represents a submitted project brief for EnCode 2027 review."""

    __tablename__ = "brief_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    team_name: Mapped[str] = mapped_column(String(120), nullable=False)
    track: Mapped[str] = mapped_column(String(100), nullable=False, default="General")
    problem_statement: Mapped[str] = mapped_column(Text, nullable=False)
    proposed_solution: Mapped[str] = mapped_column(Text, nullable=False)
    target_audience: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    tech_stack: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="draft")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    reviews: Mapped[List["BriefReview"]] = relationship(
        "BriefReview",
        back_populates="brief",
        cascade="all, delete-orphan",
        order_by="BriefReview.created_at.desc()",
    )


class BriefReview(Base):
    """Stores structured AI review output for a project brief."""

    __tablename__ = "brief_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    brief_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("brief_submissions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    readiness_level: Mapped[str] = mapped_column(String(50), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    strengths: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    gaps: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    recommendations: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    section_scores: Mapped[Dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict
    )
    model_used: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )

    brief: Mapped["ProjectBrief"] = relationship("ProjectBrief", back_populates="reviews")
