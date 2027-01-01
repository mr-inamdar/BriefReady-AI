"""Unit and API tests for the AI requirement extraction engine."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_requirement_extractor
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.services.requirement_extractor import RequirementExtractor

SAMPLE_SOURCE_TEXT = (
    "We need a web portal for EnCode 2027 where student teams can upload project briefs "
    "and receive automated AI feedback. The portal must load within 2 seconds on mobile devices. "
    "Our primary goal is to help judges evaluate submissions consistently. "
    "Deliverables include the web application and an admin dashboard. "
    "Key stakeholders are the EnCode organizing committee and student mentors. "
    "Our budget is capped at $15,000 and we must launch by March 15, 2027. "
    "We prefer React and Python FastAPI, and the system depends on our existing university SSO."
)


def _valid_llm_json() -> str:
    return json.dumps(
        {
            "functional_requirements": [
                {
                    "requirement_id": "FR-001",
                    "description": "Allow student teams to upload project briefs and receive automated AI feedback.",
                    "category": "functional_requirements",
                    "supporting_text": "student teams can upload project briefs and receive automated AI feedback",
                    "status": "confirmed",
                }
            ],
            "non_functional_requirements": [
                {
                    "requirement_id": "NFR-001",
                    "description": "Portal must load within 2 seconds on mobile devices.",
                    "category": "non_functional_requirements",
                    "supporting_text": "must load within 2 seconds on mobile devices",
                    "status": "confirmed",
                }
            ],
            "project_objectives": [
                {
                    "requirement_id": "OBJ-001",
                    "description": "Help judges evaluate submissions consistently.",
                    "category": "project_objectives",
                    "supporting_text": "help judges evaluate submissions consistently",
                    "status": "confirmed",
                }
            ],
            "deliverables": [
                {
                    "requirement_id": "DEL-001",
                    "description": "Web application and admin dashboard.",
                    "category": "deliverables",
                    "supporting_text": "Deliverables include the web application and an admin dashboard",
                    "status": "confirmed",
                }
            ],
            "stakeholders": [
                {
                    "requirement_id": "STK-001",
                    "description": "EnCode organizing committee and student mentors.",
                    "category": "stakeholders",
                    "supporting_text": "EnCode organizing committee and student mentors",
                    "status": "confirmed",
                }
            ],
            "budget_constraints": [
                {
                    "requirement_id": "BUD-001",
                    "description": "Total budget capped at $15,000.",
                    "category": "budget_constraints",
                    "supporting_text": "budget is capped at $15,000",
                    "status": "confirmed",
                }
            ],
            "timeline": [
                {
                    "requirement_id": "TIM-001",
                    "description": "Launch deadline of March 15, 2027.",
                    "category": "timeline",
                    "supporting_text": "launch by March 15, 2027",
                    "status": "confirmed",
                }
            ],
            "technology_preferences": [
                {
                    "requirement_id": "TECH-001",
                    "description": "React frontend and Python FastAPI backend.",
                    "category": "technology_preferences",
                    "supporting_text": "prefer React and Python FastAPI",
                    "status": "confirmed",
                }
            ],
            "project_dependencies": [
                {
                    "requirement_id": "DEP-001",
                    "description": "Integration with existing university SSO.",
                    "category": "project_dependencies",
                    "supporting_text": "depends on our existing university SSO",
                    "status": "inferred",
                }
            ],
            "missing_information": [],
        }
    )


@pytest.mark.anyio
async def test_extractor_extracts_all_nine_categories() -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_llm_json()

    extractor = RequirementExtractor(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await extractor.extract(SAMPLE_SOURCE_TEXT, project_name="EnCode 2027")

    assert res.project_name == "EnCode 2027"
    assert res.model_used == "stub-model"
    assert res.total_extracted == 9
    assert res.extraction.functional_requirements[0].requirement_id == "FR-001"
    assert res.extraction.project_dependencies[0].status == "inferred"
    assert res.extraction.missing_information == []


@pytest.mark.anyio
async def test_extractor_drops_ungrounded_hallucinations_and_flags_missing() -> None:
    hallucinated_payload = json.dumps(
        {
            "functional_requirements": [
                {
                    "requirement_id": "FR-001",
                    "description": "Real requirement from text.",
                    "category": "functional_requirements",
                    "supporting_text": "student teams can upload project briefs",
                    "status": "confirmed",
                },
                {
                    "requirement_id": "FR-999",
                    "description": "Invented blockchain integration.",
                    "category": "functional_requirements",
                    "supporting_text": "This quote does not exist anywhere in the client text.",
                    "status": "confirmed",
                },
            ],
            "non_functional_requirements": [],
            "project_objectives": [],
            "deliverables": [],
            "stakeholders": [],
            "budget_constraints": [],
            "timeline": [],
            "technology_preferences": [],
            "project_dependencies": [],
            "missing_information": [],
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return hallucinated_payload

    extractor = RequirementExtractor(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await extractor.extract(SAMPLE_SOURCE_TEXT)

    assert res.total_extracted == 1
    assert len(res.extraction.functional_requirements) == 1
    assert res.extraction.functional_requirements[0].requirement_id == "FR-001"
    # Missing categories should be explicitly flagged
    assert any("budget_constraints" in note for note in res.extraction.missing_information)
    assert any("timeline" in note for note in res.extraction.missing_information)


@pytest.mark.anyio
async def test_extractor_rejects_short_input() -> None:
    extractor = RequirementExtractor(settings=Settings(LLM_MODEL="stub-model"))
    with pytest.raises(BadRequestException):
        await extractor.extract("Too short")


@pytest.mark.anyio
async def test_extractor_raises_on_invalid_json() -> None:
    async def bad_completion(_sys: str, _usr: str) -> str:
        return "not-valid-json"

    extractor = RequirementExtractor(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await extractor.extract(SAMPLE_SOURCE_TEXT)


def test_analyze_requirements_endpoint_success(client: TestClient) -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_llm_json()

    client.app.dependency_overrides[get_requirement_extractor] = lambda: RequirementExtractor(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post(
        "/api/analyze/requirements",
        json={"project_name": "EnCode 2027", "source_text": SAMPLE_SOURCE_TEXT},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_extracted"] == 9
    assert body["extraction"]["budget_constraints"][0]["requirement_id"] == "BUD-001"


def test_analyze_requirements_endpoint_without_llm_key_returns_503(client: TestClient) -> None:
    res = client.post(
        "/api/analyze/requirements",
        json={"source_text": SAMPLE_SOURCE_TEXT},
    )
    assert res.status_code == 503
    assert res.json()["error"]["code"] == "EXTERNAL_SERVICE_ERROR"


def test_analyze_requirements_endpoint_validation_error(client: TestClient) -> None:
    res = client.post("/api/analyze/requirements", json={"source_text": "short"})
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"
