"""Pydantic schemas for AI requirement extraction."""

from enum import Enum
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class RequirementCategory(str, Enum):
    """Supported requirement and project-scope categories."""

    FUNCTIONAL = "functional_requirements"
    NON_FUNCTIONAL = "non_functional_requirements"
    OBJECTIVES = "project_objectives"
    DELIVERABLES = "deliverables"
    STAKEHOLDERS = "stakeholders"
    BUDGET = "budget_constraints"
    TIMELINE = "timeline"
    TECHNOLOGY = "technology_preferences"
    DEPENDENCIES = "project_dependencies"


RequirementStatus = Literal["confirmed", "inferred", "unclear"]


class ExtractedRequirement(BaseModel):
    """Single requirement item extracted from an unstructured client request."""

    requirement_id: str = Field(
        ...,
        min_length=2,
        max_length=32,
        description="Unique identifier for the requirement (e.g., FR-001, NFR-001).",
        examples=["FR-001"],
    )
    description: str = Field(
        ...,
        min_length=5,
        description="Clear, concise description of the extracted requirement.",
        examples=["Users must be able to upload project briefs in PDF or text format."],
    )
    category: RequirementCategory = Field(
        ...,
        description="Category of the extracted requirement.",
    )
    supporting_text: str = Field(
        ...,
        min_length=1,
        description="Verbatim supporting excerpt from the original client request.",
        examples=["We need users to upload their project briefs as PDFs or plain text."],
    )
    status: RequirementStatus = Field(
        ...,
        description="Extraction confidence status: confirmed, inferred, or unclear.",
        examples=["confirmed"],
    )


class RequirementExtractionRequest(BaseModel):
    """Request payload containing an unstructured client project request."""

    project_name: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Optional project or client reference name.",
        examples=["EnCode 2027 Portal"],
    )
    source_text: str = Field(
        ...,
        min_length=20,
        max_length=50000,
        description="Unstructured client project request text to analyze.",
        examples=[
            "We need a web portal for EnCode 2027 where teams can submit project briefs "
            "and receive AI feedback. It must load in under 2 seconds and launch by March 2027. "
            "Budget is capped at $15,000. Preferred stack is React and Python."
        ],
    )


class RequirementExtractionResult(BaseModel):
    """Structured JSON output returned by the requirement extraction engine."""

    functional_requirements: List[ExtractedRequirement] = Field(default_factory=list)
    non_functional_requirements: List[ExtractedRequirement] = Field(default_factory=list)
    project_objectives: List[ExtractedRequirement] = Field(default_factory=list)
    deliverables: List[ExtractedRequirement] = Field(default_factory=list)
    stakeholders: List[ExtractedRequirement] = Field(default_factory=list)
    budget_constraints: List[ExtractedRequirement] = Field(default_factory=list)
    timeline: List[ExtractedRequirement] = Field(default_factory=list)
    technology_preferences: List[ExtractedRequirement] = Field(default_factory=list)
    project_dependencies: List[ExtractedRequirement] = Field(default_factory=list)
    missing_information: List[str] = Field(
        default_factory=list,
        description=(
            "Categories or critical details not present in the source text, "
            "explicitly flagged as missing rather than guessed."
        ),
        examples=[["budget_constraints: No budget figure or range was mentioned."]],
    )


class RequirementExtractionResponse(BaseModel):
    """API response wrapper for requirement extraction."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_extracted: int = Field(..., ge=0)
    extraction: RequirementExtractionResult
