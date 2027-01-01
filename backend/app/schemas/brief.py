"""Pydantic schemas for project briefs and structured AI review outputs."""

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class BriefCreate(BaseModel):
    """Request payload for creating a new project brief."""

    title: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Title of the EnCode 2027 project.",
        examples=["AI Study Companion for Rural Schools"],
    )
    team_name: str = Field(
        ...,
        min_length=2,
        max_length=120,
        description="Name of the submitting team.",
        examples=["Team Horizon"],
    )
    track: str = Field(
        default="General",
        min_length=2,
        max_length=100,
        description="Competition track or category.",
        examples=["EdTech & Accessibility"],
    )
    problem_statement: str = Field(
        ...,
        min_length=20,
        max_length=5000,
        description="Clear description of the problem being solved.",
        examples=[
            "Students in low-connectivity rural areas lack personalized STEM tutoring and timely feedback on assignments."
        ],
    )
    proposed_solution: str = Field(
        ...,
        min_length=20,
        max_length=5000,
        description="Proposed technical and product solution.",
        examples=[
            "An offline-first mobile web app that syncs lightweight AI-generated practice modules and rubric feedback whenever connectivity is available."
        ],
    )
    target_audience: Optional[str] = Field(
        default=None,
        max_length=255,
        description="Intended end-users or beneficiaries.",
        examples=["High school students and teachers in rural districts"],
    )
    tech_stack: Optional[str] = Field(
        default=None,
        max_length=500,
        description="Planned technologies, frameworks, and AI models.",
        examples=["React, FastAPI, SQLite, OpenAI API"],
    )


class SectionScores(BaseModel):
    """Structured rubric breakdown for a project brief."""

    clarity: int = Field(..., ge=0, le=100, description="Clarity of problem and solution.")
    feasibility: int = Field(..., ge=0, le=100, description="Technical and timeline feasibility.")
    innovation: int = Field(..., ge=0, le=100, description="Originality and creative value.")
    impact: int = Field(..., ge=0, le=100, description="Potential real-world impact.")


class BriefReviewOutput(BaseModel):
    """Strict structured JSON schema expected from the LLM review service."""

    overall_score: int = Field(..., ge=0, le=100, description="Overall readiness score (0-100).")
    readiness_level: Literal["needs_work", "developing", "ready", "exceptional"] = Field(
        ...,
        description="Categorical readiness classification.",
    )
    summary: str = Field(
        ...,
        min_length=10,
        description="Concise executive summary of the brief evaluation.",
    )
    strengths: List[str] = Field(
        default_factory=list,
        description="Key strengths identified in the project brief.",
    )
    gaps: List[str] = Field(
        default_factory=list,
        description="Missing details, risks, or unclear areas.",
    )
    recommendations: List[str] = Field(
        default_factory=list,
        description="Actionable improvements to strengthen the brief.",
    )
    section_scores: SectionScores


class BriefReviewResponse(BriefReviewOutput):
    """Persisted AI review returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    brief_id: int
    model_used: str
    created_at: datetime


class BriefResponse(BaseModel):
    """Response schema for a project brief."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    team_name: str
    track: str
    problem_statement: str
    proposed_solution: str
    target_audience: Optional[str] = None
    tech_stack: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    reviews: List[BriefReviewResponse] = Field(default_factory=list)


class BriefListResponse(BaseModel):
    """Paginated/list response for project briefs."""

    items: List[BriefResponse]
    total: int
