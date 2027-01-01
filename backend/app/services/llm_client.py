"""Shared OpenAI-compatible JSON LLM client and text normalization helpers."""

import json
import logging
import re
from typing import Any, Awaitable, Callable, Dict, Optional

import httpx

from app.core.config import Settings
from app.core.exceptions import ExternalServiceException

logger = logging.getLogger(__name__)

CompletionFn = Callable[[str, str], Awaitable[str]]


def normalize_whitespace(text: str) -> str:
    """Collapse consecutive whitespace and lowercase for substring grounding checks."""
    return re.sub(r"\s+", " ", text).strip().lower()


async def call_json_llm(
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    completion_fn: Optional[CompletionFn] = None,
    temperature: float = 0.1,
    operation_name: str = "AI analysis",
) -> str:
    """Call an OpenAI-compatible chat completions endpoint with JSON mode."""
    if completion_fn is not None:
        return await completion_fn(system_prompt, user_prompt)

    if not settings.is_llm_configured:
        raise ExternalServiceException(
            message="LLM API key is not configured. Set LLM_API_KEY in your environment.",
            status_code=503,
        )

    url = f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY.get_secret_value()}",
        "Content-Type": "application/json",
    }
    payload: Dict[str, Any] = {
        "model": settings.LLM_MODEL,
        "temperature": temperature,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
    except httpx.TimeoutException as exc:
        logger.warning("%s timed out after %ss", operation_name, settings.LLM_TIMEOUT_SECONDS)
        raise ExternalServiceException(f"{operation_name} timed out.") from exc
    except httpx.HTTPStatusError as exc:
        logger.error("LLM API returned HTTP %s during %s", exc.response.status_code, operation_name)
        raise ExternalServiceException(
            f"AI provider returned status {exc.response.status_code}."
        ) from exc
    except httpx.HTTPError as exc:
        logger.error("LLM transport error during %s: %s", operation_name, type(exc).__name__)
        raise ExternalServiceException("Unable to reach AI provider.") from exc

    try:
        data = response.json()
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
        logger.error("Unexpected LLM response envelope during %s: %s", operation_name, type(exc).__name__)
        raise ExternalServiceException(
            "AI provider returned an unexpected response format."
        ) from exc
