"""Unified SD Seni Budaya curriculum builder (Rupa, Musik, Tari, Teater across Grades 1-6)."""

from __future__ import annotations

from typing import Any

from .arts_rupa_musik_sd import build_rupa_musik_units
from .arts_tari_teater_sd import build_tari_teater_units


def build_all_arts_units() -> list[dict[str, Any]]:
    """Build 336 SD Seni Budaya units (4 branches x 6 grades x 14 units)."""
    return [*build_rupa_musik_units(), *build_tari_teater_units()]
