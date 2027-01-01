"""Unit and API tests for conflict_detector.py using diverse sample client requests."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_conflict_detector
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.services.conflict_detector import ConflictDetector

CONFLICTING_REQUEST = (
    "The mobile app must work 100% offline with zero network calls at all times. "
    "However, all user actions must sync in real time with our cloud leaderboard. "
    "We must launch the beta by February 1, 2027, while the final design will only be "
    "approved on February 20, 2027. Everything is top priority with a $500 total budget."
)

CLEAN_REQUEST = (
    "Build a static landing page for EnCode 2027 with event schedule and FAQ sections. "
    "Delivery is due by March 1, 2027 with a fixed budget of $2,000."
)


@pytest.mark.anyio
async def test_conflict_detector_identifies_established_and_possible_conflicts() -> None:
    payload = json.dumps(
        {
            "conflicts": [
                {
                    "conflict_type": "contradictory_requirements",
                    "statement_a": "must work 100% offline with zero network calls at all times",
                    "statement_b": "all user actions must sync in real time with our cloud leaderboard",
                    "explanation": "Real-time cloud synchronization requires network calls, contradicting zero network calls at all times.",
                    "certainty": "established",
                    "severity": "critical",
                    "resolution_suggestion": "Clarify whether offline mode should queue actions for delayed sync when online.",
                },
                {
                    "conflict_type": "conflicting_deadlines",
                    "statement_a": "launch the beta by February 1, 2027",
                    "statement_b": "final design will only be approved on February 20, 2027",
                    "explanation": "Beta launch cannot happen 19 days before the final design is approved unless beta uses a placeholder UI.",
                    "certainty": "established",
                    "severity": "high",
                    "resolution_suggestion": "Align beta launch after design approval or confirm wireframe-only beta scope.",
                },
                {
                    "conflict_type": "incompatible_expectations",
                    "statement_a": "Everything is top priority",
                    "statement_b": "with a $500 total budget",
                    "explanation": "Treating all features as top priority may be incompatible with a $500 budget.",
                    "certainty": "possible",
                    "severity": "medium",
                    "resolution_suggestion": "Rank features into MoSCoW tiers to fit the $500 budget.",
                },
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    detector = ConflictDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await detector.detect(CONFLICTING_REQUEST, project_name="Offline Sync App")

    assert res.total_conflicts == 3
    assert res.established_conflicts == 2
    assert res.possible_conflicts == 1
    assert res.conflicts[0].conflict_type.value == "contradictory_requirements"


@pytest.mark.anyio
async def test_conflict_detector_clean_request_and_ungrounded_filtering() -> None:
    payload = json.dumps(
        {
            "conflicts": [
                {
                    "conflict_type": "contradictory_constraints",
                    "statement_a": "Must support iOS and Android native apps",
                    "statement_b": "Build a static landing page for EnCode 2027",
                    "explanation": "Invented conflict.",
                    "certainty": "established",
                    "severity": "high",
                    "resolution_suggestion": "Not applicable.",
                }
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    detector = ConflictDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await detector.detect(CLEAN_REQUEST)

    assert res.total_conflicts == 0
    assert res.conflicts == []


@pytest.mark.anyio
async def test_conflict_detector_validation_and_invalid_json() -> None:
    detector = ConflictDetector(settings=Settings(LLM_MODEL="stub-model"))
    with pytest.raises(BadRequestException):
        await detector.detect("short")

    async def bad_completion(_sys: str, _usr: str) -> str:
        return "not json"

    bad_detector = ConflictDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await bad_detector.detect(CLEAN_REQUEST)


def test_conflicts_endpoint_success_and_503(client: TestClient) -> None:
    no_key_res = client.post("/api/analyze/conflicts", json={"source_text": CONFLICTING_REQUEST})
    assert no_key_res.status_code == 503

    payload = json.dumps(
        {
            "conflicts": [
                {
                    "conflict_type": "conflicting_deadlines",
                    "statement_a": "launch the beta by February 1, 2027",
                    "statement_b": "final design will only be approved on February 20, 2027",
                    "explanation": "Beta launch precedes design approval.",
                    "certainty": "established",
                    "severity": "high",
                    "resolution_suggestion": "Move beta date after Feb 20.",
                }
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    client.app.dependency_overrides[get_conflict_detector] = lambda: ConflictDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post(
        "/api/analyze/conflicts",
        json={"project_name": "Sync App", "source_text": CONFLICTING_REQUEST},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_conflicts"] == 1
    assert body["established_conflicts"] == 1
