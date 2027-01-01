"""Unit and API tests for risk_analyzer.py using diverse sample client requests."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_risk_analyzer
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.services.risk_analyzer import RiskAnalyzer

FINTECH_REQUEST = (
    "Build a public payment portal that stores credit card details and integrates with "
    "our legacy bank API whose documentation is still pending. We also might add crypto "
    "checkout later depending on executive feedback, and the budget has not been approved yet."
)

MINIMAL_MVP_REQUEST = (
    "We need a simple internal event schedule viewer for EnCode 2027. "
    "Launch is next Friday, and our product owner is on leave until Wednesday."
)


@pytest.mark.anyio
async def test_risk_analyzer_distinguishes_confirmed_vs_potential_on_fintech_sample() -> None:
    payload = json.dumps(
        {
            "risks": [
                {
                    "title": "Unapproved project budget",
                    "category": "budget_uncertainty",
                    "description": "Project funding is not yet finalized.",
                    "supporting_evidence": "the budget has not been approved yet",
                    "severity": "high",
                    "certainty": "confirmed",
                    "potential_impact": "Work may pause or be descoped if funding is delayed.",
                    "recommended_mitigation": "Obtain written budget sign-off before sprint 1.",
                },
                {
                    "title": "Pending legacy bank API documentation",
                    "category": "technical_dependencies",
                    "description": "External integration depends on incomplete vendor docs.",
                    "supporting_evidence": "legacy bank API whose documentation is still pending",
                    "severity": "high",
                    "certainty": "confirmed",
                    "potential_impact": "Integration delays and rework.",
                    "recommended_mitigation": "Request sandbox access and API contract early.",
                },
                {
                    "title": "Potential scope creep from crypto checkout",
                    "category": "scope_creep",
                    "description": "Optional crypto feature may expand Phase 1 scope.",
                    "supporting_evidence": "might add crypto checkout later depending on executive feedback",
                    "severity": "medium",
                    "certainty": "potential",
                    "potential_impact": "Timeline slippage if added mid-sprint.",
                    "recommended_mitigation": "Defer crypto checkout to a separate Phase 2 backlog.",
                },
                {
                    "title": "PCI compliance and card storage security",
                    "category": "security_concerns",
                    "description": "Storing credit card details introduces strict security requirements.",
                    "supporting_evidence": "stores credit card details",
                    "severity": "critical",
                    "certainty": "confirmed",
                    "potential_impact": "Data breach liability and regulatory non-compliance.",
                    "recommended_mitigation": "Use a PCI-DSS compliant payment processor tokenization instead of storing raw cards.",
                },
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    analyzer = RiskAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await analyzer.analyze(FINTECH_REQUEST, project_name="FinPay Portal")

    assert res.total_risks == 4
    assert res.confirmed_risks == 3
    assert res.potential_risks == 1


@pytest.mark.anyio
async def test_risk_analyzer_drops_ungrounded_risks_on_mvp_sample() -> None:
    payload = json.dumps(
        {
            "risks": [
                {
                    "title": "Stakeholder unavailability before launch",
                    "category": "communication_gaps",
                    "description": "Product owner is unavailable right before the deadline.",
                    "supporting_evidence": "product owner is on leave until Wednesday",
                    "severity": "high",
                    "certainty": "confirmed",
                    "potential_impact": "Delayed sign-off on final changes.",
                    "recommended_mitigation": "Assign a backup decision maker before Wednesday.",
                },
                {
                    "title": "Fabricated GDPR fine risk",
                    "category": "security_concerns",
                    "description": "Invented risk not in source.",
                    "supporting_evidence": "Stores biometric passports in EU servers.",
                    "severity": "critical",
                    "certainty": "confirmed",
                    "potential_impact": "Regulatory fines.",
                    "recommended_mitigation": "Not applicable.",
                },
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    analyzer = RiskAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await analyzer.analyze(MINIMAL_MVP_REQUEST)

    assert res.total_risks == 1
    assert res.risks[0].category.value == "communication_gaps"


@pytest.mark.anyio
async def test_risk_analyzer_validation_and_error_handling() -> None:
    analyzer = RiskAnalyzer(settings=Settings(LLM_MODEL="stub-model"))
    with pytest.raises(BadRequestException):
        await analyzer.analyze("short")

    async def bad_completion(_sys: str, _usr: str) -> str:
        return "invalid json"

    bad_analyzer = RiskAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await bad_analyzer.analyze(MINIMAL_MVP_REQUEST)


def test_risks_endpoint_success_and_503(client: TestClient) -> None:
    no_key_res = client.post("/api/analyze/risks", json={"source_text": FINTECH_REQUEST})
    assert no_key_res.status_code == 503

    payload = json.dumps(
        {
            "risks": [
                {
                    "title": "Unapproved budget",
                    "category": "budget_uncertainty",
                    "description": "Budget is pending approval.",
                    "supporting_evidence": "the budget has not been approved yet",
                    "severity": "high",
                    "certainty": "confirmed",
                    "potential_impact": "Funding delay.",
                    "recommended_mitigation": "Confirm budget before kickoff.",
                }
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    client.app.dependency_overrides[get_risk_analyzer] = lambda: RiskAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post(
        "/api/analyze/risks",
        json={"project_name": "FinPay", "source_text": FINTECH_REQUEST},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_risks"] == 1
    assert body["confirmed_risks"] == 1
