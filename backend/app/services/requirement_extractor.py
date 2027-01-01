"""Core AI requirement extraction engine for BriefReady."""

import json
import logging
import re
from typing import Any, Awaitable, Callable, Dict, List, Optional

import httpx
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.requirement import (
    ExtractedRequirement,
    RequirementCategory,
    RequirementExtractionResponse,
    RequirementExtractionResult,
)

logger = logging.getLogger(__name__)

CompletionFn = Callable[[str, str], Awaitable[str]]

CATEGORY_LABELS: Dict[RequirementCategory, str] = {
    RequirementCategory.FUNCTIONAL: "Functional requirements",
    RequirementCategory.NON_FUNCTIONAL: "Non-functional requirements",
    RequirementCategory.OBJECTIVES: "Project objectives",
    RequirementCategory.DELIVERABLES: "Deliverables",
    RequirementCategory.STAKEHOLDERS: "Stakeholders",
    RequirementCategory.BUDGET: "Budget constraints",
    RequirementCategory.TIMELINE: "Timeline",
    RequirementCategory.TECHNOLOGY: "Technology preferences",
    RequirementCategory.DEPENDENCIES: "Project dependencies",
}

EXTRACTION_SYSTEM_PROMPT = """You are a senior business analyst and software architect for EnCode 2027.
Extract requirements and project scope details from the client's unstructured request and return ONLY valid JSON.

STRICT GROUNDING RULES:
1. NEVER invent, assume, or extrapolate requirements that are not supported by the source text.
2. Every extracted item MUST include a verbatim quote in "supporting_text" copied directly from the source text.
3. If a category has no supporting information in the source text, return an empty array [] for that category and explicitly record what is missing in "missing_information".
4. Set "status" to:
   - "confirmed": explicitly and unambiguously stated in the source text.
   - "inferred": reasonably implied by the supporting_text, though not phrased as a formal requirement.
   - "unclear": mentioned in the source text but ambiguous or incomplete.

Use sequential requirement IDs per category:
- functional_requirements: FR-001, FR-002, ...
- non_functional_requirements: NFR-001, NFR-002, ...
- project_objectives: OBJ-001, OBJ-002, ...
- deliverables: DEL-001, DEL-002, ...
- stakeholders: STK-001, STK-002, ...
- budget_constraints: BUD-001, BUD-002, ...
- timeline: TIM-001, TIM-002, ...
- technology_preferences: TECH-001, TECH-002, ...
- project_dependencies: DEP-001, DEP-002, ...

Each item in every category list MUST match:
{
  "requirement_id": "<ID>",
  "description": "<concise requirement description>",
  "category": "<exact category key name>",
  "supporting_text": "<exact verbatim quote from source>",
  "status": "confirmed" | "inferred" | "unclear"
}

Return JSON with these exact top-level keys:
{
  "functional_requirements": [...],
  "non_functional_requirements": [...],
  "project_objectives": [...],
  "deliverables": [...],
  "stakeholders": [...],
  "budget_constraints": [...],
  "timeline": [...],
  "technology_preferences": [...],
  "project_dependencies": [...],
  "missing_information": ["<category or missing detail explanation>", ...]
}"""


def _normalize_whitespace(text: str) -> str:
    """Collapse consecutive whitespace and lowercase for substring grounding checks."""
    return re.sub(r"\s+", " ", text).strip().lower()


class RequirementExtractor:
    """Extracts and validates structured project requirements from unstructured text."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        completion_fn: Optional[CompletionFn] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._completion_fn = completion_fn

    async def _call_llm(self, system_prompt: str, user_prompt: str) -> str:
        """Invoke the configured OpenAI-compatible LLM API with JSON mode."""
        if self._completion_fn is not None:
            return await self._completion_fn(system_prompt, user_prompt)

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
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }

        try:
            async with httpx.AsyncClient(timeout=self.settings.LLM_TIMEOUT_SECONDS) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
        except httpx.TimeoutException as exc:
            logger.warning(
                "Requirement extraction timed out after %ss",
                self.settings.LLM_TIMEOUT_SECONDS,
            )
            raise ExternalServiceException("AI requirement extraction timed out.") from exc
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
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            logger.error("Unexpected LLM response envelope: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned an unexpected response format."
            ) from exc

    def _build_user_prompt(self, source_text: str, project_name: Optional[str]) -> str:
        """Build the user prompt for requirement extraction."""
        header = f"Project Name: {project_name}\n\n" if project_name else ""
        return f"{header}Unstructured Client Project Request:\n\"\"\"\n{source_text.strip()}\n\"\"\""

    def _verify_grounding(
        self,
        result: RequirementExtractionResult,
        source_text: str,
    ) -> RequirementExtractionResult:
        """Ensure extracted items are grounded in source_text and missing categories are flagged."""
        normalized_source = _normalize_whitespace(source_text)
        missing_notes = list(result.missing_information)
        existing_missing_lower = " ".join(missing_notes).lower()

        updated_fields: Dict[str, List[ExtractedRequirement]] = {}
        for category in RequirementCategory:
            items: List[ExtractedRequirement] = getattr(result, category.value)
            grounded_items: List[ExtractedRequirement] = []
            for item in items:
                quote = _normalize_whitespace(item.supporting_text)
                if quote and quote in normalized_source:
                    # Normalize category to match the bucket it belongs to
                    if item.category != category:
                        item = item.model_copy(update={"category": category})
                    grounded_items.append(item)
                else:
                    logger.warning(
                        "Dropped ungrounded requirement %s (%s): supporting_text not found in source.",
                        item.requirement_id,
                        category.value,
                    )

            updated_fields[category.value] = grounded_items

            if not grounded_items and category.value not in existing_missing_lower:
                label = CATEGORY_LABELS[category]
                missing_notes.append(
                    f"{category.value}: No {label.lower()} were found in the source request."
                )

        return RequirementExtractionResult(
            **updated_fields,
            missing_information=missing_notes,
        )

    @staticmethod
    def count_extracted(result: RequirementExtractionResult) -> int:
        """Count total grounded requirements across all nine categories."""
        return sum(len(getattr(result, cat.value)) for cat in RequirementCategory)

    async def extract(
        self,
        source_text: str,
        project_name: Optional[str] = None,
    ) -> RequirementExtractionResponse:
        """Extract structured requirements from an unstructured client request."""
        if not source_text or len(source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(source_text, project_name)
        raw_json = await self._call_llm(EXTRACTION_SYSTEM_PROMPT, user_prompt)

        try:
            parsed = json.loads(raw_json)
            validated = RequirementExtractionResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate structured extraction output: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured requirement JSON."
            ) from exc

        grounded = self._verify_grounding(validated, source_text)
        return RequirementExtractionResponse(
            project_name=project_name,
            model_used=self.settings.LLM_MODEL,
            total_extracted=self.count_extracted(grounded),
            extraction=grounded,
        )
