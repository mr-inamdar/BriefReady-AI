"""AI clarification question generator for BriefReady."""

import json
import logging
from typing import Dict, List, Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    ClarificationQuestion,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
    QuestionGenerationResult,
)
from app.services.llm_client import CompletionFn, call_json_llm, normalize_whitespace

logger = logging.getLogger(__name__)

PRIORITY_ORDER: Dict[str, int] = {
    "Critical": 0,
    "High": 1,
    "Medium": 2,
    "Low": 3,
}

QUESTION_SYSTEM_PROMPT = """You are a senior solutions consultant preparing client clarification questions for EnCode 2027.
Given the original client request and the structured analysis findings (extracted requirements,
ambiguities, missing information, conflicts, and risks), generate a prioritised list of client
clarification questions.

STRICT QUALITY RULES:
1. Questions MUST be simple, professional, specific, and directly relevant to the original request.
2. NEVER repeat or ask overlapping questions about the same topic.
3. NEVER ask questions whose answers are already clearly stated in the original client request.
4. Prioritise based on delivery impact:
   - "Critical": blocks architecture, resolves an established contradiction, or addresses severe security/scope/deadline risk.
   - "High": resolves key ambiguity or critical missing requirement needed before estimation.
   - "Medium": clarifies recommended details, secondary workflows, or potential risks.
   - "Low": nice-to-have polish or optional preferences.
5. Include "suggested_answer_type" where appropriate (e.g., "date", "numeric_range", "multiple_choice", "yes_no", "short_text", "list").

Return ONLY valid JSON matching this schema:
{
  "questions": [
    {
      "question_id": "Q-001",
      "question_text": "<clear, specific question for the client>",
      "related_requirement": "<requirement ID, category, or topic>",
      "reason_for_asking": "<concise explanation of why this is needed>",
      "priority": "Critical" | "High" | "Medium" | "Low",
      "suggested_answer_type": "<optional answer format hint or null>"
    }
  ]
}"""


class QuestionGenerator:
    """Generates prioritised, non-repetitive client clarification questions."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        completion_fn: Optional[CompletionFn] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._completion_fn = completion_fn

    @staticmethod
    def _has_analysis_inputs(payload: QuestionGenerationRequest) -> bool:
        """Return True if at least one analysis input section contains data."""
        has_reqs = payload.extracted_requirements is not None
        has_missing = (
            payload.missing_information is not None
            and len(payload.missing_information.missing_items) > 0
        )
        return any(
            [
                has_reqs,
                len(payload.ambiguities) > 0,
                has_missing,
                len(payload.conflicts) > 0,
                len(payload.risks) > 0,
            ]
        )

    def _build_user_prompt(self, payload: QuestionGenerationRequest) -> str:
        """Serialize original request and analysis findings into a structured prompt."""
        findings = {
            "extracted_requirements": (
                payload.extracted_requirements.model_dump(mode="json")
                if payload.extracted_requirements
                else None
            ),
            "ambiguities": [a.model_dump(mode="json") for a in payload.ambiguities],
            "missing_information": (
                payload.missing_information.model_dump(mode="json")
                if payload.missing_information
                else None
            ),
            "conflicts": [c.model_dump(mode="json") for c in payload.conflicts],
            "risks": [r.model_dump(mode="json") for r in payload.risks],
        }
        header = f"Project Name: {payload.project_name}\n\n" if payload.project_name else ""
        return (
            f"{header}"
            f"Original Client Request (do NOT ask about details already answered here):\n"
            f"\"\"\"\n{payload.source_text.strip()}\n\"\"\"\n\n"
            f"Analysis Findings:\n{json.dumps(findings, indent=2)}"
        )

    def _deduplicate_and_prioritise(
        self,
        questions: List[ClarificationQuestion],
    ) -> List[ClarificationQuestion]:
        """Remove duplicate questions, sort by priority, and assign sequential IDs."""
        seen_texts = set()
        unique: List[ClarificationQuestion] = []
        for q in questions:
            norm = normalize_whitespace(q.question_text)
            if norm not in seen_texts:
                seen_texts.add(norm)
                unique.append(q)

        unique.sort(key=lambda q: PRIORITY_ORDER.get(q.priority, 99))

        return [
            q.model_copy(update={"question_id": f"Q-{idx:03d}"})
            for idx, q in enumerate(unique, start=1)
        ]

    async def generate(
        self,
        payload: QuestionGenerationRequest,
    ) -> QuestionGenerationResponse:
        """Generate prioritised client clarification questions from analysis findings."""
        if not payload.source_text or len(payload.source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )
        if not self._has_analysis_inputs(payload):
            raise BadRequestException(
                "Provide at least one analysis input (extracted_requirements, ambiguities, "
                "missing_information, conflicts, or risks) to generate questions."
            )

        user_prompt = self._build_user_prompt(payload)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=QUESTION_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Question generation",
        )

        try:
            parsed = json.loads(raw_json)
            validated = QuestionGenerationResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate question generation JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured question JSON."
            ) from exc

        prioritised = self._deduplicate_and_prioritise(validated.questions)
        return QuestionGenerationResponse(
            project_name=payload.project_name,
            model_used=self.settings.LLM_MODEL,
            total_questions=len(prioritised),
            questions=prioritised,
        )
