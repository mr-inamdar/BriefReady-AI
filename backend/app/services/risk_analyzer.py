"""Project risk analysis service for BriefReady."""

import json
import logging
from typing import List, Optional

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException, ExternalServiceException
from app.schemas.analysis import (
    RiskAnalysisResponse,
    RiskAnalysisResult,
    RiskItem,
)
from app.services.llm_client import CompletionFn, call_json_llm, normalize_whitespace

logger = logging.getLogger(__name__)

RISK_SYSTEM_PROMPT = """You are a senior technical delivery manager and risk officer for EnCode 2027.
Analyze the client's project request for potential risks across these 7 categories:
1. scope_creep
2. unclear_deliverables
3. timeline_uncertainty
4. budget_uncertainty
5. technical_dependencies
6. communication_gaps
7. security_concerns

STRICT EVIDENCE & CERTAINTY RULES:
1. NEVER invent risks that have no basis in the source text.
2. "supporting_evidence" MUST be a verbatim quote from the source text.
3. Distinguish "certainty":
   - "confirmed": direct, explicit evidence in the source text proves the risk exists.
   - "potential": warning sign or ambiguity in the source text suggests a possible risk, not yet confirmed.
   Do NOT label something "confirmed" without strong, explicit evidence.

Return ONLY valid JSON matching this schema:
{
  "risks": [
    {
      "title": "<short risk title>",
      "category": "<one of the 7 category keys>",
      "description": "<clear description of the risk>",
      "supporting_evidence": "<exact verbatim quote from source>",
      "severity": "low" | "medium" | "high" | "critical",
      "certainty": "confirmed" | "potential",
      "potential_impact": "<impact on schedule, budget, quality, or security>",
      "recommended_mitigation": "<concrete action to reduce or monitor the risk>"
    }
  ]
}"""


class RiskAnalyzer:
    """Identifies grounded project risks and distinguishes confirmed vs potential risks."""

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
        risks: List[RiskItem],
        source_text: str,
    ) -> List[RiskItem]:
        """Drop any risk whose supporting_evidence does not appear in source_text."""
        normalized_source = normalize_whitespace(source_text)
        grounded: List[RiskItem] = []

        for risk in risks:
            evidence = normalize_whitespace(risk.supporting_evidence)
            if evidence and evidence in normalized_source:
                grounded.append(risk)
            else:
                logger.warning(
                    "Dropped ungrounded risk '%s': supporting_evidence not found in source.",
                    risk.title,
                )
        return grounded

    async def analyze(
        self,
        source_text: str,
        project_name: Optional[str] = None,
    ) -> RiskAnalysisResponse:
        """Analyze source_text for project risks and return structured mitigations."""
        if not source_text or len(source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        user_prompt = self._build_user_prompt(source_text, project_name)
        raw_json = await call_json_llm(
            settings=self.settings,
            system_prompt=RISK_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            completion_fn=self._completion_fn,
            operation_name="Risk analysis",
        )

        try:
            parsed = json.loads(raw_json)
            validated = RiskAnalysisResult.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.error("Failed to validate risk analysis JSON: %s", type(exc).__name__)
            raise ExternalServiceException(
                "AI provider returned invalid structured risk JSON."
            ) from exc

        grounded = self._verify_grounding(validated.risks, source_text)
        confirmed = sum(1 for r in grounded if r.certainty == "confirmed")
        potential = len(grounded) - confirmed

        return RiskAnalysisResponse(
            project_name=project_name,
            model_used=self.settings.LLM_MODEL,
            total_risks=len(grounded),
            confirmed_risks=confirmed,
            potential_risks=potential,
            risks=grounded,
        )
