"""The sidecar serves the session's estimate of when you are needed again
(FEAT-0189 / TASK-0847).

Each test fails when one promise breaks: the live session carries the file's
fields, anything untrustworthy reads as none, a session id cannot reach outside
the folder, a revision is served on the next read, nothing is written into
``.project-os/``, and a change to a file is announced.
"""

from __future__ import annotations

import json
import os
import queue
import threading
from pathlib import Path

import pytest

from project_os_cockpit import estimates
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.events import EventBus

SID = "0b7c2f1e-1111-4222-8333-444455556666"
STARTED = "2026-12-29T13:00:00Z"
FIELDS = {
    "back": "2026-12-29T13:40:00Z",
    "earliest": "2026-12-29T13:25:00Z",
    "latest": "2026-12-29T14:10:00Z",
    "updated": "2026-12-29T13:05:00Z",
    "may_need": "A permission for the push.",
    "finished": None,
    "item": "TASK-0847",
}


def _record(**over) -> dict:
    return {"format": "project-os/estimate", "version": 1, "session": SID,
            "started": STARTED, "revisions": [], **FIELDS, **over}


def _put(root: Path, record, name: str = SID) -> Path:
    folder = root / ".project-os" / "estimates"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{name}.json"
    path.write_text(record if isinstance(record, str) else json.dumps(record), encoding="utf-8")
    return path


def _tracker(root: Path) -> AgentSessionTracker:
    (root / "docs").mkdir(exist_ok=True)
    tracker = AgentSessionTracker(docs_root=root / "docs")
    tracker.ingest({"hook_event_name": "UserPromptSubmit", "session_id": SID,
                    "agent": "claude", "prompt": "go"})
    return tracker


def _served(tracker: AgentSessionTracker):
    return tracker.snapshot()["session"]["estimate"]


def test_the_live_session_carries_the_estimate_and_unknown_keys_are_ignored(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record(something_new={"a": 1}))
    assert _served(tracker) == {**FIELDS, "first": None, "started": STARTED}


@pytest.mark.parametrize("started, served", [
    (STARTED, STARTED),
    (FIELDS["earliest"], FIELDS["earliest"]),
    ("2026-12-29T13:25:01Z", None),
    ("soon", None), (None, None), (7, None), ("", None),
], ids=["before", "at-earliest", "after-earliest", "damaged", "null", "number", "empty"])
def test_the_jobs_start_is_served_and_a_bad_one_keeps_the_words(tmp_path: Path, started, served) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record(started=started))
    got = _served(tracker)
    assert got["started"] == served
    assert got["back"] == FIELDS["back"]


def test_a_file_with_no_start_serves_the_estimate(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    record = _record()
    del record["started"]
    _put(tmp_path, record)
    assert _served(tracker) == {**FIELDS, "first": None, "started": None}


@pytest.mark.parametrize("first, served", [
    ({"back": "2026-12-29T13:20:00Z"}, "2026-12-29T13:20:00Z"),
    ({"back": "soon"}, None), ({}, None), ("2026-12-29T13:20:00Z", None),
])
def test_the_first_expected_time_is_served(tmp_path: Path, first, served) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record(first=first))
    assert _served(tracker)["first"] == served


@pytest.mark.parametrize("over", [
    {"earliest": "2026-12-29T13:41:00Z"}, {"latest": "2026-12-29T13:39:00Z"},
], ids=["earliest-after-back", "latest-before-back"])
def test_times_out_of_order_serve_null(tmp_path: Path, over) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record(**over))
    assert _served(tracker) is None


def test_a_waiting_session_still_carries_an_open_estimate(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record())
    tracker.ingest({"hook_event_name": "Stop", "session_id": SID, "agent": "claude"})
    sess = tracker.snapshot()["session"]
    assert (sess["state"], sess["estimate"]["finished"]) == ("waiting", None)


def test_no_file_serves_null_and_creates_nothing(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    assert _served(tracker) is None
    assert not (tmp_path / ".project-os").exists()


@pytest.mark.parametrize("record", [
    "{ not json", "[1, 2]", "", "[" * 100_000,
    _record(format="project-os/test-run"),
    _record(version=2), _record(version=True), _record(version="1"),
    _record(session="another-session"),
    _record(back="soon"), _record(latest=None), _record(updated=7),
    _record(finished=True),
    _record(may_need="x" * (300 * 1024)),
], ids=["damaged", "not-an-object", "empty", "too-deep", "format", "version-2",
        "version-bool", "version-text", "other-session", "back", "latest",
        "updated", "finished", "too-big"])
def test_what_cannot_be_trusted_serves_null(tmp_path: Path, record) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, record)
    assert _served(tracker) is None


def test_a_file_longer_than_the_limit_is_not_read(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, json.dumps(_record()) + " " * (300 * 1024))
    assert _served(tracker) is None


def test_a_pipe_in_the_files_place_does_not_hang_the_state(tmp_path: Path) -> None:
    folder = tmp_path / ".project-os" / "estimates"
    folder.mkdir(parents=True)
    os.mkfifo(folder / f"{SID}.json")
    got: list = []
    reader = threading.Thread(
        target=lambda: got.append(estimates.read_estimate(tmp_path, SID)), daemon=True)
    reader.start()
    reader.join(timeout=5)
    if reader.is_alive():
        (folder / f"{SID}.json").open("w").close()   # let the reader go
    assert got == [None] and not reader.is_alive()


def test_optional_fields_may_be_null_and_finished_is_served(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    _put(tmp_path, _record(item=None, may_need=None, finished="2026-12-29T13:30:00Z"))
    assert _served(tracker) == {**FIELDS, "item": None, "may_need": None, "first": None,
                                "started": STARTED, "finished": "2026-12-29T13:30:00Z"}


@pytest.mark.parametrize("sid", ["../outside", "..", "a/../../outside", "{abs}", "a\\b", "", "x\x00y", "a" * 200])
def test_a_session_id_cannot_leave_the_estimates_folder(tmp_path: Path, sid: str) -> None:
    (tmp_path / ".project-os" / "estimates" / "a").mkdir(parents=True)
    sid = sid.replace("{abs}", str(tmp_path / "elsewhere"))
    # A well-formed estimate naming this id, wherever the id would point.
    if sid and "\x00" not in sid and len(sid) < 150:
        target = tmp_path / ".project-os" / "estimates" / f"{sid}.json"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(_record(session=sid)), encoding="utf-8")
    assert estimates.read_estimate(tmp_path, sid) is None


def test_a_revision_is_served_on_the_next_read(tmp_path: Path) -> None:
    tracker = _tracker(tmp_path)
    path = _put(tmp_path, _record())
    assert _served(tracker)["back"] == FIELDS["back"]
    _put(tmp_path, _record(back="2026-12-29T13:55:00Z"))
    before = (path.read_bytes(), path.stat().st_mtime_ns, sorted(p.name for p in path.parent.iterdir()))
    assert _served(tracker)["back"] == "2026-12-29T13:55:00Z"
    assert (path.read_bytes(), path.stat().st_mtime_ns, sorted(p.name for p in path.parent.iterdir())) == before


def test_an_estimate_written_or_revised_is_announced(tmp_path: Path) -> None:
    bus = EventBus()
    seen: "queue.Queue" = queue.Queue()
    bus.subscribe(seen.put)
    watcher = estimates.EstimateWatcher(tmp_path, bus, debounce_seconds=0.05, rearm_seconds=0.1)
    watcher.start()
    try:
        assert not (tmp_path / ".project-os").exists()
        for back in ("2026-12-29T13:40:00Z", "2026-12-29T13:55:00Z"):
            _put(tmp_path, _record(back=back))
            assert seen.get(timeout=10).event_type == "cockpit:estimate"
            # One write may be reported more than once; drain before the next.
            with pytest.raises(queue.Empty):
                while True:
                    seen.get(timeout=1.0)
    finally:
        watcher.stop()
