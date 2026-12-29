"""The session's estimate of when you are needed again (FEAT-0189 / TASK-0847).

The agent writes ``.project-os/estimates/<session id>.json`` with project-os's
``estimate.py``; the format is defined there. This module reads it and never
writes into ``.project-os/`` or creates it. Only the main checkout's folder is
read, so a session in a second git worktree shows no estimate.

Anything the cards cannot trust reads as no estimate: no file, a damaged one,
another format or version, or a file that names another session.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from . import test_runs

SSE_EVENT = "cockpit:estimate"
FORMAT = "project-os/estimate"
VERSION = 1

#: A session id becomes a file name, so it may hold no separator and may not
#: start with a dot.
_SESSION_ID = re.compile(r"[A-Za-z0-9_][A-Za-z0-9._-]{0,127}")

#: A real file is a few kilobytes; a longer one is not read.
_MAX_BYTES = 256 * 1024

_MAY_NEED_LIMIT = 300


def estimates_dir(project_root: Path) -> Path:
    return Path(project_root) / ".project-os" / "estimates"


def read_estimate(project_root: Path, session_id: Any) -> dict[str, Any] | None:
    """The estimate of one session as the cards read it, or None."""
    if not isinstance(session_id, str) or not _SESSION_ID.fullmatch(session_id):
        return None
    path = estimates_dir(project_root) / f"{session_id}.json"
    try:
        if not path.is_file():
            return None
        with path.open("rb") as handle:
            raw = handle.read(_MAX_BYTES + 1)
        if len(raw) > _MAX_BYTES:
            return None
        data = json.loads(raw.decode("utf-8"))
    except (OSError, ValueError, RecursionError):
        return None
    if not isinstance(data, dict) or data.get("format") != FORMAT:
        return None
    version = data.get("version")
    if isinstance(version, bool) or version != VERSION:
        return None
    if data.get("session") != session_id:
        return None
    out: dict[str, Any] = {}
    times = {}
    for key in ("back", "earliest", "latest", "updated"):
        times[key] = test_runs._parse_time(data.get(key))
        if times[key] is None:
            return None
        out[key] = data[key]
    # Times out of order say nothing a card can put in words (TASK-0851).
    if not times["earliest"] <= times["back"] <= times["latest"]:
        return None
    # The first expected time, which `estimate.py` keeps under `first`, so a
    # card can say how far the time has moved.
    first = data.get("first")
    first = first.get("back") if isinstance(first, dict) else None
    out["first"] = first if test_runs._parse_time(first) is not None else None
    # When the job began, for the cards' time bar (TASK-0855). It can be left
    # out without hiding the words, so a bad one is served as none.
    started = test_runs._parse_time(data.get("started"))
    usable = started is not None and started <= times["earliest"]
    out["started"] = data["started"] if usable else None
    finished = data.get("finished")
    if finished is not None and test_runs._parse_time(finished) is None:
        return None
    out["finished"] = finished
    may_need = data.get("may_need")
    out["may_need"] = may_need[:_MAY_NEED_LIMIT] if isinstance(may_need, str) and may_need else None
    item = data.get("item")
    out["item"] = item[:64] if isinstance(item, str) and item else None
    return out


class EstimateWatcher(test_runs.TestRunWatcher):
    """Publishes ``cockpit:estimate`` when an estimate file changes.

    The agent's own tool calls already make the window read the state again.
    The end of a turn finishes the estimate after that, with no hook event, so
    without this the open card would keep showing a finished time.
    """

    event = SSE_EVENT
    thread_name = "cockpit-estimate"

    def _folders(self) -> dict[str, Path]:
        return {"estimate": estimates_dir(self.project_root)}

    def wants(self, name: str) -> bool:
        return name.endswith(".json") and not name.startswith(".")
