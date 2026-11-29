"""Verrou d'instance. Un PID seul ne suffit jamais à terminer un processus."""

from __future__ import annotations

import json
import os
import sys
import uuid
from dataclasses import dataclass
from pathlib import Path

from .atomic import atomic_write_text
from . import process_info

MARKER = "momentum-assistant"
ENV_INSTANCE = "MOMENTUM_ASSISTANT_INSTANCE"


class LockError(Exception):
    pass


class AlreadyRunning(LockError):
    def __init__(self, message: str, *, pid: int | None = None):
        super().__init__(message)
        self.pid = pid


@dataclass(frozen=True)
class LockRecord:
    pid: int
    instance_id: str
    home: str
    port: int
    image: str | None
    marker: str
    started_at: str

    def to_dict(self) -> dict:
        return {
            "pid": self.pid,
            "instanceId": self.instance_id,
            "home": self.home,
            "port": self.port,
            "image": self.image,
            "marker": self.marker,
            "startedAt": self.started_at,
        }


@dataclass
class HeldLock:
    path: Path
    record: LockRecord
    fd: int


def _parse(data: object) -> LockRecord | None:
    if not isinstance(data, dict):
        return None
    try:
        pid = int(data["pid"])
        instance_id = str(data["instanceId"])
        home = str(data["home"])
        port = int(data["port"])
        marker = str(data.get("marker") or "")
        started_at = str(data.get("startedAt") or "")
        image = data.get("image")
        image_s = str(image) if image else None
    except (KeyError, TypeError, ValueError):
        return None
    if pid <= 0 or not instance_id or marker != MARKER:
        return None
    return LockRecord(pid, instance_id, home, port, image_s, marker, started_at)


def read_lock(path: Path) -> LockRecord | None:
    try:
        raw = path.read_text(encoding="utf-8-sig")
    except FileNotFoundError:
        return None
    except OSError:
        return None
    try:
        return _parse(json.loads(raw))
    except json.JSONDecodeError:
        return None


def holder_is_alive(record: LockRecord) -> bool:
    """Vérifie que le PID existe et appartient à cette instance.

    En cas de doute (ligne de commande indisponible), on refuse de voler le
    verrou : un faux positif « mort » provoquerait un double démarrage.
    """
    if not process_info.process_exists(record.pid):
        return False
    image = process_info.process_image(record.pid)
    if not image:
        return True
    image_name = Path(image).name.lower()
    cmdline = process_info.command_line(record.pid)
    if cmdline is None:
        return image_name.startswith("python")
    cmdline_l = cmdline.lower()
    if record.instance_id and record.instance_id in cmdline:
        return True
    if "momentum_assistant" in cmdline_l or MARKER in cmdline_l:
        return True
    if record.home.replace("\\", "/").lower() in cmdline.replace("\\", "/").lower():
        return True
    return False


def _try_lock_fd(fd: int) -> bool:
    if sys.platform == "win32":
        import msvcrt

        try:
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            return True
        except OSError:
            return False
    else:
        try:
            import fcntl

            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return True
        except OSError:
            return False


def _unlock_fd(fd: int) -> None:
    try:
        if sys.platform == "win32":
            import msvcrt

            msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
        else:
            import fcntl

            fcntl.flock(fd, fcntl.LOCK_UN)
    except OSError:
        pass


def acquire(path: Path, *, home: Path, port: int, started_at: str) -> HeldLock:
    """Prend le verrou. N'arrête jamais un autre processus."""
    instance_id = uuid.uuid4().hex
    os.environ[ENV_INSTANCE] = instance_id
    image = process_info.process_image(os.getpid())
    record = LockRecord(
        pid=os.getpid(),
        instance_id=instance_id,
        home=str(home),
        port=port,
        image=image,
        marker=MARKER,
        started_at=started_at,
    )
    path.parent.mkdir(parents=True, exist_ok=True)

    for _ in range(5):
        existing = read_lock(path)
        if existing is not None and holder_is_alive(existing):
            # Confirmer aussi via le verrou OS si possible.
            try:
                probe = os.open(str(path), os.O_RDWR | os.O_BINARY)
            except OSError:
                raise AlreadyRunning(
                    f"instance déjà active (pid={existing.pid}, port={existing.port})",
                    pid=existing.pid,
                ) from None
            try:
                if not _try_lock_fd(probe):
                    raise AlreadyRunning(
                        f"instance déjà active (pid={existing.pid}, port={existing.port})",
                        pid=existing.pid,
                    )
                # Verrou OS obtenu alors que le PID semble vivant : incohérence rare.
                _unlock_fd(probe)
            finally:
                os.close(probe)
            raise AlreadyRunning(
                f"instance déjà active (pid={existing.pid}, port={existing.port})",
                pid=existing.pid,
            )

        flags = os.O_RDWR | os.O_CREAT | os.O_BINARY
        try:
            fd = os.open(str(path), flags)
        except OSError as exc:
            raise LockError("ouverture du verrou impossible") from exc

        if not _try_lock_fd(fd):
            os.close(fd)
            existing = read_lock(path)
            pid = existing.pid if existing else None
            raise AlreadyRunning(
                f"instance déjà active (pid={pid}, port={port})",
                pid=pid,
            )

        try:
            payload = (json.dumps(record.to_dict(), ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            os.ftruncate(fd, 0)
            os.lseek(fd, 0, os.SEEK_SET)
            os.write(fd, payload)
            os.fsync(fd)
            return HeldLock(path=path, record=record, fd=fd)
        except Exception:
            _unlock_fd(fd)
            os.close(fd)
            raise

    raise LockError("impossible d'acquérir le verrou")


def release(held: HeldLock) -> None:
    try:
        current = read_lock(held.path)
        if current is not None and current.instance_id == held.record.instance_id:
            pass
        _unlock_fd(held.fd)
        os.close(held.fd)
    except OSError:
        try:
            os.close(held.fd)
        except OSError:
            pass
    try:
        # Ne supprimer que si le contenu est encore le nôtre.
        current = read_lock(held.path)
        if current is not None and current.instance_id == held.record.instance_id:
            held.path.unlink()
    except OSError:
        pass


def write_runtime(path: Path, payload: dict) -> None:
    atomic_write_text(path, json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
