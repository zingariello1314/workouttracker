"""One-shot: set temp password, login via API, restore hash. Tokens -> TEMP file only."""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "backend" / "auth_server.db"
USER = "zingariello1314"
TEMP_PWD = "Ma3cVerif!Temp9"
OUT = Path(tempfile.gettempdir()) / "ma3c-auth-temp.json"


def hash_password(password: str, salt_hex: str) -> str:
    salt = bytes.fromhex(salt_hex)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 200000)
    return derived.hex()


def main() -> None:
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute(
        "SELECT id, username, email, role, password_hash, password_salt FROM users WHERE username = ?",
        (USER,),
    )
    row = cur.fetchone()
    if not row:
        raise SystemExit(f"user {USER} not found")
    old_hash = row["password_hash"]
    old_salt = row["password_salt"]
    new_salt = secrets.token_hex(16)
    new_hash = hash_password(TEMP_PWD, new_salt)
    cur.execute(
        "UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?",
        (new_hash, new_salt, row["id"]),
    )
    conn.commit()
    try:
        body = json.dumps({"username": USER, "password": TEMP_PWD}).encode("utf-8")
        req = urllib.request.Request(
            "http://127.0.0.1:8000/auth/login",
            data=body,
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    finally:
        cur.execute(
            "UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?",
            (old_hash, old_salt, row["id"]),
        )
        conn.commit()
        conn.close()

    payload = {
        "access": data.get("accessToken"),
        "refresh": data.get("refreshToken"),
        "remembered": row["id"],
        "assistant": None,
    }
    # preserve assistant session if previous temp had one
    if OUT.exists():
        try:
            prev = json.loads(OUT.read_text(encoding="utf-8"))
            payload["assistant"] = prev.get("assistant")
        except Exception:
            pass
    OUT.write_text(json.dumps(payload), encoding="utf-8")
    print(
        json.dumps(
            {
                "ok": True,
                "out": str(OUT),
                "user": data.get("user", {}).get("username"),
                "accessLen": len(payload["access"] or ""),
                "refreshLen": len(payload["refresh"] or ""),
            }
        )
    )


if __name__ == "__main__":
    main()
