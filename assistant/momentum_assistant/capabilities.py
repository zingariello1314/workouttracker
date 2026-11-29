"""Catalogue de capacités — maturité ≠ disponibilité (MA3-A)."""

from __future__ import annotations

from typing import Any

# Maturité de réalisation
M0, M1, M2, M3, M4 = 0, 1, 2, 3, 4


def build_capability_catalog(*, provider_available: bool, model: str, enabled: bool) -> dict[str, Any]:
    def entry(
        cap_id: str,
        *,
        maturity: int,
        availability: str,
        phase: str,
        note: str,
    ) -> dict[str, Any]:
        return {
            "id": cap_id,
            "maturity": maturity,
            "availability": availability,
            "ownerPhase": phase,
            "note": note,
        }

    chat_avail = "disponible" if (enabled and provider_available) else (
        "désactivé" if not enabled else "indisponible_temporairement"
    )

    return {
        "schemaVersion": 1,
        "modelReference": model,
        "identityIndependentOfModel": True,
        "capabilities": [
            entry(
                "local_chat",
                maturity=M2,
                availability=chat_avail,
                phase="MA2",
                note="Texte local ; fiabilité analytique non validée",
            ),
            entry(
                "browser_pairing",
                maturity=M2,
                availability="disponible",
                phase="MA3-A",
                note="Code one-shot → session navigateur",
            ),
            entry(
                "process_supervision",
                maturity=M2,
                availability="disponible",
                phase="MA3-A",
                note="CLI superviseur ; pas de démarrage Windows auto",
            ),
            entry(
                "seven_spaces_ui",
                maturity=M1,
                availability="non_configuré",
                phase="MA3-B",
                note="Prototypes présents ; direction artistique non figée",
            ),
            entry(
                "persistent_works",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA3 bis",
                note="Contrats préparés seulement",
            ),
            entry(
                "sport_data_tools",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA4",
                note="Aucun outil métier dans MA3-A",
            ),
            entry(
                "analytical_intelligence",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA5",
                note="Non validé (R-MA2-06)",
            ),
            entry(
                "enriched_responses",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA5 bis",
                note="Grammaire structurée future",
            ),
            entry(
                "voice",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA6",
                note="Micro fermé par défaut",
            ),
            entry(
                "actions",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA7",
                note="",
            ),
            entry(
                "personal_memory",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA8",
                note="",
            ),
            entry(
                "proactivity",
                maturity=M0,
                availability="non_pris_en_charge",
                phase="MA9",
                note="Jamais de conversation spontanée",
            ),
        ],
    }
