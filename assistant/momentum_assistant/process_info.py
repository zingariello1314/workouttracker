"""Inspection de processus Windows, sans terminer quoi que ce soit."""

from __future__ import annotations

import ctypes
import subprocess
import sys
from ctypes import wintypes

if sys.platform == "win32":
    _KERNEL = ctypes.WinDLL("kernel32", use_last_error=True)
    _PSAPI = ctypes.WinDLL("psapi", use_last_error=True)
    _PROCESS_QUERY_LIMITED = 0x1000
    _PROCESS_QUERY_INFORMATION = 0x0400

    _KERNEL.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    _KERNEL.OpenProcess.restype = wintypes.HANDLE
    _KERNEL.CloseHandle.argtypes = [wintypes.HANDLE]
    _KERNEL.CloseHandle.restype = wintypes.BOOL
    _KERNEL.QueryFullProcessImageNameW.argtypes = [
        wintypes.HANDLE,
        wintypes.DWORD,
        wintypes.LPWSTR,
        ctypes.POINTER(wintypes.DWORD),
    ]
    _KERNEL.QueryFullProcessImageNameW.restype = wintypes.BOOL
    class _PROCESS_MEMORY_COUNTERS(ctypes.Structure):
        _fields_ = [
            ("cb", wintypes.DWORD),
            ("PageFaultCount", wintypes.DWORD),
            ("PeakWorkingSetSize", ctypes.c_size_t),
            ("WorkingSetSize", ctypes.c_size_t),
            ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPagedPoolUsage", ctypes.c_size_t),
            ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
            ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
            ("PagefileUsage", ctypes.c_size_t),
            ("PeakPagefileUsage", ctypes.c_size_t),
        ]

    _PSAPI.GetProcessMemoryInfo.argtypes = [
        wintypes.HANDLE,
        ctypes.POINTER(_PROCESS_MEMORY_COUNTERS),
        wintypes.DWORD,
    ]
    _PSAPI.GetProcessMemoryInfo.restype = wintypes.BOOL

    class _FILETIME(ctypes.Structure):
        _fields_ = [("low", wintypes.DWORD), ("high", wintypes.DWORD)]

    _KERNEL.GetProcessTimes.argtypes = [
        wintypes.HANDLE,
        ctypes.POINTER(_FILETIME),
        ctypes.POINTER(_FILETIME),
        ctypes.POINTER(_FILETIME),
        ctypes.POINTER(_FILETIME),
    ]
    _KERNEL.GetProcessTimes.restype = wintypes.BOOL

    class _PROCESSENTRY32W(ctypes.Structure):
        _fields_ = [
            ("dwSize", wintypes.DWORD),
            ("cntUsage", wintypes.DWORD),
            ("th32ProcessID", wintypes.DWORD),
            ("th32DefaultHeapID", ctypes.c_void_p),
            ("th32ModuleID", wintypes.DWORD),
            ("cntThreads", wintypes.DWORD),
            ("th32ParentProcessID", wintypes.DWORD),
            ("pcPriClassBase", wintypes.LONG),
            ("dwFlags", wintypes.DWORD),
            ("szExeFile", wintypes.WCHAR * 260),
        ]

    class _THREADENTRY32(ctypes.Structure):
        _fields_ = [
            ("dwSize", wintypes.DWORD),
            ("cntUsage", wintypes.DWORD),
            ("th32ThreadID", wintypes.DWORD),
            ("th32OwnerProcessID", wintypes.DWORD),
            ("tpBasePri", wintypes.LONG),
            ("tpDeltaPri", wintypes.LONG),
            ("dwFlags", wintypes.DWORD),
        ]

    _KERNEL.CreateToolhelp32Snapshot.argtypes = [wintypes.DWORD, wintypes.DWORD]
    _KERNEL.CreateToolhelp32Snapshot.restype = wintypes.HANDLE
    _KERNEL.Process32FirstW.argtypes = [wintypes.HANDLE, ctypes.POINTER(_PROCESSENTRY32W)]
    _KERNEL.Process32FirstW.restype = wintypes.BOOL
    _KERNEL.Process32NextW.argtypes = [wintypes.HANDLE, ctypes.POINTER(_PROCESSENTRY32W)]
    _KERNEL.Process32NextW.restype = wintypes.BOOL
    _KERNEL.Thread32First.argtypes = [wintypes.HANDLE, ctypes.POINTER(_THREADENTRY32)]
    _KERNEL.Thread32First.restype = wintypes.BOOL
    _KERNEL.Thread32Next.argtypes = [wintypes.HANDLE, ctypes.POINTER(_THREADENTRY32)]
    _KERNEL.Thread32Next.restype = wintypes.BOOL

    _TH32CS_SNAPPROCESS = 0x00000002
    _TH32CS_SNAPTHREAD = 0x00000004
else:
    _KERNEL = None


def process_exists(pid: int) -> bool:
    return process_image(pid) is not None


def process_image(pid: int) -> str | None:
    if sys.platform != "win32" or pid <= 0:
        return None
    handle = _KERNEL.OpenProcess(_PROCESS_QUERY_LIMITED, False, pid)
    if not handle:
        return None
    try:
        size = wintypes.DWORD(32_768)
        buffer = ctypes.create_unicode_buffer(size.value)
        if not _KERNEL.QueryFullProcessImageNameW(handle, 0, buffer, ctypes.byref(size)):
            return None
        return buffer.value
    finally:
        _KERNEL.CloseHandle(handle)


def command_line(pid: int) -> str | None:
    """Ligne de commande, pour identifier une instance. N'arrête rien."""
    if sys.platform != "win32" or pid <= 0:
        return None
    script = (
        f"(Get-CimInstance Win32_Process -Filter \"ProcessId={int(pid)}\").CommandLine"
    )
    try:
        completed = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
            capture_output=True,
            text=True,
            timeout=8,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    if completed.returncode != 0:
        return None
    text = (completed.stdout or "").strip()
    return text or None


def _open_query(pid: int):
    handle = _KERNEL.OpenProcess(_PROCESS_QUERY_LIMITED | 0x0010, False, pid)
    return handle or None


def working_set_bytes(pid: int) -> int | None:
    if sys.platform != "win32":
        return None
    handle = _open_query(pid)
    if not handle:
        return None
    try:
        counters = _PROCESS_MEMORY_COUNTERS()
        counters.cb = ctypes.sizeof(counters)
        if not _PSAPI.GetProcessMemoryInfo(handle, ctypes.byref(counters), counters.cb):
            return None
        return int(counters.WorkingSetSize)
    finally:
        _KERNEL.CloseHandle(handle)


def cpu_seconds(pid: int) -> float | None:
    if sys.platform != "win32":
        return None
    handle = _open_query(pid)
    if not handle:
        return None
    try:
        created, exited, kernel, user = _FILETIME(), _FILETIME(), _FILETIME(), _FILETIME()
        if not _KERNEL.GetProcessTimes(
            handle,
            ctypes.byref(created),
            ctypes.byref(exited),
            ctypes.byref(kernel),
            ctypes.byref(user),
        ):
            return None

        def _ticks(value: _FILETIME) -> int:
            return (value.high << 32) + value.low

        return (_ticks(kernel) + _ticks(user)) / 10_000_000
    finally:
        _KERNEL.CloseHandle(handle)


def thread_count(pid: int) -> int | None:
    if sys.platform != "win32":
        return None
    snapshot = _KERNEL.CreateToolhelp32Snapshot(_TH32CS_SNAPTHREAD, 0)
    if snapshot == wintypes.HANDLE(-1).value or not snapshot:
        return None
    try:
        entry = _THREADENTRY32()
        entry.dwSize = ctypes.sizeof(entry)
        count = 0
        found = _KERNEL.Thread32First(snapshot, ctypes.byref(entry))
        while found:
            if int(entry.th32OwnerProcessID) == pid:
                count += 1
            entry.dwSize = ctypes.sizeof(entry)
            found = _KERNEL.Thread32Next(snapshot, ctypes.byref(entry))
        return count
    finally:
        _KERNEL.CloseHandle(snapshot)


def child_pids(parent: int) -> list[int]:
    if sys.platform != "win32":
        return []
    snapshot = _KERNEL.CreateToolhelp32Snapshot(_TH32CS_SNAPPROCESS, 0)
    if not snapshot or snapshot == wintypes.HANDLE(-1).value:
        return []
    try:
        entry = _PROCESSENTRY32W()
        entry.dwSize = ctypes.sizeof(entry)
        found = _KERNEL.Process32FirstW(snapshot, ctypes.byref(entry))
        children: list[int] = []
        while found:
            if int(entry.th32ParentProcessID) == parent:
                children.append(int(entry.th32ProcessID))
            entry.dwSize = ctypes.sizeof(entry)
            found = _KERNEL.Process32NextW(snapshot, ctypes.byref(entry))
        return children
    finally:
        _KERNEL.CloseHandle(snapshot)


def tcp_endpoints(pid: int) -> list[tuple[str, str, str]]:
    """(local, remote, state) via netstat. Observation externe, pas un journal."""
    try:
        completed = subprocess.run(
            ["netstat", "-ano", "-p", "tcp"],
            capture_output=True,
            text=True,
            timeout=8,
        )
    except (OSError, subprocess.TimeoutExpired):
        return []
    rows: list[tuple[str, str, str]] = []
    for line in (completed.stdout or "").splitlines():
        parts = line.split()
        if len(parts) < 5 or parts[0].upper() != "TCP":
            continue
        if parts[-1] != str(pid):
            continue
        rows.append((parts[1], parts[2], parts[3]))
    return rows


def udp_endpoints(pid: int) -> list[str]:
    try:
        completed = subprocess.run(
            ["netstat", "-ano", "-p", "udp"],
            capture_output=True,
            text=True,
            timeout=8,
        )
    except (OSError, subprocess.TimeoutExpired):
        return []
    found: list[str] = []
    for line in (completed.stdout or "").splitlines():
        parts = line.split()
        if len(parts) < 4 or parts[0].upper() != "UDP":
            continue
        if parts[-1] != str(pid):
            continue
        found.append(parts[1])
    return found
