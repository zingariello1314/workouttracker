"""Point d'entrée CLI : start, stop, status, doctor, token, measure."""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

from . import (
    EXIT_CONFIG,
    EXIT_INTERNAL,
    EXIT_NOT_RUNNING,
    EXIT_OK,
    EXIT_UNAUTHORIZED,
    EXIT_USAGE,
    __version__,
)
from .paths import resolve_home, token_path
from .service import AssistantService, ServiceError, client_call, port_open
from .tokenstore import read_token


def _print_json(payload: object) -> None:
    print(json.dumps(payload, ensure_ascii=False, indent=2))


def cmd_start(home: Path) -> int:
    service = AssistantService(home)
    try:
        return service.start()
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return exc.code
    except KeyboardInterrupt:
        return service.stop("keyboard")


def cmd_stop(home: Path) -> int:
    try:
        status, payload = client_call(home, "POST", "/v1/shutdown", body=b"{}")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING if exc.code == EXIT_NOT_RUNNING else exc.code
    if status == 401:
        print("arrêt refusé : jeton invalide", file=sys.stderr)
        return EXIT_UNAUTHORIZED
    if status not in {200, 202}:
        print(f"arrêt refusé ({status})", file=sys.stderr)
        return EXIT_INTERNAL
    # Attendre la libération du port.
    from .config import load_config
    from .paths import config_path

    config = load_config(config_path(home))
    deadline = time.time() + config.shutdown_timeout_seconds + 2
    while time.time() < deadline:
        if not port_open("127.0.0.1", config.port):
            print("arrêté")
            return EXIT_OK
        time.sleep(0.1)
    print("délai d'arrêt dépassé", file=sys.stderr)
    return 8


def cmd_status(home: Path) -> int:
    try:
        status, payload = client_call(home, "GET", "/v1/status")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING
    if status == 401:
        return EXIT_UNAUTHORIZED
    _print_json(payload)
    return EXIT_OK if status == 200 else EXIT_INTERNAL


def cmd_health(home: Path) -> int:
    try:
        status, payload = client_call(home, "GET", "/v1/health")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING
    if status == 401:
        return EXIT_UNAUTHORIZED
    _print_json(payload)
    return EXIT_OK if status == 200 else EXIT_INTERNAL


def cmd_diagnostics(home: Path, export: str | None) -> int:
    try:
        status, payload = client_call(home, "GET", "/v1/diagnostics")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING
    if status == 401:
        return EXIT_UNAUTHORIZED
    if export:
        Path(export).write_text(
            json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"export: {export}")
    else:
        _print_json(payload)
    return EXIT_OK if status == 200 else EXIT_INTERNAL


def cmd_doctor(home: Path) -> int:
    from .diagnostics import doctor_report

    report = doctor_report(home)
    _print_json(report)
    return EXIT_OK if report.get("ok") else EXIT_CONFIG


def cmd_token_show(home: Path) -> int:
    """Affiche le jeton sur stdout. Usage CLI local uniquement, jamais journalisé."""
    try:
        token = read_token(token_path(home))
    except FileNotFoundError:
        print("jeton absent", file=sys.stderr)
        return EXIT_CONFIG
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_CONFIG
    print(token)
    return EXIT_OK


def cmd_token_rotate(home: Path) -> int:
    try:
        status, payload = client_call(home, "POST", "/v1/token/rotate", body=b"{}")
    except ServiceError as exc:
        # Rotation hors ligne si le service ne tourne pas.
        from .tokenstore import rotate_token

        try:
            rotate_token(token_path(home))
            print("jeton tourné (hors ligne)")
            return EXIT_OK
        except Exception as inner:
            print(str(inner), file=sys.stderr)
            return EXIT_CONFIG
    if status == 401:
        return EXIT_UNAUTHORIZED
    _print_json(payload)
    return EXIT_OK if status == 200 else EXIT_INTERNAL


def cmd_chat(home: Path) -> int:
    from .cli_chat import run_chat

    return run_chat(home)


def cmd_pair(home: Path) -> int:
    """Crée un code d'appairage one-shot (jeton maître). Affiche le code pour l'UI."""
    try:
        status, payload = client_call(home, "POST", "/v1/pair/challenge", body=b"{}")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING
    if status == 401:
        return EXIT_UNAUTHORIZED
    if status != 200:
        _print_json(payload)
        return EXIT_INTERNAL
    result = (payload.get("result") or {}) if isinstance(payload, dict) else {}
    code = result.get("code")
    print(f"Code d'appairage (usage unique, ~{result.get('expiresInSeconds', 60)}s) : {code}")
    print("Saisir ce code dans Momentum Intelligence — le jeton maître n'est jamais envoyé au bundle.")
    return EXIT_OK


def cmd_provider(home: Path) -> int:
    try:
        status, payload = client_call(home, "GET", "/v1/provider")
    except ServiceError as exc:
        print(str(exc), file=sys.stderr)
        return EXIT_NOT_RUNNING
    if status == 401:
        return EXIT_UNAUTHORIZED
    _print_json(payload)
    return EXIT_OK if status == 200 else EXIT_INTERNAL


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="momentum-assistant",
        description="Momentum Assistant (MA1 socle + MA2 conversation)",
    )
    parser.add_argument("--home", default=None, help="Profil d'exécution isolé")
    parser.add_argument("--version", action="store_true")
    sub = parser.add_subparsers(dest="command")

    sub.add_parser("start", help="Démarrer le service (bloque)")
    sub.add_parser("stop", help="Demander un arrêt authentifié")
    sub.add_parser("status", help="État du service")
    sub.add_parser("health", help="Santé minimale")
    diag = sub.add_parser("diagnostics", help="Diagnostic non sensible")
    diag.add_argument("--export", default=None, help="Fichier JSON de sortie")
    sub.add_parser("doctor", help="Contrôle local sans serveur")
    sub.add_parser("provider", help="État du provider / modèle (MA2)")
    sub.add_parser("chat", help="Conversation CLI via le service (MA2)")
    sub.add_parser("pair", help="Émettre un code d'appairage navigateur (MA3-A)")
    token = sub.add_parser("token", help="Gestion du jeton local")
    token_sub = token.add_subparsers(dest="token_command")
    token_sub.add_parser("show", help="Afficher le jeton (stdout)")
    token_sub.add_parser("rotate", help="Tourner le jeton")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.version:
        print(__version__)
        return EXIT_OK
    if not args.command:
        parser.print_help()
        return EXIT_USAGE
    home = resolve_home(args.home)
    if args.command == "start":
        return cmd_start(home)
    if args.command == "stop":
        return cmd_stop(home)
    if args.command == "status":
        return cmd_status(home)
    if args.command == "health":
        return cmd_health(home)
    if args.command == "diagnostics":
        return cmd_diagnostics(home, args.export)
    if args.command == "doctor":
        return cmd_doctor(home)
    if args.command == "provider":
        return cmd_provider(home)
    if args.command == "chat":
        return cmd_chat(home)
    if args.command == "pair":
        return cmd_pair(home)
    if args.command == "token":
        if args.token_command == "show":
            return cmd_token_show(home)
        if args.token_command == "rotate":
            return cmd_token_rotate(home)
        parser.parse_args(["token", "-h"])
        return EXIT_USAGE
    return EXIT_USAGE


if __name__ == "__main__":
    raise SystemExit(main())
