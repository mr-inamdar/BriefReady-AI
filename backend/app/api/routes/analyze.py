"""AI analysis endpoints for unstructured client project requests."""

from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, BadRequestException
from app.database.session import get_db
from app.schemas.analysis import (
    AmbiguityDetectionResponse,
    AnalysisRequest,
    ConflictDetectionResponse,
    MissingInformationResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
    RiskAnalysisResponse,
)
from app.schemas.common import ErrorResponse
from app.schemas.requirement import (
    RequirementExtractionRequest,
    RequirementExtractionResponse,
)
from app.schemas.workspace import (
    AnalysisSaveRequest,
    UnifiedAnalysisRequest,
    UnifiedAnalysisResponse,
)
from app.services.ambiguity_detector import AmbiguityDetector
from app.services.analysis_pipeline import AnalysisPipeline
from app.services.conflict_detector import ConflictDetector
from app.services.missing_information import MissingInformationAnalyzer
from app.services.project_crud import ProjectCRUDService
from app.services.question_generator import QuestionGenerator
from app.services.requirement_extractor import RequirementExtractor
from app.services.risk_analyzer import RiskAnalyzer

ALLOWED_UPLOAD_EXTENSIONS = {".txt", ".md"}
MAX_UPLOAD_BYTES = 1_048_576  # 1 MB

router = APIRouter(prefix="/analyze", tags=["Analysis"])


def get_requirement_extractor() -> RequirementExtractor:
    """Dependency provider for RequirementExtractor."""
    return RequirementExtractor()


def get_ambiguity_detector() -> AmbiguityDetector:
    """Dependency provider for AmbiguityDetector."""
    return AmbiguityDetector()


def get_missing_info_analyzer() -> MissingInformationAnalyzer:
    """Dependency provider for MissingInformationAnalyzer."""
    return MissingInformationAnalyzer()


def get_risk_analyzer() -> RiskAnalyzer:
    """Dependency provider for RiskAnalyzer."""
    return RiskAnalyzer()


def get_conflict_detector() -> ConflictDetector:
    """Dependency provider for ConflictDetector."""
    return ConflictDetector()


def get_question_generator() -> QuestionGenerator:
    """Dependency provider for QuestionGenerator."""
    return QuestionGenerator()


def get_analysis_pipeline() -> AnalysisPipeline:
    """Dependency provider for AnalysisPipeline."""
    return AnalysisPipeline()


@router.post(
    "",
    response_model=UnifiedAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Run unified 7-stage AI analysis pipeline",
    description=(
        "Executes Requirement Extraction -> Ambiguity Detection -> Missing Information -> "
        "Conflict Detection -> Risk Analysis -> Clarification Questions -> Structured Brief Generation. "
        "If project_id is provided, persists the analysis and generated brief."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        404: {"model": ErrorResponse, "description": "Project Not Found"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def run_unified_analysis(
    payload: UnifiedAnalysisRequest,
    db: Session = Depends(get_db),
    pipeline: AnalysisPipeline = Depends(get_analysis_pipeline),
) -> UnifiedAnalysisResponse:
    """Execute the full BriefReady AI analysis pipeline."""
    crud = ProjectCRUDService()
    if payload.project_id is not None:
        crud.get_project(db, payload.project_id)

    result = await pipeline.run(payload)

    if payload.project_id is not None:
        saved_analysis = crud.save_analysis(
            db,
            payload.project_id,
            AnalysisSaveRequest(
                model_used=result.model_used,
                extracted_requirements=result.requirements,
                ambiguities=result.ambiguities,
                missing_information=result.missing_information,
                conflicts=result.conflicts,
                risks=result.risks,
                clarification_questions=result.clarification_questions,
            ),
        )
        saved_brief = crud.save_brief(db, payload.project_id, result.generated_brief)
        result = result.model_copy(
            update={
                "saved_analysis_id": saved_analysis.id,
                "saved_brief_id": saved_brief.id,
            }
        )
    return result


@router.post(
    "/upload",
    response_model=UnifiedAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload a safe text/markdown brief and run unified analysis",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid or Unsafe File"},
        413: {"model": ErrorResponse, "description": "File Too Large"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def upload_and_analyze(
    file: UploadFile = File(...),
    project_name: Optional[str] = Form(default=None),
    pipeline: AnalysisPipeline = Depends(get_analysis_pipeline),
) -> UnifiedAnalysisResponse:
    """Validate an uploaded .txt/.md document safely and run the unified pipeline."""
    filename = Path(file.filename or "").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise BadRequestException(
            f"Unsupported file type '{ext or 'unknown'}'. Allowed extensions: .txt, .md."
        )

    raw_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise AppException(
            message=f"Uploaded file exceeds the {MAX_UPLOAD_BYTES // 1024} KB limit.",
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            error_code="FILE_TOO_LARGE",
        )

    try:
        text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise BadRequestException("Uploaded file must be valid UTF-8 plain text.") from exc

    if len(text.strip()) < 20:
        raise BadRequestException(
            "Uploaded document must contain at least 20 non-whitespace characters."
        )

    return await pipeline.run(
        UnifiedAnalysisRequest(project_name=project_name, source_text=text)
    )


@router.post(
    "/requirements",
    response_model=RequirementExtractionResponse,
    status_code=status.HTTP_200_OK,
    summary="Extract structured requirements from an unstructured project request",
    description=(
        "Analyzes an unstructured client project request and extracts grounded "
        "functional/non-functional requirements, objectives, deliverables, stakeholders, "
        "budget, timeline, technology preferences, and dependencies."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def analyze_requirements(
    payload: RequirementExtractionRequest,
    extractor: RequirementExtractor = Depends(get_requirement_extractor),
) -> RequirementExtractionResponse:
    """Run AI requirement extraction on an unstructured client request."""
    return await extractor.extract(
        source_text=payload.source_text,
        project_name=payload.project_name,
    )


@router.post(
    "/ambiguities",
    response_model=AmbiguityDetectionResponse,
    status_code=status.HTTP_200_OK,
    summary="Detect vague or ambiguous phrases in a project request",
    description=(
        "Identifies subjective or unmeasurable phrases (e.g., 'user-friendly', 'fast', "
        "'secure', 'scalable') and returns grounded clarification suggestions."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def analyze_ambiguities(
    payload: AnalysisRequest,
    detector: AmbiguityDetector = Depends(get_ambiguity_detector),
) -> AmbiguityDetectionResponse:
    """Run ambiguity detection on an unstructured client request."""
    return await detector.detect(
        source_text=payload.source_text,
        project_name=payload.project_name,
    )


@router.post(
    "/missing-information",
    response_model=MissingInformationResponse,
    status_code=status.HTTP_200_OK,
    summary="Identify context-relevant missing project information",
    description=(
        "Evaluates whether the project request provides sufficient details across "
        "10 core areas based on project context, without assuming every field is mandatory."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def analyze_missing_information(
    payload: AnalysisRequest,
    analyzer: MissingInformationAnalyzer = Depends(get_missing_info_analyzer),
) -> MissingInformationResponse:
    """Run context-aware missing information analysis on a client request."""
    return await analyzer.analyze(
        source_text=payload.source_text,
        project_name=payload.project_name,
    )


@router.post(
    "/risks",
    response_model=RiskAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze project risks and recommended mitigations",
    description=(
        "Identifies confirmed and potential risks across scope creep, unclear deliverables, "
        "timeline/budget uncertainty, technical dependencies, communication gaps, and security."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def analyze_risks(
    payload: AnalysisRequest,
    analyzer: RiskAnalyzer = Depends(get_risk_analyzer),
) -> RiskAnalysisResponse:
    """Run project risk analysis on an unstructured client request."""
    return await analyzer.analyze(
        source_text=payload.source_text,
        project_name=payload.project_name,
    )


@router.post(
    "/conflicts",
    response_model=ConflictDetectionResponse,
    status_code=status.HTTP_200_OK,
    summary="Detect contradictory requirements and constraints",
    description=(
        "Identifies established contradictions and possible tensions across requirements, "
        "expectations, deadlines, priorities, and constraints."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Source Text"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def analyze_conflicts(
    payload: AnalysisRequest,
    detector: ConflictDetector = Depends(get_conflict_detector),
) -> ConflictDetectionResponse:
    """Run conflict detection on an unstructured client request."""
    return await detector.detect(
        source_text=payload.source_text,
        project_name=payload.project_name,
    )


@router.post(
    "/questions",
    response_model=QuestionGenerationResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate prioritised client clarification questions",
    description=(
        "Synthesizes extracted requirements, ambiguities, missing information, conflicts, "
        "and risks into a deduplicated, prioritised list of client clarification questions."
    ),
    responses={
        400: {"model": ErrorResponse, "description": "Invalid Request or Missing Findings"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def generate_questions(
    payload: QuestionGenerationRequest,
    generator: QuestionGenerator = Depends(get_question_generator),
) -> QuestionGenerationResponse:
    """Generate prioritised clarification questions from brief analysis findings."""
    return await generator.generate(payload)
