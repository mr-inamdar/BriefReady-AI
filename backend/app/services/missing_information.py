"""Context-aware missing information analysis service for BriefReady."""

import json
import logging
from typing import Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    MissingInfoCategory,
    MissingInformationResponse,
    MissingInformationResult,
)
from app.services.llm_client import CompletionFn, call_json_llm

logger = logging.getLogger(__name__)

MISSING_INFO_SYSTEM_PROMPT = """You are a senior solutions architect reviewing a project request for EnCode 2027.
Evaluate whether the request provides sufficient details across these 10 areas:
1. user_roles
2. core_functionality
3. deliverables
4. timeline
5. budget
6. platform
7. integrations
8. security
9. performance_expectations
10. acceptance_criteria

CONTEXT-AWARENESS RULES:
1. Do NOT assume every area is mandatory for every project.
   For example, an offline single-user CLI tool may not need "integrations" or complex "user_roles",
   and an internal hackathon prototype may have "budget" as not applicable.
2. Place sufficiently specified areas in "covered_categories".
3. Place areas that are genuinely irrelevant for this project's context in "not_applicable_categories".
4. Place relevant areas that are absent or under-specified in "missing_items" with:
   - "category": one of the 10 exact category keys
   - "relevance": "critical" | "recommended" | "optional"
   - "status": "missing" | "partial"
   - "reason": why this detail is needed for this specific project
   - "suggested_question": clear question to ask the client

Return ONLY valid JSON matching this schema:
{
  "project_context_summary": "<1-2 sentence summary of project type and scope>",
  "covered_categories": ["<category>", ...],
  "not_applicable_categories": ["<category>", ...],
  "missing_items": [
    {
      "category": "<category>",
      "relevance": "critical" | "recommended" | "optional",
      "status": "missing" | "partial",
      "reason": "<context-specific reason>",
      "suggested_question": "<question for client>"
    }
  ]
}"""


class MissingInformationAnalyzer:
    """Evaluates project briefs for context-relevant missing or partial information."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        completion_fn: Optional[CompletionFn] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._completion_fn = completion_fn

    def _build_user_prompt(self, source_text: str, project_name: Optional[str]) -> str:
        header = f"Project Name: {project_name}\n\n" if project_name else ""
        return f"{header}Client Project Request:\n\"\"\"\n{source_text.strip()}\n\"\"\""

    def _deduplicate_categories(
        self, result: MissingInformationResult
    ) -> MissingInformationResult:
        """Ensure each category appears at most once across covered, N/A, and missing lists."""
        seen = set()
        dedup_missing = []
        for item in result.missing_items:
            if item.category not in seen:
                seen.add(item.category)
                dedup_missing.append(item)

        dedup_covered = []
        for cat in result.covered_categories:
            if cat not in seen:
                seen.add(cat)
                dedup_covered.append(cat)

        dedup_na = []
        for cat in result.not_applicable_categories:
            if cat not in seen:
                seen.add(cat)
                dedup_na.append(cat)

        # Ensure all 10 categories are accounted for; any omitted by LLM is treated as optional missing?
        # No, we preserve LLM context judgment, only deduplicating overlaps.
        return MissingInformationResult(
            project_context_summary=result.project_context_summary,
            covered_categories=dedup_covered,
            not_applicable_categories=dedup_na,
            missing_items=dedup_missing,
        )

    async def analyze(
        self,
        source_text: str,
        project_name: Optional[str] = None,
    ) -> MissingInformationResponse:
        """Analyze source_text for context-relevant missing project information."""
        if not source_text or len(source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(source_text, project_name)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=MISSING_INFO_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Missing information analysis",
        )

        try:
            parsed = json.loads(raw_json)
            validated = MissingInformationResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate missing information JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured missing-information JSON."
            ) from exc

        cleaned = self._deduplicate_categories(validated)
        return MissingInformationResponse(
            project_name=project_name,
            model_used=self.settings.LLM_MODEL,
            total_missing=len(cleaned.missing_items),
            analysis=cleaned,
        )
