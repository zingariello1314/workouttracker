#!/usr/bin/env python3
import asyncio
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from atmosphere_media_bridge import build_snapshot  # noqa: E402


async def main():
    snap = await build_snapshot()
    out = dict(snap)
    sel = out.get("selected")
    if isinstance(sel, dict) and sel.get("thumbnailDataUrl"):
        sel = dict(sel)
        sel["thumbnailDataUrl"] = f"dataurl_bytes={len(snap['selected']['thumbnailDataUrl'])}"
        out["selected"] = sel
    path = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "gsmtc_bridge_a1.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2)[:2200])
    print("wrote", path)


if __name__ == "__main__":
    asyncio.run(main())
