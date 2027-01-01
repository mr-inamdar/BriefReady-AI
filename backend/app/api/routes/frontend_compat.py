"""Frontend-compatible REST endpoints and Shared API Contract adapter."""

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundException
from app.database.session import get_db
from app.models.workspace import (
    Ambiguity,
    Analysis,
    ClarificationQuestionRecord,
    GeneratedBrief,
    Project,
    Requirement,
    Risk,
)
from app.schemas.workspace import UnifiedAnalysisRequest
from app.services.analysis_pipeline import AnalysisPipeline
from app.services.brief_generator import BriefGenerator
from app.schemas.workspace import BriefGenerateRequest

router = APIRouter(tags=["Frontend Integration"])


# ---------------------------------------------------------------------------
# Shared API Contract Schema (Part C)
# ---------------------------------------------------------------------------


class SharedRequirementItem(BaseModel):
    id: str
    description: str
    category: str
    evidence: str
    status: str


class SharedAmbiguityItem(BaseModel):
    id: str
    phrase: str
    reason: str
    suggestion: str


class SharedContractResponse(BaseModel):
    """Exact Shared API Contract agreed between Frontend and Backend."""

    project_summary: str
    requirements: List[SharedRequirementItem] = Field(default_factory=list)
    ambiguities: List[SharedAmbiguityItem] = Field(default_factory=list)
    missing_information: List[Dict[str, Any]] = Field(default_factory=list)
    conflicts: List[Dict[str, Any]] = Field(default_factory=list)
    risks: List[Dict[str, Any]] = Field(default_factory=list)
    clarification_questions: List[Dict[str, Any]] = Field(default_factory=list)


def get_pipeline() -> AnalysisPipeline:
    return AnalysisPipeline()


def get_generator() -> BriefGenerator:
    return BriefGenerator()


@router.post(
    "/analyze/contract",
    response_model=SharedContractResponse,
    status_code=status.HTTP_200_OK,
    summary="Run unified analysis and return the Shared API Contract format",
)
async def analyze_shared_contract(
    payload: UnifiedAnalysisRequest,
    pipeline: AnalysisPipeline = Depends(get_pipeline),
) -> SharedContractResponse:
    """Execute the 7-stage pipeline and format output to the Shared API Contract."""
    res = await pipeline.run(payload)

    reqs: List[SharedRequirementItem] = []
    for cat_field in (
        "functional_requirements",
        "non_functional_requirements",
        "project_objectives",
        "deliverables",
        "stakeholders",
        "budget_constraints",
        "timeline",
        "technology_preferences",
        "project_dependencies",
    ):
        for item in getattr(res.requirements, cat_field):
            short_cat = (
                "functional"
                if cat_field == "functional_requirements"
                else "non_functional"
                if cat_field == "non_functional_requirements"
                else cat_field
            )
            reqs.append(
                SharedRequirementItem(
                    id=item.requirement_id,
                    description=item.description,
                    category=short_cat,
                    evidence=item.supporting_text,
                    status=item.status,
                )
            )

    ambs = [
        SharedAmbiguityItem(
            id=f"AMB-{idx:03d}",
            phrase=a.original_phrase,
            reason=a.reason,
            suggestion=a.suggested_clarification,
        )
        for idx, a in enumerate(res.ambiguities, start=1)
    ]

    return SharedContractResponse(
        project_summary=res.generated_brief.project_overview,
        requirements=reqs,
        ambiguities=ambs,
        missing_information=[m.model_dump(mode="json") for m in res.missing_information.missing_items],
        conflicts=[c.model_dump(mode="json") for c in res.conflicts],
        risks=[r.model_dump(mode="json") for r in res.risks],
        clarification_questions=[q.model_dump(mode="json") for q in res.clarification_questions],
    )


# ---------------------------------------------------------------------------
# Frontend `analysisApi.ts` & `briefEditorApi.ts` Compatible Endpoints
# ---------------------------------------------------------------------------


def _map_analysis_to_frontend(analysis: Analysis, project: Project) -> Dict[str, Any]:
    """Map SQLite Analysis + Project to frontend AnalysisResult shape."""
    findings: List[Dict[str, Any]] = []

    for req in analysis.requirements:
        findings.append(
            {
                "id": f"req-{req.id}",
                "category": "requirement",
                "title": f"{req.requirement_code}: {req.category.replace('_', ' ').title()}",
                "description": req.description,
                "priority": "high" if req.status == "confirmed" else "medium",
                "reviewed": req.status == "confirmed",
                "resolved": req.status == "confirmed",
                "evidence": {
                    "sourceSentence": req.supporting_text,
                    "highlightedPhrase": req.supporting_text[:80],
                    "aiExplanation": f"Extracted as {req.category} ({req.status}).",
                    "whyClarificationNeeded": "Verify requirement scope and acceptance criteria.",
                },
            }
        )

    for amb in analysis.ambiguities:
        findings.append(
            {
                "id": f"amb-{amb.id}",
                "category": "ambiguity",
                "title": f"Ambiguous phrase: '{amb.original_phrase}'",
                "description": amb.reason,
                "priority": "high",
                "reviewed": False,
                "resolved": False,
                "evidence": {
                    "sourceSentence": amb.supporting_sentence,
                    "highlightedPhrase": amb.original_phrase,
                    "aiExplanation": amb.reason,
                    "whyClarificationNeeded": amb.suggested_clarification,
                },
            }
        )

    for risk in analysis.risks:
        prio = "high" if risk.severity in ("high", "critical") else risk.severity
        findings.append(
            {
                "id": f"risk-{risk.id}",
                "category": "risk",
                "title": risk.title,
                "description": risk.description,
                "priority": prio if prio in ("high", "medium", "low") else "medium",
                "reviewed": False,
                "resolved": False,
                "evidence": {
                    "sourceSentence": risk.supporting_evidence,
                    "highlightedPhrase": risk.supporting_evidence[:80],
                    "aiExplanation": risk.potential_impact,
                    "whyClarificationNeeded": risk.recommended_mitigation,
                },
            }
        )

    for q in analysis.clarification_questions:
        prio = q.priority.lower()
        mapped_prio = "high" if prio in ("critical", "high") else prio
        findings.append(
            {
                "id": f"q-{q.id}",
                "category": "question",
                "title": f"{q.question_code}: {q.related_requirement}",
                "description": q.question_text,
                "priority": mapped_prio if mapped_prio in ("high", "medium", "low") else "medium",
                "reviewed": q.is_resolved,
                "resolved": q.is_resolved,
                "evidence": {
                    "sourceSentence": project.original_input[:160],
                    "highlightedPhrase": q.related_requirement,
                    "aiExplanation": q.reason_for_asking,
                    "whyClarificationNeeded": q.question_text,
                },
            }
        )

    missing_count = len(analysis.missing_information.get("missing_items", []))
    clarity_score = max(40, min(98, 92 - len(analysis.ambiguities) * 5 - missing_count * 4))

    return {
        "id": str(analysis.id),
        "projectTitle": project.title,
        "clientName": project.client_name or "Client",
        "analyzedAt": analysis.created_at.isoformat(),
        "clarityScore": clarity_score,
        "originalRequest": project.original_input,
        "summary": {
            "overview": project.original_input[:240],
            "targetAudience": project.client_name or "Project Stakeholders",
            "primaryGoal": project.title,
            "estimatedScope": f"{len(analysis.requirements)} requirements, {len(analysis.risks)} risks",
        },
        "findings": findings,
    }


def _load_analysis_with_project(db: Session, analysis_id: Optional[int] = None) -> tuple[Analysis, Project]:
    stmt = (
        select(Analysis)
        .options(
            selectinload(Analysis.requirements),
            selectinload(Analysis.ambiguities),
            selectinload(Analysis.risks),
            selectinload(Analysis.clarification_questions),
            selectinload(Analysis.project),
        )
    )
    if analysis_id is not None:
        stmt = stmt.where(Analysis.id == analysis_id)
    else:
        stmt = stmt.order_by(Analysis.created_at.desc()).limit(1)

    analysis = db.scalar(stmt)
    if analysis is None or analysis.project is None:
        raise NotFoundException("Analysis", analysis_id or "latest")
    return analysis, analysis.project


@router.get("/analyses/latest", summary="Fetch latest analysis for frontend")
def fetch_latest_analysis(db: Session = Depends(get_db)) -> Dict[str, Any]:
    analysis, project = _load_analysis_with_project(db, None)
    return _map_analysis_to_frontend(analysis, project)


@router.get("/analyses/{analysis_id}", summary="Fetch analysis by ID for frontend")
def fetch_analysis_by_id(analysis_id: int, db: Session = Depends(get_db)) -> Dict[str, Any]:
    analysis, project = _load_analysis_with_project(db, analysis_id)
    return _map_analysis_to_frontend(analysis, project)


class FindingPatchPayload(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    reviewed: Optional[bool] = None
    resolved: Optional[bool] = None


@router.patch("/analyses/{analysis_id}/findings/{finding_id}", summary="Update a finding status")
def update_analysis_finding(
    analysis_id: int,
    finding_id: str,
    payload: FindingPatchPayload,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    analysis, project = _load_analysis_with_project(db, analysis_id)

    if finding_id.startswith("q-"):
        qid = int(finding_id.split("-", 1)[1])
        q = db.scalar(
            select(ClarificationQuestionRecord).where(
                ClarificationQuestionRecord.id == qid,
                ClarificationQuestionRecord.analysis_id == analysis.id,
            )
        )
        if q is None:
            raise NotFoundException("Finding", finding_id)
        if payload.description is not None:
            q.question_text = payload.description
        if payload.resolved is not None:
            q.is_resolved = payload.resolved
        db.commit()
    elif finding_id.startswith("req-"):
        rid = int(finding_id.split("-", 1)[1])
        req = db.scalar(
            select(Requirement).where(
                Requirement.id == rid,
                Requirement.analysis_id == analysis.id,
            )
        )
        if req is None:
            raise NotFoundException("Finding", finding_id)
        if payload.description is not None:
            req.description = payload.description
        if payload.resolved is True:
            req.status = "confirmed"
        db.commit()
    else:
        # Verify prefix is valid (amb- or risk-)
        if not (finding_id.startswith("amb-") or finding_id.startswith("risk-")):
            raise NotFoundException("Finding", finding_id)

    mapped = _map_analysis_to_frontend(analysis, project)
    for item in mapped["findings"]:
        if item["id"] == finding_id:
            if payload.reviewed is not None:
                item["reviewed"] = payload.reviewed
            if payload.resolved is not None:
                item["resolved"] = payload.resolved
            return item
    raise NotFoundException("Finding", finding_id)


def _to_list_items(prefix: str, items: List[str]) -> List[Dict[str, str]]:
    return [{"id": f"{prefix}-{idx}", "text": text} for idx, text in enumerate(items, start=1)]


def _map_brief_to_frontend(brief: GeneratedBrief, project: Project) -> Dict[str, Any]:
    return {
        "id": str(brief.id),
        "title": brief.project_title,
        "clientName": project.client_name or "Client",
        "updatedAt": brief.updated_at.isoformat(),
        "overview": brief.project_overview,
        "objectives": _to_list_items("obj", brief.business_objectives),
        "functionalRequirements": _to_list_items("fr", brief.functional_requirements),
        "nonFunctionalRequirements": _to_list_items("nfr", brief.non_functional_requirements),
        "deliverables": _to_list_items("del", brief.deliverables),
        "scope": "\n".join(brief.included_scope + [f"Excluded: {s}" for s in brief.excluded_scope]),
        "assumptions": _to_list_items("asm", brief.assumptions),
        "dependencies": _to_list_items("dep", brief.dependencies),
        "timeline": "\n".join(brief.timeline),
        "risks": _to_list_items("risk", brief.risks),
        "acceptanceCriteria": _to_list_items("ac", brief.acceptance_criteria),
        "pendingDecisions": _to_list_items("pd", brief.pending_decisions),
    }


def _extract_texts(items: List[Dict[str, Any]]) -> List[str]:
    return [str(item.get("text", "")).strip() for item in items if str(item.get("text", "")).strip()]


@router.get("/briefs/{brief_id}", summary="Fetch 12-section BriefDocument for frontend editor")
def fetch_brief_for_editor(brief_id: int, db: Session = Depends(get_db)) -> Dict[str, Any]:
    brief = db.get(GeneratedBrief, brief_id)
    if brief is None:
        raise NotFoundException("Brief", brief_id)
    project = db.get(Project, brief.project_id)
    if project is None:
        raise NotFoundException("Project", brief.project_id)
    return _map_brief_to_frontend(brief, project)


@router.put("/briefs/{brief_id}/draft", summary="Save BriefDocument draft from frontend editor")
def save_brief_draft(
    brief_id: int,
    doc: Dict[str, Any],
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    brief = db.get(GeneratedBrief, brief_id)
    if brief is None:
        raise NotFoundException("Brief", brief_id)
    project = db.get(Project, brief.project_id)
    if project is None:
        raise NotFoundException("Project", brief.project_id)

    if "title" in doc and doc["title"]:
        brief.project_title = str(doc["title"])
    if "overview" in doc:
        brief.project_overview = str(doc["overview"])
    if "objectives" in doc:
        brief.business_objectives = _extract_texts(doc["objectives"])
    if "functionalRequirements" in doc:
        brief.functional_requirements = _extract_texts(doc["functionalRequirements"])
    if "nonFunctionalRequirements" in doc:
        brief.non_functional_requirements = _extract_texts(doc["nonFunctionalRequirements"])
    if "deliverables" in doc:
        brief.deliverables = _extract_texts(doc["deliverables"])
    if "scope" in doc:
        brief.included_scope = [line.strip() for line in str(doc["scope"]).splitlines() if line.strip()]
    if "assumptions" in doc:
        brief.assumptions = _extract_texts(doc["assumptions"])
    if "dependencies" in doc:
        brief.dependencies = _extract_texts(doc["dependencies"])
    if "timeline" in doc:
        brief.timeline = [line.strip() for line in str(doc["timeline"]).splitlines() if line.strip()]
    if "risks" in doc:
        brief.risks = _extract_texts(doc["risks"])
    if "acceptanceCriteria" in doc:
        brief.acceptance_criteria = _extract_texts(doc["acceptanceCriteria"])
    if "pendingDecisions" in doc:
        brief.pending_decisions = _extract_texts(doc["pendingDecisions"])

    brief.is_user_edited = True
    brief.version += 1
    db.commit()
    db.refresh(brief)
    return _map_brief_to_frontend(brief, project)


@router.post("/briefs/{brief_id}/generate", summary="Regenerate BriefDocument for frontend editor")
async def regenerate_brief_for_editor(
    brief_id: int,
    doc: Dict[str, Any],
    db: Session = Depends(get_db),
    generator: BriefGenerator = Depends(get_generator),
) -> Dict[str, Any]:
    brief = db.get(GeneratedBrief, brief_id)
    if brief is None:
        raise NotFoundException("Brief", brief_id)
    project = db.get(Project, brief.project_id)
    if project is None:
        raise NotFoundException("Project", brief.project_id)

    generated = await generator.generate(
        BriefGenerateRequest(
            project_title=str(doc.get("title") or brief.project_title),
            source_text=project.original_input,
            user_edits_notes=str(doc.get("overview") or ""),
        )
    )
    for field, value in generated.model_dump().items():
        setattr(brief, field, value)
    brief.version += 1
    db.commit()
    db.refresh(brief)
    return _map_brief_to_frontend(brief, project)
