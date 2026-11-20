"""What the strip's project row shows, in one answer (FEAT-0162 / TASK-0682).

The row sits in the agent strip above the cockpit's terminal and says where
the project stands: the focus item, the validator's counts, what needs the
person here, a test run while it runs, CI while it runs or after it failed,
and the routing hint. It replaces the project line above the Claude prompt
in cockpit terminals (FEAT-0162 decision 1), so its wording follows that
line's: `test-status.py --segment` for tests, `ci-status.py`'s
`segment_text` for CI, and project-os's plugin's `lineText` for the rest.

Every fact is worded here, so the renderer only lays the row out. A fact
that cannot be read is ``None``, never 0: the row leaves it out.

``checks`` counts the open issues that wait on your check by hand
(``owner_check.py``), for the project card's health line (TASK-0810).

The other projects' count is not here: a sidecar knows only its own project,
and the renderer asks the shell for it (TASK-0683).
"""

from __future__ import annotations

import os
import re
import subprocess
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

from . import obligations as _obligations
from . import test_runs
from .index import Index
from .owner_check import issues_waiting

SCHEMA_VERSION = 1

#: How long a finished test run stays on the row (FEAT-0162 question 2's
#: recommended answer: "after the run, the result for 10 minutes").
FINISHED_RUN_SECONDS = 10 * 60

#: The focus slots the row names, most specific first; the hint script picks
#: the same one (`model-routing-hint.sh`: task, then issue, then feature).
FOCUS_SLOTS = ("task", "issue", "feature")

#: What the routing hint's bracketed category is called on the row. Kept in
#: step with project-os's plugin (`ROUTES` in
#: `tools/adapters/claude-code/plugin/hooks/register.ts`), so the row says
#: what the line said for the same focus item (FEAT-0162 criterion 11).
ROUTES = {
    "planning": "planner",
    "execution": "hand over long runs",
    "review": "independent-reviewer",
    "parked, not terminal": "parked",
    "terminal": "nothing in flight",
}

HINT_SCRIPT = Path("tools") / "adapters" / "claude-code" / "hooks" / "model-routing-hint.sh"

_HINT_RE = re.compile(r"^project-os: focus item (\S+) is '([^']*)'(?:, phase (\S+))? \(([^)]*)\)")

#: Command states the running wording counts under ✗, as test-status.py does.
_FAILED_STATES = ("failing", "interrupted")


def _plural(n: int, one: str, many: str) -> str:
    return f"{n} {one if n == 1 else many}"


def _short_span(seconds: float | None) -> str:
    """test-status.py's spelling: 45s, 8m, 1h10m."""
    s = int(max(0, seconds or 0))
    if s < 60:
        return f"{s}s"
    if s < 3600:
        return f"{s // 60}m"
    return f"{s // 3600}h{(s % 3600) // 60:02d}m"


def _tests_label(command: dict[str, Any]) -> str:
    ids = command.get("tests") or []
    label = ids[0] if ids else f"#{command.get('index')}"
    if len(ids) > 1:
        label += f" +{len(ids) - 1}"
    return label


# ---- the routing hint -------------------------------------------------------

class RouteReader:
    """The routing hint's category for this repo, from project-os's own hint
    script, run again only when SNAPSHOT.yaml changes.

    The script is the one place the category is decided (HC-008), so the row
    runs it rather than restating its status table. A repo without the
    script, or a run that fails, has no route: the row leaves it out.
    """

    def __init__(self, project_root: Path) -> None:
        self.project_root = Path(project_root)
        self._lock = threading.Lock()
        self._key: tuple[int, int] | None = None
        self._route: str | None = None

    def _snapshot_key(self) -> tuple[int, int] | None:
        try:
            st = (self.project_root / "SNAPSHOT.yaml").stat()
        except OSError:
            return None
        return (st.st_mtime_ns, st.st_size)

    def route(self) -> str | None:
        key = self._snapshot_key()
        if key is None:
            return None
        with self._lock:
            if key == self._key:
                return self._route
        route = self._run()
        with self._lock:
            self._key, self._route = key, route
        return route

    def _run(self) -> str | None:
        script = self.project_root / HINT_SCRIPT
        if not script.is_file():
            return None
        try:
            done = subprocess.run(
                ["bash", str(script)], input="{}", capture_output=True, text=True, timeout=10,
                cwd=self.project_root, env={**os.environ, "CLAUDE_PROJECT_DIR": str(self.project_root)},
            )
        except (OSError, subprocess.SubprocessError):
            return None
        if done.returncode != 0:
            return None
        return parse_route(done.stdout)


def parse_route(text: str) -> str | None:
    """The route word from the hint script's output, as project-os's plugin's
    `parseHint` reads it; ``None`` when the line is missing or unknown."""
    line = next((l for l in text.splitlines() if l.startswith("project-os: ")), "")
    m = _HINT_RE.match(line)
    return ROUTES.get(m.group(4)) if m else None


# ---- the facts --------------------------------------------------------------

def focus_fact(index: Index) -> dict[str, Any] | None:
    """The most specific focus item with its status and phase, and the note it
    opens; ``None`` when nothing is in focus."""
    from .cockpit import focus_block  # cockpit.py is the larger module; import late

    block = focus_block(index) or {}
    items = block.get("items") or {}
    item = next((items[slot] for slot in FOCUS_SLOTS if slot in items), None)
    if item is None:
        return None
    phase = (items.get("phase") or {}).get("id") or ""
    status = item.get("status") or ""
    parts = [f"{item['id']} {status}".strip()] + ([phase] if phase else [])
    return {
        "id": item["id"],
        "status": status,
        "phase": phase,
        "rel": item.get("rel") or "",
        "text": " · ".join(parts),
    }


def validator_fact(report: dict[str, Any] | None) -> dict[str, Any] | None:
    """The validator's error and review-stale counts, worded as project-os's
    line words them, or ``None`` when no report has been made yet or the
    validator could not run. A REVIEW-STALE finding is counted once, as
    review-stale, whether it is a warning or an error."""
    if not report or report.get("state") not in ("ok", "failing"):
        return None
    errors = report.get("errors") or []
    warnings = report.get("warnings") or []
    stale = sum(1 for e in [*errors, *warnings] if e.get("code") == "REVIEW-STALE")
    count = sum(1 for e in errors if e.get("code") != "REVIEW-STALE")
    parts = []
    if count:
        parts.append(_plural(count, "validator error", "validator errors"))
    if stale:
        parts.append(f"{stale} review-stale")
    return {"errors": count, "review_stale": stale, "text": " · ".join(parts)}


def needs_you_fact(index: Index) -> dict[str, Any]:
    """This project's needs-you total, the badges' own (FEAT-0157 criterion 1),
    with the row's words for it: empty at zero, because the row never says 0."""
    total = int(_obligations.badges_payload(index)["total"])
    text = "" if total <= 0 else (f"{total} needs you" if total == 1 else f"{total} need you")
    return {"total": total, "text": text}


def checks_fact(index: Index) -> dict[str, Any]:
    """The open issues that wait on your check, for the project card
    (TASK-0810): how many, their IDs, and the card's words, "" at zero."""
    ids = [row["id"] for row in issues_waiting(index)]
    total = len(ids)
    text = "" if total == 0 else (f"{total} check for you" if total == 1 else f"{total} checks for you")
    return {"total": total, "ids": ids, "text": text}


def tests_fact(project_root: Path, *, now: datetime, host: str | None = None,
               alive: Callable[[int], bool] = test_runs.pid_alive) -> dict[str, Any] | None:
    """The latest test run while it runs, and for ten minutes after it ends.

    The running wording is `test-status.py --segment`'s:
    `tests 44/139 ✗1 ⏱2 ▶ TST-0270 12/40 8m`. A run whose process has gone
    reads as stopped, as on the Tests page.
    """
    read = test_runs.run_payload(project_root, now=now, host=host, alive=alive)
    if read.get("state") != "ok":
        return None
    run = read["run"]
    counts = run.get("counts") or {}
    commands = run.get("commands") or []
    state = run["state"]
    total = len(commands)
    marks = []
    failed = sum(counts.get(s, 0) for s in _FAILED_STATES)
    if failed:
        marks.append(f"✗{failed}")
    if counts.get("timed_out"):
        marks.append(f"⏱{counts['timed_out']}")

    if state == "running":
        finished = sum(1 for c in commands if c.get("state") not in ("waiting", "running"))
        parts = [f"tests {finished}/{total}", *marks]
        current = next((c for c in commands if c.get("state") == "running"), None)
        if current is not None:
            parts.append(f"▶ {_tests_label(current)}")
            done_of = (current.get("progress") or "").split(" ")[0]
            if "/" in done_of:
                parts.append(done_of)
            parts.append(_short_span(current.get("seconds")))
        return {"state": state, "live": True, "text": " ".join(parts)}

    ended = test_runs._parse_time(run.get("updated")) or test_runs._parse_time(run.get("started"))
    if ended is None or (now - ended).total_seconds() > FINISHED_RUN_SECONDS:
        return None
    if state in ("stopped", "interrupted"):
        finished = sum(1 for c in commands if c.get("state") not in ("waiting", "running", "interrupted"))
        text = " ".join([f"tests stopped {finished}/{total}", *marks])
    elif state == "failing":
        bad = [c for c in commands if c.get("state") in ("failing", "timed_out", "unrunnable")]
        text = " ".join(["tests", *(marks or ["✗"]), *([_tests_label(bad[0])] if bad else [])])
    elif state == "passing":
        text = f"tests passed {total}/{total}"
    else:
        return None
    return {"state": state, "live": False, "text": text}


def ci_fact(project_root: Path, *, now: datetime) -> dict[str, Any] | None:
    """CI while a workflow on the branch runs, or after its latest finished
    run failed; ``None`` when every workflow is green or nothing is known.

    The wording is `ci-status.py`'s `segment_text`, plus how long a running
    workflow has run: `CI ✗ validate-docs 8bf1562`, `CI ▶ validate-docs
    8bf1562 3m`. A workflow stays red until a later run succeeds
    (TEST-RUNS.md, "The CI file").
    """
    status, data = test_runs._read_json(test_runs.ci_dir(project_root) / "latest.json", test_runs.CI_FORMAT)
    if status != "ok" or not isinstance(data, dict):
        return None
    red: dict[str, list[str]] = {}
    running: dict[str, list[str]] = {}
    longest: float | None = None
    url = ""
    for wf in data.get("workflows") if isinstance(data.get("workflows"), list) else []:
        if not isinstance(wf, dict):
            continue
        name = wf.get("name") if isinstance(wf.get("name"), str) else ""
        latest = wf.get("latest") if isinstance(wf.get("latest"), dict) else {}
        done = wf.get("last_finished") if isinstance(wf.get("last_finished"), dict) else {}
        is_running = latest.get("status") not in (None, "", "completed")
        if done.get("conclusion") in test_runs.CI_RED:
            sha = str(done.get("commit") or "")[:7]
            red.setdefault(sha, []).append(name + (" ▶" if is_running else ""))
            url = url or str(done.get("url") or "")
        elif is_running:
            sha = str(latest.get("commit") or "")[:7]
            running.setdefault(sha, []).append(name)
            url = url or str(latest.get("url") or "")
            started = test_runs._parse_time(latest.get("created"))
            if started is not None:
                age = (now - started).total_seconds()
                longest = age if longest is None else max(longest, age)
    if not url.startswith(("https://", "http://")):
        url = ""
    for mark, groups, state in (("✗", red, "failed"), ("▶", running, "running")):
        if groups:
            text = f"CI {mark} " + ", ".join(f"{', '.join(n)} {sha}".rstrip() for sha, n in groups.items())
            if state == "running" and longest is not None:
                text += f" {_short_span(longest)}"
            return {"state": state, "text": text, "url": url}
    return None


def _age(seconds: float) -> str:
    """How long ago, as a project card says it: `now`, `12 min`, `6 h`, `3 d`."""
    s = int(max(0, seconds))
    if s < 60:
        return "now"
    if s < 3600:
        return f"{s // 60} min"
    if s < 86400:
        return f"{s // 3600} h"
    return f"{s // 86400} d"


def health_fact(project_root: Path, *, now: datetime, host: str | None = None,
                alive: Callable[[int], bool] = test_runs.pid_alive) -> dict[str, Any]:
    """CI and the latest test run as a project card's health line says them
    (FEAT-0169 / TASK-0714, DES-0017 plate 1).

    Unlike the strip's facts above, green is said, not left out: the card
    reads ``✓ CI`` beside a project whose CI passed, and a card that said
    nothing could not be told from one whose CI is unknown. So each fact is
    ``None`` only when it cannot be read. And the latest test run stays
    however old it is, because the card has no other place for it.

    Each fact is ``{"state", "glyph", "text", "bad"}``; ``glyph`` is drawn
    before the text, and ``bad`` is what turns it red. CI's also carries the
    failing run's ``url``.
    """
    return {"ci": _ci_health(project_root, now=now),
            "tests": _tests_health(project_root, now=now, host=host, alive=alive)}


def _ci_health(project_root: Path, *, now: datetime) -> dict[str, Any] | None:
    status, data = test_runs._read_json(test_runs.ci_dir(project_root) / "latest.json", test_runs.CI_FORMAT)
    if status != "ok" or not isinstance(data, dict):
        return None
    red: list[str] = []
    red_at: datetime | None = None
    url = ""
    running: list[str] = []
    finished = 0
    for wf in data.get("workflows") if isinstance(data.get("workflows"), list) else []:
        if not isinstance(wf, dict):
            continue
        name = wf.get("name") if isinstance(wf.get("name"), str) else ""
        latest = wf.get("latest") if isinstance(wf.get("latest"), dict) else {}
        done = wf.get("last_finished") if isinstance(wf.get("last_finished"), dict) else {}
        if latest.get("status") not in (None, "", "completed"):
            running.append(name)
        if not done:
            continue
        finished += 1
        if done.get("conclusion") in test_runs.CI_RED:
            red.append(name)
            when = test_runs._parse_time(done.get("updated")) or test_runs._parse_time(done.get("created"))
            if when is not None and (red_at is None or when > red_at):
                red_at = when
            url = url or str(done.get("url") or "")
    if not url.startswith(("https://", "http://")):
        url = ""
    if red:
        text = "CI " + ", ".join(red) + (f" · {_age((now - red_at).total_seconds())}" if red_at else "")
        return {"state": "failed", "glyph": "✕", "text": text, "bad": True, "url": url}
    if running:
        return {"state": "running", "glyph": "▶", "text": "CI " + ", ".join(running), "bad": False, "url": ""}
    if finished:
        return {"state": "passed", "glyph": "✓", "text": "CI", "bad": False, "url": ""}
    return None


def _tests_health(project_root: Path, *, now: datetime, host: str | None,
                  alive: Callable[[int], bool]) -> dict[str, Any] | None:
    read = test_runs.run_payload(project_root, now=now, host=host, alive=alive)
    if read.get("state") != "ok":
        return None
    run = read["run"]
    commands = run.get("commands") or []
    total = len(commands)
    bad = sum(1 for c in commands if c.get("state") in ("failing", "timed_out", "unrunnable", "interrupted"))
    state = run["state"]
    if state == "running":
        finished = sum(1 for c in commands if c.get("state") not in ("waiting", "running"))
        pct = round(100 * finished / total) if total else 0
        text = f"tests running {pct}%" + (f" · {bad} failing" if bad else "")
        return {"state": state, "glyph": "●", "text": text, "bad": bool(bad)}
    if state == "passing":
        return {"state": state, "glyph": "✓", "text": f"tests {total}/{total}", "bad": False}
    if state == "failing":
        return {"state": state, "glyph": "✕", "text": f"tests {bad} failing", "bad": True}
    if state in ("stopped", "interrupted"):
        finished = sum(1 for c in commands if c.get("state") not in ("waiting", "running", "interrupted"))
        return {"state": "stopped", "glyph": "■", "text": f"tests stopped {finished}/{total}", "bad": False}
    return None


def payload(index: Index, project_root: Path, *, validation_report: dict[str, Any] | None,
            route_reader: RouteReader | None = None, now: datetime | None = None,
            host: str | None = None, alive: Callable[[int], bool] = test_runs.pid_alive) -> dict[str, Any]:
    """Every fact the project row shows, each worded.

    Raises when the needs-you count cannot be read: the route answers 500
    rather than a zero. The other facts are ``None`` when they cannot be read.
    """
    now = now or datetime.now(timezone.utc)
    return {
        "schema_version": SCHEMA_VERSION,
        "focus": focus_fact(index),
        "validator": validator_fact(validation_report),
        "needs_you": needs_you_fact(index),
        "checks": checks_fact(index),
        "tests": tests_fact(project_root, now=now, host=host, alive=alive),
        "ci": ci_fact(project_root, now=now),
        "health": health_fact(project_root, now=now, host=host, alive=alive),
        "route": route_reader.route() if route_reader is not None else None,
    }
