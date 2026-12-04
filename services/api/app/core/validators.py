"""Shared validation utilities for identifiers and API route lookups."""

from __future__ import annotations

from uuid import UUID


def is_valid_uuid(value: str | None) -> bool:
    """Return True if *value* is a well-formed UUID string."""
    if not value:
        return False
    try:
        UUID(str(value))
        return True
    except (ValueError, TypeError, AttributeError):
        return False
