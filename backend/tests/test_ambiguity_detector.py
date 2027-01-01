"""Unit and API tests for ambiguity detection."""

import json
import pytest
from fastapi.testclient import TestClient

from app.api.routes.analyze import get_ambiguity_detector
from app.core.config import Settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.services.ambiguity_detector import AmbiguityDetector

VAGUE_BRIEF_TEXT = (
    "We need a modern, user-friendly portal for EnCode 2027 that is easy to use. "
    "The platform must be fast, high performance, secure, and scalable for all participants."
)


def _valid_ambiguity_json() -> str:
    return json.dumps(
        {
            "ambiguities": [
                {
                    "original_phrase": "user-friendly",
                    "supporting_sentence": "We need a modern, user-friendly portal for EnCode 2027 that is easy to use.",
                    "reason": "'user-friendly' is subjective and has no measurable UX criteria.",
                    "required_information": "Target accessibility standard (e.g., WCAG 2.1 AA) and task completion goals.",
                    "suggested_clarification": "Which accessibility standards or usability benchmarks should the portal meet?",
                },
                {
                    "original_phrase": "fast",
                    "supporting_sentence": "The platform must be fast, high performance, secure, and scalable for all participants.",
                    "reason": "'fast' does not define concrete response-time or load-time thresholds.",
                    "required_information": "Target page load time and p95 API latency in milliseconds.",
                    "suggested_clarification": "What is the maximum acceptable page load time and API latency?",
                },
            ]
        }
    )


@pytest.mark.anyio
async def test_ambiguity_detector_returns_grounded_items() -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_ambiguity_json()

    detector = AmbiguityDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await detector.detect(VAGUE_BRIEF_TEXT, project_name="EnCode Portal")

    assert res.project_name == "EnCode Portal"
    assert res.total_ambiguities == 2
    assert res.ambiguities[0].original_phrase == "user-friendly"
    assert res.ambiguities[1].original_phrase == "fast"


@pytest.mark.anyio
async def test_ambiguity_detector_drops_ungrounded_phrases() -> None:
    payload = json.dumps(
        {
            "ambiguities": [
                {
                    "original_phrase": "scalable",
                    "supporting_sentence": "The platform must be fast, high performance, secure, and scalable for all participants.",
                    "reason": "'scalable' lacks expected concurrent user counts.",
                    "required_information": "Peak concurrent users and expected data growth.",
                    "suggested_clarification": "How many concurrent users should the system support at peak?",
                },
                {
                    "original_phrase": "blazingly fast",
                    "supporting_sentence": "This sentence does not exist in the source text.",
                    "reason": "Subjective speed claim.",
                    "required_information": "Latency SLA.",
                    "suggested_clarification": "What is the latency target?",
                },
            ]
        }
    )

    async def stub_completion(_sys: str, _usr: str) -> str:
        return payload

    detector = AmbiguityDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )
    res = await detector.detect(VAGUE_BRIEF_TEXT)

    assert res.total_ambiguities == 1
    assert res.ambiguities[0].original_phrase == "scalable"


@pytest.mark.anyio
async def test_ambiguity_detector_rejects_short_text_and_invalid_json() -> None:
    detector = AmbiguityDetector(settings=Settings(LLM_MODEL="stub-model"))
    with pytest.raises(BadRequestException):
        await detector.detect("Too short")

    async def bad_completion(_sys: str, _usr: str) -> str:
        return "{bad json"

    bad_detector = AmbiguityDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=bad_completion,
    )
    with pytest.raises(ExternalServiceException):
        await bad_detector.detect(VAGUE_BRIEF_TEXT)


def test_ambiguities_endpoint_success_and_validation(client: TestClient) -> None:
    async def stub_completion(_sys: str, _usr: str) -> str:
        return _valid_ambiguity_json()

    client.app.dependency_overrides[get_ambiguity_detector] = lambda: AmbiguityDetector(
        settings=Settings(LLM_MODEL="stub-model"),
        completion_fn=stub_completion,
    )

    res = client.post(
        "/api/analyze/ambiguities",
        json={"project_name": "EnCode Portal", "source_text": VAGUE_BRIEF_TEXT},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_ambiguities"] == 2
    assert body["ambiguities"][0]["original_phrase"] == "user-friendly"

    bad_res = client.post("/api/analyze/ambiguities", json={"source_text": "short"})
    assert bad_res.status_code == 422
    assert bad_res.json()["error"]["code"] == "VALIDATION_ERROR"
