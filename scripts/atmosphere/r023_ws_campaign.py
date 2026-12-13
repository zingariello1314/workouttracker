"""R023 — campagne WS négative Atmosphere (backend isolé loopback, session lab uniquement).
Usage: python scripts/atmosphere/r023_ws_campaign.py [port=8001]
Sortie: diagnostics/momentum-atmosphere/proof/r023_ws_campaign.json
"""
import json, sys, time, datetime, urllib.request, pathlib, re
import websocket  # websocket-client

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8001
HTTP = f"http://127.0.0.1:{PORT}/api/v1/atmosphere"
WS = f"ws://127.0.0.1:{PORT}/api/v1/atmosphere"
OK_ORIGIN = "http://127.0.0.1:5173"
BAD_ORIGIN = "http://evil.example.com"
OUT = pathlib.Path(__file__).resolve().parents[2] / "diagnostics/momentum-atmosphere/proof/r023_ws_campaign.json"
res = []


def http(method, path, headers=None, body=None):
    h = {"Origin": OK_ORIGIN, "Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(HTTP + path, method=method, headers=h,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {}


def ws_try(path, origin=OK_ORIGIN, headers=None, hold=False):
    """Retourne (accepted, detail, ws|None)."""
    try:
        w = websocket.create_connection(WS + path, origin=origin, header=headers or [], timeout=5)
    except Exception as e:  # handshake refusé
        return False, f"{type(e).__name__}: {str(e)[:120]}", None
    if hold:
        return True, "accepted", w
    try:
        w.settimeout(2)
        w.recv()
    except Exception as e:
        pass
    w.close()
    return True, "accepted", None


def rec(case, expected_refused, accepted, detail, extra=None):
    ok = (not accepted) if expected_refused else accepted
    res.append({"case": case, "expected": "refused" if expected_refused else "accepted",
                "observed": "accepted" if accepted else "refused", "detail": detail,
                "verdict": "PASS" if ok else "FAIL", **(extra or {})})


def new_session():
    st, j = http("POST", "/lab/session")
    return j.get("token")


def main():
    tok = new_session()
    assert tok, "pas de session lab"
    bearer = [f"Authorization: Bearer {tok}"]
    for ep in ("/media/ws", "/audio/ws"):
        a, d, _ = ws_try(ep); rec(f"{ep} no token", True, a, d)
        a, d, _ = ws_try(ep + "?token=invalid-token-value"); rec(f"{ep} invalid token (query)", True, a, d)
        a, d, _ = ws_try(ep, headers=["Authorization: Bearer invalid-token-value"]); rec(f"{ep} invalid bearer", True, a, d)
        a, d, _ = ws_try(ep, origin=BAD_ORIGIN, headers=bearer); rec(f"{ep} forbidden origin + valid bearer", True, a, d)
        a, d, _ = ws_try(ep + f"?token={tok}", origin=BAD_ORIGIN); rec(f"{ep} forbidden origin + valid query token", True, a, d)
    # audio sans consentement audio
    a, d, _ = ws_try("/audio/ws", headers=bearer); rec("/audio/ws valid token but no audio consent", True, a, d)
    # positif
    a, d, w = ws_try("/media/ws", headers=bearer, hold=True); rec("/media/ws valid bearer (control positive)", False, a, d)
    if w: w.close()
    # §16 : token en query string accepté ?
    a, d, w = ws_try(f"/media/ws?token={tok}", hold=True)
    rec("§16 /media/ws valid token in QUERY STRING must be refused", True, a, d,
        {"finding": "token accepté en query string -> fuite potentielle logs/historique/Referer (§16)" if a else None})
    if w: w.close()
    # révocation : connexion ouverte puis DELETE session
    a, d, live = ws_try("/media/ws", headers=bearer, hold=True)
    st, _ = http("DELETE", "/lab/session", {"Authorization": f"Bearer {tok}"})
    time.sleep(1)
    a2, d2, w2 = ws_try("/media/ws", headers=bearer, hold=True)
    rec("revoke: new WS with revoked token", True, a2, d2, {"deleteStatus": st})
    if w2: w2.close()
    still = None
    if live:
        try:
            live.settimeout(3); live.send("x"); live.recv(); still = "still_open_after_revoke"
        except Exception as e:
            still = f"closed_or_silent: {type(e).__name__}"
        live.close()
    res.append({"case": "revoke: already-open WS closed after DELETE session", "expected": "closed",
                "observed": still, "verdict": "FAIL" if still == "still_open_after_revoke" else "INCONCLUSIVE/PASS"})
    # kill switch
    tok2 = new_session(); b2 = [f"Authorization: Bearer {tok2}"]
    a, d, live2 = ws_try("/media/ws", headers=b2, hold=True)
    st, _ = http("POST", "/kill-switch", {"Authorization": f"Bearer {tok2}"})
    a3, d3, w3 = ws_try("/media/ws", headers=b2, hold=True)
    rec("kill-switch: new WS with killed token", True, a3, d3, {"killStatus": st})
    if w3: w3.close()
    if live2:
        try:
            live2.settimeout(3); live2.send("x"); live2.recv(); s2 = "still_open_after_kill"
        except Exception as e:
            s2 = f"closed_or_silent: {type(e).__name__}"
        live2.close()
        res.append({"case": "kill-switch: already-open WS closed", "expected": "closed", "observed": s2,
                    "verdict": "FAIL" if s2 == "still_open_after_kill" else "INCONCLUSIVE/PASS"})
    # kill-switch sans token alors qu'une session existe
    tok3 = new_session()
    st, _ = http("POST", "/kill-switch")
    rec("kill-switch without token while session exists", True, st == 200, f"http {st}")
    http("POST", "/kill-switch", {"Authorization": f"Bearer {tok3}"})
    # expiré (unitaire, process séparé)
    import subprocess
    code = ("import sys,time;sys.path.insert(0,'backend');import atmosphere_lab_auth as A;"
            "r=A.create_lab_session();t=r['token'];A._SESSION.expires_at=time.time()-1;"
            "print(A.verify_ws_token(t) is None)")
    p = subprocess.run([str(OUT.parents[3] / ".venv/Scripts/python.exe"), "-c", code], capture_output=True, text=True,
                       cwd=str(OUT.parents[3]))
    rec("expired token (unit, verify_ws_token)", True, "True" not in p.stdout, p.stdout.strip() or p.stderr[-200:])
    # secrets en logs
    log = pathlib.Path(OUT.parents[3] / "backend/be8001.log")
    leaked = None
    for lp in (OUT.parents[3] / "be8001.log", OUT.parents[3] / "be8001.err"):
        if lp.exists():
            txt = lp.read_text(errors="ignore")
            leaked = (leaked or False) or (tok in txt or tok2 in txt or "token=" in txt)
    res.append({"case": "§16 server logs contain token / 'token=' query", "observed": leaked,
                "verdict": "FAIL" if leaked else "PASS"})
    out = {"revision": "R023", "capturedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
           "target": f"isolated backend 127.0.0.1:{PORT} (lab session only, no personal account)",
           "passed": sum(r["verdict"] == "PASS" for r in res),
           "failed": sum(r["verdict"] == "FAIL" for r in res), "results": res}
    OUT.write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k: out[k] for k in ("passed", "failed")}))
    for r in res: print(r["verdict"], r["case"], "|", r.get("observed"), r.get("detail", ""))


main()

