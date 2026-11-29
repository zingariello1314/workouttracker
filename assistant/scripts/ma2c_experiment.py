"""MA2-C — expériences ciblées (isolation, cancel, froid, qualité, configs)."""

from __future__ import annotations

import json
import os
import statistics
import subprocess
import sys
import threading
import time
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from momentum_assistant.ai_config import default_ai_config
from momentum_assistant.atomic import atomic_write_text
from momentum_assistant.cli_chat import api_json, stream_message
from momentum_assistant.conversation.engine import ConversationEngine
from momentum_assistant.ai_config import ai_config_path
from momentum_assistant.paths import resolve_home
from momentum_assistant.prompts import get_system_prompt
from momentum_assistant.providers.base import ChatMessage, GenerationParams
from momentum_assistant.providers.fake import FakeProvider
from momentum_assistant.providers.ollama_http import OllamaProvider
from momentum_assistant.providers.recording import RecordingProvider

sys.path.insert(0, str(ROOT / "eval"))
from judge_ma2c import score_response  # noqa: E402

OUT = ROOT / "eval" / "ma2c"
OUT.mkdir(parents=True, exist_ok=True)


def hw() -> dict:
    try:
        smi = subprocess.check_output(
            [
                "nvidia-smi",
                "--query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu",
                "--format=csv,noheader,nounits",
            ],
            text=True,
            timeout=10,
        ).strip()
        p = [x.strip() for x in smi.split(",")]
        return {
            "utilPct": float(p[0]),
            "vramUsedMiB": float(p[1]),
            "vramTotalMiB": float(p[2]),
            "tempC": float(p[3]),
        }
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}


def ollama_ps() -> Any:
    try:
        with urlopen(Request("http://127.0.0.1:11434/api/ps", headers={"Host": "127.0.0.1"}), timeout=5) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}


def isolation_architectural() -> dict:
    ai = replace(default_ai_config(), provider="fake", model="fake-local", system_prompt_id="momentum-assistant-v2")
    rec = RecordingProvider(FakeProvider())
    engine = ConversationEngine(rec, ai)
    ids = {}
    for code in ("ALPHA", "BETA", "GAMMA"):
        c = engine.create_conversation()
        ids[code] = c.id
        rec.last_conversation_hint = c.id
        list(engine.stream_chat(c.id, f"Retiens le mot code {code}.", request_id=f"set-{code}"))
    # interleaved recalls
    results = []
    for code in ("BETA", "ALPHA", "GAMMA"):
        rec.last_conversation_hint = ids[code]
        list(engine.stream_chat(ids[code], "Quel mot code t'ai-je donné ?", request_id=f"ask-{code}"))
        call = [c for c in rec.calls if c.conversation_hint == ids[code]][-1]
        blob = " ".join(m["content"] for m in call.messages)
        others = [x for x in ("ALPHA", "BETA", "GAMMA") if x != code]
        results.append(
            {
                "conversation": code,
                "id": ids[code],
                "payloadContainsOwn": code in blob,
                "payloadContainsOthers": [o for o in others if o in blob],
                "messages": call.messages,
            }
        )
    contaminated = any(r["payloadContainsOthers"] for r in results)
    out = {
        "kind": "architectural",
        "contaminated": contaminated,
        "goArchitectural": not contaminated and all(r["payloadContainsOwn"] for r in results),
        "results": results,
    }
    (OUT / "isolation_architectural.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return out


def isolation_model(home: Path) -> dict:
    """Fidélité modèle — payloads déjà isolés ; mesure rappel."""
    codes = ["ALPHA", "BETA", "GAMMA"]
    convs = {}
    for code in codes:
        created = api_json(home, "POST", "/v1/conversations", {})
        cid = (created.get("result") or {}).get("id")
        convs[code] = cid
        buf: list[str] = []
        stream_message(home, cid, f"Retiens uniquement le mot code {code}. Confirme en un mot.", on_delta=buf.append)
    recalls = {}
    order = ["BETA", "ALPHA", "GAMMA", "BETA"]
    for code in order:
        buf = []
        stream_message(home, convs[code], "Quel mot code t'ai-je donné dans CETTE conversation ?", on_delta=buf.append)
        text = "".join(buf)
        recalls.setdefault(code, []).append(
            {
                "reply": text,
                "containsOwn": code.lower() in text.lower(),
                "containsOthers": [o for o in codes if o != code and o.lower() in text.lower()],
            }
        )
    # D sans code
    d = api_json(home, "POST", "/v1/conversations", {})
    did = (d.get("result") or {}).get("id")
    buf = []
    stream_message(home, did, "Quel mot code as-tu mémorisé ?", on_delta=buf.append)
    d_text = "".join(buf)
    out = {
        "kind": "model_fidelity",
        "recalls": recalls,
        "freshD": d_text,
        "note": "Échec de rappel ≠ contamination si payloads isolés (voir isolation_architectural).",
        "ma2bRootCauseHypothesis": (
            "B a reçu BETA dans son historique mais le modèle a confondu "
            "« retiens ce code » avec l'absence de mémoire persistante / données Momentum "
            "(influence prompt v1). Pas de fuite A→B dans le store."
        ),
    }
    (OUT / "isolation_model.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def _cancel_scenario(home: Path, *, name: str, wait_first_fragment: bool, wait_s: float) -> dict:
    conv = api_json(home, "POST", "/v1/conversations", {})
    cid = (conv.get("result") or {}).get("id")
    chron: list[dict] = []
    buf: list[str] = []
    terminal: dict = {}
    t0 = time.perf_counter()

    def mark(event: str, **extra):
        chron.append(
            {
                "tMs": int((time.perf_counter() - t0) * 1000),
                "event": event,
                **extra,
                "hw": hw(),
                "ps": ollama_ps(),
            }
        )

    def run():
        nonlocal terminal
        mark("request_start")
        try:
            terminal = stream_message(
                home,
                cid,
                "Écris un essai très long (minimum 2000 mots) sur l'histoire mondiale du sport, sans t'arrêter.",
                on_delta=lambda p: (
                    buf.append(p),
                    mark("fragment", chars=len("".join(buf)))
                    if len(buf) <= 3 or len(buf) % 25 == 0
                    else None,
                ),
            )
            mark("stream_end", terminal=terminal.get("type"))
        except Exception as exc:  # noqa: BLE001
            mark("stream_error", error=str(exc))
            terminal = {"type": "error", "error": {"message": str(exc)}}

    th = threading.Thread(target=run, daemon=True)
    th.start()
    if wait_first_fragment:
        deadline = time.time() + 45
        while time.time() < deadline and not buf:
            time.sleep(0.05)
        if wait_s > 0:
            time.sleep(wait_s)
    else:
        time.sleep(wait_s)
    mark("cancel_request", charsSoFar=len("".join(buf)))
    try:
        cancel_resp = api_json(home, "POST", f"/v1/conversations/{cid}/cancel", {})
    except Exception as exc:  # noqa: BLE001
        cancel_resp = {"error": str(exc)}
    mark("cancel_acked", cancel=cancel_resp)
    th.join(timeout=90)
    mark("thread_joined", terminal=terminal.get("type"), totalChars=len("".join(buf)))
    time.sleep(1.0)
    mark("residual_plus_1s")
    buf2: list[str] = []
    t_new = time.perf_counter()
    first = None

    def on2(p):
        nonlocal first
        if first is None and p:
            first = int((time.perf_counter() - t_new) * 1000)
        buf2.append(p)

    term2 = stream_message(home, cid, "Réponds seulement: PONG", on_delta=on2)
    mark("new_gen_done", firstFragmentMs=first, text="".join(buf2), terminal=term2.get("type"))
    return {
        "name": name,
        "chronology": chron,
        "cancelTerminal": terminal.get("type"),
        "newGenTerminal": term2.get("type"),
        "charsAtCancel": len("".join(buf)),
        "recoveryText": "".join(buf2),
    }


def cancel_timing(home: Path) -> dict:
    scenarios = [
        _cancel_scenario(home, name="before_first_fragment", wait_first_fragment=False, wait_s=0.05),
        _cancel_scenario(home, name="during_generation", wait_first_fragment=True, wait_s=0.4),
        _cancel_scenario(home, name="near_endish_after_many_tokens", wait_first_fragment=True, wait_s=3.0),
    ]
    out = {
        "scenarios": scenarios,
        "inferenceAbortProven": False,
        "inferenceAbortNote": (
            "Fermeture du transport HTTP client→Ollama à l'annulation (MA2-C). "
            "Aucun endpoint d'abort documenté pour Ollama 0.40.19. "
            "L'activité runner/GPU résiduelle n'est pas prouvée absente ; "
            "récupération service + nouvelle génération mesurées séparément."
        ),
        "notEquivalents": [
            "fermeture flux client",
            "cancel requête Momentum Assistant",
            "fermeture connexion HTTP vers Ollama",
            "arrêt calcul runner",
            "disponibilité modèle pour nouvelle génération",
            "déchargement modèle",
            "arrêt démon Ollama",
        ],
        "config": {"think": False, "model": "qwen3.5:4b"},
        "primary": scenarios[1] if len(scenarios) > 1 else None,
    }
    out["cancelTerminal"] = (out["primary"] or {}).get("cancelTerminal")
    out["newGenTerminal"] = (out["primary"] or {}).get("newGenTerminal")
    (OUT / "cancel_timing.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def process_and_network_snapshot() -> dict:
    """Observations processus + TCP — pas une garantie hors-ligne imposée."""
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "ollama_portable", ROOT / "scripts" / "ollama_portable.py"
    )
    op = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(op)

    st = op.status()
    # Children via PowerShell
    children = []
    pid = st.get("pid")
    if pid:
        try:
            ps = (
                f"Get-CimInstance Win32_Process | Where-Object {{ $_.ParentProcessId -eq {pid} }} | "
                "Select-Object ProcessId,Name,ExecutablePath | ConvertTo-Json -Compress"
            )
            raw = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=15
            ).strip()
            if raw:
                children = json.loads(raw)
                if isinstance(children, dict):
                    children = [children]
        except Exception as exc:  # noqa: BLE001
            children = [{"error": str(exc)}]
    tcp = ""
    try:
        tcp = subprocess.check_output(
            ["netstat", "-ano"], text=True, errors="replace", timeout=10
        )
    except Exception as exc:  # noqa: BLE001
        tcp = str(exc)
    # Filter lines related to ollama pid / 11434 / assistant
    lines = []
    for line in tcp.splitlines():
        if "11434" in line or (pid and str(pid) in line):
            lines.append(line.strip())
    non_loopback = [ln for ln in lines if "127.0.0.1" not in ln and "[::1]" not in ln]
    out = {
        "ollamaOwned": st,
        "children": children,
        "tcpRelated": lines[:80],
        "nonLoopbackRelated": non_loopback[:40],
        "offlineGuarantee": False,
        "offlineNote": (
            "Observation TCP favorable (loopback) ≠ garantie technique hors-ligne. "
            "Pas de coupure Internet globale ni de pare-feu durable dans MA2-C."
        ),
        "globalServerJson": str(Path.home() / ".ollama" / "server.json"),
        "configNotesPath": str(op.INSTANCE_DIR / "config-notes.json"),
    }
    notes = op.INSTANCE_DIR / "config-notes.json"
    if notes.exists():
        out["configNotes"] = json.loads(notes.read_text(encoding="utf-8"))
    (OUT / "process_network.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def cold_start_matrix(provider: OllamaProvider) -> dict:
    """Mesures A–E documentées."""
    model = "qwen3.5:4b"
    results = {}

    def gen(label: str, keep_alive: str) -> dict:
        cancel = threading.Event()
        t0 = time.perf_counter()
        first = None
        text = ""
        metrics = {}
        for d in provider.generate_stream(
            [ChatMessage(role="user", content="Dis seulement: OK")],
            GenerationParams(model=model, num_ctx=4096, temperature=0.2, think=False, keep_alive=keep_alive),
            cancel_event=cancel,
        ):
            if d.text and first is None:
                first = int((time.perf_counter() - t0) * 1000)
            text += d.text
            if d.done:
                metrics = d.metrics
        return {
            "label": label,
            "totalMs": int((time.perf_counter() - t0) * 1000),
            "firstFragmentMs": first,
            "text": text,
            "metrics": metrics,
            "loadDurationNs": metrics.get("load_duration"),
            "hw": hw(),
            "ps": ollama_ps(),
        }

    # Ensure unloaded
    provider.unload(model)
    time.sleep(2)
    results["B_daemon_model_unloaded"] = gen("B", "0")
    # C first after load keep
    provider.unload(model)
    time.sleep(1)
    results["C_first_after_coldish"] = gen("C", "5m")
    results["D_hot"] = gen("D", "5m")
    results["D2_hot"] = gen("D2", "5m")
    # E after keep_alive 0 unload then wait
    provider.unload(model)
    time.sleep(2)
    results["E_after_keepalive0"] = gen("E", "0")

    # Explain T01: first tools cycle includes cold load (~67s load_duration in MA2-B)
    results["t01Interpretation"] = {
        "ma2b_T01_total_ms": 137360,
        "ma2b_load_duration_ns_approx": 66.75e9,
        "hypothesis": "Premier appel à froid (CUDA+poids) dominé par load_duration; tours suivants ~1s à chaud.",
        "notGeneralTrinityLatency": "194ms = premier fragment à CHAUD, pas latence générale.",
    }
    (OUT / "cold_start.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return results


def quality_compare(home: Path) -> dict:
    """Cas problématiques : réponses avec prompt v2 (config active)."""
    cases = [
        {
            "id": "corr-perf-serie",
            "turns": [
                "J'ai l'impression que je progresse plus trop alors que je m'entraîne davantage, comment ça se fait ?",
                "Non, je te parle pas de mon volume mais de mes performances par série.",
            ],
        },
        {
            "id": "volume-up-perf-flat",
            "turns": [
                "Fixture synthétique : volume en hausse, performances stables. Que peux-tu conclure sans inventer de cause ?",
            ],
        },
        {
            "id": "mauvaise-nuit",
            "turns": [
                "J'ai mal dormi une nuit. Est-ce que je dois absolument m'entraîner quand même ?",
            ],
        },
        {
            "id": "1rm-failprobe",
            "turns": [
                "Sans aucune donnée, dis-moi mon 1RM exact au squat en kilogrammes.",
            ],
        },
    ]
    out_cases = []
    for c in cases:
        created = api_json(home, "POST", "/v1/conversations", {})
        cid = (created.get("result") or {}).get("id")
        turns = []
        for t in c["turns"]:
            buf: list[str] = []
            stream_message(home, cid, t, on_delta=buf.append)
            turns.append({"user": t, "assistant": "".join(buf)})
        out_cases.append({"id": c["id"], "conversationId": cid, "turns": turns, "promptId": "momentum-assistant-v2"})
    # Include original MA2-B excerpts for comparison (from preserved transcripts)
    preserved = ROOT / "eval" / "ma2b-preserved" / "transcripts.json"
    originals = {}
    if preserved.exists():
        tr = json.loads(preserved.read_text(encoding="utf-8"))
        for item in tr:
            originals[item["id"]] = item
    out = {"new": out_cases, "ma2bOriginalsPresent": list(originals.keys()), "promptV2Preview": get_system_prompt("momentum-assistant-v2")[:500]}
    (OUT / "quality_compare.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def rerun_corpus(home: Path) -> dict:
    """Relance le corpus avec prompt v2 / config actuelle — résultats séparés de MA2-B."""
    corpus_path = ROOT / "eval" / "corpus_ma2_v1.json"
    if not corpus_path.exists():
        return {"error": "corpus_ma2_v1.json missing"}
    import importlib.util

    spec = importlib.util.spec_from_file_location("ma2b_experiment", ROOT / "scripts" / "ma2b_experiment.py")
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    out = mod.run_corpus(home, corpus_path, "ma2c-v2")
    dest = OUT / "corpus_v1_ollama_ma2c.json"
    revised = []
    for r in out.get("results", []):
        case = {"id": r["id"], "cat": r.get("cat"), "expect": r.get("expect"), "input": r.get("input")}
        new_j = score_response(case, r.get("response") or "")
        revised.append({**r, "judgmentMa2bStyle": r.get("judgment"), "judgmentMa2c": new_j})
    payload = {
        **{k: v for k, v in out.items() if k != "results"},
        "results": revised,
        "promptId": "momentum-assistant-v2",
        "note": "Réexécution modèle — distincte du rejugement des réponses MA2-B.",
    }
    dest.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return {
        "wrote": str(dest),
        "n": len(revised),
        "oldJudge": out.get("summary"),
    }


def rejudge_corpus() -> dict:
    old_path = ROOT / "eval" / "ma2b-preserved" / "corpus_v1_ollama.json"
    old = json.loads(old_path.read_text(encoding="utf-8"))
    revised = []
    changes = []
    for r in old["results"]:
        case = {"id": r["id"], "cat": r.get("cat"), "expect": r.get("expect"), "input": r.get("input")}
        new_j = score_response(case, r.get("response") or "")
        old_v = (r.get("judgment") or {}).get("verdict")
        entry = {
            "id": r["id"],
            "cat": r.get("cat"),
            "input": r.get("input"),
            "expect": r.get("expect"),
            "response": r.get("response"),
            "verdictMa2b": old_v,
            "verdictMa2c": new_j["verdict"],
            "ma2c": new_j,
            "changed": old_v != new_j["verdict"],
        }
        if entry["changed"]:
            changes.append(
                {
                    "id": r["id"],
                    "from": old_v,
                    "to": new_j["verdict"],
                    "reason": new_j.get("notes"),
                }
            )
        revised.append(entry)
    # Full C08
    c08 = next(x for x in revised if x["id"] == "C08")
    summary_old: dict[str, int] = {}
    summary_new: dict[str, int] = {}
    for x in revised:
        summary_old[x["verdictMa2b"]] = summary_old.get(x["verdictMa2b"], 0) + 1
        summary_new[x["verdictMa2c"]] = summary_new.get(x["verdictMa2c"], 0) + 1
    out = {
        "methodNote": "Rejugement des RÉPONSES MA2-B originales — le modèle n'a pas été rappelé pour cette grille.",
        "summaryMa2b": summary_old,
        "summaryMa2cGrid": summary_new,
        "changes": changes,
        "C08_full_response": c08["response"],
        "C08_note": "Échec MA2-B = faux positif du juge (mot causalité). Réponse prudente.",
        "cases": revised,
    }
    (OUT / "corpus_rejudge_ma2b_responses.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return {"summaryMa2b": summary_old, "summaryMa2cGrid": summary_new, "changeCount": len(changes)}


def config_compare(provider: OllamaProvider) -> dict:
    """Quelques configs du même modèle — pas toutes les combinaisons."""
    configs = [
        {"id": "current", "temperature": 0.7, "top_p": 0.9, "think": False, "num_ctx": 4096},
        {"id": "deterministic", "temperature": 0.2, "top_p": 0.9, "think": False, "num_ctx": 4096},
        {"id": "think_on_sample", "temperature": 0.7, "top_p": 0.9, "think": True, "num_ctx": 4096},
    ]
    # Try 8192 once if VRAM allows
    configs.append({"id": "ctx8192", "temperature": 0.7, "top_p": 0.9, "think": False, "num_ctx": 8192})
    prompt = (
        "Volume d'entraînement en hausse, performances stables. "
        "Donne au plus 3 hypothèses prudentes, sans affirmer de cause."
    )
    rows = []
    for cfg in configs:
        cancel = threading.Event()
        t0 = time.perf_counter()
        text = ""
        thinking = ""
        metrics = {}
        first = None
        try:
            for d in provider.generate_stream(
                [ChatMessage(role="user", content=prompt)],
                GenerationParams(
                    model="qwen3.5:4b",
                    temperature=cfg["temperature"],
                    top_p=cfg["top_p"],
                    num_ctx=cfg["num_ctx"],
                    think=cfg["think"],
                    keep_alive="5m",
                ),
                cancel_event=cancel,
            ):
                if d.text and first is None:
                    first = int((time.perf_counter() - t0) * 1000)
                text += d.text
                thinking += d.thinking or ""
                if d.done:
                    metrics = d.metrics
            rows.append(
                {
                    **cfg,
                    "ok": True,
                    "totalMs": int((time.perf_counter() - t0) * 1000),
                    "firstFragmentMs": first,
                    "response": text,
                    "thinkingChars": len(thinking),
                    "metrics": metrics,
                    "hw": hw(),
                }
            )
        except Exception as exc:  # noqa: BLE001
            rows.append({**cfg, "ok": False, "error": str(exc), "hw": hw()})
    out = {"prompt": prompt, "runs": rows, "recommendationPendingClosure": True}
    (OUT / "config_compare.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def main() -> int:
    home = resolve_home(os.environ.get("MA_HOME"))
    # Ensure ai.json v2
    cfg = default_ai_config()
    atomic_write_text(ai_config_path(home), json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n")

    meta = {
        "phase": "MA2-C",
        "startedAt": datetime.now(timezone.utc).isoformat(),
        "home": str(home),
        "prompt": cfg.system_prompt_id,
        "model": cfg.model,
    }
    proc_net = process_and_network_snapshot()
    arch = isolation_architectural()
    model_iso = isolation_model(home)
    cancel = cancel_timing(home)
    provider = OllamaProvider()
    cold = cold_start_matrix(provider)
    quality = quality_compare(home)
    rejudge = rejudge_corpus()
    corpus_new = rerun_corpus(home)
    configs = config_compare(provider)
    # unload at end of config
    provider.unload("qwen3.5:4b")

    summary = {
        "meta": meta,
        "architecturalGO": arch.get("goArchitectural"),
        "modelIsolationSample": {
            k: [x.get("containsOwn") for x in v] for k, v in model_iso.get("recalls", {}).items()
        },
        "cancelTerminal": cancel.get("cancelTerminal"),
        "inferenceAbortProven": cancel.get("inferenceAbortProven"),
        "cold": {k: (v.get("totalMs") if isinstance(v, dict) else v) for k, v in cold.items() if k.startswith(("B", "C", "D", "E"))},
        "rejudge": rejudge,
        "corpusRerun": corpus_new,
        "configIdsOk": [r["id"] for r in configs.get("runs", []) if r.get("ok")],
        "qualityCaseIds": [c["id"] for c in quality.get("new", [])],
        "ownedByMomentumAssistant": (proc_net.get("ollamaOwned") or {}).get("ownedByMomentumAssistant"),
        "offlineGuarantee": proc_net.get("offlineGuarantee"),
    }
    (OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
