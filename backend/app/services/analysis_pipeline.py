"""Unified 7-stage AI analysis pipeline orchestrating all BriefReady modules."""

import asyncio
from typing import Optional

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestException
from app.schemas.analysis import QuestionGenerationRequest
from app.schemas.workspace import (
    BriefGenerateRequest,
    UnifiedAnalysisRequest,
    UnifiedAnalysisResponse,
)
from app.services.ambiguity_detector import AmbiguityDetector
from app.services.brief_generator import BriefGenerator
from app.services.conflict_detector import ConflictDetector
from app.services.missing_information import MissingInformationAnalyzer
from app.services.question_generator import QuestionGenerator
from app.services.requirement_extractor import RequirementExtractor
from app.services.risk_analyzer import RiskAnalyzer


class AnalysisPipeline:
    """Runs the complete BriefReady intelligence pipeline end-to-end."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        requirement_extractor: Optional[RequirementExtractor] = None,
        ambiguity_detector: Optional[AmbiguityDetector] = None,
        missing_info_analyzer: Optional[MissingInformationAnalyzer] = None,
        conflict_detector: Optional[ConflictDetector] = None,
        risk_analyzer: Optional[RiskAnalyzer] = None,
        question_generator: Optional[QuestionGenerator] = None,
        brief_generator: Optional[BriefGenerator] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.requirement_extractor = requirement_extractor or RequirementExtractor(self.settings)
        self.ambiguity_detector = ambiguity_detector or AmbiguityDetector(self.settings)
        self.missing_info_analyzer = missing_info_analyzer or MissingInformationAnalyzer(
            self.settings
        )
        self.conflict_detector = conflict_detector or ConflictDetector(self.settings)
        self.risk_analyzer = risk_analyzer or RiskAnalyzer(self.settings)
        self.question_generator = question_generator or QuestionGenerator(self.settings)
        self.brief_generator = brief_generator or BriefGenerator(self.settings)

    async def run(self, payload: UnifiedAnalysisRequest) -> UnifiedAnalysisResponse:
        """Execute all 7 stages in order (with independent stages 1-5 run concurrently)."""
        if not payload.source_text or len(payload.source_text.strip()) < 20:
            raise BadRequestException(
                "Source text must contain at least 20 non-whitespace characters."
            )

        # Stages 1-5 depend only on source_text and project_name; run concurrently.
        req_res, amb_res, missing_res, conf_res, risk_res = await asyncio.gather(
            self.requirement_extractor.extract(payload.source_text, payload.project_name),
            self.ambiguity_detector.detect(payload.source_text, payload.project_name),
            self.missing_info_analyzer.analyze(payload.source_text, payload.project_name),
            self.conflict_detector.detect(payload.source_text, payload.project_name),
            self.risk_analyzer.analyze(payload.source_text, payload.project_name),
        )

        # Stage 6: Clarification Question Generation
        question_req = QuestionGenerationRequest(
            project_name=payload.project_name,
            source_text=payload.source_text,
            extracted_requirements=req_res.extraction,
            ambiguities=amb_res.ambiguities,
            missing_information=missing_res.analysis,
            conflicts=conf_res.conflicts,
            risks=risk_res.risks,
        )
        # Ensure at least one finding exists before calling QuestionGenerator
        if self.question_generator._has_analysis_inputs(question_req):
            questions_res = await self.question_generator.generate(question_req)
            questions = questions_res.questions
        else:
            questions = []

        # Stage 7: Complete 14-section Brief Generation
        brief_req = BriefGenerateRequest(
            project_title=payload.project_name,
            source_text=payload.source_text,
            extracted_requirements=req_res.extraction,
            ambiguities=amb_res.ambiguities,
            missing_information=missing_res.analysis,
            conflicts=conf_res.conflicts,
            risks=risk_res.risks,
            clarification_questions=questions,
            user_edits_notes=payload.user_edits_notes,
        )
        brief_doc = await self.brief_generator.generate(brief_req)

        return UnifiedAnalysisResponse(
            project_id=payload.project_id,
            project_name=payload.project_name,
            model_used=self.settings.LLM_MODEL,
            requirements=req_res.extraction,
            ambiguities=amb_res.ambiguities,
            missing_information=missing_res.analysis,
            conflicts=conf_res.conflicts,
            risks=risk_res.risks,
            clarification_questions=questions,
            generated_brief=brief_doc,
        )
