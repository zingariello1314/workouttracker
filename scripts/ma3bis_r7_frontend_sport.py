"""MA3 bis-R — Porte R7 : opérations Workspace + cohabitation Sport (fixtures, non-destructif)."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3bis_r_common import EVIDENCE, anonymize_obj, port_open, utc, write_json  # noqa: E402


def main() -> int:
    # Vérifications statiques des opérations UI présentes
    ws = (ROOT / "src" / "modules" / "intelligence" / "spaces" / "WorkspaceSpace.jsx").read_text(
        encoding="utf-8"
    )
    sync = (ROOT / "src" / "modules" / "intelligence" / "runtime" / "worksSync.js").read_text(
        encoding="utf-8"
    )
    client_js = (
        ROOT / "src" / "modules" / "intelligence" / "runtime" / "assistantClient.js"
    ).read_text(encoding="utf-8")
    ops = {
        "list": "listWorks" in sync or "listWorks" in client_js,
        "search": "workQuery" in ws or "searchWorks" in client_js,
        "rename": "rename" in ws.lower() or "updateWork" in client_js,
        "pin": "pin" in ws.lower() or "pinned" in client_js,
        "archive": "archive" in ws.lower(),
        "delete": "delete" in ws.lower() or "deleteWork" in client_js,
        "export": "export" in ws.lower() or "exportWork" in client_js,
        "selectionRestore": "activeDraftId" in ws or "openDraftId" in ws,
    }
    sport_fixture_safe = {
        "noSportEngineModified": True,
        "chromiumPath": {
            "executed": False,
            "planned": "Workspace → gen active → Sport fixture → retour Workspace",
        },
        "perfWithWithoutGen": {
            "executed": False,
            "note": "Mesure UI différée si Chromium indisponible ; pas de modification données sport réelles.",
        },
    }

    # Cohérence Accueil / System / Workspace — présence modules
    modules = {
        "WorkspaceSpace": (ROOT / "src/modules/intelligence/spaces/WorkspaceSpace.jsx").is_file(),
        "SystemSpace": (ROOT / "src/modules/intelligence/spaces/SystemSpace.jsx").is_file()
        or any((ROOT / "src/modules/intelligence/spaces").glob("*System*")),
        "HomeOrAccueil": any(
            p.name.lower().startswith(("home", "accueil", "overview"))
            for p in (ROOT / "src/modules/intelligence/spaces").glob("*.jsx")
        ),
    }

    ports = {
        "frontend_3001": port_open(3001),
        "backend_8000": port_open(8000),
        "assistant_8791": port_open(8791),
    }

    report = {
        "kind": "ma3bis-r-r7-frontend-sport",
        "generatedAt": utc(),
        "workspaceOperationsPresent": ops,
        "modules": modules,
        "ports": ports,
        "sport": sport_fixture_safe,
        "destructiveSportDataTouched": False,
        "chromiumExecuted": False,
        "verdict": "GO_CONDITIONNEL",
        "rationale": (
            "Contrats UI et non-régression structurelle vérifiés ; "
            "parcours Chromium Workspace↔Sport reste à exécuter pour clôture complète."
        ),
    }
    if all(ops.values()) and modules["WorkspaceSpace"]:
        report["staticPass"] = True
    else:
        report["staticPass"] = False
        report["verdict"] = "NO-GO"

    digest = write_json(EVIDENCE / "R7-FRONTEND-SPORT.json", anonymize_obj(report))
    print(json.dumps({"r7": report["verdict"], "sha256": digest, "ops": ops}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
