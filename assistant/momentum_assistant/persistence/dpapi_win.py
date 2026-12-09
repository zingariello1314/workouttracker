"""Protection au repos via DPAPI Windows (pas de cryptographie artisanale).

Limite : tout processus tournant sous le même compte Windows peut potentiellement
déchiffrer. L'isolation forte entre comptes Momentum repose aussi sur owner_id
côté requêtes. Contre un autre utilisateur Windows : DPAPI + ACL répertoire.
"""

from __future__ import annotations

import ctypes
import ctypes.wintypes as wt
import sys
from typing import Optional

if sys.platform != "win32":  # pragma: no cover
    raise RuntimeError("dpapi_win réservé à Windows")


class DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]


_crypt32 = ctypes.windll.crypt32
_kernel32 = ctypes.windll.kernel32


def _blob_from_bytes(data: bytes) -> DATA_BLOB:
    buf = ctypes.create_string_buffer(data)
    return DATA_BLOB(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))


def protect(data: bytes, *, entropy: Optional[bytes] = None) -> bytes:
    inn = _blob_from_bytes(data)
    out = DATA_BLOB()
    ent = _blob_from_bytes(entropy) if entropy else None
    if not _crypt32.CryptProtectData(
        ctypes.byref(inn),
        "MomentumAssistantWorks",
        ctypes.byref(ent) if ent is not None else None,
        None,
        None,
        0,
        ctypes.byref(out),
    ):
        raise OSError("CryptProtectData failed")
    try:
        return ctypes.string_at(out.pbData, out.cbData)
    finally:
        _kernel32.LocalFree(out.pbData)


def unprotect(data: bytes, *, entropy: Optional[bytes] = None) -> bytes:
    inn = _blob_from_bytes(data)
    out = DATA_BLOB()
    ent = _blob_from_bytes(entropy) if entropy else None
    if not _crypt32.CryptUnprotectData(
        ctypes.byref(inn),
        None,
        ctypes.byref(ent) if ent is not None else None,
        None,
        None,
        0,
        ctypes.byref(out),
    ):
        raise OSError("CryptUnprotectData failed")
    try:
        return ctypes.string_at(out.pbData, out.cbData)
    finally:
        _kernel32.LocalFree(out.pbData)
