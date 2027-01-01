"""Logging configuration for BriefReady."""

import logging
import sys


def configure_logging(debug: bool = False) -> None:
    """Configure application-wide logging without exposing sensitive data."""
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
        force=True,
    )
    # Keep third-party HTTP/DB loggers quieter unless explicitly needed
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
