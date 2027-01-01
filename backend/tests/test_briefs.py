"""Tests for project brief CRUD, validation, error handling, and AI review flow."""

from fastapi.testclient import TestClient

from app.api.routes.briefs import get_brief_service
from app.core.config import Settings
from app.models.brief import ProjectBrief
from app.schemas.brief import BriefReviewOutput, SectionScores
from app.services.brief_service import BriefService
from app.services.llm_service import LLMService

VALID_BRIEF_PAYLOAD = {
    "title": "AI Study Companion for Rural Schools",
    "team_name": "Team Horizon",
    "track": "EdTech & Accessibility",
    "problem_statement": "Students in low-connectivity rural areas lack personalized STEM tutoring and timely feedback.",
    "proposed_solution": "An offline-first web app that syncs lightweight AI practice modules whenever connectivity is available.",
    "target_audience": "High school students and teachers",
    "tech_stack": "React, FastAPI, SQLite",
}


class StubLLMService(LLMService):
    """Stub LLM service returning a deterministic structured JSON output."""

    def __init__(self) -> None:
        super().__init__(settings=Settings(LLM_MODEL="stub-model"))

    async def evaluate_brief(self, brief: ProjectBrief) -> BriefReviewOutput:
        return BriefReviewOutput(
            overall_score=86,
            readiness_level="ready",
            summary=f"Strong and feasible brief for '{brief.title}'.",
            strengths=["Clear problem statement", "Practical offline-first approach"],
            gaps=["Define pilot school metrics"],
            recommendations=["Add a 4-week pilot evaluation plan"],
            section_scores=SectionScores(
                clarity=88,
                feasibility=84,
                innovation=85,
                impact=87,
            ),
        )


def test_create_and_fetch_brief(client: TestClient) -> None:
    create_res = client.post("/api/v1/briefs", json=VALID_BRIEF_PAYLOAD)
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["title"] == VALID_BRIEF_PAYLOAD["title"]
    assert created["status"] == "draft"
    brief_id = created["id"]

    get_res = client.get(f"/api/v1/briefs/{brief_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == brief_id

    list_res = client.get("/api/v1/briefs")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1


def test_get_missing_brief_returns_404_error_envelope(client: TestClient) -> None:
    res = client.get("/api/v1/briefs/9999")
    assert res.status_code == 404
    body = res.json()
    assert body["success"] is False
    assert body["error"]["code"] == "NOT_FOUND"


def test_create_brief_validation_error_returns_422_envelope(client: TestClient) -> None:
    res = client.post("/api/v1/briefs", json={"title": "Hi"})
    assert res.status_code == 422
    body = res.json()
    assert body["success"] is False
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert len(body["error"]["details"]) >= 1


def test_review_brief_without_llm_key_returns_503(client: TestClient) -> None:
    create_res = client.post("/api/v1/briefs", json=VALID_BRIEF_PAYLOAD)
    brief_id = create_res.json()["id"]

    res = client.post(f"/api/v1/briefs/{brief_id}/review")
    assert res.status_code == 503
    body = res.json()
    assert body["success"] is False
    assert body["error"]["code"] == "EXTERNAL_SERVICE_ERROR"


def test_review_brief_with_structured_llm_output(client: TestClient) -> None:
    create_res = client.post("/api/v1/briefs", json=VALID_BRIEF_PAYLOAD)
    brief_id = create_res.json()["id"]

    client.app.dependency_overrides[get_brief_service] = lambda: BriefService(
        llm_service=StubLLMService()
    )
    res = client.post(f"/api/v1/briefs/{brief_id}/review")
    assert res.status_code == 201
    review = res.json()
    assert review["overall_score"] == 86
    assert review["readiness_level"] == "ready"
    assert review["section_scores"]["clarity"] == 88
    assert review["model_used"] == "stub-model"

    brief_res = client.get(f"/api/v1/briefs/{brief_id}")
    assert brief_res.json()["status"] == "reviewed"
    assert len(brief_res.json()["reviews"]) == 1
