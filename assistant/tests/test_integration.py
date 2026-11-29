from __future__ import annotations

import json
import socket
import subprocess
import sys
import threading
import time
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from momentum_assistant import EXIT_ALREADY_RUNNING
from momentum_assistant.service import client_call, port_open
from momentum_assistant.tokenstore import read_token

from support import start_service, stop_service, wait_health, write_profile


class IntegrationTests(unittest.TestCase):
    def test_start_health_stop(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            port = write_profile(home)
            proc = start_service(home)
            try:
                self.assertTrue(wait_health(home), "health timeout")
                status, payload = client_call(home, "GET", "/v1/health")
                self.assertEqual(status, 200)
                self.assertTrue(payload["ok"])
                self.assertEqual(payload["result"]["state"], "idle")
                code = stop_service(home)
                self.assertEqual(code, 0)
                proc.wait(timeout=10)
                self.assertFalse(port_open("127.0.0.1", port))
            finally:
                if proc.poll() is None:
                    proc.kill()

    def test_second_start_refused(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            write_profile(home)
            first = start_service(home)
            try:
                self.assertTrue(wait_health(home))
                second = start_service(home)
                code = second.wait(timeout=15)
                self.assertEqual(code, EXIT_ALREADY_RUNNING)
            finally:
                stop_service(home)
                first.wait(timeout=10)

    def test_simultaneous_starts(self) -> None:
        tmp = TemporaryDirectory()
        home = Path(tmp.name)
        write_profile(home)
        a = start_service(home)
        b = start_service(home)
        try:
            deadline = time.time() + 15
            while time.time() < deadline:
                running = [p for p in (a, b) if p.poll() is None]
                if len(running) == 1 and wait_health(home, timeout=1.0):
                    break
                time.sleep(0.1)
            running = [p for p in (a, b) if p.poll() is None]
            finished = [p.returncode for p in (a, b) if p.poll() is not None]
            self.assertEqual(len(running), 1, f"running={len(running)} finished={finished}")
            self.assertTrue(finished and all(code != 0 for code in finished), finished)
            self.assertIn(EXIT_ALREADY_RUNNING, finished)
            self.assertTrue(wait_health(home, timeout=3))
            self.assertEqual(stop_service(home), 0)
            for p in (a, b):
                if p.poll() is None:
                    p.wait(timeout=10)
        finally:
            for p in (a, b):
                if p.poll() is None:
                    p.kill()
                    p.wait(timeout=5)
            try:
                tmp.cleanup()
            except OSError:
                pass

    def test_auth_and_security(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            port = write_profile(home, origins=["http://localhost:3001"])
            proc = start_service(home)
            try:
                self.assertTrue(wait_health(home))
                token = read_token(home / "token")

                def call(headers: dict, method: str = "GET", path: str = "/v1/health", body: bytes | None = None):
                    req = Request(
                        f"http://127.0.0.1:{port}{path}",
                        data=body,
                        headers=headers,
                        method=method,
                    )
                    try:
                        with urlopen(req, timeout=3) as resp:
                            return resp.status, json.loads(resp.read().decode())
                    except HTTPError as exc:
                        return exc.code, json.loads(exc.read().decode())

                # Sans jeton
                code, _ = call({"Host": "127.0.0.1"})
                self.assertEqual(code, 401)

                # Mauvais jeton
                code, _ = call({"Host": "127.0.0.1", "Authorization": "Bearer nope"})
                self.assertEqual(code, 401)

                # Host invalide
                code, _ = call({"Host": "evil.test", "Authorization": f"Bearer {token}"})
                self.assertEqual(code, 403)

                # Proxy
                code, _ = call({
                    "Host": "127.0.0.1",
                    "Authorization": f"Bearer {token}",
                    "X-Forwarded-For": "8.8.8.8",
                })
                self.assertEqual(code, 403)

                # Origin navigateur non listée
                code, _ = call({
                    "Host": "127.0.0.1",
                    "Authorization": f"Bearer {token}",
                    "Origin": "http://localhost:9999",
                })
                self.assertEqual(code, 403)

                # Origin trompeuse sur CLI (présente alors qu'interdite si non allow)
                # Avec allowlist, Origin valide passe.
                code, payload = call({
                    "Host": "127.0.0.1",
                    "Authorization": f"Bearer {token}",
                    "Origin": "http://localhost:3001",
                })
                self.assertEqual(code, 200)
                self.assertTrue(payload["ok"])

                # Méthode refusée
                code, _ = call(
                    {"Host": "127.0.0.1", "Authorization": f"Bearer {token}"},
                    method="DELETE",
                )
                self.assertEqual(code, 405)

                # Payload trop gros
                big = b"x" * 20_000
                code, _ = call(
                    {
                        "Host": "127.0.0.1",
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json",
                        "Content-Length": str(len(big)),
                    },
                    method="POST",
                    path="/v1/shutdown",
                    body=big,
                )
                self.assertEqual(code, 413)

                # Arrêt sans auth
                code, _ = call(
                    {"Host": "127.0.0.1", "Content-Type": "application/json"},
                    method="POST",
                    path="/v1/shutdown",
                    body=b"{}",
                )
                self.assertEqual(code, 401)
            finally:
                stop_service(home)
                proc.wait(timeout=10)

    def test_crash_recovery(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            port = write_profile(home)
            proc = start_service(home)
            self.assertTrue(wait_health(home))
            proc.kill()
            proc.wait(timeout=10)
            # Port peut mettre un instant à se libérer.
            deadline = time.time() + 5
            while time.time() < deadline and port_open("127.0.0.1", port):
                time.sleep(0.1)
            # Relance malgré verrou obsolète.
            proc2 = start_service(home)
            try:
                self.assertTrue(wait_health(home), "recovery failed")
                self.assertEqual(stop_service(home), 0)
            finally:
                if proc2.poll() is None:
                    proc2.wait(timeout=10)

    def test_port_busy(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            port = write_profile(home)
            holder = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            holder.bind(("127.0.0.1", port))
            holder.listen(1)
            try:
                proc = start_service(home)
                code = proc.wait(timeout=15)
                self.assertEqual(code, 4)  # EXIT_PORT_IN_USE
            finally:
                holder.close()

    def test_no_secrets_in_logs(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            write_profile(home)
            proc = start_service(home)
            try:
                self.assertTrue(wait_health(home))
                token = read_token(home / "token")
                # Requête volontairement journalisée (path only).
                client_call(home, "GET", "/v1/status")
                stop_service(home)
                proc.wait(timeout=10)
                log_text = (home / "assistant.log").read_text(encoding="utf-8")
                self.assertNotIn(token, log_text)
                self.assertNotIn(f"Bearer {token}", log_text)
            finally:
                if proc.poll() is None:
                    proc.kill()


if __name__ == "__main__":
    unittest.main()
