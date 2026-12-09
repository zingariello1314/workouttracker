"""Banc perf synthétique WorksStore (pas de Qwen)."""
from __future__ import annotations

import json
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "momentum-assistant" / "ma3bis-evidence"
OUT.mkdir(parents=True, exist_ok=True)

from momentum_assistant.persistence.works_store import WorksStore  # noqa: E402


def bench(n_works: int, msgs_per_work: int) -> dict:
    db = Path(tempfile.mkdtemp()) / "perf.db"
    store = WorksStore(db)
    owner = "perf-owner"
    t0 = time.perf_counter()
    work_ids = []
    for i in range(n_works):
        w = store.create_work(owner_id=owner, title=f"Travail {i} thème alpha")
        work_ids.append(w)
        cid = w["primary_conversation_id"]
        for j in range(msgs_per_work):
            store.append_message(
                conversation_id=cid,
                owner_id=owner,
                role="user" if j % 2 == 0 else "assistant",
                content=f"Message {j} contenu synthétique numéro {j} pour recherche beta",
                status="complete",
            )
    t_write = time.perf_counter() - t0
    t1 = time.perf_counter()
    listed = store.list_works(owner_id=owner, limit=50)
    t_list = time.perf_counter() - t1
    t2 = time.perf_counter()
    first = store.list_messages(work_ids[0]["primary_conversation_id"], owner_id=owner, limit=40)
    t_msgs = time.perf_counter() - t2
    t3 = time.perf_counter()
    hits = store.search_works(owner_id=owner, query="beta")
    t_search = time.perf_counter() - t3
    info = store.schema_info()
    store.close()
    return {
        "works": n_works,
        "messagesPerWork": msgs_per_work,
        "totalMessages": n_works * msgs_per_work,
        "writeSeconds": round(t_write, 4),
        "list50Seconds": round(t_list, 4),
        "firstMessagesSeconds": round(t_msgs, 4),
        "searchSeconds": round(t_search, 4),
        "listCount": len(listed),
        "searchHits": len(hits),
        "firstMsgCount": len(first),
        "dbBytes": info["bytes"],
        "encryption": info["encryption"],
    }


def main() -> int:
    scales = [
        (10, 20),
        (100, 50),
        (500, 50),
        (1, 500),
    ]
    runs = [bench(w, m) for w, m in scales]
    report = {
        "kind": "ma3bis-perf-synthetic",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "note": "Banc isolé WorksStore+DPAPI ; pas de navigateur ni Ollama.",
        "runs": runs,
        "ok": True,
    }
    out = OUT / "bis-perf-synthetic.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "out": str(out), "runs": runs}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
