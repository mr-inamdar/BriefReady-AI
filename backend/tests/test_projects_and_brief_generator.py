"""Unit and API tests for brief_generator.py, 8 DB tables, and project/brief CRUD."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.projects import get_brief_generator
from app.core.config import Settings
from app.database.session import Base
from app.schemas.analysis import ClarificationQuestion
from app.schemas.workspace import BriefGenerateRequest
from app.services.brief_generator import BriefGenerator

ORIGINAL_CLIENT_INPUT = (
    "We need a portal for EnCode 2027 where teams submit project briefs and get AI feedback. "
    "Launch target is March 15, 2027. Budget is still to be confirmed."
)


def _stub_14_section_brief_json() -> str:
    return json.dumps(
        {
            "project_title": "BriefReady EnCode 2027 Portal",
            "project_overview": "An AI-assisted project brief submission and review portal for EnCode 2027.",
            "business_objectives": ["Standardize brief quality before judging."],
            "functional_requirements": ["Teams can submit project briefs and view AI feedback."],
            "non_functional_requirements": ["Must be accessible via modern web browsers."],
            "deliverables": ["Web application", "REST API backend"],
            "included_scope": ["Brief submission form", "Automated AI review"],
            "excluded_scope": ["Native iOS/Android apps"],
            "assumptions": ["Teams have internet access during submission."],
            "dependencies": ["LLM API availability"],
            "timeline": ["Target launch: March 15, 2027"],
            "risks": ["Unconfirmed budget may constrain LLM usage limits."],
            "pending_decisions": [],
            "acceptance_criteria": ["Teams can submit a brief and receive structured feedback."],
        }
    )


def test_all_eight_database_tables_registered() -> None:
    # Ensure workspace models are imported
    from app.models import workspace  # noqa: F401

    expected_tables = {
        "users",
        "projects",
        "analyses",
        "requirements",
        "ambiguities",
        "risks",
        "clarification_questions",
        "project_briefs",
    }
    assert expected_tables.issubset(set(Base.metadata.tables.keys()))


@pytest.mark.anyio
async def test_brief_generator_preserves_unresolved_questions_in_pending_decisions() -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _stub_14_section_brief_json()

    generator = BriefGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    req = BriefGenerateRequest(
        project_title="EnCode 2027 Portal",
        source_text=ORIGINAL_CLIENT_INPUT,
        clarification_questions=[
            ClarificationQuestion(
                question_id="Q-001",
                question_text="What is the approved budget ceiling for LLM API calls?",
                related_requirement="budget",
                reason_for_asking="Budget is unconfirmed.",
                priority="Critical",
                suggested_answer_type="numeric_range",
            )
        ],
    )
    doc = await generator.generate(req)

    assert doc.project_title == "BriefReady EnCode 2027 Portal"
    assert len(doc.pending_decisions) == 1
    assert "Q-001" in doc.pending_decisions[0]
    assert "What is the approved budget ceiling" in doc.pending_decisions[0]


def test_full_project_analysis_and_brief_crud_lifecycle(client: TestClient) -> None:
    # 1. Create user
    user_res = client.post(
        "/api/projects/users",
        json={"email": "lead@encode2027.dev", "full_name": "Alex Rivera", "role": "lead"},
    )
    assert user_res.status_code == 201
    user_id = user_res.json()["id"]

    # 2. Create project
    proj_res = client.post(
        "/api/projects",
        json={
            "title": "EnCode 2027 Portal",
            "original_input": ORIGINAL_CLIENT_INPUT,
            "client_name": "EnCode Committee",
            "user_id": user_id,
        },
    )
    assert proj_res.status_code == 201
    project = proj_res.json()
    project_id = project["id"]
    assert project["original_input"] == ORIGINAL_CLIENT_INPUT

    # 3. Save analysis
    analysis_res = client.post(
        f"/api/projects/{project_id}/analysis",
        json={
            "model_used": "gpt-4o-mini",
            "extracted_requirements": {
                "functional_requirements": [
                    {
                        "requirement_id": "FR-001",
                        "description": "Teams submit project briefs and get AI feedback.",
                        "category": "functional_requirements",
                        "supporting_text": "teams submit project briefs and get AI feedback",
                        "status": "confirmed",
                    }
                ]
            },
            "ambiguities": [
                {
                    "original_phrase": "AI feedback",
                    "supporting_sentence": "We need a portal for EnCode 2027 where teams submit project briefs and get AI feedback.",
                    "reason": "Feedback rubric is unspecified.",
                    "required_information": "Scoring criteria.",
                    "suggested_clarification": "What rubric should the AI use?",
                }
            ],
            "risks": [
                {
                    "title": "Unconfirmed budget",
                    "category": "budget_uncertainty",
                    "description": "Budget is not finalized.",
                    "supporting_evidence": "Budget is still to be confirmed",
                    "severity": "high",
                    "certainty": "confirmed",
                    "potential_impact": "Cost overruns.",
                    "recommended_mitigation": "Set monthly API cap.",
                }
            ],
            "clarification_questions": [
                {
                    "question_id": "Q-001",
                    "question_text": "What is the approved budget ceiling?",
                    "related_requirement": "budget",
                    "reason_for_asking": "Budget is unconfirmed.",
                    "priority": "Critical",
                    "suggested_answer_type": "numeric_range",
                }
            ],
        },
    )
    assert analysis_res.status_code == 201
    analysis = analysis_res.json()
    assert len(analysis["requirements"]) == 1
    assert len(analysis["ambiguities"]) == 1
    assert len(analysis["risks"]) == 1
    assert len(analysis["clarification_questions"]) == 1

    # 4. Update project metadata (original_input must remain preserved)
    upd_proj = client.patch(
        f"/api/projects/{project_id}",
        json={"title": "EnCode 2027 Portal (Updated)", "notes": "Client prefers dark mode."},
    )
    assert upd_proj.status_code == 200
    assert upd_proj.json()["title"] == "EnCode 2027 Portal (Updated)"
    assert upd_proj.json()["original_input"] == ORIGINAL_CLIENT_INPUT

    # 5. Generate & save 14-section brief
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _stub_14_section_brief_json()

    client.app.dependency_overrides[get_brief_generator] = lambda: BriefGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    gen_brief = client.post(
        f"/api/projects/{project_id}/brief/generate",
        json={"project_title": "EnCode 2027 Portal", "source_text": ORIGINAL_CLIENT_INPUT},
    )
    assert gen_brief.status_code == 201
    brief_data = gen_brief.json()
    brief_id = brief_data["id"]
    assert brief_data["version"] == 1
    assert brief_data["is_user_edited"] is False

    # 6. Update brief with user edits
    upd_brief = client.patch(
        f"/api/projects/{project_id}/briefs/{brief_id}",
        json={"excluded_scope": ["Native mobile apps", "Offline desktop client"]},
    )
    assert upd_brief.status_code == 200
    assert upd_brief.json()["is_user_edited"] is True
    assert upd_brief.json()["version"] == 2
    assert len(upd_brief.json()["excluded_scope"]) == 2

    # 7. Retrieve project & list saved projects
    get_res = client.get(f"/api/projects/{project_id}")
    assert get_res.status_code == 200
    assert get_res.json()["original_input"] == ORIGINAL_CLIENT_INPUT
    assert len(get_res.json()["analyses"]) == 1
    assert len(get_res.json()["briefs"]) == 1

    list_res = client.get("/api/projects")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # 8. Delete project
    del_res = client.delete(f"/api/projects/{project_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/projects/{project_id}").status_code == 404
