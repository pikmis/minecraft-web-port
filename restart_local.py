"""Replace only the Windows loopback listener from this exact checkout."""
import ctypes
import os
import re
import socket
from http.server import ThreadingHTTPServer
import subprocess
from pathlib import Path
from ctypes import wintypes


class ExclusiveLocalHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = False
    allow_reuse_port = False

    def server_bind(self):
        if os.name == 'nt':
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class RestartError(RuntimeError):
    pass


def _powershell(script: str) -> str:
    out = subprocess.run(
        ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8",
        errors="replace", timeout=12, creationflags=subprocess.CREATE_NO_WINDOW,
    )
    if out.returncode:
        raise RestartError("Windows could not verify the listener. It was not stopped.")
    return out.stdout.strip()


def _owner(port: int):
    result = subprocess.run(
        ["netstat.exe", "-ano", "-p", "tcp"],
        capture_output=True, timeout=7, check=True,
        creationflags=subprocess.CREATE_NO_WINDOW,
    ).stdout
    address = f"127.0.0.1:{port}".encode("ascii")
    candidates = set()
    for line in result.splitlines():
        fields = line.split()
        if (len(fields) == 5 and fields[0] == b"TCP" and fields[1] == address
                and fields[2] == b"0.0.0.0:0" and fields[4].isdigit()):
            candidates.add(int(fields[4]))
    if len(candidates) != 1:
        raise RestartError(f"Cannot identify one local listener on :{port}. Nothing was stopped.")
    return candidates.pop()


def _argv(text: str):
    shell = ctypes.WinDLL("shell32", use_last_error=True)
    split = shell.CommandLineToArgvW
    split.argtypes = [wintypes.LPCWSTR, ctypes.POINTER(ctypes.c_int)]
    split.restype = ctypes.POINTER(wintypes.LPWSTR)
    length = ctypes.c_int()
    args = split(text, ctypes.byref(length))
    if not args:
        return []
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    free = kernel.LocalFree
    free.argtypes = [wintypes.HLOCAL]
    free.restype = wintypes.HLOCAL
    try:
        return [args[n] for n in range(length.value)]
    finally:
        free(ctypes.cast(args, ctypes.c_void_p))


def _same_launcher(command_line: str, launcher: Path) -> bool:
    parts = _argv(command_line)
    if not parts or not re.fullmatch(r"pythonw?(?:[0-9.]+)?(?:\.exe)?", Path(parts[0]).name, re.I):
        return False
    tail = parts[1:]
    while tail and tail[0] in ("-B", "-u", "-I", "-E", "-s"):
        tail.pop(0)
    if not tail or any(arg not in ("--serve", "--replace") for arg in tail[1:]):
        return False
    script = Path(tail[0])
    return script.is_absolute() and os.path.normcase(str(script.resolve())) == os.path.normcase(str(launcher.resolve()))


def stop_our_listener(port: int, launcher: Path) -> int:
    if os.name != "nt":
        raise RestartError("Automatic replacement is only available on Windows.")
    pid = _owner(port)
    if pid in (0, os.getpid()):
        raise RestartError("Invalid owner for existing listener.")
    # Keep a process handle pinned through identity verification and shutdown.
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    op = kernel.OpenProcess
    op.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    op.restype = wintypes.HANDLE
    wait = kernel.WaitForSingleObject
    wait.argtypes = [wintypes.HANDLE, wintypes.DWORD]
    wait.restype = wintypes.DWORD
    kill = kernel.TerminateProcess
    kill.argtypes = [wintypes.HANDLE, wintypes.UINT]
    kill.restype = wintypes.BOOL
    close = kernel.CloseHandle
    close.argtypes = [wintypes.HANDLE]
    close.restype = wintypes.BOOL
    handle = op(0x0001 | 0x00100000, False, pid)  # TERMINATE | SYNCHRONIZE
    if not handle:
        raise RestartError(f"Windows will not let this launcher stop PID {pid}. Nothing was stopped.")
    try:
        command = _powershell(
            "$ErrorActionPreference='Stop'; "
            "[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false); "
            f"(Get-CimInstance Win32_Process -Filter 'ProcessId={pid}').CommandLine"
        )
        if (not _same_launcher(command, launcher) or wait(handle, 0) != 258
                or _owner(port) != pid):
            raise RestartError(f"Port {port} is not held by this checkout's launch.py. Nothing was stopped.")
        if not kill(handle, 0):
            raise RestartError(f"Windows refused to stop the old Minecraft port (PID {pid}).")
        if wait(handle, 8000) != 0:
            raise RestartError(f"Old Minecraft port (PID {pid}) did not exit in time.")
        return pid
    finally:
        close(handle)
