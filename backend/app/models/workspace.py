"""SQLAlchemy ORM models for users, projects, analyses, and generated project briefs."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    """Platform user owning projects and edits."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False, default="member")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )

    projects: Mapped[List["Project"]] = relationship("Project", back_populates="owner")


class Project(Base):
    """Client project workspace preserving original client input alongside edits."""

    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    original_input: Mapped[str] = mapped_column(Text, nullable=False)
    client_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="active")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    owner: Mapped[Optional["User"]] = relationship("User", back_populates="projects")
    analyses: Mapped[List["Analysis"]] = relationship(
        "Analysis",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="Analysis.created_at.desc()",
    )
    briefs: Mapped[List["GeneratedBrief"]] = relationship(
        "GeneratedBrief",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="GeneratedBrief.created_at.desc()",
    )


class Analysis(Base):
    """Persisted AI analysis run for a project."""

    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    model_used: Mapped[str] = mapped_column(String(100), nullable=False, default="unknown")
    missing_information: Mapped[Dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict
    )
    conflicts: Mapped[List[Dict[str, Any]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )

    project: Mapped["Project"] = relationship("Project", back_populates="analyses")
    requirements: Mapped[List["Requirement"]] = relationship(
        "Requirement", back_populates="analysis", cascade="all, delete-orphan"
    )
    ambiguities: Mapped[List["Ambiguity"]] = relationship(
        "Ambiguity", back_populates="analysis", cascade="all, delete-orphan"
    )
    risks: Mapped[List["Risk"]] = relationship(
        "Risk", back_populates="analysis", cascade="all, delete-orphan"
    )
    clarification_questions: Mapped[List["ClarificationQuestionRecord"]] = relationship(
        "ClarificationQuestionRecord",
        back_populates="analysis",
        cascade="all, delete-orphan",
    )


class Requirement(Base):
    """Extracted requirement persisted under an analysis."""

    __tablename__ = "requirements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    requirement_code: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    supporting_text: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)

    analysis: Mapped["Analysis"] = relationship("Analysis", back_populates="requirements")


class Ambiguity(Base):
    """Detected ambiguity persisted under an analysis."""

    __tablename__ = "ambiguities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    original_phrase: Mapped[str] = mapped_column(String(255), nullable=False)
    supporting_sentence: Mapped[str] = mapped_column(Text, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    required_information: Mapped[str] = mapped_column(Text, nullable=False)
    suggested_clarification: Mapped[str] = mapped_column(Text, nullable=False)

    analysis: Mapped["Analysis"] = relationship("Analysis", back_populates="ambiguities")


class Risk(Base):
    """Identified project risk persisted under an analysis."""

    __tablename__ = "risks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    supporting_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(32), nullable=False)
    certainty: Mapped[str] = mapped_column(String(32), nullable=False)
    potential_impact: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_mitigation: Mapped[str] = mapped_column(Text, nullable=False)

    analysis: Mapped["Analysis"] = relationship("Analysis", back_populates="risks")


class ClarificationQuestionRecord(Base):
    """Clarification question persisted under an analysis."""

    __tablename__ = "clarification_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_code: Mapped[str] = mapped_column(String(32), nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    related_requirement: Mapped[str] = mapped_column(String(120), nullable=False)
    reason_for_asking: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(String(32), nullable=False)
    suggested_answer_type: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    client_answer: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_resolved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    analysis: Mapped["Analysis"] = relationship(
        "Analysis", back_populates="clarification_questions"
    )


class GeneratedBrief(Base):
    """Complete 14-section generated project brief with user-edit tracking."""

    __tablename__ = "project_briefs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    project_title: Mapped[str] = mapped_column(String(200), nullable=False)
    project_overview: Mapped[str] = mapped_column(Text, nullable=False)
    business_objectives: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    functional_requirements: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    non_functional_requirements: Mapped[List[str]] = mapped_column(
        JSON, nullable=False, default=list
    )
    deliverables: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    included_scope: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    excluded_scope: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    assumptions: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    dependencies: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    timeline: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    risks: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    pending_decisions: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    acceptance_criteria: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    is_user_edited: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    project: Mapped["Project"] = relationship("Project", back_populates="briefs")
