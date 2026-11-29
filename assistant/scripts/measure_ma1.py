"""Mesures MA1 : démarrage, arrêt, repos, réseau. Profil temporaire uniquement."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from momentum_assistant import process_info  # noqa: E402
from momentum_assistant.service import client_call, port_open  # noqa: E402
from tests.support import start_service, stop_service, wait_health, write_profile  # noqa: E402


def main() -> int:
    results: dict = {"runs": []}
    tmp = TemporaryDirectory()
    home = Path(tmp.name)
    try:
        port = write_profile(home)
        for _ in range(3):
            t0 = time.perf_counter()
            proc = start_service(home)
            ok = wait_health(home, timeout=10)
            t_ready = time.perf_counter() - t0
            if not ok:
                results["runs"].append({"ok": False, "error": "health timeout", "pid": proc.pid})
                proc.kill()
                proc.wait(timeout=5)
                break
            pid = proc.pid
            cpu0 = process_info.cpu_seconds(pid) or 0.0
            rss_samples = []
            net_samples = []
            status_latencies = []
            for _tick in range(15):
                time.sleep(1)
                rss_samples.append(process_info.working_set_bytes(pid))
                net_samples.append({
                    "tcp": process_info.tcp_endpoints(pid),
                    "udp": process_info.udp_endpoints(pid),
                })
                t_req = time.perf_counter()
                client_call(home, "GET", "/v1/status", timeout=3.0)
                status_latencies.append(time.perf_counter() - t_req)
            cpu1 = process_info.cpu_seconds(pid) or 0.0
            threads = process_info.thread_count(pid)
            t_stop0 = time.perf_counter()
            stop_code = stop_service(home)
            proc.wait(timeout=15)
            t_stop = time.perf_counter() - t_stop0
            # Confirmer libération du port et absence du PID.
            deadline = time.time() + 5
            while time.time() < deadline and port_open("127.0.0.1", port):
                time.sleep(0.05)
            non_loop = []
            for sample in net_samples:
                for local, remote, state in sample["tcp"]:
                    if not local.startswith("127.0.0.1:") and not local.startswith("[::1]:"):
                        non_loop.append({"local": local, "remote": remote, "state": state})
                for udp in sample["udp"]:
                    if not udp.startswith("127.0.0.1:") and not udp.startswith("[::1]:"):
                        non_loop.append({"udp": udp})
            rss_ok = [x for x in rss_samples if isinstance(x, int)]
            results["runs"].append({
                "ok": True,
                "startToHealthSeconds": round(t_ready, 4),
                "stopSeconds": round(t_stop, 4),
                "stopCode": stop_code,
                "cpuDeltaSecondsOver15s": round(cpu1 - cpu0, 4),
                "rssBytes": {
                    "min": min(rss_ok) if rss_ok else None,
                    "max": max(rss_ok) if rss_ok else None,
                    "last": rss_ok[-1] if rss_ok else None,
                },
                "threadsAtEndOfIdle": threads,
                "statusLatencySeconds": {
                    "median": round(sorted(status_latencies)[len(status_latencies) // 2], 4),
                    "max": round(max(status_latencies), 4),
                },
                "nonLoopbackSightings": len(non_loop),
                "portStillOpenAfterStop": port_open("127.0.0.1", port),
                "processAliveAfterStop": process_info.process_exists(pid),
                "port": port,
            })
            time.sleep(0.5)
    finally:
        try:
            tmp.cleanup()
        except OSError:
            pass

    out = ROOT / ".ma1-measurements.json"
    out.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, ensure_ascii=False, indent=2))
    print(f"écrit: {out}")
    return 0 if results["runs"] and all(r.get("ok") for r in results["runs"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
