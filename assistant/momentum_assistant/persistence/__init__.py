"""Persistance durable des travaux Momentum Assistant (MA3 bis)."""

from .works_store import WorksStore, SCHEMA_VERSION

__all__ = ["WorksStore", "SCHEMA_VERSION"]
