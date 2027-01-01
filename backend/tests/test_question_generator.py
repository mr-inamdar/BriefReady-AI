"""Unit and API tests for question_generator.py."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_question_generator
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    AmbiguityItem,
    ConflictItem,
    ConflictType,
    MissingInfoCategory,
    MissingInformationItem,
    MissingInformationResult,
    QuestionGenerationRequest,
    RiskCategory,
    RiskItem,
)
from app.services.question_generator import QuestionGenerator

SAMPLE_SOURCE = (
    "We need a fast, secure portal for EnCode 2027 launching in March 2027. "
    "The app must work offline at all times, yet sync scores in real time."
)


def _sample_request() -> QuestionGenerationRequest:
    return QuestionGenerationRequest(
        project_name="EnCode Portal",
        source_text=SAMPLE_SOURCE,
        ambiguities=[
            AmbiguityItem(
                original_phrase="fast",
                supporting_sentence="We need a fast, secure portal for EnCode 2027 launching in March 2027.",
                reason="Lacks concrete latency targets.",
                required_information="Target p95 response time.",
                suggested_clarification="What is the target page load time?",
            )
        ],
        missing_information=MissingInformationResult(
            project_context_summary="Event portal for EnCode 2027.",
            covered_categories=[MissingInfoCategory.TIMELINE],
            not_applicable_categories=[],
            missing_items=[
                MissingInformationItem(
                    category=MissingInfoCategory.BUDGET,
                    relevance="critical",
                    status="missing",
                    reason="No budget ceiling is stated.",
                    suggested_question="What is the approved budget range?",
                )
            ],
        ),
        conflicts=[
            ConflictItem(
                conflict_type=ConflictType.CONTRADICTORY_REQUIREMENTS,
                statement_a="must work offline at all times",
                statement_b="sync scores in real time",
                explanation="Real-time sync requires connectivity.",
                certainty="established",
                severity="critical",
                resolution_suggestion="Clarify if queued offline sync is acceptable.",
            )
        ],
        risks=[
            RiskItem(
                title="Security scope undefined",
                category=RiskCategory.SECURITY_CONCERNS,
                description="Security expectations are vague.",
                supporting_evidence="fast, secure portal",
                severity="high",
                certainty="potential",
                potential_impact="Compliance gaps.",
                recommended_mitigation="Define auth and encryption requirements.",
            )
        ],
    )


def _stub_llm_questions() -> str:
    # Intentionally unsorted + includes a duplicate question to verify sorting & deduplication
    return json.dumps(
        {
            "questions": [
                {
                    "question_id": "Q-010",
                    "question_text": "What authentication method should participants use to sign in?",
                    "related_requirement": "Security scope undefined",
                    "reason_for_asking": "Security requirements are currently unspecified.",
                    "priority": "Medium",
                    "suggested_answer_type": "multiple_choice",
                },
                {
                    "question_id": "Q-002",
                    "question_text": "Should the app queue offline actions for later sync, or is real-time connectivity required?",
                    "related_requirement": "contradictory_requirements",
                    "reason_for_asking": "Resolves the contradiction between offline-only operation and real-time score sync.",
                    "priority": "Critical",
                    "suggested_answer_type": "multiple_choice",
                },
                {
                    "question_id": "Q-003",
                    "question_text": "What is the approved budget range for this project?",
                    "related_requirement": "budget",
                    "reason_for_asking": "Budget is missing and needed to size infrastructure and scope.",
                    "priority": "High",
                    "suggested_answer_type": "numeric_range",
                },
                {
                    "question_id": "Q-004",
                    "question_text": "What is the approved budget range for this project?",
                    "related_requirement": "budget",
                    "reason_for_asking": "Duplicate question that should be removed.",
                    "priority": "Low",
                    "suggested_answer_type": "numeric_range",
                },
            ]
        }
    )


@pytest.mark.anyio
async def test_question_generator_sorts_by_priority_and_deduplicates() -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _stub_llm_questions()

    generator = QuestionGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await generator.generate(_sample_request())

    assert res.total_questions == 3
    assert [q.priority for q in res.questions] == ["Critical", "High", "Medium"]
    assert [q.question_id for q in res.questions] == ["Q-001", "Q-002", "Q-003"]


@pytest.mark.anyio
async def test_question_generator_requires_analysis_inputs() -> None:
    generator = QuestionGenerator(settings=Settings(LLM_MODEL="stub-model"))
    empty_findings_req = QuestionGenerationRequest(source_text=SAMPLE_SOURCE)

    with pytest.raises(BadRequestException):
        await generator.generate(empty_findings_req)


@pytest.mark.anyio
async def test_question_generator_raises_on_invalid_json() -> None:
    async def bad_completion(_sys: str, _usr: str) -> str:
        return "not json"

    generator = QuestionGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await generator.generate(_sample_request())


def test_questions_endpoint_success_and_503(client: TestClient) -> None:
    payload_dict = _sample_request().model_dump(mode="json")

    no_key_res = client.post("/api/analyze/questions", json=payload_dict)
    assert no_key_res.status_code == 503

    async def stub_completion(_sys: str, _usr: str) -> str:
        return _stub_llm_questions()

    client.app.dependency_overrides[get_question_generator] = lambda: QuestionGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post("/api/analyze/questions", json=payload_dict)
    assert res.status_code == 200
    body = res.json()
    assert body["total_questions"] == 3
    assert body["questions"][0]["priority"] == "Critical"
    assert body["questions"][0]["question_id"] == "Q-001"
