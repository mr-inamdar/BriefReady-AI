"""Pydantic schemas for project workspace, saved analyses, and 14-section generated briefs."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.analysis import (
    AmbiguityItem,
    ClarificationQuestion,
    ConflictItem,
    MissingInformationResult,
    RiskItem,
)
from app.schemas.requirement import RequirementExtractionResult


class UserCreateRequest(BaseModel):
    """Request to register a user."""

    email: str = Field(..., min_length=5, max_length=255)
    full_name: str = Field(..., min_length=2, max_length=120)
    role: str = Field(default="member", max_length=50)


class UserResponse(BaseModel):
    """User record response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: str
    created_at: datetime


class GeneratedBriefDocument(BaseModel):
    """Complete 14-section structured project brief."""

    project_title: str = Field(..., min_length=3, max_length=200)
    project_overview: str = Field(..., min_length=10)
    business_objectives: List[str] = Field(default_factory=list)
    functional_requirements: List[str] = Field(default_factory=list)
    non_functional_requirements: List[str] = Field(default_factory=list)
    deliverables: List[str] = Field(default_factory=list)
    included_scope: List[str] = Field(default_factory=list)
    excluded_scope: List[str] = Field(default_factory=list)
    assumptions: List[str] = Field(default_factory=list)
    dependencies: List[str] = Field(default_factory=list)
    timeline: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    pending_decisions: List[str] = Field(default_factory=list)
    acceptance_criteria: List[str] = Field(default_factory=list)


class BriefGenerateRequest(BaseModel):
    """Input to generate a 14-section project brief from original input and analysis."""

    project_title: Optional[str] = Field(default=None, max_length=200)
    source_text: str = Field(..., min_length=20, max_length=50000)
    extracted_requirements: Optional[RequirementExtractionResult] = None
    ambiguities: List[AmbiguityItem] = Field(default_factory=list)
    missing_information: Optional[MissingInformationResult] = None
    conflicts: List[ConflictItem] = Field(default_factory=list)
    risks: List[RiskItem] = Field(default_factory=list)
    clarification_questions: List[ClarificationQuestion] = Field(default_factory=list)
    user_edits_notes: Optional[str] = Field(
        default=None,
        description="Optional user notes/answers to incorporate without altering original_input.",
    )


class GeneratedBriefUpdateRequest(BaseModel):
    """Partial update for user edits to a saved 14-section project brief."""

    project_title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    project_overview: Optional[str] = Field(default=None, min_length=10)
    business_objectives: Optional[List[str]] = None
    functional_requirements: Optional[List[str]] = None
    non_functional_requirements: Optional[List[str]] = None
    deliverables: Optional[List[str]] = None
    included_scope: Optional[List[str]] = None
    excluded_scope: Optional[List[str]] = None
    assumptions: Optional[List[str]] = None
    dependencies: Optional[List[str]] = None
    timeline: Optional[List[str]] = None
    risks: Optional[List[str]] = None
    pending_decisions: Optional[List[str]] = None
    acceptance_criteria: Optional[List[str]] = None
    expected_version: Optional[int] = Field(
        default=None,
        ge=1,
        description="Optional optimistic-locking version to prevent accidental overwrites.",
    )


class GeneratedBriefResponse(GeneratedBriefDocument):
    """Persisted 14-section project brief."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    is_user_edited: bool
    version: int
    created_at: datetime
    updated_at: datetime


class AnalysisSaveRequest(BaseModel):
    """Request to persist an analysis run and its child items for a project."""

    model_used: str = Field(default="gpt-4o-mini", max_length=100)
    extracted_requirements: Optional[RequirementExtractionResult] = None
    ambiguities: List[AmbiguityItem] = Field(default_factory=list)
    missing_information: Optional[MissingInformationResult] = None
    conflicts: List[ConflictItem] = Field(default_factory=list)
    risks: List[RiskItem] = Field(default_factory=list)
    clarification_questions: List[ClarificationQuestion] = Field(default_factory=list)


class RequirementRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    requirement_code: str
    description: str
    category: str
    supporting_text: str
    status: str


class AmbiguityRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    original_phrase: str
    supporting_sentence: str
    reason: str
    required_information: str
    suggested_clarification: str


class RiskRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    description: str
    supporting_evidence: str
    severity: str
    certainty: str
    potential_impact: str
    recommended_mitigation: str


class QuestionRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_code: str
    question_text: str
    related_requirement: str
    reason_for_asking: str
    priority: str
    suggested_answer_type: Optional[str] = None
    client_answer: Optional[str] = None
    is_resolved: bool


class AnalysisRecordResponse(BaseModel):
    """Persisted analysis run with child records."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    model_used: str
    missing_information: Dict[str, Any]
    conflicts: List[Dict[str, Any]]
    created_at: datetime
    requirements: List[RequirementRecordResponse] = Field(default_factory=list)
    ambiguities: List[AmbiguityRecordResponse] = Field(default_factory=list)
    risks: List[RiskRecordResponse] = Field(default_factory=list)
    clarification_questions: List[QuestionRecordResponse] = Field(default_factory=list)


class ProjectCreateRequest(BaseModel):
    """Request to create a project workspace."""

    title: str = Field(..., min_length=3, max_length=200)
    original_input: str = Field(..., min_length=20, max_length=50000)
    client_name: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=10000)
    user_id: Optional[int] = None


class ProjectUpdateRequest(BaseModel):
    """Update editable project metadata while preserving original_input."""

    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    client_name: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=10000)
    status: Optional[str] = Field(default=None, max_length=50)


class ProjectResponse(BaseModel):
    """Full project workspace response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: Optional[int] = None
    title: str
    original_input: str
    client_name: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    analyses: List[AnalysisRecordResponse] = Field(default_factory=list)
    briefs: List[GeneratedBriefResponse] = Field(default_factory=list)


class ProjectListResponse(BaseModel):
    """Paginated list of saved projects."""

    items: List[ProjectResponse]
    total: int


class UnifiedAnalysisRequest(BaseModel):
    """Request payload for the end-to-end BriefReady analysis pipeline."""

    project_name: Optional[str] = Field(default=None, max_length=200)
    source_text: str = Field(..., min_length=20, max_length=50000)
    project_id: Optional[int] = Field(
        default=None,
        description="If provided, saves the analysis and generated brief to this project.",
    )
    user_edits_notes: Optional[str] = Field(default=None, max_length=10000)


class UnifiedAnalysisResponse(BaseModel):
    """Complete output of the 7-stage BriefReady AI analysis pipeline."""

    project_id: Optional[int] = None
    saved_analysis_id: Optional[int] = None
    saved_brief_id: Optional[int] = None
    project_name: Optional[str] = None
    model_used: str
    requirements: RequirementExtractionResult
    ambiguities: List[AmbiguityItem]
    missing_information: MissingInformationResult
    conflicts: List[ConflictItem]
    risks: List[RiskItem]
    clarification_questions: List[ClarificationQuestion]
    generated_brief: GeneratedBriefDocument
