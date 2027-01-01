"""Common API schemas for health checks and standardized error responses."""

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Health-check response payload."""

    status: str = Field(..., examples=["healthy"])
    app_name: str = Field(..., examples=["BriefReady API"])
    version: str = Field(..., examples=["0.1.0"])
    environment: str = Field(..., examples=["development"])
    database: str = Field(..., examples=["connected"])
    llm_configured: bool = Field(..., examples=[False])
    timestamp: datetime


class ErrorDetail(BaseModel):
    """Structured error detail object."""

    code: str = Field(..., examples=["VALIDATION_ERROR"])
    message: str = Field(..., examples=["Request validation failed."])
    details: Optional[Any] = None


class ErrorResponse(BaseModel):
    """Standardized error envelope returned by all exception handlers."""

    success: bool = Field(default=False, examples=[False])
    error: ErrorDetail
