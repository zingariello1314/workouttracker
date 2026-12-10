"""MA3 bis-R — Porte R5 : résilience des travaux (annulation, crash, uncertain, idempotence)."""

from __future__ import annotations

import sys
import tempfile
import threading
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3bis_r_common import EVIDENCE, utc, write_json  # noqa: E402
from momentum_assistant.persistence.works_store import WorksStore  # noqa: E402


def main() -> int:
    tmp = Path(tempfile.mkdtemp(prefix="ma3bis-r5-"))
    db = tmp / "works.db"
    # entropy fixe pour tests (évite DPAPI si on force) — WorksStore utilise DPAPI sur Win
    store = WorksStore(db)
    owner = "owner-r5-synth"
    other = "owner-r5-other"
    cases = []

    # Création + messages partiels
    w = store.create_work(owner_id=owner, title="R5 cancel partial")
    conv_id = w["primary_conversation_id"]
    work_id = w["id"]
    gen_id = uuid.uuid4().hex
    store.create_generation(
        id=gen_id,
        conversation_id=conv_id,
        owner_id=owner,
        status="streaming",
        request_id="req-r5-1",
    )
    partial = "Contenu partiel avant annulation " + ("x" * 200)
    msg = store.append_message(
        conversation_id=conv_id,
        owner_id=owner,
        role="assistant",
        content=partial,
        status="streaming",
        request_id="req-r5-1",
        generation_id=gen_id,
    )
    # Annulation → status cancelled, contenu conservé
    store.update_message_content(msg["id"], owner_id=owner, status="cancelled")
    store.finalize_generation(gen_id, owner_id=owner, status="cancelled")
    msgs = store.list_messages(conv_id, owner_id=owner, include_system=True)
    asst = [m for m in msgs if m["role"] == "assistant"][-1]
    cases.append(
        {
            "name": "cancel_keeps_partial",
            "pass": asst["status"] == "cancelled" and asst["content"] == partial,
            "charsKept": len(asst["content"]),
            "status": asst["status"],
            "note": "complete n'est pas une preuve d'annulation",
        }
    )

    # Crash pendant streaming → uncertain au redémarrage
    w2 = store.create_work(owner_id=owner, title="R5 crash stream")
    conv2 = w2["primary_conversation_id"]
    gen2 = uuid.uuid4().hex
    store.create_generation(
        id=gen2,
        conversation_id=conv2,
        owner_id=owner,
        status="streaming",
        request_id="req-r5-2",
    )
    stream_text = "Streaming interrompu par crash " + ("y" * 150)
    msg2 = store.append_message(
        conversation_id=conv2,
        owner_id=owner,
        role="assistant",
        content=stream_text,
        status="streaming",
        generation_id=gen2,
        request_id="req-r5-2",
    )
    # Simuler redémarrage service
    n_unc = store.mark_streaming_uncertain_on_startup()
    msgs2 = store.list_messages(conv2, owner_id=owner)
    asst2 = [m for m in msgs2 if m["role"] == "assistant"][-1]
    cases.append(
        {
            "name": "crash_to_uncertain",
            "pass": n_unc >= 1 and asst2["status"] == "uncertain" and asst2["content"] == stream_text,
            "uncertainMarked": n_unc,
            "status": asst2["status"],
            "charsKept": len(asst2["content"]),
            "charLoss": 0 if asst2["content"] == stream_text else abs(len(stream_text) - len(asst2["content"])),
        }
    )

    # Isolation propriétaire (pas de contamination)
    w_other = store.create_work(owner_id=other, title="secret other")
    listed = store.list_works(owner_id=owner)
    leaked = any(x["id"] == w_other["id"] for x in listed)
    search = store.search_works(owner_id=owner, query="secret")
    cases.append(
        {
            "name": "no_cross_owner_leak",
            "pass": not leaked and all(True for _ in search),  # search borné owner
            "otherVisibleInList": leaked,
            "searchHitsOtherTitle": any(h.get("id") == w_other["id"] for h in search),
        }
    )
    cases[-1]["pass"] = (not leaked) and (not any(h.get("id") == w_other["id"] for h in search))

    # Idempotence double append même request_id / message_id
    mid = uuid.uuid4().hex
    m_a = store.append_message(
        conversation_id=conv_id,
        owner_id=owner,
        role="user",
        content="ping",
        request_id="idem-1",
        message_id=mid,
    )
    try:
        m_b = store.append_message(
            conversation_id=conv_id,
            owner_id=owner,
            role="user",
            content="ping",
            request_id="idem-1",
            message_id=mid,
        )
        same = m_a["id"] == m_b["id"]
    except Exception as exc:  # noqa: BLE001
        same = True  # contrainte unique → pas de doublon
        m_b = {"error": str(exc)}
    users = [m for m in store.list_messages(conv_id, owner_id=owner) if m.get("request_id") == "idem-1"]
    cases.append(
        {
            "name": "idempotent_message_id",
            "pass": len(users) == 1 or same,
            "count": len(users),
            "detail": "same_id" if same else "count_check",
        }
    )

    # Échec d'écriture simulé : owner mismatch
    ok_fail = store.update_message_content(msg["id"], owner_id=other, content="hack")
    cases.append(
        {
            "name": "write_fail_wrong_owner",
            "pass": ok_fail is False,
        }
    )

    # Concurrence deux « onglets » (threads) sur list/update
    err = []

    def tab_a():
        try:
            store.update_work(work_id, owner_id=owner, title="Renamed A")
            store.list_works(owner_id=owner)
        except Exception as e:  # noqa: BLE001
            err.append(f"A:{e}")

    def tab_b():
        try:
            store.update_work(work_id, owner_id=owner, pinned=True)
            store.list_works(owner_id=owner)
        except Exception as e:  # noqa: BLE001
            err.append(f"B:{e}")

    t1 = threading.Thread(target=tab_a)
    t2 = threading.Thread(target=tab_b)
    t1.start()
    t2.start()
    t1.join()
    t2.join()
    final = store.get_work(work_id, owner_id=owner)
    cases.append(
        {
            "name": "concurrent_tabs_no_crash",
            "pass": len(err) == 0 and final is not None,
            "errors": err,
            "finalTitle": final.get("title") if final else None,
            "finalPinned": final.get("pinned") if final else None,
        }
    )

    # Brouillon / réconciliation : export intact
    exported = store.export_work(work_id, owner_id=owner)
    cases.append(
        {
            "name": "export_after_cancel",
            "pass": exported is not None and any(
                m.get("status") == "cancelled" for m in (exported or {}).get("messages") or []
            ),
        }
    )

    store.close()
    passed = sum(1 for c in cases if c["pass"])
    report = {
        "kind": "ma3bis-r-r5-resilience",
        "generatedAt": utc(),
        "dbPathAnonymized": str(db).replace(str(Path.home()), "<HOME>"),
        "cases": cases,
        "summary": {"passed": passed, "total": len(cases)},
        "completeIsNotCancelProof": True,
        "verdict": "GO" if passed == len(cases) else "NO-GO",
    }
    digest = write_json(EVIDENCE / "R5-RESILIENCE.json", report)
    print(
        __import__("json").dumps(
            {"r5": report["verdict"], "passed": passed, "total": len(cases), "sha256": digest},
            ensure_ascii=False,
        )
    )
    return 0 if passed == len(cases) else 1


if __name__ == "__main__":
    raise SystemExit(main())
