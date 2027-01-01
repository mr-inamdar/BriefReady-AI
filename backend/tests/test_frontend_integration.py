"""Tests for Part C Shared API Contract and frontend-compatible endpoints."""

import json
from fastapi.testclient import TestClient

from app.api.routes.frontend_compat import get_generator, get_pipeline
from app.core.config import Settings
from app.services.brief_generator import BriefGenerator
from tests.test_pipeline_and_security import SOURCE_TEXT, _build_stub_pipeline


def test_shared_api_contract_endpoint(client: TestClient) -> None:
    client.app.dependency_overrides[get_pipeline] = _build_stub_pipeline

    res = client.post(
        "/api/analyze/contract",
        json={"project_name": "EnCode Portal", "source_text": SOURCE_TEXT},
    )
    assert res.status_code == 200
    body = res.json()
    assert "project_summary" in body
    assert body["requirements"][0]["id"] == "FR-001"
    assert body["requirements"][0]["category"] == "functional"
    assert body["requirements"][0]["evidence"] == "teams upload project briefs"
    assert body["ambiguities"][0]["id"] == "AMB-001"
    assert body["ambiguities"][0]["phrase"] == "fast"
    assert len(body["missing_information"]) == 1
    assert len(body["conflicts"]) == 1
    assert len(body["risks"]) == 1
    assert len(body["clarification_questions"]) == 1


def test_frontend_analysis_and_brief_editor_endpoints(client: TestClient) -> None:
    # Seed a project + analysis + brief via /api/projects & /api/analyze
    proj = client.post(
        "/api/projects",
        json={
            "title": "EnCode Portal",
            "original_input": SOURCE_TEXT,
            "client_name": "EnCode Team",
        },
    ).json()
    project_id = proj["id"]

    from app.api.routes.analyze import get_analysis_pipeline

    client.app.dependency_overrides[get_analysis_pipeline] = _build_stub_pipeline
    analyzed = client.post(
        "/api/analyze",
        json={
            "project_name": "EnCode Portal",
            "source_text": SOURCE_TEXT,
            "project_id": project_id,
        },
    ).json()
    analysis_id = analyzed["saved_analysis_id"]
    brief_id = analyzed["saved_brief_id"]

    # 1. GET /api/analyses/latest and /api/analyses/{id}
    latest_res = client.get("/api/analyses/latest")
    assert latest_res.status_code == 200
    latest = latest_res.json()
    assert latest["projectTitle"] == "EnCode Portal"
    assert len(latest["findings"]) >= 3

    by_id_res = client.get(f"/api/analyses/{analysis_id}")
    assert by_id_res.status_code == 200

    # 2. PATCH /api/analyses/{id}/findings/{finding_id}
    q_finding = next(f for f in latest["findings"] if f["category"] == "question")
    patch_res = client.patch(
        f"/api/analyses/{analysis_id}/findings/{q_finding['id']}",
        json={"resolved": True, "reviewed": True},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["resolved"] is True

    # 3. GET /api/briefs/{id}
    get_brief = client.get(f"/api/briefs/{brief_id}")
    assert get_brief.status_code == 200
    brief_doc = get_brief.json()
    assert brief_doc["title"] == "EnCode 2027 Portal"
    assert isinstance(brief_doc["objectives"], list)

    # 4. PUT /api/briefs/{id}/draft
    brief_doc["overview"] = "Updated overview from frontend editor."
    draft_res = client.put(f"/api/briefs/{brief_id}/draft", json=brief_doc)
    assert draft_res.status_code == 200
    assert draft_res.json()["overview"] == "Updated overview from frontend editor."

    # 5. POST /api/briefs/{id}/generate
    async def stub_brief(_s: str, _u: str) -> str:
        return json.dumps(
            {
                "project_title": "EnCode 2027 Portal Regenerated",
                "project_overview": "Regenerated overview.",
                "business_objectives": ["Obj 1"],
                "functional_requirements": ["FR 1"],
                "non_functional_requirements": [],
                "deliverables": ["Portal"],
                "included_scope": ["Submission"],
                "excluded_scope": [],
                "assumptions": [],
                "dependencies": [],
                "timeline": ["March 15, 2027"],
                "risks": [],
                "pending_decisions": [],
                "acceptance_criteria": ["Works end-to-end"],
            }
        )

    client.app.dependency_overrides[get_generator] = lambda: BriefGenerator(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_brief,
    )
    gen_res = client.post(f"/api/briefs/{brief_id}/generate", json=brief_doc)
    assert gen_res.status_code == 200
    assert gen_res.json()["title"] == "EnCode 2027 Portal Regenerated"
