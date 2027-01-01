"""End-to-end integration, security, upload validation, and overwrite-protection tests."""

import json
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_analysis_pipeline
from app.core.config import Settings
from app.services.ambiguity_detector import AmbiguityDetector
from app.services.analysis_pipeline import AnalysisPipeline
from app.services.brief_generator import BriefGenerator
from app.services.conflict_detector import ConflictDetector
from app.services.missing_information import MissingInformationAnalyzer
from app.services.question_generator import QuestionGenerator
from app.services.requirement_extractor import RequirementExtractor
from app.services.risk_analyzer import RiskAnalyzer

SOURCE_TEXT = (
    "We need a fast, secure portal for EnCode 2027 where teams upload project briefs. "
    "Launch is March 15, 2027. The app must work offline at all times, yet sync in real time."
)


def _build_stub_pipeline() -> AnalysisPipeline:
    settings = Settings(LLM_MODEL="stub-pipeline-model")

    async def req_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "functional_requirements": [
                    {
                        "requirement_id": "FR-001",
                        "description": "Teams upload project briefs.",
                        "category": "functional_requirements",
                        "supporting_text": "teams upload project briefs",
                        "status": "confirmed",
                    }
                ],
                "non_functional_requirements": [],
                "project_objectives": [],
                "deliverables": [],
                "stakeholders": [],
                "budget_constraints": [],
                "timeline": [
                    {
                        "requirement_id": "TIM-001",
                        "description": "Launch on March 15, 2027.",
                        "category": "timeline",
                        "supporting_text": "Launch is March 15, 2027",
                        "status": "confirmed",
                    }
                ],
                "technology_preferences": [],
                "project_dependencies": [],
                "missing_information": ["budget_constraints: No budget mentioned."],
            }
        )

    async def amb_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "ambiguities": [
                    {
                        "original_phrase": "fast",
                        "supporting_sentence": "We need a fast, secure portal for EnCode 2027 where teams upload project briefs.",
                        "reason": "No concrete latency target.",
                        "required_information": "Max page load time in seconds.",
                        "suggested_clarification": "What is the target load time?",
                    }
                ]
            }
        )

    async def miss_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "project_context_summary": "EnCode 2027 submission portal.",
                "covered_categories": ["core_functionality", "timeline"],
                "not_applicable_categories": [],
                "missing_items": [
                    {
                        "category": "budget",
                        "relevance": "critical",
                        "status": "missing",
                        "reason": "No budget figure provided.",
                        "suggested_question": "What is the approved budget?",
                    }
                ],
            }
        )

    async def conf_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "conflicts": [
                    {
                        "conflict_type": "contradictory_requirements",
                        "statement_a": "must work offline at all times",
                        "statement_b": "sync in real time",
                        "explanation": "Real-time sync requires network connectivity.",
                        "certainty": "established",
                        "severity": "critical",
                        "resolution_suggestion": "Clarify whether queued offline sync is acceptable.",
                    }
                ]
            }
        )

    async def risk_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "risks": [
                    {
                        "title": "Undefined security expectations",
                        "category": "security_concerns",
                        "description": "Security is requested without concrete controls.",
                        "supporting_evidence": "fast, secure portal",
                        "severity": "high",
                        "certainty": "potential",
                        "potential_impact": "Inadequate auth or data protection.",
                        "recommended_mitigation": "Define auth and encryption standards.",
                    }
                ]
            }
        )

    async def q_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "questions": [
                    {
                        "question_id": "Q-001",
                        "question_text": "Should the app queue offline actions for later sync instead of real-time sync?",
                        "related_requirement": "contradictory_requirements",
                        "reason_for_asking": "Resolves offline vs real-time contradiction.",
                        "priority": "Critical",
                        "suggested_answer_type": "multiple_choice",
                    }
                ]
            }
        )

    async def brief_fn(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "project_title": "EnCode 2027 Portal",
                "project_overview": "Portal for teams to upload project briefs for EnCode 2027.",
                "business_objectives": ["Streamline brief submissions"],
                "functional_requirements": ["Teams upload project briefs."],
                "non_functional_requirements": [],
                "deliverables": ["Web Portal"],
                "included_scope": ["Brief upload"],
                "excluded_scope": [],
                "assumptions": [],
                "dependencies": [],
                "timeline": ["Launch: March 15, 2027"],
                "risks": ["Undefined security expectations"],
                "pending_decisions": [],
                "acceptance_criteria": ["Teams can upload briefs cleanly."],
            }
        )

    return AnalysisPipeline(
        settings=settings,
        requirement_extractor=RequirementExtractor(settings, completion_fn=req_fn),
        ambiguity_detector=AmbiguityDetector(settings, completion_fn=amb_fn),
        missing_info_analyzer=MissingInformationAnalyzer(settings, completion_fn=miss_fn),
        conflict_detector=ConflictDetector(settings, completion_fn=conf_fn),
        risk_analyzer=RiskAnalyzer(settings, completion_fn=risk_fn),
        question_generator=QuestionGenerator(settings, completion_fn=q_fn),
        brief_generator=BriefGenerator(settings, completion_fn=brief_fn),
    )


def test_api_health_endpoint(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    assert res.json()["database"] == "connected"


def test_unified_analyze_pipeline_and_project_persistence(client: TestClient) -> None:
    # Create a project first
    proj_res = client.post(
        "/api/projects",
        json={"title": "EnCode Portal", "original_input": SOURCE_TEXT},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    client.app.dependency_overrides[get_analysis_pipeline] = _build_stub_pipeline

    res = client.post(
        "/api/analyze",
        json={
            "project_name": "EnCode Portal",
            "source_text": SOURCE_TEXT,
            "project_id": project_id,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["saved_analysis_id"] is not None
    assert body["saved_brief_id"] is not None
    assert len(body["requirements"]["functional_requirements"]) == 1
    assert len(body["ambiguities"]) == 1
    assert len(body["conflicts"]) == 1
    assert len(body["risks"]) == 1
    assert len(body["clarification_questions"]) == 1
    # Unresolved question preserved in pending_decisions
    assert len(body["generated_brief"]["pending_decisions"]) == 1

    # Verify PUT /api/projects/{id} preserves original_input
    put_proj = client.put(
        f"/api/projects/{project_id}",
        json={"title": "EnCode Portal v2", "notes": "Reviewed"},
    )
    assert put_proj.status_code == 200
    assert put_proj.json()["original_input"] == SOURCE_TEXT

    # Verify PUT /api/briefs/{id} with optimistic locking prevents accidental overwrite
    brief_id = body["saved_brief_id"]
    ok_put = client.put(
        f"/api/briefs/{brief_id}",
        json={"excluded_scope": ["Native mobile apps"], "expected_version": 1},
    )
    assert ok_put.status_code == 200
    assert ok_put.json()["version"] == 2

    stale_put = client.put(
        f"/api/briefs/{brief_id}",
        json={"excluded_scope": ["Stale overwrite"], "expected_version": 1},
    )
    assert stale_put.status_code == 409
    assert stale_put.json()["error"]["code"] == "CONFLICT"


def test_unified_analyze_invalid_and_empty_inputs(client: TestClient) -> None:
    assert client.post("/api/analyze", json={}).status_code == 422
    assert client.post("/api/analyze", json={"source_text": "   "}).status_code == 422
    assert client.post("/api/analyze", json={"source_text": "too short"}).status_code == 422


def test_safe_file_upload_validation(client: TestClient) -> None:
    client.app.dependency_overrides[get_analysis_pipeline] = _build_stub_pipeline

    # Valid .txt upload
    ok_res = client.post(
        "/api/analyze/upload",
        files={"file": ("brief.txt", SOURCE_TEXT.encode("utf-8"), "text/plain")},
        data={"project_name": "Uploaded Brief"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["project_name"] == "Uploaded Brief"

    # Unsafe extension rejected
    bad_ext = client.post(
        "/api/analyze/upload",
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400
    assert bad_ext.json()["error"]["code"] == "BAD_REQUEST"

    # Empty/too-short file rejected
    empty_res = client.post(
        "/api/analyze/upload",
        files={"file": ("empty.txt", b"short", "text/plain")},
    )
    assert empty_res.status_code == 400

    # Oversized file (> 1 MB) rejected with 413
    oversized = b"a" * (1_048_576 + 10)
    big_res = client.post(
        "/api/analyze/upload",
        files={"file": ("huge.txt", oversized, "text/plain")},
    )
    assert big_res.status_code == 413
    assert big_res.json()["error"]["code"] == "FILE_TOO_LARGE"
