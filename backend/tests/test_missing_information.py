"""Unit and API tests for context-aware missing information analysis."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_missing_info_analyzer
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.services.missing_information import MissingInformationAnalyzer

CLI_TOOL_REQUEST = (
    "Build an offline local Python CLI tool for a single developer to lint markdown files "
    "before committing to Git. Deliverables are the Python package and README."
)


def _valid_missing_info_json() -> str:
    return json.dumps(
        {
            "project_context_summary": "Offline single-user developer CLI tool for markdown linting.",
            "covered_categories": ["core_functionality", "deliverables", "platform"],
            "not_applicable_categories": ["integrations", "budget", "security"],
            "missing_items": [
                {
                    "category": "timeline",
                    "relevance": "recommended",
                    "status": "missing",
                    "reason": "A target delivery date helps prioritize rule coverage.",
                    "suggested_question": "When do you need the first version of the CLI tool ready?",
                },
                {
                    "category": "acceptance_criteria",
                    "relevance": "critical",
                    "status": "missing",
                    "reason": "Specific lint rules and exit-code expectations are needed to verify correctness.",
                    "suggested_question": "Which markdown lint rules and CLI exit codes define a passing check?",
                },
            ],
        }
    )


@pytest.mark.anyio
async def test_missing_info_analyzer_respects_context_relevance() -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_missing_info_json()

    analyzer = MissingInformationAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await analyzer.analyze(CLI_TOOL_REQUEST, project_name="MD Linter")

    assert res.project_name == "MD Linter"
    assert res.total_missing == 2
    assert "integrations" in [c.value for c in res.analysis.not_applicable_categories]
    assert "core_functionality" in [c.value for c in res.analysis.covered_categories]
    assert res.analysis.missing_items[1].category.value == "acceptance_criteria"


@pytest.mark.anyio
async def test_missing_info_deduplicates_overlapping_categories() -> None:
    overlapping = json.dumps(
        {
            "project_context_summary": "Web app prototype.",
            "covered_categories": ["timeline", "platform"],
            "not_applicable_categories": ["budget", "timeline"],
            "missing_items": [
                {
                    "category": "timeline",
                    "relevance": "critical",
                    "status": "partial",
                    "reason": "Exact milestone dates are unclear.",
                    "suggested_question": "What are the target milestone dates?",
                }
            ],
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return overlapping

    analyzer = MissingInformationAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await analyzer.analyze(CLI_TOOL_REQUEST)

    # 'timeline' is kept in missing_items and removed from covered/N/A duplicates
    assert res.total_missing == 1
    assert [c.value for c in res.analysis.covered_categories] == ["platform"]
    assert [c.value for c in res.analysis.not_applicable_categories] == ["budget"]


@pytest.mark.anyio
async def test_missing_info_rejects_short_text_and_invalid_json() -> None:
    analyzer = MissingInformationAnalyzer(settings=Settings(LLM_MODEL="stub-model"))
    with pytest.raises(BadRequestException):
        await analyzer.analyze("short")

    async def bad_completion(_sys: str, _usr: str) -> str:
        return "not json"

    bad_analyzer = MissingInformationAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await bad_analyzer.analyze(CLI_TOOL_REQUEST)


def test_missing_information_endpoint_success_and_503(client: TestClient) -> None:
    # Without LLM key configured -> 503
    no_key_res = client.post(
        "/api/analyze/missing-information",
        json={"source_text": CLI_TOOL_REQUEST},
    )
    assert no_key_res.status_code == 503

    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_missing_info_json()

    client.app.dependency_overrides[get_missing_info_analyzer] = lambda: MissingInformationAnalyzer(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post(
        "/api/analyze/missing-information",
        json={"project_name": "MD Linter", "source_text": CLI_TOOL_REQUEST},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_missing"] == 2
    assert body["analysis"]["missing_items"][0]["category"] == "timeline"
