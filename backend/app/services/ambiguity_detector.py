"""Ambiguity detection service for identifying vague phrases in project requests."""

import json
import logging
from typing import List, Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    AmbiguityDetectionResponse,
    AmbiguityDetectionResult,
    AmbiguityItem,
)
from app.services.llm_client import CompletionFn, call_json_llm, normalize_whitespace

logger = logging.getLogger(__name__)

AMBIGUITY_SYSTEM_PROMPT = """You are a senior technical business analyst for EnCode 2027.
Analyze the client's project request and identify vague, subjective, or unmeasurable phrases
such as (but not limited to):
- "user-friendly", "easy to use", "intuitive"
- "fast", "high performance", "real-time", "responsive"
- "secure", "safe", "privacy-preserving"
- "modern", "clean", "sleek"
- "scalable", "flexible", "robust", "reliable"

STRICT GROUNDING RULES:
1. Only report ambiguities that actually appear in the source text.
2. "original_phrase" MUST be an exact phrase from the source text.
3. "supporting_sentence" MUST be the verbatim sentence from the source text containing that phrase.
4. Do NOT invent phrases or sentences that are not in the source text.

Return ONLY valid JSON matching this schema:
{
  "ambiguities": [
    {
      "original_phrase": "<exact vague phrase from source>",
      "supporting_sentence": "<verbatim sentence from source>",
      "reason": "<why this phrase is ambiguous or unmeasurable>",
      "required_information": "<concrete metrics, criteria, or specs needed>",
      "suggested_clarification": "<clear question to ask the client>"
    }
  ]
}"""


class AmbiguityDetector:
    """Detects and validates vague/ambiguous phrases in unstructured project briefs."""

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
        items: List[AmbiguityItem],
        source_text: str,
    ) -> List[AmbiguityItem]:
        """Filter out any ambiguity items whose phrase or sentence is not in source_text."""
        normalized_source = normalize_whitespace(source_text)
        grounded: List[AmbiguityItem] = []

        for item in items:
            norm_phrase = normalize_whitespace(item.original_phrase)
            norm_sentence = normalize_whitespace(item.supporting_sentence)

            if (
                norm_phrase
                and norm_sentence
                and norm_sentence in normalized_source
                and norm_phrase in norm_sentence
            ):
                grounded.append(item)
            else:
                logger.warning(
                    "Dropped ungrounded ambiguity '%s': phrase or sentence not found in source.",
                    item.original_phrase,
                )
        return grounded

    async def detect(
        self,
        source_text: str,
        project_name: Optional[str] = None,
    ) -> AmbiguityDetectionResponse:
        """Detect ambiguous phrases in source_text and return structured clarifications."""
        if not source_text or len(source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(source_text, project_name)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=AMBIGUITY_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Ambiguity detection",
        )

        try:
            parsed = json.loads(raw_json)
            validated = AmbiguityDetectionResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate ambiguity detection JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured ambiguity JSON."
            ) from exc

        grounded_items = self._verify_grounding(validated.ambiguities, source_text)
        return AmbiguityDetectionResponse(
            project_name=project_name,
            model_used=self.settings.LLM_MODEL,
            total_ambiguities=len(grounded_items),
            ambiguities=grounded_items,
        )
