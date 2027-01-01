"""CRUD service layer for users, projects, analyses, and generated briefs."""

from typing import List, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.models.workspace import (
    Ambiguity,
    Analysis,
    ClarificationQuestionRecord,
    GeneratedBrief,
    Project,
    Requirement,
    Risk,
    User,
)
from app.schemas.requirement import RequirementCategory
from app.schemas.workspace import (
    AnalysisSaveRequest,
    GeneratedBriefDocument,
    GeneratedBriefUpdateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    UserCreateRequest,
)


class ProjectCRUDService:
    """Encapsulates persistence for projects, analyses, and 14-section briefs."""

    def create_user(self, db: Session, payload: UserCreateRequest) -> User:
        """Create a user record if email is unique."""
        existing = db.scalar(select(User).where(User.email == payload.email))
        if existing is not None:
            raise BadRequestException(f"User with email '{payload.email}' already exists.")
        user = User(**payload.model_dump())
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def create_project(self, db: Session, payload: ProjectCreateRequest) -> Project:
        """Create a new project while preserving the original client input."""
        if payload.user_id is not None:
            user = db.get(User, payload.user_id)
            if user is None:
                raise NotFoundException("User", payload.user_id)

        project = Project(**payload.model_dump())
        db.add(project)
        db.commit()
        db.refresh(project)
        return self.get_project(db, project.id)

    def list_projects(
        self, db: Session, skip: int = 0, limit: int = 20
    ) -> Tuple[List[Project], int]:
        """Retrieve saved projects with pagination."""
        total = db.scalar(select(func.count()).select_from(Project)) or 0
        stmt = (
            select(Project)
            .options(
                selectinload(Project.analyses).selectinload(Analysis.requirements),
                selectinload(Project.analyses).selectinload(Analysis.ambiguities),
                selectinload(Project.analyses).selectinload(Analysis.risks),
                selectinload(Project.analyses).selectinload(
                    Analysis.clarification_questions
                ),
                selectinload(Project.briefs),
            )
            .order_by(Project.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        items = list(db.scalars(stmt).all())
        return items, total

    def get_project(self, db: Session, project_id: int) -> Project:
        """Retrieve a single project with its analyses and briefs."""
        stmt = (
            select(Project)
            .options(
                selectinload(Project.analyses).selectinload(Analysis.requirements),
                selectinload(Project.analyses).selectinload(Analysis.ambiguities),
                selectinload(Project.analyses).selectinload(Analysis.risks),
                selectinload(Project.analyses).selectinload(
                    Analysis.clarification_questions
                ),
                selectinload(Project.briefs),
            )
            .where(Project.id == project_id)
        )
        project = db.scalar(stmt)
        if project is None:
            raise NotFoundException("Project", project_id)
        return project

    def update_project(
        self, db: Session, project_id: int, payload: ProjectUpdateRequest
    ) -> Project:
        """Update editable project fields without modifying original_input."""
        project = self.get_project(db, project_id)
        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            setattr(project, field, value)
        db.commit()
        return self.get_project(db, project_id)

    def delete_project(self, db: Session, project_id: int) -> None:
        """Delete a project and cascade to all child analyses, findings, and briefs."""
        project = self.get_project(db, project_id)
        db.delete(project)
        db.commit()

    def save_analysis(
        self, db: Session, project_id: int, payload: AnalysisSaveRequest
    ) -> Analysis:
        """Persist an analysis run and its requirements, ambiguities, risks, and questions."""
        self.get_project(db, project_id)

        analysis = Analysis(
            project_id=project_id,
            model_used=payload.model_used,
            missing_information=(
                payload.missing_information.model_dump(mode="json")
                if payload.missing_information
                else {}
            ),
            conflicts=[c.model_dump(mode="json") for c in payload.conflicts],
        )
        db.add(analysis)
        db.flush()

        if payload.extracted_requirements is not None:
            for category in RequirementCategory:
                items = getattr(payload.extracted_requirements, category.value)
                for req in items:
                    db.add(
                        Requirement(
                            project_id=project_id,
                            analysis_id=analysis.id,
                            requirement_code=req.requirement_id,
                            description=req.description,
                            category=req.category.value,
                            supporting_text=req.supporting_text,
                            status=req.status,
                        )
                    )

        for amb in payload.ambiguities:
            db.add(
                Ambiguity(
                    project_id=project_id,
                    analysis_id=analysis.id,
                    original_phrase=amb.original_phrase,
                    supporting_sentence=amb.supporting_sentence,
                    reason=amb.reason,
                    required_information=amb.required_information,
                    suggested_clarification=amb.suggested_clarification,
                )
            )

        for risk in payload.risks:
            db.add(
                Risk(
                    project_id=project_id,
                    analysis_id=analysis.id,
                    title=risk.title,
                    category=risk.category.value,
                    description=risk.description,
                    supporting_evidence=risk.supporting_evidence,
                    severity=risk.severity,
                    certainty=risk.certainty,
                    potential_impact=risk.potential_impact,
                    recommended_mitigation=risk.recommended_mitigation,
                )
            )

        for q in payload.clarification_questions:
            db.add(
                ClarificationQuestionRecord(
                    project_id=project_id,
                    analysis_id=analysis.id,
                    question_code=q.question_id,
                    question_text=q.question_text,
                    related_requirement=q.related_requirement,
                    reason_for_asking=q.reason_for_asking,
                    priority=q.priority,
                    suggested_answer_type=q.suggested_answer_type,
                )
            )

        db.commit()
        stmt = (
            select(Analysis)
            .options(
                selectinload(Analysis.requirements),
                selectinload(Analysis.ambiguities),
                selectinload(Analysis.risks),
                selectinload(Analysis.clarification_questions),
            )
            .where(Analysis.id == analysis.id)
        )
        return db.scalar(stmt)  # type: ignore[return-value]

    def save_brief(
        self,
        db: Session,
        project_id: int,
        document: GeneratedBriefDocument,
        is_user_edited: bool = False,
    ) -> GeneratedBrief:
        """Save a 14-section generated project brief under a project."""
        project = self.get_project(db, project_id)
        next_version = (max((b.version for b in project.briefs), default=0)) + 1

        brief = GeneratedBrief(
            project_id=project_id,
            **document.model_dump(),
            is_user_edited=is_user_edited,
            version=next_version,
        )
        db.add(brief)
        db.commit()
        db.refresh(brief)
        return brief

    def _apply_brief_updates(
        self,
        db: Session,
        brief: GeneratedBrief,
        payload: GeneratedBriefUpdateRequest,
    ) -> GeneratedBrief:
        """Apply partial updates to a GeneratedBrief with optimistic-locking version check."""
        if (
            payload.expected_version is not None
            and brief.version != payload.expected_version
        ):
            raise ConflictException(
                f"Brief version conflict: expected v{payload.expected_version}, "
                f"but current version is v{brief.version}. Refresh before saving."
            )

        updates = payload.model_dump(exclude_unset=True, exclude={"expected_version"})
        for field, value in updates.items():
            setattr(brief, field, value)
        brief.is_user_edited = True
        brief.version += 1
        db.commit()
        db.refresh(brief)
        return brief

    def update_brief(
        self,
        db: Session,
        project_id: int,
        brief_id: int,
        payload: GeneratedBriefUpdateRequest,
    ) -> GeneratedBrief:
        """Apply user edits to a saved brief while preserving original_input."""
        self.get_project(db, project_id)
        brief = db.scalar(
            select(GeneratedBrief).where(
                GeneratedBrief.id == brief_id,
                GeneratedBrief.project_id == project_id,
            )
        )
        if brief is None:
            raise NotFoundException("ProjectBrief", brief_id)
        return self._apply_brief_updates(db, brief, payload)

    def update_brief_by_id(
        self,
        db: Session,
        brief_id: int,
        payload: GeneratedBriefUpdateRequest,
    ) -> GeneratedBrief:
        """Update a saved brief directly by brief_id with overwrite protection."""
        brief = db.get(GeneratedBrief, brief_id)
        if brief is None:
            raise NotFoundException("ProjectBrief", brief_id)
        return self._apply_brief_updates(db, brief, payload)
