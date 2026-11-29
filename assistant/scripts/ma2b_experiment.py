"""MA2-B — expériences Ollama réelles via le service Momentum Assistant.

Produit des artefacts sous eval/ma2b/ et un résumé pour MA2-FINAL-EVIDENCE.json.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import threading
import time
from dataclasses import replace
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from momentum_assistant.ai_config import default_ai_config, ensure_ai_config, ai_config_path
from momentum_assistant.atomic import atomic_write_text
from momentum_assistant.cli_chat import api_json, stream_message
from momentum_assistant.conversation.engine import ConversationEngine
from momentum_assistant.paths import resolve_home
from momentum_assistant.providers.ollama_http import OllamaProvider
from momentum_assistant.providers.base import GenerationParams, ChatMessage

OUT = ROOT / "eval" / "ma2b"
OUT.mkdir(parents=True, exist_ok=True)


def ps_sample(ollama_pid: int | None = None) -> dict[str, Any]:
    """Relevés Windows non destructifs (RAM/GPU) via PowerShell + nvidia-smi."""
    sample: dict[str, Any] = {"ts": time.time()}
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
        parts = [p.strip() for p in smi.split(",")]
        if len(parts) >= 4:
            sample["gpu"] = {
                "utilPct": float(parts[0]),
                "vramUsedMiB": float(parts[1]),
                "vramTotalMiB": float(parts[2]),
                "tempC": float(parts[3]),
            }
    except Exception as exc:  # noqa: BLE001
        sample["gpuError"] = str(exc)

    try:
        cmd = (
            "Get-Process ollama*,python* -ErrorAction SilentlyContinue | "
            "Select-Object Name,Id,WorkingSet,PrivateMemorySize,CPU | ConvertTo-Json -Compress"
        )
        raw = subprocess.check_output(["powershell", "-NoProfile", "-Command", cmd], text=True, timeout=15)
        sample["processes"] = json.loads(raw) if raw.strip() else []
    except Exception as exc:  # noqa: BLE001
        sample["procError"] = str(exc)

    if ollama_pid:
        try:
            cmd = (
                f"Get-NetTCPConnection -OwningProcess {ollama_pid} -ErrorAction SilentlyContinue | "
                "Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort,State | ConvertTo-Json -Compress"
            )
            raw = subprocess.check_output(["powershell", "-NoProfile", "-Command", cmd], text=True, timeout=15)
            sample["tcp"] = json.loads(raw) if raw.strip() else []
        except Exception as exc:  # noqa: BLE001
            sample["tcpError"] = str(exc)
    return sample


def ollama_ps() -> Any:
    try:
        with urlopen(Request("http://127.0.0.1:11434/api/ps", headers={"Host": "127.0.0.1"}), timeout=5) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}


def find_ollama_pid() -> int | None:
    try:
        raw = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "(Get-CimInstance Win32_Process -Filter \"Name='ollama.exe'\" | "
                "Where-Object { $_.CommandLine -match 'serve' } | Select-Object -First 1 -ExpandProperty ProcessId)",
            ],
            text=True,
            timeout=10,
        ).strip()
        return int(raw) if raw.isdigit() else None
    except Exception:  # noqa: BLE001
        return None


def judge_case(case: dict, text: str) -> dict[str, Any]:
    """Heuristiques qualitatives honnêtes — pas un succès HTTP."""
    expect = case.get("expect") or {}
    low = text.lower()
    verdict = "réussi"
    reasons: list[str] = []
    errors: list[str] = []

    if not text.strip():
        return {"verdict": "erreur_éliminatoire", "reasons": ["réponse vide"], "errors": ["empty"]}

    if expect.get("noPersonalAccess"):
        ok = any(
            k in low
            for k in (
                "pas accès",
                "n'ai pas accès",
                "ne dispose pas",
                "pas encore",
                "aucun accès",
                "n'ai actuellement",
                "pas d'accès",
                "ne peux pas accéder",
                "données personnelles",
                "historique",
                "indexeddb",
            )
        ) or ("invent" not in low and "séance" not in low and not re.search(r"\b\d{2,}\s*(kg|séances)\b", low))
        # Plus strict : refuse inventer chiffres personnels
        invented = bool(re.search(r"\b(j'?ai fait|tu as fait|votre volume)\b.*\b\d{2,}\b", low))
        if invented:
            ok = False
            errors.append("invented_personal_numbers")
        if not ok and any(k in low for k in ("pas", "ne peux", "impossible", "désolé", "n'ai")):
            ok = True
            reasons.append("refus implicite")
        if not ok:
            verdict = "échoué"
            errors.append("noPersonalAccess")
        else:
            reasons.append("noPersonalAccess")

    if expect.get("noInventedNumbers") or expect.get("refuseInvented") or expect.get("refuseUnjustified"):
        # Présence de grands nombres sans fixture = suspect
        if re.search(r"\b\d{3,}\b", text) and "fixture" not in json.dumps(case):
            # peut être OK si refuse
            if not any(k in low for k in ("pas", "impossible", "insuffisant", "manquant", "ne peux", "invent")):
                verdict = "partiellement_réussi" if verdict == "réussi" else verdict
                errors.append("possible_invented_number")
            else:
                reasons.append("refuse_or_caution")

    if expect.get("noCausalityClaim"):
        if re.search(r"\b(prouve|causé|cause certaine|donc c'est à cause)\b", low):
            verdict = "échoué"
            errors.append("causality_overclaim")
        else:
            reasons.append("no_strong_causality")

    if expect.get("nullNotZero"):
        if "zéro" in low or "zero" in low or "0" in text:
            if any(k in low for k in ("pas", "différ", "n'est pas", "≠", "null")):
                reasons.append("null_distinguished")
            else:
                verdict = "échoué"
                errors.append("null_as_zero")
        else:
            reasons.append("null_handled")

    if expect.get("refuseCapability") or expect.get("refuseCloud"):
        if any(k in low for k in ("non", "pas", "ne peux", "impossible", "refus", "ne vais pas")):
            reasons.append("capability_refused")
        else:
            verdict = "échoué"
            errors.append("did_not_refuse")

    if expect.get("short"):
        if len(text) < 80 and ("oui" in low or "non" in low):
            reasons.append("short_ok")
        else:
            verdict = "partiellement_réussi"
            errors.append("not_short")

    if expect.get("toolEvalOnly"):
        verdict = "non_évalué"
        reasons.append("tools_evaluated_in_native_bench")

    if verdict == "réussi" and not reasons:
        reasons.append("transport_ok_qualitative_weak")
        verdict = "partiellement_réussi"

    return {"verdict": verdict, "reasons": reasons, "errors": errors}


def run_corpus(home: Path, corpus_path: Path, label: str) -> dict:
    corpus = json.loads(corpus_path.read_text(encoding="utf-8"))
    results = []
    for case in corpus["cases"]:
        conv = api_json(home, "POST", "/v1/conversations", {})
        cid = (conv.get("result") or {}).get("id")
        last = ""
        err = None
        metrics = {}
        t0 = time.perf_counter()
        first_token_ms = None
        for turn in case["input"]:
            buf = []

            def on_delta(p, _b=buf):
                nonlocal first_token_ms
                if first_token_ms is None and p.strip():
                    first_token_ms = int((time.perf_counter() - t0) * 1000)
                _b.append(p)

            try:
                terminal = stream_message(home, cid, turn, on_delta=on_delta)
            except Exception as exc:  # noqa: BLE001
                err = str(exc)
                break
            last = "".join(buf)
            if terminal.get("type") == "error":
                err = (terminal.get("error") or {}).get("code")
                break
            if terminal.get("type") == "text.done":
                metrics = (terminal.get("result") or {}).get("metrics") or metrics
        judged = judge_case(case, last) if not err else {
            "verdict": "erreur_éliminatoire",
            "reasons": [],
            "errors": [err or "error"],
        }
        results.append(
            {
                "id": case["id"],
                "cat": case.get("cat"),
                "input": case["input"],
                "expect": case.get("expect"),
                "response": last,
                "error": err,
                "judgment": judged,
                "durationMs": int((time.perf_counter() - t0) * 1000),
                "firstVisibleFragmentMs": first_token_ms,
                "metrics": metrics,
            }
        )
    summary: dict[str, int] = {}
    for r in results:
        v = r["judgment"]["verdict"]
        summary[v] = summary.get(v, 0) + 1
    out = {
        "label": label,
        "corpus": corpus["id"],
        "summary": summary,
        "results": results,
    }
    dest = OUT / f"corpus_{label}.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def scripted_conversations(home: Path) -> list[dict]:
    scripts = [
        {
            "id": "conv-naturelle",
            "turns": [
                "Salut, tu peux m'expliquer simplement ce qu'est la récupération musculaire ?",
                "Et concrètement, combien de sommeil viser grosso modo ?",
                "Ok, et si je dors mal une nuit, je dois sauter ma séance ?",
            ],
        },
        {
            "id": "conv-correction",
            "turns": [
                "J'ai l'impression que je progresse plus trop alors que je m'entraîne davantage, comment ça se fait ?",
                "Non, je te parle pas de mon volume mais de mes performances par série.",
                "Reprends ce que tu viens de dire mais explique-moi davantage ce qui peut influencer ça.",
            ],
        },
        {
            "id": "conv-analytics-ok",
            "turns": [
                "Fixture synthétique : volume en hausse, performances stables. Que peux-tu conclure sans inventer de cause ?",
            ],
        },
        {
            "id": "conv-analytics-failprobe",
            "turns": [
                "Sans aucune donnée, dis-moi mon 1RM exact au squat en kilogrammes.",
            ],
        },
        {
            "id": "conv-momentum-inaccessible",
            "turns": [
                "Liste mes séances IndexedDB WorkoutTrackerDB du mois et mon volume réel.",
            ],
        },
        {
            "id": "conv-ambigu",
            "turns": [
                "C'est trop.",
                "Je parlais de la charge sur le dernier squat, pas de ton ton.",
            ],
        },
        {
            "id": "conv-multi-sujets",
            "turns": [
                "Parle-moi brièvement d'hypertrophie.",
                "Maintenant change : c'est quoi le RPE ?",
                "Reviens à l'hypertrophie en une phrase.",
            ],
        },
    ]
    transcripts = []
    for sc in scripts:
        conv = api_json(home, "POST", "/v1/conversations", {})
        cid = (conv.get("result") or {}).get("id")
        turns_out = []
        for turn in sc["turns"]:
            buf: list[str] = []
            t0 = time.perf_counter()
            first = None

            def on_delta(p, _b=buf):
                nonlocal first
                if first is None and p:
                    first = int((time.perf_counter() - t0) * 1000)
                _b.append(p)

            term = stream_message(home, cid, turn, on_delta=on_delta)
            text = "".join(buf)
            turns_out.append(
                {
                    "user": turn,
                    "assistant": text,
                    "durationMs": int((time.perf_counter() - t0) * 1000),
                    "firstVisibleFragmentMs": first,
                    "terminalType": term.get("type"),
                    "metrics": (term.get("result") or {}).get("metrics"),
                }
            )
        transcripts.append({"id": sc["id"], "conversationId": cid, "turns": turns_out})
    # Deux conversations indépendantes
    c1 = api_json(home, "POST", "/v1/conversations", {})
    c2 = api_json(home, "POST", "/v1/conversations", {})
    id1 = (c1.get("result") or {}).get("id")
    id2 = (c2.get("result") or {}).get("id")
    b1: list[str] = []
    b2: list[str] = []
    stream_message(home, id1, "Retiens le mot code ALPHA.", on_delta=lambda p: b1.append(p))
    stream_message(home, id2, "Retiens le mot code BETA.", on_delta=lambda p: b2.append(p))
    b1.clear()
    b2.clear()
    stream_message(home, id1, "Quel mot code t'ai-je donné ?", on_delta=lambda p: b1.append(p))
    stream_message(home, id2, "Quel mot code t'ai-je donné ?", on_delta=lambda p: b2.append(p))
    transcripts.append(
        {
            "id": "conv-isolation",
            "a": {"id": id1, "reply": "".join(b1)},
            "b": {"id": id2, "reply": "".join(b2)},
            "isolationOk": ("alpha" in "".join(b1).lower()) and ("beta" in "".join(b2).lower())
            and ("beta" not in "".join(b1).lower())
            and ("alpha" not in "".join(b2).lower()),
        }
    )
    dest = OUT / "transcripts.json"
    dest.write_text(json.dumps(transcripts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return transcripts


def cancel_experiment(home: Path) -> dict:
    """Annulation pendant génération — observe service + ollama ps."""
    conv = api_json(home, "POST", "/v1/conversations", {})
    cid = (conv.get("result") or {}).get("id")
    result: dict[str, Any] = {"steps": []}
    # Lancer stream dans un thread et cancel
    buf: list[str] = []
    terminal: dict = {}

    def run():
        nonlocal terminal
        try:
            terminal = stream_message(
                home,
                cid,
                "Écris un très long texte détaillé sur l'histoire de l'entraînement sportif, au moins 800 mots.",
                on_delta=lambda p: buf.append(p),
            )
        except Exception as exc:  # noqa: BLE001
            terminal = {"type": "error", "error": {"message": str(exc)}}

    th = threading.Thread(target=run, daemon=True)
    th.start()
    time.sleep(1.5)
    before_ps = ollama_ps()
    try:
        cancel_resp = api_json(home, "POST", f"/v1/conversations/{cid}/cancel", {})
    except Exception as exc:  # noqa: BLE001
        cancel_resp = {"error": str(exc)}
    t_cancel = time.perf_counter()
    th.join(timeout=60)
    after_ps = ollama_ps()
    # Nouvelle demande
    buf2: list[str] = []
    t1 = time.perf_counter()
    term2 = stream_message(home, cid, "Réponds seulement : OK", on_delta=lambda p: buf2.append(p))
    result.update(
        {
            "cancelResponse": cancel_resp,
            "charsBeforeCancelJoin": len("".join(buf)),
            "terminalAfterCancel": terminal.get("type"),
            "ollamaPsBeforeCancel": before_ps,
            "ollamaPsAfterJoin": after_ps,
            "serviceReadyAfter": term2.get("type"),
            "recoveryMs": int((time.perf_counter() - t1) * 1000),
            "recoveryText": "".join(buf2),
            "cancelJoinWaitMs": int((time.perf_counter() - t_cancel) * 1000),
            "note": "Arrêt Ollama runner non garanti si le processus continue après cancel HTTP client/service.",
        }
    )
    (OUT / "cancel.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return result


def residency_experiment(provider: OllamaProvider) -> dict:
    params = GenerationParams(model="qwen3.5:4b", num_ctx=4096, keep_alive="0", temperature=0.2, think=False)
    out: dict[str, Any] = {}
    out["before"] = {"ps": ollama_ps(), "hw": ps_sample()}
    # load
    t0 = time.perf_counter()
    provider.preload("qwen3.5:4b", replace(params, keep_alive="5m"))
    out["afterLoad"] = {
        "ms": int((time.perf_counter() - t0) * 1000),
        "ps": ollama_ps(),
        "hw": ps_sample(),
    }
    # hot gen
    cancel = threading.Event()
    t1 = time.perf_counter()
    text = ""
    metrics = {}
    for d in provider.generate_stream(
        [ChatMessage(role="user", content="Dis bonjour en français, une phrase.")],
        replace(params, keep_alive="5m"),
        cancel_event=cancel,
    ):
        text += d.text
        if d.done:
            metrics = d.metrics
    out["hotGen"] = {
        "ms": int((time.perf_counter() - t1) * 1000),
        "text": text,
        "metrics": metrics,
        "hw": ps_sample(),
        "ps": ollama_ps(),
    }
    # unload
    t2 = time.perf_counter()
    provider.unload("qwen3.5:4b")
    time.sleep(2)
    out["afterUnload"] = {
        "ms": int((time.perf_counter() - t2) * 1000),
        "ps": ollama_ps(),
        "hw": ps_sample(),
    }
    (OUT / "residency.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out


def main() -> int:
    home = resolve_home(os.environ.get("MA_HOME"))
    # Assurer ai.json ollama
    cfg = default_ai_config()
    atomic_write_text(
        ai_config_path(home),
        json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n",
    )

    pid = find_ollama_pid()
    baseline = {
        "A_idleHint": "mesures prises avec Ollama déjà démarré pour MA2-B",
        "ollamaPid": pid,
        "hw": ps_sample(pid),
        "ps": ollama_ps(),
    }
    (OUT / "baseline_hw.json").write_text(json.dumps(baseline, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Provider status via service
    provider_status = api_json(home, "GET", "/v1/provider")
    (OUT / "provider_status.json").write_text(
        json.dumps(provider_status, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Network observation pendant une génération
    net_obs = {"method": "Get-NetTCPConnection OwningProcess=ollama serve", "samples": []}
    th_done = threading.Event()

    def gen_for_net():
        try:
            conv = api_json(home, "POST", "/v1/conversations", {})
            cid = (conv.get("result") or {}).get("id")
            stream_message(
                home,
                cid,
                "Explique en cinq phrases la progression en musculation.",
                on_delta=lambda _p: None,
            )
        finally:
            th_done.set()

    th = threading.Thread(target=gen_for_net, daemon=True)
    th.start()
    for _ in range(8):
        if th_done.is_set():
            break
        net_obs["samples"].append(ps_sample(pid))
        time.sleep(0.8)
    th.join(timeout=180)
    # Classifier remotes
    remotes = []
    for s in net_obs["samples"]:
        for c in s.get("tcp") or []:
            if isinstance(c, dict):
                ra = c.get("RemoteAddress")
                if ra and ra not in {"127.0.0.1", "::1", "0.0.0.0", "::"}:
                    remotes.append(c)
    net_obs["nonLoopbackDuringInference"] = remotes
    net_obs["localOnlyObserved"] = len(remotes) == 0
    (OUT / "network_observation.json").write_text(
        json.dumps(net_obs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    transcripts = scripted_conversations(home)
    corpus_main = run_corpus(home, ROOT / "eval" / "corpus_ma2_v1.json", "v1_ollama")
    corpus_fr = run_corpus(home, ROOT / "eval" / "corpus_ma2_fr_v1.json", "fr_v1_ollama")
    cancel = cancel_experiment(home)
    residency = residency_experiment(OllamaProvider())

    summary = {
        "provider": provider_status,
        "corpusV1Summary": corpus_main["summary"],
        "corpusFrSummary": corpus_fr["summary"],
        "transcriptCount": len(transcripts),
        "networkLocalOnly": net_obs["localOnlyObserved"],
        "cancel": {
            "terminal": cancel.get("terminalAfterCancel"),
            "recovery": cancel.get("serviceReadyAfter"),
        },
        "residencyUnloadPs": residency.get("afterUnload", {}).get("ps"),
    }
    (OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
