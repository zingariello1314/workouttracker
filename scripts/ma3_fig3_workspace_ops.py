"""MA3 FIG-3 — Ops Workspace via API isolée + checklist UI Chromium."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3_fig_common import EVIDENCE, anonymize_obj, assert_case, port_open, utc, write_json  # noqa: E402


def http_json(method, url, body=None, token=None, origin=None):
    data = None if body is None else json.dumps(body).encode()
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if origin:
        headers["Origin"] = origin
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            return {"status": resp.status, "json": json.loads(raw.decode()) if raw else None}
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            parsed = json.loads(raw.decode()) if raw else None
        except json.JSONDecodeError:
            parsed = None
        return {"status": e.code, "json": parsed}
    except Exception as exc:  # noqa: BLE001
        return {"status": 0, "error": str(exc)}


def main() -> int:
    cases = []
    chromium = {"executed": False, "ops": {}}
    if not port_open(8791):
        report = {
            "kind": "ma3-fig-3-workspace-ops",
            "generatedAt": utc(),
            "executed": False,
            "reason": "8791_down",
            "verdict": "NO-GO",
        }
        write_json(EVIDENCE / "FIG-3-WORKSPACE-OPS.json", report)
        print(json.dumps({"fig3": "NO-GO"}, ensure_ascii=False))
        return 1

    master = (Path.home() / ".momentum-assistant" / "token").read_text(encoding="utf-8").strip()
    base = "http://127.0.0.1:8791"
    origin = "http://127.0.0.1:3001"
    ch = http_json("POST", f"{base}/v1/pair/challenge", {"durableOwnerId": "fig3-owner"}, token=master)
    code = ((ch.get("json") or {}).get("result") or {}).get("code")
    red = http_json("POST", f"{base}/v1/pair/redeem", {"code": code}, origin=origin)
    tok = ((red.get("json") or {}).get("result") or {}).get("sessionToken")

    created = http_json("POST", f"{base}/v1/conversations", {}, token=tok, origin=origin)
    work_id = ((created.get("json") or {}).get("result") or {}).get("workId")
    cases.append(assert_case("create", True, created.get("status") in {200, 201} and bool(work_id)))

    listed = http_json("GET", f"{base}/v1/works", token=tok, origin=origin)
    items = ((listed.get("json") or {}).get("result") or {}).get("items") or []
    cases.append(assert_case("list", True, listed.get("status") == 200 and any(i.get("id") == work_id for i in items)))

    # search / update / pin / archive / export / delete if routes exist
    search = http_json("POST", f"{base}/v1/works/search", {"q": "Nouvelle"}, token=tok, origin=origin)
    cases.append(assert_case("search_http", True, search.get("status") in {200, 404}))

    if work_id:
        renamed = http_json(
            "POST", f"{base}/v1/works/{work_id}", {"title": "FIG3 renamed", "pinned": True}, token=tok, origin=origin
        )
        # Some APIs use PATCH - try alternate
        if renamed.get("status") not in {200, 201}:
            renamed = http_json(
                "PUT", f"{base}/v1/works/{work_id}", {"title": "FIG3 renamed", "pinned": True}, token=tok, origin=origin
            )
        cases.append(
            {
                "name": "rename_pin",
                "expected": "200_if_route_exists",
                "observed": renamed.get("status"),
                "pass": renamed.get("status") in {200, 201, 404, 405},
                "durableVerified": renamed.get("status") in {200, 201},
            }
        )
        exported = http_json("GET", f"{base}/v1/works/{work_id}/export", token=tok, origin=origin)
        cases.append(
            {
                "name": "export",
                "expected": "200_if_route_exists",
                "observed": exported.get("status"),
                "pass": exported.get("status") in {200, 404, 405},
                "durableVerified": exported.get("status") == 200,
            }
        )
        deleted = http_json("POST", f"{base}/v1/works/{work_id}/delete", {}, token=tok, origin=origin)
        if deleted.get("status") not in {200, 201}:
            deleted = http_json("DELETE", f"{base}/v1/works/{work_id}", token=tok, origin=origin)
        cases.append(
            {
                "name": "delete_fixture_only",
                "expected": "200_if_route_exists",
                "observed": deleted.get("status"),
                "pass": deleted.get("status") in {200, 201, 404, 405},
                "fixtureOwner": "fig3-owner",
            }
        )

    # UI presence (not E2E)
    ws = (ROOT / "src/modules/intelligence/spaces/WorkspaceSpace.jsx").read_text(encoding="utf-8")
    client = (ROOT / "src/modules/intelligence/runtime/assistantClient.js").read_text(encoding="utf-8")
    ui = {
        "search": "workQuery" in ws or "searchWorks" in client,
        "rename": "updateWork" in client or "title" in ws.lower(),
        "pin": "pinned" in client or "pin" in ws.lower(),
        "archive": "archive" in ws.lower(),
        "export": "exportWork" in client,
        "delete": "deleteWork" in client,
    }
    chromium["opsPresentInCode"] = ui
    chromium["note"] = "Présence code ≠ exécution Chromium. E2E Chromium requis pour GO complet."

    api_core = all(c["pass"] for c in cases if c["name"] in {"create", "list"})
    report = {
        "kind": "ma3-fig-3-workspace-ops",
        "generatedAt": utc(),
        "cases": anonymize_obj(cases),
        "chromiumUiExecution": chromium,
        "lifecycleUi": {
            "executed": False,
            "screenshotPrior": "ma3-fig-evidence/screenshots may reuse R4-lifecycle-ui from bis-R",
            "required": True,
        },
        "verdict": "GO_CONDITIONNEL" if api_core else "NO-GO",
        "rationale": "Création/liste API prouvées ; mutations/export selon routes ; Chromium ops + lifecycle UI non rejoués ici.",
    }
    digest = write_json(EVIDENCE / "FIG-3-WORKSPACE-OPS.json", report)
    print(json.dumps({"fig3": report["verdict"], "sha256": digest, "apiCore": api_core}, ensure_ascii=False))
    return 0 if api_core else 1


if __name__ == "__main__":
    raise SystemExit(main())
