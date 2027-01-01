"""LLM service for structured JSON project brief reviews."""

import json
import logging
from typing import Any, Dict

import httpx
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import ExternalServiceException
from app.models.brief import ProjectBrief
from app.schemas.brief import BriefReviewOutput

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert technical judge and mentor for EnCode 2027.
Evaluate the submitted project brief and return ONLY valid JSON matching this schema:
{
  "overall_score": <integer 0-100>,
  "readiness_level": <"needs_work" | "developing" | "ready" | "exceptional">,
  "summary": <string>,
  "strengths": [<string>, ...],
  "gaps": [<string>, ...],
  "recommendations": [<string>, ...],
  "section_scores": {
    "clarity": <integer 0-100>,
    "feasibility": <integer 0-100>,
    "innovation": <integer 0-100>,
    "impact": <integer 0-100>
  }
}"""


class LLMService:
    """Client for calling an OpenAI-compatible chat completions API with JSON output."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    def _build_user_prompt(self, brief: ProjectBrief) -> str:
        """Format a project brief into a structured prompt."""
        return (
            f"Project Title: {brief.title}\n"
            f"Team: {brief.team_name}\n"
            f"Track: {brief.track}\n"
            f"Target Audience: {brief.target_audience or 'Not specified'}\n"
            f"Planned Tech Stack: {brief.tech_stack or 'Not specified'}\n\n"
            f"Problem Statement:\n{brief.problem_statement}\n\n"
            f"Proposed Solution:\n{brief.proposed_solution}"
        )

    async def evaluate_brief(self, brief: ProjectBrief) -> BriefReviewOutput:
        """Send a project brief to the configured LLM and validate structured JSON output."""
        if not self.settings.is_llm_configured:
            raise ExternalServiceException(
                message="LLM API key is not configured. Set LLM_API_KEY in your environment.",
                status_code=503,
            )

        url = f"{self.settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.settings.LLM_API_KEY.get_secret_value()}",
            "Content-Type": "application/json",
        }
        payload: Dict[str, Any] = {
            "model": self.settings.LLM_MODEL,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": self._build_user_prompt(brief)},
            ],
        }

        try:
            async with httpx.AsyncClient(timeout=self.settings.LLM_TIMEOUT_SECONDS) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
        except httpx.TimeoutException as exc:
            logger.warning("LLM request timed out after %ss", self.settings.LLM_TIMEOUT_SECONDS)
            raise ExternalServiceException("AI review request timed out.") from exc
        except httpx.HTTPStatusError as exc:
            logger.error("LLM API returned HTTP %s", exc.response.status_code)
            raise ExternalServiceException(
                f"AI provider returned status {exc.response.status_code}."
            ) from exc
        except httpx.HTTPError as exc:
            logger.error("LLM transport error: %s", type(exc).__name__)
            raise ExternalServiceException("Unable to reach AI provider.") from exc

        try:
            data = response.json()
            raw_content = data["choices"][0]["message"]["content"]
            parsed = json.loads(raw_content)
            return BriefReviewOutput.model_validate(parsed)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to parse structured LLM output: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned an invalid structured JSON response."
            ) from exc
