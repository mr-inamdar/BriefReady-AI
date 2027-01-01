"""Pydantic schemas for ambiguity detection and missing information analysis."""

from enum import Enum
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.requirement import RequirementExtractionResult


class AnalysisRequest(BaseModel):
    """Shared request payload for analyzing an unstructured project request."""

    project_name: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Optional project name for context.",
        examples=["EnCode 2027 Portal"],
    )
    source_text: str = Field(
        ...,
        min_length=20,
        max_length=50000,
        description="Unstructured client project request text.",
        examples=[
            "We want a modern, user-friendly, fast, and secure web app that is easy to use "
            "and scalable for our student hackathon."
        ],
    )


class AmbiguityItem(BaseModel):
    """Single detected ambiguity grounded in the client's source text."""

    original_phrase: str = Field(
        ...,
        min_length=1,
        description="The vague or subjective phrase found in the source text.",
        examples=["fast"],
    )
    supporting_sentence: str = Field(
        ...,
        min_length=1,
        description="Verbatim sentence from the source text containing the phrase.",
        examples=["The portal must be fast and user-friendly."],
    )
    reason: str = Field(
        ...,
        min_length=5,
        description="Explanation of why the phrase is ambiguous or unmeasurable.",
        examples=["'Fast' lacks concrete latency, throughput, or page-load targets."],
    )
    required_information: str = Field(
        ...,
        min_length=5,
        description="Specific measurable information needed to resolve the ambiguity.",
        examples=["Target p95 API response time or maximum page load time in seconds."],
    )
    suggested_clarification: str = Field(
        ...,
        min_length=5,
        description="Actionable clarification question to ask the client.",
        examples=["What is the maximum acceptable page load time (e.g., <2s on 4G)?"],
    )


class AmbiguityDetectionResult(BaseModel):
    """Structured JSON output from the ambiguity detector LLM call."""

    ambiguities: List[AmbiguityItem] = Field(default_factory=list)


class AmbiguityDetectionResponse(BaseModel):
    """API response for ambiguity detection."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_ambiguities: int = Field(..., ge=0)
    ambiguities: List[AmbiguityItem] = Field(default_factory=list)


class MissingInfoCategory(str, Enum):
    """Ten core project brief areas evaluated for sufficiency."""

    USER_ROLES = "user_roles"
    CORE_FUNCTIONALITY = "core_functionality"
    DELIVERABLES = "deliverables"
    TIMELINE = "timeline"
    BUDGET = "budget"
    PLATFORM = "platform"
    INTEGRATIONS = "integrations"
    SECURITY = "security"
    PERFORMANCE_EXPECTATIONS = "performance_expectations"
    ACCEPTANCE_CRITERIA = "acceptance_criteria"


RelevanceLevel = Literal["critical", "recommended", "optional"]
InfoGapStatus = Literal["missing", "partial"]


class MissingInformationItem(BaseModel):
    """Context-aware missing or incomplete project information item."""

    category: MissingInfoCategory
    relevance: RelevanceLevel = Field(
        ...,
        description="How important this category is given the specific project context.",
    )
    status: InfoGapStatus = Field(
        ...,
        description="Whether the category is completely missing or only partially specified.",
    )
    reason: str = Field(
        ...,
        min_length=5,
        description="Why this information matters for this specific project.",
    )
    suggested_question: str = Field(
        ...,
        min_length=5,
        description="Targeted question to gather the missing detail from the client.",
    )


class MissingInformationResult(BaseModel):
    """Structured JSON output from the missing information analyzer."""

    project_context_summary: str = Field(
        ...,
        min_length=5,
        description="Brief summary of the project type used to judge category relevance.",
    )
    covered_categories: List[MissingInfoCategory] = Field(
        default_factory=list,
        description="Categories sufficiently addressed in the project request.",
    )
    not_applicable_categories: List[MissingInfoCategory] = Field(
        default_factory=list,
        description="Categories deemed not relevant for this project's context.",
    )
    missing_items: List[MissingInformationItem] = Field(
        default_factory=list,
        description="Relevant categories that are missing or only partially specified.",
    )


class MissingInformationResponse(BaseModel):
    """API response for missing information analysis."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_missing: int = Field(..., ge=0)
    analysis: MissingInformationResult


class RiskCategory(str, Enum):
    """Seven project risk categories."""

    SCOPE_CREEP = "scope_creep"
    UNCLEAR_DELIVERABLES = "unclear_deliverables"
    TIMELINE_UNCERTAINTY = "timeline_uncertainty"
    BUDGET_UNCERTAINTY = "budget_uncertainty"
    TECHNICAL_DEPENDENCIES = "technical_dependencies"
    COMMUNICATION_GAPS = "communication_gaps"
    SECURITY_CONCERNS = "security_concerns"


SeverityLevel = Literal["low", "medium", "high", "critical"]
RiskCertainty = Literal["confirmed", "potential"]


class RiskItem(BaseModel):
    """Single identified project risk grounded in source text."""

    title: str = Field(..., min_length=3, max_length=200)
    category: RiskCategory
    description: str = Field(..., min_length=10)
    supporting_evidence: str = Field(
        ...,
        min_length=1,
        description="Verbatim quote from the client request supporting this risk.",
    )
    severity: SeverityLevel
    certainty: RiskCertainty = Field(
        ...,
        description="'confirmed' only when explicitly evidenced; otherwise 'potential'.",
    )
    potential_impact: str = Field(..., min_length=5)
    recommended_mitigation: str = Field(..., min_length=5)


class RiskAnalysisResult(BaseModel):
    """Structured JSON output from the risk analyzer."""

    risks: List[RiskItem] = Field(default_factory=list)


class RiskAnalysisResponse(BaseModel):
    """API response for risk analysis."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_risks: int = Field(..., ge=0)
    confirmed_risks: int = Field(..., ge=0)
    potential_risks: int = Field(..., ge=0)
    risks: List[RiskItem] = Field(default_factory=list)


class ConflictType(str, Enum):
    """Five conflict categories."""

    CONTRADICTORY_REQUIREMENTS = "contradictory_requirements"
    INCOMPATIBLE_EXPECTATIONS = "incompatible_expectations"
    CONFLICTING_DEADLINES = "conflicting_deadlines"
    UNCLEAR_PRIORITIES = "unclear_priorities"
    CONTRADICTORY_CONSTRAINTS = "contradictory_constraints"


ConflictCertainty = Literal["established", "possible"]


class ConflictItem(BaseModel):
    """Single detected conflict or tension between two statements in the source text."""

    conflict_type: ConflictType
    statement_a: str = Field(
        ...,
        min_length=1,
        description="First verbatim conflicting statement from the source text.",
    )
    statement_b: str = Field(
        ...,
        min_length=1,
        description="Second verbatim conflicting statement from the source text.",
    )
    explanation: str = Field(
        ...,
        min_length=10,
        description="Clear explanation of the inconsistency or tension.",
    )
    certainty: ConflictCertainty = Field(
        ...,
        description="'established' for direct contradictions; 'possible' for potential tensions.",
    )
    severity: SeverityLevel
    resolution_suggestion: str = Field(..., min_length=5)


class ConflictDetectionResult(BaseModel):
    """Structured JSON output from the conflict detector."""

    conflicts: List[ConflictItem] = Field(default_factory=list)


class ConflictDetectionResponse(BaseModel):
    """API response for conflict detection."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_conflicts: int = Field(..., ge=0)
    established_conflicts: int = Field(..., ge=0)
    possible_conflicts: int = Field(..., ge=0)
    conflicts: List[ConflictItem] = Field(default_factory=list)


QuestionPriority = Literal["Critical", "High", "Medium", "Low"]


class ClarificationQuestion(BaseModel):
    """Single prioritised clarification question for the client."""

    question_id: str = Field(
        ...,
        min_length=2,
        max_length=32,
        description="Unique question identifier (e.g., Q-001).",
        examples=["Q-001"],
    )
    question_text: str = Field(
        ...,
        min_length=10,
        description="Simple, professional, and specific question for the client.",
        examples=["What is the maximum acceptable page load time on 4G mobile connections?"],
    )
    related_requirement: str = Field(
        ...,
        min_length=2,
        max_length=120,
        description="Related requirement ID, category, or topic.",
        examples=["NFR-001"],
    )
    reason_for_asking: str = Field(
        ...,
        min_length=5,
        description="Why this clarification is needed to unblock scoping or delivery.",
        examples=["'Fast' is ambiguous and needs a measurable latency target."],
    )
    priority: QuestionPriority = Field(
        ...,
        description="Prioritisation level: Critical, High, Medium, or Low.",
        examples=["High"],
    )
    suggested_answer_type: Optional[str] = Field(
        default=None,
        max_length=64,
        description="Expected answer format where appropriate (e.g., numeric_range, date, yes_no, multiple_choice).",
        examples=["numeric_range"],
    )


class QuestionGenerationRequest(BaseModel):
    """Combined analysis inputs used to generate prioritised client questions."""

    project_name: Optional[str] = Field(default=None, max_length=200)
    source_text: str = Field(
        ...,
        min_length=20,
        max_length=50000,
        description="Original unstructured client request (used to avoid asking already-answered questions).",
    )
    extracted_requirements: Optional[RequirementExtractionResult] = None
    ambiguities: List[AmbiguityItem] = Field(default_factory=list)
    missing_information: Optional[MissingInformationResult] = None
    conflicts: List[ConflictItem] = Field(default_factory=list)
    risks: List[RiskItem] = Field(default_factory=list)


class QuestionGenerationResult(BaseModel):
    """Structured JSON output from the question generator LLM call."""

    questions: List[ClarificationQuestion] = Field(default_factory=list)


class QuestionGenerationResponse(BaseModel):
    """API response containing prioritised client clarification questions."""

    project_name: Optional[str] = None
    model_used: str = Field(..., examples=["gpt-4o-mini"])
    total_questions: int = Field(..., ge=0)
    questions: List[ClarificationQuestion] = Field(default_factory=list)
