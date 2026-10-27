"""Each context row carries the overview's square (FEAT-0166 / TASK-0708).

A context card that mixes open and finished rows folds the finished ones into
one line of squares. The squares are the overview's (DES-0004), so the sidecar
serves each row's `square` from `cockpit.PhaseSquares` and the renderer never
decides what a status means (ISS-0023). Each test fails when one promise
breaks:

- every linked and backlinked row carries `square`, equal to the overview's
  bucket, state and corner dot for the same note;
- the other marks come through: a cancelled row is dropped, a triage row
  waits on a person.
"""

from __future__ import annotations

from pathlib import Path

from project_os_cockpit import cockpit
from project_os_cockpit.index import Index

NOTES = {
    "features/f/FEAT-0001-Cards.md": 'type: feature\nid: FEAT-0001\ntitle: "Cards"\nstatus: doing',
    "features/f/plan/tasks/TASK-0001-Done.md": 'type: task\nid: TASK-0001\ntitle: "Done"\nstatus: done\nparent: "[[FEAT-0001-Cards]]"',
    "features/f/plan/tasks/TASK-0002-Open.md": 'type: task\nid: TASK-0002\ntitle: "Open"\nstatus: doing\nparent: "[[FEAT-0001-Cards]]"',
    "features/f/plan/tasks/TASK-0003-Dropped.md": 'type: task\nid: TASK-0003\ntitle: "Dropped"\nstatus: cancelled\nparent: "[[FEAT-0001-Cards]]"',
    "issues/ISS-0001-Asks.md": 'type: issue\nid: ISS-0001\ntitle: "Asks"\nstatus: triage\nparent: "[[FEAT-0001-Cards]]"',
}


def _index(tmp_path: Path) -> Index:
    docs = tmp_path / "docs"
    for rel, front in NOTES.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"---\n{front}\n---\n\n# Note\n", encoding="utf-8")
    return Index.build(docs)


def _rows(payload: dict) -> dict[str, dict]:
    return {
        item["id"]: item
        for side in ("linked", "backlinks")
        for group in payload[side]
        for item in group["items"]
    }


def test_every_context_row_carries_the_overviews_square(tmp_path: Path) -> None:
    index = _index(tmp_path)
    rows = _rows(cockpit.context_payload(index, "FEAT-0001"))
    assert set(rows) == {"TASK-0001", "TASK-0002", "TASK-0003", "ISS-0001"}
    squares = cockpit.PhaseSquares(index)
    for nid, row in rows.items():
        record = index.get(index.by_id(nid))
        want = squares.item(record, record.note_type)
        assert row["square"] == {"bucket": want["bucket"], "state": want["state"], "attn": bool(want.get("attn"))}
    # And the other way round, from a task to its feature.
    (feature,) = _rows(cockpit.context_payload(index, "TASK-0002")).values()
    assert feature["square"] == {"bucket": "in_progress", "state": "doing", "attn": False}


def test_the_marks_come_through(tmp_path: Path) -> None:
    rows = _rows(cockpit.context_payload(_index(tmp_path), "FEAT-0001"))
    assert rows["TASK-0001"]["square"] == {"bucket": "done", "state": "delivered", "attn": False}
    assert rows["TASK-0002"]["square"]["state"] == "doing"
    assert rows["TASK-0003"]["square"] == {"bucket": "done", "state": "dropped", "attn": False}
    assert rows["ISS-0001"]["square"]["attn"] is True
