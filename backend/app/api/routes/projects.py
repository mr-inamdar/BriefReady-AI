"""REST endpoints for project workspaces, saved analyses, and 14-section briefs."""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.common import ErrorResponse
from app.schemas.workspace import (
    AnalysisRecordResponse,
    AnalysisSaveRequest,
    BriefGenerateRequest,
    GeneratedBriefDocument,
    GeneratedBriefResponse,
    GeneratedBriefUpdateRequest,
    ProjectCreateRequest,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
    UserCreateRequest,
    UserResponse,
)
from app.services.brief_generator import BriefGenerator
from app.services.project_crud import ProjectCRUDService

router = APIRouter(prefix="/projects", tags=["Projects"])
briefs_direct_router = APIRouter(prefix="/briefs", tags=["Projects"])


def get_project_crud() -> ProjectCRUDService:
    """Dependency provider for ProjectCRUDService."""
    return ProjectCRUDService()


def get_brief_generator() -> BriefGenerator:
    """Dependency provider for BriefGenerator."""
    return BriefGenerator()


@router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a platform user",
    responses={400: {"model": ErrorResponse, "description": "Duplicate Email"}},
)
def create_user(
    payload: UserCreateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> UserResponse:
    """Create a user who can own project workspaces."""
    user = crud.create_user(db, payload)
    return UserResponse.model_validate(user)


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new project",
    responses={
        404: {"model": ErrorResponse, "description": "Owner User Not Found"},
        422: {"model": ErrorResponse, "description": "Validation Error"},
    },
)
def create_project(
    payload: ProjectCreateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> ProjectResponse:
    """Create a project workspace while preserving the original client input."""
    project = crud.create_project(db, payload)
    return ProjectResponse.model_validate(project)


@router.get(
    "",
    response_model=ProjectListResponse,
    summary="Retrieve saved projects",
)
def list_projects(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> ProjectListResponse:
    """Retrieve paginated saved projects."""
    items, total = crud.list_projects(db, skip=skip, limit=limit)
    return ProjectListResponse(
        items=[ProjectResponse.model_validate(item) for item in items],
        total=total,
    )


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Retrieve a project by ID",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> ProjectResponse:
    """Retrieve a project along with its saved analyses and generated briefs."""
    project = crud.get_project(db, project_id)
    return ProjectResponse.model_validate(project)


@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Update project metadata (PUT)",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Update project metadata",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
def update_project(
    project_id: int,
    payload: ProjectUpdateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> ProjectResponse:
    """Update editable project fields while preserving original_input."""
    project = crud.update_project(db, project_id, payload)
    return ProjectResponse.model_validate(project)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a project",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> Response:
    """Delete a project and cascade to all child analyses, findings, and briefs."""
    crud.delete_project(db, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{project_id}/analysis",
    response_model=AnalysisRecordResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save an AI analysis run for a project",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
def save_analysis(
    project_id: int,
    payload: AnalysisSaveRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> AnalysisRecordResponse:
    """Persist extracted requirements, ambiguities, risks, conflicts, and questions."""
    analysis = crud.save_analysis(db, project_id, payload)
    return AnalysisRecordResponse.model_validate(analysis)


@router.post(
    "/{project_id}/brief",
    response_model=GeneratedBriefResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a 14-section project brief",
    responses={404: {"model": ErrorResponse, "description": "Project Not Found"}},
)
def save_brief(
    project_id: int,
    payload: GeneratedBriefDocument,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> GeneratedBriefResponse:
    """Save a structured 14-section project brief under a project."""
    brief = crud.save_brief(db, project_id, payload, is_user_edited=False)
    return GeneratedBriefResponse.model_validate(brief)


@router.post(
    "/{project_id}/brief/generate",
    response_model=GeneratedBriefResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate and save a 14-section project brief",
    responses={
        404: {"model": ErrorResponse, "description": "Project Not Found"},
        502: {"model": ErrorResponse, "description": "Upstream LLM Error"},
        503: {"model": ErrorResponse, "description": "LLM Not Configured"},
    },
)
async def generate_and_save_brief(
    project_id: int,
    payload: BriefGenerateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
    generator: BriefGenerator = Depends(get_brief_generator),
) -> GeneratedBriefResponse:
    """Generate a complete 14-section project brief with AI and persist it."""
    crud.get_project(db, project_id)
    document = await generator.generate(payload)
    brief = crud.save_brief(db, project_id, document, is_user_edited=False)
    return GeneratedBriefResponse.model_validate(brief)


@router.patch(
    "/{project_id}/briefs/{brief_id}",
    response_model=GeneratedBriefResponse,
    summary="Update a saved project brief with user edits",
    responses={404: {"model": ErrorResponse, "description": "Project or Brief Not Found"}},
)
def update_brief(
    project_id: int,
    brief_id: int,
    payload: GeneratedBriefUpdateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> GeneratedBriefResponse:
    """Apply user edits to a saved project brief while preserving original_input."""
    brief = crud.update_brief(db, project_id, brief_id, payload)
    return GeneratedBriefResponse.model_validate(brief)


@briefs_direct_router.put(
    "/{brief_id}",
    response_model=GeneratedBriefResponse,
    summary="Update a saved project brief by ID",
    responses={
        404: {"model": ErrorResponse, "description": "Brief Not Found"},
        409: {"model": ErrorResponse, "description": "Version Conflict"},
    },
)
def update_brief_direct(
    brief_id: int,
    payload: GeneratedBriefUpdateRequest,
    db: Session = Depends(get_db),
    crud: ProjectCRUDService = Depends(get_project_crud),
) -> GeneratedBriefResponse:
    """Update a saved brief by ID with optional expected_version overwrite protection."""
    brief = crud.update_brief_by_id(db, brief_id, payload)
    return GeneratedBriefResponse.model_validate(brief)
