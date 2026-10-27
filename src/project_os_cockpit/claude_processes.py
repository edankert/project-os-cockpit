"""Which Claude sessions have a running process (FEAT-0167 / TASK-0732).

The session tracker learns of a session from its hooks, and a session waiting
for you sends none. It used to count a session as running only while a hook
had arrived in the last ten minutes, and a starting sidecar marked every
session on record as ended. Both guess from silence. On 2026-10-27 the
your-trainer session had waited for Edwin for eleven hours in the cockpit's
own terminal, and its card said "No session is running in this project."

Claude writes the answer itself. A running Claude keeps
``~/.claude/sessions/<pid>.json`` (under ``CLAUDE_CONFIG_DIR`` when that is
set) holding ``pid``, ``sessionId``, ``cwd`` and ``procStart``, and rewrites
``sessionId`` when ``/clear`` starts a new session in the same process.

**The file is Claude's own, not a published format** (RISK-0015). Whatever
this cannot read, it leaves out: an empty answer means the tracker falls back
to its ten-minute rule, never that a session is called dead.

**A process id can be reused** once its process exits, and a crash leaves the
file behind. So a file counts only when its process is alive *and* started
when the file says: ``procStart`` against ``ps -o lstart=``. One ``ps`` call
answers for every file, and the answer is cached for a few seconds, because
the tracker asks on every snapshot.
"""

from __future__ import annotations

import json
import os
import subprocess
import threading
import time
from pathlib import Path
from typing import Callable

CACHE_SECONDS = 5.0
_PS_TIMEOUT = 2.0

_cache_lock = threading.Lock()
_cache: tuple[float, str, frozenset[str]] = (0.0, "", frozenset())


def sessions_dir() -> Path:
    """Where Claude keeps its per-process files."""
    base = os.environ.get("CLAUDE_CONFIG_DIR")
    return (Path(base).expanduser() if base else Path.home() / ".claude") / "sessions"


def _ps_start_times(pids: list[int]) -> dict[int, str]:
    """Each live process's start time as ``ps -o lstart=`` prints it."""
    if not pids:
        return {}
    try:
        out = subprocess.run(
            ["ps", "-o", "pid=,lstart=", "-p", ",".join(str(p) for p in pids)],
            capture_output=True, text=True, timeout=_PS_TIMEOUT, check=False,
            # Claude writes `procStart` as `ps` prints it in English and UTC;
            # this Mac's own `ps` says "Sat 24 Oct" in local time.
            env={**os.environ, "TZ": "UTC", "LC_ALL": "C"},
        ).stdout
    except (OSError, subprocess.SubprocessError):
        return {}
    starts: dict[int, str] = {}
    for line in out.splitlines():
        head, _, rest = line.strip().partition(" ")
        if head.isdigit() and rest.strip():
            starts[int(head)] = rest
    return starts


def _same_time(a: str, b: str) -> bool:
    # "Sat Oct  4 10:54:55 2026" and "Sat Oct 4 10:54:55 2026" are one time.
    return a.split() == b.split()


def read_running_sessions(
    directory: Path,
    start_times: Callable[[list[int]], dict[int, str]] = _ps_start_times,
) -> frozenset[str]:
    """The session ids whose Claude process is running now, uncached."""
    try:
        files = sorted(directory.glob("*.json"))
    except OSError:
        return frozenset()
    claims: list[tuple[int, str, str]] = []   # (pid, session id, procStart)
    for f in files:
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if not isinstance(data, dict):
            continue
        pid, sid, started = data.get("pid"), data.get("sessionId"), data.get("procStart")
        if isinstance(pid, int) and pid > 0 and isinstance(sid, str) and sid \
                and isinstance(started, str) and started:
            claims.append((pid, sid, started))
    if not claims:
        return frozenset()
    live = start_times(sorted({pid for pid, _, _ in claims}))
    return frozenset(
        sid for pid, sid, started in claims
        if pid in live and _same_time(live[pid], started)
    )


def running_claude_sessions() -> frozenset[str]:
    """The session ids whose Claude process is running, cached a few seconds."""
    global _cache
    directory = sessions_dir()
    now = time.monotonic()
    with _cache_lock:
        at, where, ids = _cache
        if where == str(directory) and now - at < CACHE_SECONDS:
            return ids
    ids = read_running_sessions(directory)
    with _cache_lock:
        _cache = (time.monotonic(), str(directory), ids)
    return ids
