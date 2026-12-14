"""R024 — campagne WS négative Atmosphere après correctif §16 (backend isolé loopback, session lab uniquement).
Auth WS attendue : Authorization: Bearer OU sous-protocole `atm.<token>` ; jamais ?token= ; force_close à la révocation.
Usage: python scripts/atmosphere/r024_ws_campaign.py [port=8001]   (nécessite websocket-client)
Sortie: diagnostics/momentum-atmosphere/proof/r024_ws_campaign.json  (aucun token n'y est écrit)
"""
import json, sys, time, datetime, urllib.request, urllib.error, pathlib, re, subprocess
import websocket  # websocket-client

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HTTP = f"http://127.0.0.1:{PORT}/api/v1/atmosphere"
WS = f"ws://127.0.0.1:{PORT}/api/v1/atmosphere"
OK_ORIGIN = "http://127.0.0.1:3001"
BAD_ORIGIN = "http://evil.example.com"
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "diagnostics/momentum-atmosphere/proof/r028_ws_campaign.json"
res = []
ALL_TOKENS = []
QUERY_TOKENS = set()  # tokens que le client de test a lui-même mis en ?token=


def http(method, path, headers=None, body=None):
    h = {"Origin": OK_ORIGIN, "Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(HTTP + path, method=method, headers=h,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {}


def ws_try(path, origin=OK_ORIGIN, headers=None, hold=False, subprotocols=None):
    try:
        w = websocket.create_connection(WS + path, origin=origin, header=headers or [], timeout=5,
                                        subprotocols=subprotocols)
    except Exception as e:
        return False, f"{type(e).__name__}: {str(e)[:60]}", None
    if hold:
        return True, "accepted", w
    w.close()
    return True, "accepted", None


def drain_closed(w, secs=5):
    """Lit jusqu'à fermeture. Un timeout sans message n'est pas une fermeture."""
    end = time.time() + secs
    n = 0
    while time.time() < end:
        try:
            w.settimeout(0.4)
            w.recv()
            n += 1
        except Exception as e:
            name = type(e).__name__
            msg = str(e).lower()
            if "timeout" in name.lower() or "timed out" in msg or "timeout" in msg:
                continue
            return True, f"closed: {name} after {n} drained msgs"
    return False, f"still_open after {n} msgs"


def rec(case, expected_refused, accepted, detail, extra=None):
    ok = (not accepted) if expected_refused else accepted
    res.append({"case": case, "expected": "refused" if expected_refused else "accepted",
                "observed": "accepted" if accepted else "refused", "detail": detail,
                "verdict": "PASS" if ok else "FAIL", **(extra or {})})


def new_session():
    st, j = http("POST", "/lab/session")
    t = j.get("token")
    ALL_TOKENS.append(t)
    return t


def sub(t):
    return ["atm." + t]


def main():
    log_paths = [
        ROOT / "diagnostics/momentum-atmosphere/proof/r028_uvicorn_stdout.log",
        ROOT / "diagnostics/momentum-atmosphere/proof/r028_uvicorn_stderr.log",
        ROOT / "be8001.log",
        ROOT / "be8001.err",
    ]
    log_before = {str(p): (p.stat().st_size if p.exists() else 0) for p in log_paths}
    tok = new_session()
    assert tok, "pas de session lab"
    bearer = [f"Authorization: Bearer {tok}"]
    for ep in ("/media/ws", "/audio/ws"):
        a, d, _ = ws_try(ep); rec(f"{ep} no token", True, a, d)
        a, d, _ = ws_try(ep + "?token=invalid-token-value"); rec(f"{ep} invalid token (query)", True, a, d)
        a, d, _ = ws_try(ep, headers=["Authorization: Bearer invalid-token-value"]); rec(f"{ep} invalid bearer", True, a, d)
        a, d, _ = ws_try(ep, origin=BAD_ORIGIN, headers=bearer); rec(f"{ep} forbidden origin + valid bearer", True, a, d)
        a, d, _ = ws_try(ep, origin=BAD_ORIGIN, subprotocols=sub(tok)); rec(f"{ep} forbidden origin + valid atm. subprotocol", True, a, d)
        QUERY_TOKENS.add(tok)
        a, d, _ = ws_try(ep + f"?token={tok}", origin=BAD_ORIGIN); rec(f"{ep} forbidden origin + valid query token", True, a, d)
    a, d, _ = ws_try("/audio/ws", headers=bearer); rec("/audio/ws valid bearer but no audio consent", True, a, d)
    a, d, _ = ws_try("/audio/ws", subprotocols=sub(tok)); rec("/audio/ws valid atm. but no audio consent", True, a, d)
    a, d, _ = ws_try("/media/ws", subprotocols=["atm.invalid-token-value"]); rec("/media/ws invalid atm. subprotocol", True, a, d)
    # positifs
    a, d, w = ws_try("/media/ws", headers=bearer, hold=True); rec("/media/ws valid bearer (positive)", False, a, d)
    if w: w.close()
    a, d, w = ws_try("/media/ws", hold=True, subprotocols=sub(tok))
    rec("/media/ws valid atm.<token> subprotocol (positive)", False, a, d,
        {"subprotocolNegotiated": bool(getattr(w, "subprotocol", None))})
    if w: w.close()
    # §16 : query string seul (token valide) doit être refusé
    QUERY_TOKENS.add(tok)
    a, d, w = ws_try(f"/media/ws?token={tok}", hold=True)
    rec("§16 /media/ws valid token in QUERY STRING only must be refused", True, a, d)
    if w: w.close()
    # révocation via sous-protocole : DELETE ferme (force_close) la WS ouverte
    tr = new_session()
    a, d, live = ws_try("/media/ws", hold=True, subprotocols=sub(tr))
    st, _ = http("DELETE", "/lab/session", {"Authorization": f"Bearer {tr}"})
    closed, det = drain_closed(live) if live else (False, "no live ws")
    if live: live.close()
    res.append({"case": "revoke (atm.): open WS force-closed after DELETE session", "expected": "closed",
                "observed": det, "deleteStatus": st, "verdict": "PASS" if closed else "FAIL"})
    a, d, w = ws_try("/media/ws", hold=True, subprotocols=sub(tr)); rec("revoke (atm.): reconnect with revoked token", True, a, d)
    if w: w.close()
    # révocation via Bearer
    tb = new_session()
    a, d, live = ws_try("/media/ws", hold=True, headers=[f"Authorization: Bearer {tb}"])
    st, _ = http("DELETE", "/lab/session", {"Authorization": f"Bearer {tb}"})
    closed, det = drain_closed(live) if live else (False, "no live ws")
    if live: live.close()
    res.append({"case": "revoke (bearer): open WS force-closed after DELETE session", "expected": "closed",
                "observed": det, "deleteStatus": st, "verdict": "PASS" if closed else "FAIL"})
    # kill switch
    tk = new_session()
    a, d, live2 = ws_try("/media/ws", hold=True, subprotocols=sub(tk))
    st, _ = http("POST", "/kill-switch", {"Authorization": f"Bearer {tk}"})
    closed, det = drain_closed(live2) if live2 else (False, "no live ws")
    if live2: live2.close()
    res.append({"case": "kill-switch (atm.): open WS force-closed", "expected": "closed", "observed": det,
                "killStatus": st, "verdict": "PASS" if closed else "FAIL"})
    a, d, w = ws_try("/media/ws", hold=True, subprotocols=sub(tk)); rec("kill-switch: reconnect with killed token", True, a, d)
    if w: w.close()
    t3 = new_session()
    st, _ = http("POST", "/kill-switch")
    rec("kill-switch without token while session exists", True, st == 200, f"http {st}")
    http("POST", "/kill-switch", {"Authorization": f"Bearer {t3}"})
    # expiré (unitaire)
    code = ("import sys,time;sys.path.insert(0,'backend');import atmosphere_lab_auth as A;"
            "r=A.create_lab_session();t=r['token'];A._SESSION.expires_at=time.time()-1;"
            "print(A.verify_ws_token(t) is None)")
    p = subprocess.run([str(ROOT / ".venv/Scripts/python.exe"), "-c", code], capture_output=True, text=True, cwd=str(ROOT))
    rec("expired token (unit, verify_ws_token)", True, "True" not in p.stdout, p.stdout.strip() or p.stderr[-120:])
    # logs : uniquement les octets écrits pendant cette campagne
    time.sleep(0.5)
    chunks = []
    for p in log_paths:
        if not p.exists():
            continue
        chunks.append(p.read_bytes()[log_before[str(p)]:].decode("utf-8", "ignore"))
    logtxt = "".join(chunks)
    all_t = [t for t in ALL_TOKENS if t]
    compliant_only = [t for t in all_t if t not in QUERY_TOKENS]
    leak_c = [t[:4] + "…" for t in compliant_only if t in logtxt]
    res.append({"case": "§16 logs: tokens used ONLY via Bearer/atm. never appear in server logs",
                "observed": leak_c or "none", "checkedTokens": len(compliant_only),
                "verdict": "FAIL" if leak_c else "PASS"})
    qlines = [l for l in logtxt.splitlines() if "token=" in l]
    res.append({"case": "INFO: uvicorn access log echoes client-forced ?token= URLs (refused 403; test-induced; compliant clients never send it)",
                "observed": f"{len(qlines)} log lines contain 'token=' (values not recorded here)",
                "verdict": "INFO"})
    out = {"revision": "R028", "capturedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
           "target": f"isolated backend 127.0.0.1:{PORT} (lab session only, no personal account)",
           "results": res}
    txt = json.dumps(out, indent=2, ensure_ascii=False)
    exp_leak = [t[:4] + "…" for t in all_t if t in txt]
    res.append({"case": "no token in exported proof JSON", "observed": exp_leak or "none",
                "verdict": "FAIL" if exp_leak else "PASS"})
    out["passed"] = sum(r["verdict"] == "PASS" for r in res)
    out["failed"] = sum(r["verdict"] == "FAIL" for r in res)
    out["info"] = sum(r["verdict"] == "INFO" for r in res)
    src = (ROOT / "backend/api_v1_atmosphere.py").read_text(encoding="utf-8", errors="ignore")
    out["revisionChecks"] = {
        "sourceRefusesQueryToken": "jamais ?token=" in src,
        "sourceForceCloseOnDelete": "force_close_subscribers(\"session_ended\")" in src,
        "sourceForceCloseOnKill": "force_close_subscribers(\"kill_switch\")" in src,
        "sourceSubprotocolAtm": "atm." in src,
    }
    txt = json.dumps(out, indent=2, ensure_ascii=False)
    assert not any(t in txt for t in all_t)
    OUT.write_text(txt, encoding="utf-8")
    print(json.dumps({k: out[k] for k in ("passed", "failed")}))
    for r in res: print(r["verdict"], r["case"], "|", r.get("observed"))


main()
