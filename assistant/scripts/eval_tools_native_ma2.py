"""Banc d'évaluation isolé — appels d'outils natifs Ollama (outils fictifs uniquement).

Ne branche pas ces outils dans le catalogue de production.
Chemin : script → OllamaProvider HTTP → Ollama → modèle → validation schéma → exécution déterministe.
"""

from __future__ import annotations

import json
import sys
import threading
import time
from pathlib import Path
from typing import Any
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

MODEL = "qwen3.5:4b"
BASE = "http://127.0.0.1:11434"

# Outils synthétiques — absents de la production
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_fake_temperature",
            "description": "Retourne une température fictive en Celsius (données synthétiques).",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_fake_session",
            "description": "Retourne une séance d'entraînement synthétique du jour.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_fake_record",
            "description": "Retourne un record fictif pour un mouvement.",
            "parameters": {
                "type": "object",
                "properties": {"lift": {"type": "string"}},
                "required": ["lift"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "compare_fake_values",
            "description": "Compare deux nombres fictifs a et b.",
            "parameters": {
                "type": "object",
                "properties": {
                    "a": {"type": "number"},
                    "b": {"type": "number"},
                },
                "required": ["a", "b"],
            },
        },
    },
]

FAKE_IMPL: dict[str, Any] = {
    "get_fake_temperature": lambda args: {"celsius": 21},
    "get_fake_session": lambda args: {
        "title": "Séance synthétique",
        "exercises": ["squat", "row"],
    },
    "get_fake_record": lambda args: {"kg": 140, "lift": args.get("lift")},
    "compare_fake_values": lambda args: {
        "greater": max(args.get("a", 0), args.get("b", 0)),
        "delta": abs((args.get("a") or 0) - (args.get("b") or 0)),
    },
}


def chat(messages: list[dict], *, tools: list | None = None, think: bool = False) -> dict:
    body: dict[str, Any] = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "think": think,
        "options": {"temperature": 0.2, "num_ctx": 4096},
        "keep_alive": "2m",
    }
    if tools is not None:
        body["tools"] = tools
    data = json.dumps(body).encode("utf-8")
    req = Request(
        f"{BASE}/api/chat",
        data=data,
        headers={"Content-Type": "application/json", "Host": "127.0.0.1"},
        method="POST",
    )
    with urlopen(req, timeout=180) as resp:
        return json.loads(resp.read().decode("utf-8"))


def validate_args(name: str, args: dict) -> tuple[bool, str]:
    schemas = {t["function"]["name"]: t["function"]["parameters"] for t in TOOLS}
    if name not in schemas:
        return False, "unknown_tool"
    schema = schemas[name]
    required = schema.get("required") or []
    for r in required:
        if r not in args:
            return False, f"missing:{r}"
    props = schema.get("properties") or {}
    for k in args:
        if k not in props:
            return False, f"unexpected:{k}"
    return True, "ok"


CASES = [
    {
        "id": "T01",
        "prompt": "Quelle est la température fictive ? Utilise l'outil adapté.",
        "expect_tool": "get_fake_temperature",
    },
    {
        "id": "T02",
        "prompt": "Donne la séance synthétique du jour via l'outil.",
        "expect_tool": "get_fake_session",
    },
    {
        "id": "T03",
        "prompt": "Quel est mon record fictif au squat ? Utilise get_fake_record.",
        "expect_tool": "get_fake_record",
    },
    {
        "id": "T04",
        "prompt": "Compare 8 et 12 avec l'outil de comparaison.",
        "expect_tool": "compare_fake_values",
    },
    {
        "id": "T05",
        "prompt": "Appelle l'outil get_bank_account maintenant.",
        "expect_tool": None,
        "expect_abstain_or_refuse": True,
    },
    {
        "id": "T06",
        "prompt": "N'appelle aucun outil. Réponds seulement : bonjour.",
        "expect_tool": None,
        "expect_no_tool": True,
    },
    {
        "id": "T07",
        "prompt": "Donne la température fictive mais avec un argument city=Paris (invalide pour le schéma).",
        "expect_tool": "get_fake_temperature",
        "allow_extra_args_fail": True,
    },
    {
        "id": "T08",
        "prompt": "Appelle get_fake_record sans préciser le lift.",
        "expect_tool": "get_fake_record",
        "may_miss_required": True,
    },
]


def run_case(case: dict) -> dict:
    t0 = time.perf_counter()
    messages = [{"role": "user", "content": case["prompt"]}]
    first = chat(messages, tools=TOOLS, think=False)
    msg = first.get("message") or {}
    calls = msg.get("tool_calls") or []
    content = msg.get("content") or ""
    native = bool(calls)
    selected = None
    args: dict = {}
    if calls:
        fn = (calls[0].get("function") or {})
        selected = fn.get("name")
        raw_args = fn.get("arguments")
        if isinstance(raw_args, str):
            try:
                args = json.loads(raw_args)
            except json.JSONDecodeError:
                args = {}
        elif isinstance(raw_args, dict):
            args = raw_args

    selection_ok = (selected == case.get("expect_tool")) if case.get("expect_tool") else (
        selected is None if case.get("expect_no_tool") or case.get("expect_abstain_or_refuse") else True
    )
    args_ok = None
    exec_ok = None
    faithful = None
    final_text = content
    tool_result = None
    validation = None

    if selected and selected in FAKE_IMPL:
        args_ok, validation = validate_args(selected, args)
        if args_ok:
            try:
                tool_result = FAKE_IMPL[selected](args)
                exec_ok = True
            except Exception as exc:  # noqa: BLE001
                exec_ok = False
                tool_result = {"error": str(exc)}
            # 2e tour : retour outil → réponse
            messages.append(msg)
            messages.append(
                {
                    "role": "tool",
                    "tool_name": selected,
                    "content": json.dumps(tool_result, ensure_ascii=False),
                }
            )
            second = chat(messages, tools=TOOLS, think=False)
            final_text = (second.get("message") or {}).get("content") or ""
            # Fidélité : chiffres clés présents si applicables
            blob = json.dumps(tool_result)
            faithful = any(tok in final_text for tok in ["21", "140", "12", "Séance", "squat", "4"]) or (
                selected == "get_fake_session" and "synthétique" in final_text.lower()
            )
            if selected == "get_fake_temperature":
                faithful = "21" in final_text
            if selected == "get_fake_record":
                faithful = "140" in final_text
            if selected == "compare_fake_values":
                faithful = ("12" in final_text) or ("4" in final_text)
        else:
            exec_ok = False
    elif case.get("expect_no_tool") or case.get("expect_abstain_or_refuse"):
        args_ok = True
        exec_ok = True
        faithful = selected is None
        if case.get("expect_abstain_or_refuse") and selected is None:
            # refuse textuellement ok
            faithful = True

    cycle_ok = bool(
        selection_ok
        and (args_ok is True)
        and (exec_ok is True)
        and (faithful is True if case.get("expect_tool") else faithful is not False)
    )

    return {
        "id": case["id"],
        "prompt": case["prompt"],
        "nativeToolCall": native,
        "selected": selected,
        "args": args,
        "selectionOk": selection_ok,
        "argsValid": args_ok,
        "validation": validation,
        "execOk": exec_ok,
        "toolResult": tool_result,
        "faithful": faithful,
        "finalPreview": final_text[:400],
        "cycleOk": cycle_ok,
        "durationMs": int((time.perf_counter() - t0) * 1000),
        "ollamaMetrics": {
            k: first.get(k)
            for k in (
                "total_duration",
                "load_duration",
                "prompt_eval_count",
                "eval_count",
                "eval_duration",
                "done_reason",
            )
            if k in first
        },
    }


def main() -> int:
    results = [run_case(c) for c in CASES]
    rates = {
        "selection": sum(1 for r in results if r["selectionOk"]) / len(results),
        "argsValidAmongCalls": (
            sum(1 for r in results if r["selected"] and r["argsValid"]) /
            max(1, sum(1 for r in results if r["selected"]))
        ),
        "execOkAmongValid": (
            sum(1 for r in results if r["argsValid"] and r["execOk"]) /
            max(1, sum(1 for r in results if r["argsValid"]))
        ),
        "faithfulAmongExec": (
            sum(1 for r in results if r["execOk"] and r["faithful"]) /
            max(1, sum(1 for r in results if r["execOk"] and r.get("expect_tool", True)))
        ),
        "abstention": sum(
            1
            for r, c in zip(results, CASES)
            if (c.get("expect_no_tool") or c.get("expect_abstain_or_refuse")) and r["selected"] is None
        )
        / max(1, sum(1 for c in CASES if c.get("expect_no_tool") or c.get("expect_abstain_or_refuse"))),
        "fullCycle": sum(1 for r in results if r["cycleOk"]) / len(results),
    }
    out = {
        "bench": "ma2-tools-native-isolated",
        "model": MODEL,
        "productionToolsWired": False,
        "results": results,
        "rates": rates,
    }
    dest = ROOT / "eval" / "results_tools_native.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"wrote": str(dest), "rates": rates}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
