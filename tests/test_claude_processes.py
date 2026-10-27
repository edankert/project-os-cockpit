"""A Claude session waiting for you still counts as running (FEAT-0167 / TASK-0732).

On 2026-10-27 the your-trainer session had waited for Edwin for eleven hours in
the cockpit's own terminal, and its card said "No session is running in this
project": the tracker counted a session as live only while a hook had arrived
in the last ten minutes, and a starting sidecar ended every session on record.
Claude keeps `~/.claude/sessions/<pid>.json` for each running process, and the
tracker now asks it. Each test fails when one promise breaks:

- a file counts only when its process is alive and started when the file says,
  so a reused process id or a crash's leftover file is not a running session;
- an unreadable file, or a failing `ps`, says nothing rather than "dead";
- a running session stays live past the ten-minute rule and across a restart,
  in the shown session, the session list and the dispatch guard;
- a session that ended, or whose process is gone, is not live;
- the sidecar gives its tracker the real reader.
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

from project_os_cockpit import claude_processes
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.claude_processes import read_running_sessions

START = "Sat Oct 24 10:54:55 2026"


def _file(directory: Path, pid: int, sid: str, started: str = START, **extra) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    (directory / f"{pid}.json").write_text(
        json.dumps({"pid": pid, "sessionId": sid, "cwd": "/repo", "procStart": started, **extra}),
        encoding="utf-8")


def test_a_file_counts_only_while_its_own_process_runs(tmp_path: Path) -> None:
    d = tmp_path / "sessions"
    _file(d, 101, "running")
    _file(d, 102, "reused", started="Fri Oct 23 09:00:00 2026")   # pid now someone else's
    _file(d, 103, "crashed")                                      # no such process
    _file(d, 104, "padded", started="Sat Oct  4 10:54:55 2026")
    (d / "105.json").write_text("{not json", encoding="utf-8")
    _file(d, 106, "")                                             # no session id
    (d / "107.json").write_text(json.dumps({"pid": 107, "sessionId": "x"}), encoding="utf-8")  # no start
    (d / "notes.txt").write_text("ignored", encoding="utf-8")
    asked: list[list[int]] = []

    def ps(pids: list[int]) -> dict[int, str]:
        asked.append(pids)
        return {101: START + "    ", 102: START, 104: "Sat Oct 4 10:54:55 2026", 107: START}

    assert read_running_sessions(d, ps) == {"running", "padded"}
    assert asked == [[101, 102, 103, 104]], "one ps call, for the files that name a process"


def test_nothing_to_read_says_nothing(tmp_path: Path) -> None:
    assert read_running_sessions(tmp_path / "absent", lambda p: {1: START}) == frozenset()
    _file(tmp_path / "s", 101, "running")
    assert read_running_sessions(tmp_path / "s", lambda p: {}) == frozenset(), "a failed ps is not a live answer"


def test_the_reader_follows_claude_config_dir(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("CLAUDE_CONFIG_DIR", str(tmp_path / "cfg"))
    assert claude_processes.sessions_dir() == tmp_path / "cfg" / "sessions"
    monkeypatch.delenv("CLAUDE_CONFIG_DIR")
    assert claude_processes.sessions_dir() == Path.home() / ".claude" / "sessions"


def test_ps_is_asked_in_the_format_claude_writes(monkeypatch) -> None:
    seen: dict = {}

    class Done:
        stdout = f"  101 {START}\n  bad line\n"

    def run(cmd, **kw):
        seen.update(cmd=cmd, env=kw.get("env"))
        return Done()

    monkeypatch.setattr(claude_processes.subprocess, "run", run)
    assert claude_processes._ps_start_times([101, 7]) == {101: START}
    assert seen["cmd"] == ["ps", "-o", "pid=,lstart=", "-p", "101,7"]
    assert (seen["env"]["TZ"], seen["env"]["LC_ALL"]) == ("UTC", "C"), "local time and day-first dates never match"


# ---- the tracker ---------------------------------------------------------

SID = "18e8b627"
HOURS_AGO = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=11)).isoformat()


def _docs(tmp_path: Path) -> Path:
    docs = tmp_path / "docs"
    docs.mkdir(parents=True)
    return docs


def _waiting(tracker: AgentSessionTracker) -> None:
    tracker.ingest({"hook_event_name": "UserPromptSubmit", "session_id": SID, "prompt": "go"})
    tracker.ingest({"hook_event_name": "Stop", "session_id": SID})
    tracker._sessions[SID]["last_event"] = HOURS_AGO    # waiting for you for 11 hours


def test_a_running_session_waiting_for_hours_is_still_live(tmp_path: Path) -> None:
    running: set[str] = {SID}
    tracker = AgentSessionTracker(docs_root=_docs(tmp_path), running=lambda: frozenset(running))
    _waiting(tracker)
    snap = tracker.snapshot()
    assert snap["session"] and snap["session"]["session_id"] == SID
    assert snap["session"]["state"] == "waiting"
    assert tracker.sessions_payload()[0]["live"] is True
    running.clear()                                     # the process exited without a SessionEnd
    assert tracker.snapshot()["session"] is None
    assert tracker.sessions_payload()[0]["live"] is False


def test_without_a_reader_the_ten_minute_rule_stands(tmp_path: Path) -> None:
    tracker = AgentSessionTracker(docs_root=_docs(tmp_path))
    _waiting(tracker)
    assert tracker.snapshot()["session"] is None

    def broken() -> frozenset[str]:
        raise OSError("no ps here")

    failing = AgentSessionTracker(docs_root=_docs(tmp_path / "b"), running=broken)
    _waiting(failing)
    assert failing.snapshot()["session"] is None, "a failing reader must not break the snapshot"


def test_an_ended_session_is_not_revived_by_its_process(tmp_path: Path) -> None:
    tracker = AgentSessionTracker(docs_root=_docs(tmp_path), running=lambda: frozenset({SID}))
    _waiting(tracker)
    tracker.ingest({"hook_event_name": "SessionEnd", "session_id": SID})
    assert tracker.snapshot()["session"] is None


def test_a_restart_keeps_a_running_session_and_ends_the_rest(tmp_path: Path) -> None:
    docs = _docs(tmp_path)
    path = tmp_path / ".cockpit" / "sessions.json"
    first = AgentSessionTracker(docs_root=docs, sessions_path=path)
    _waiting(first)
    first.ingest({"hook_event_name": "UserPromptSubmit", "session_id": "gone", "prompt": "x"})
    first._persist_locked(force=True)

    after = AgentSessionTracker(docs_root=docs, sessions_path=path, running=lambda: frozenset({SID}))
    rows = {r["session_id"]: r for r in after.sessions_payload()}
    assert rows[SID]["ended"] is None and rows[SID]["live"] is True
    assert rows["gone"]["ended"] is not None and rows["gone"]["live"] is False
    assert after.snapshot()["session"]["session_id"] == SID


def test_the_dispatch_guard_sees_the_running_session(tmp_path: Path) -> None:
    running: set[str] = {SID}
    tracker = AgentSessionTracker(docs_root=_docs(tmp_path), running=lambda: frozenset(running))
    tracker.record_dispatch("TASK-0001", verb="refine", agent="claude")
    _waiting(tracker)
    history = tracker.dispatch_history("TASK-0001")
    assert [(h["session_id"], h["live"]) for h in history] == [(SID, True)]
    running.clear()
    assert tracker.dispatch_history("TASK-0001")[0]["live"] is False


def test_the_sidecar_gives_its_tracker_the_real_reader() -> None:
    src = (Path(__file__).parent.parent / "src" / "project_os_cockpit" / "server.py").read_text(encoding="utf-8")
    assert "running=running_claude_sessions," in src
