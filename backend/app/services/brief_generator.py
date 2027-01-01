"""Complete 14-section project brief generator for BriefReady."""

import json
import logging
from typing import Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.workspace import BriefGenerateRequest, GeneratedBriefDocument
from app.services.llm_client import CompletionFn, call_json_llm, normalize_whitespace

logger = logging.getLogger(__name__)

BRIEF_GENERATOR_SYSTEM_PROMPT = """You are a senior solutions architect compiling a complete,
client-ready Project Brief for EnCode 2027.

Generate a structured JSON document with ALL 14 sections:
1. project_title
2. project_overview
3. business_objectives
4. functional_requirements
5. non_functional_requirements
6. deliverables
7. included_scope
8. excluded_scope
9. assumptions
10. dependencies
11. timeline
12. risks
13. pending_decisions
14. acceptance_criteria

CRITICAL INTEGRITY RULES:
1. Base all confirmed requirements, deliverables, and timeline items strictly on the original
   client request and confirmed extracted requirements.
2. NEVER turn unresolved clarification questions, ambiguities, or missing information into
   confirmed functional or non-functional requirements. Keep them in "pending_decisions".
3. Incorporate any provided "user_edits_notes" cleanly without altering the factual basis.
4. If a section has no confirmed items yet, return [] (and add a corresponding item to "pending_decisions" if clarification is needed).

Return ONLY valid JSON matching:
{
  "project_title": "<string>",
  "project_overview": "<string>",
  "business_objectives": ["<string>", ...],
  "functional_requirements": ["<string>", ...],
  "non_functional_requirements": ["<string>", ...],
  "deliverables": ["<string>", ...],
  "included_scope": ["<string>", ...],
  "excluded_scope": ["<string>", ...],
  "assumptions": ["<string>", ...],
  "dependencies": ["<string>", ...],
  "timeline": ["<string>", ...],
  "risks": ["<string>", ...],
  "pending_decisions": ["<string>", ...],
  "acceptance_criteria": ["<string>", ...]
}"""


class BriefGenerator:
    """Generates a complete 14-section project brief from client input and analysis findings."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        completion_fn: Optional[CompletionFn] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._completion_fn = completion_fn

    def _build_user_prompt(self, payload: BriefGenerateRequest) -> str:
        context = {
            "project_title": payload.project_title,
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
            "unresolved_clarification_questions": [
                q.model_dump(mode="json") for q in payload.clarification_questions
            ],
            "user_edits_notes": payload.user_edits_notes,
        }
        return (
            f"Original Client Request:\n\"\"\"\n{payload.source_text.strip()}\n\"\"\"\n\n"
            f"Structured Analysis Context:\n{json.dumps(context, indent=2)}"
        )

    def _preserve_unresolved_questions(
        self,
        doc: GeneratedBriefDocument,
        payload: BriefGenerateRequest,
    ) -> GeneratedBriefDocument:
        """Ensure unresolved clarification questions appear in pending_decisions."""
        if not payload.clarification_questions:
            return doc

        existing_norm = {normalize_whitespace(p) for p in doc.pending_decisions}
        updated_pending = list(doc.pending_decisions)

        for q in payload.clarification_questions:
            label = f"[{q.question_id} | {q.priority}] {q.question_text}"
            q_norm = normalize_whitespace(q.question_text)
            if not any(q_norm in item for item in existing_norm):
                updated_pending.append(label)
                existing_norm.add(normalize_whitespace(label))

        return doc.model_copy(update={"pending_decisions": updated_pending})

    async def generate(self, payload: BriefGenerateRequest) -> GeneratedBriefDocument:
        """Generate and validate a complete 14-section project brief."""
        if not payload.source_text or len(payload.source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(payload)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=BRIEF_GENERATOR_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Brief generation",
        )

        try:
            parsed = json.loads(raw_json)
            validated = GeneratedBriefDocument.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate generated brief JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured project brief JSON."
            ) from exc

        return self._preserve_unresolved_questions(validated, payload)
