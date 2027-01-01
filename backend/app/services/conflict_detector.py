"""Conflict and contradiction detection service for BriefReady."""

import json
import logging
from typing import List, Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    ConflictDetectionResponse,
    ConflictDetectionResult,
    ConflictItem,
)
from app.services.llm_client import CompletionFn, call_json_llm, normalize_whitespace

logger = logging.getLogger(__name__)

CONFLICT_SYSTEM_PROMPT = """You are a senior requirements engineer auditing a client request for EnCode 2027.
Identify internal inconsistencies across these 5 conflict types:
1. contradictory_requirements
2. incompatible_expectations
3. conflicting_deadlines
4. unclear_priorities
5. contradictory_constraints

STRICT EVIDENCE & CERTAINTY RULES:
1. Both "statement_a" and "statement_b" MUST be verbatim quotes from the source text.
2. Do NOT invent conflicts or fabricate quotes. If no conflicts exist, return {"conflicts": []}.
3. Distinguish "certainty":
   - "established": a direct, logical contradiction between statement_a and statement_b (e.g., two incompatible deadlines or mutually exclusive requirements).
   - "possible": a potential tension or trade-off that may conflict depending on unstated details.
   Do NOT label a possible tension as "established".

Return ONLY valid JSON matching this schema:
{
  "conflicts": [
    {
      "conflict_type": "<one of the 5 conflict_type keys>",
      "statement_a": "<exact verbatim quote 1>",
      "statement_b": "<exact verbatim quote 2>",
      "explanation": "<why these two statements contradict or create tension>",
      "certainty": "established" | "possible",
      "severity": "low" | "medium" | "high" | "critical",
      "resolution_suggestion": "<how to clarify or resolve with the client>"
    }
  ]
}"""


class ConflictDetector:
    """Detects grounded contradictions and tensions in unstructured project requests."""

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

    def _verify_grounding(
        self,
        conflicts: List[ConflictItem],
        source_text: str,
    ) -> List[ConflictItem]:
        """Drop any conflict unless both statements are distinct and present in source_text."""
        normalized_source = normalize_whitespace(source_text)
        grounded: List[ConflictItem] = []

        for conflict in conflicts:
            stmt_a = normalize_whitespace(conflict.statement_a)
            stmt_b = normalize_whitespace(conflict.statement_b)
            if (
                stmt_a
                and stmt_b
                and stmt_a != stmt_b
                and stmt_a in normalized_source
                and stmt_b in normalized_source
            ):
                grounded.append(conflict)
            else:
                logger.warning(
                    "Dropped ungrounded conflict (%s): statements not found in source.",
                    conflict.conflict_type.value,
                )
        return grounded

    async def detect(
        self,
        source_text: str,
        project_name: Optional[str] = None,
    ) -> ConflictDetectionResponse:
        """Detect contradictions and tensions in source_text."""
        if not source_text or len(source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(source_text, project_name)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=CONFLICT_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Conflict detection",
        )

        try:
            parsed = json.loads(raw_json)
            validated = ConflictDetectionResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate conflict detection JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured conflict JSON."
            ) from exc

        grounded = self._verify_grounding(validated.conflicts, source_text)
        established = sum(1 for c in grounded if c.certainty == "established")
        possible = len(grounded) - established

        return ConflictDetectionResponse(
            project_name=project_name,
            model_used=self.settings.LLM_MODEL,
            total_conflicts=len(grounded),
            established_conflicts=established,
            possible_conflicts=possible,
            conflicts=grounded,
        )
