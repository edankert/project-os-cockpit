"""An issue that waits on you carries the attention dot (TASK-0812).

DES-0004's corner dot means "a specific action from you is outstanding". An
open issue whose fix waits for you to try it is exactly that, and so is one
whose question waits for your decision. The rule is ``owner_check.py``'s: a
non-empty ``check:`` or ``question:``, and a status that is not terminal.
Each test fails when one promise breaks:

- `PhaseSquares.needs_human` is True for such an issue, and stays False for an
  open issue with neither field, an empty one, a fixed one, and a task that
  happens to carry the field;
- a ``question:`` written as a YAML block or a list counts like a line;
- the dot reaches every square: the phase strip's item, the phase header's
  `waiting` count, the context card's square and the worker card's squares;
- the badge does not count it, so it earns no project card on its own and
  acceptance tests stay off the badge (REQ-0037).
"""

from __future__ import annotations

from pathlib import Path

from project_os_cockpit import cockpit
from project_os_cockpit.index import Index
from project_os_cockpit.now_trail import enrich_workers
from project_os_cockpit.obligations import badges_payload

P = 'phase: "[[PHASE-0001-Now]]"'
NOTES = {
    "phases/PHASE-0001-Now.md": 'type: phase\nid: PHASE-0001\ntitle: "Now"\nstatus: active',
    "issues/ISS-0001-Check.md": f'type: issue\nid: ISS-0001\ntitle: "Check"\nstatus: open\n{P}\ncheck: "On an iPad, relaunch: the trainer is still set up."',
    "issues/ISS-0002-Plain.md": f'type: issue\nid: ISS-0002\ntitle: "Plain"\nstatus: open\n{P}',
    "issues/ISS-0003-Empty.md": f'type: issue\nid: ISS-0003\ntitle: "Empty"\nstatus: open\n{P}\ncheck: "  "',
    "issues/ISS-0004-Fixed.md": f'type: issue\nid: ISS-0004\ntitle: "Fixed"\nstatus: fixed\n{P}\ncheck: "Already checked."',
    "issues/ISS-0005-Deferred.md": f'type: issue\nid: ISS-0005\ntitle: "Deferred"\nstatus: deferred\n{P}\ncheck: "Still to try."',
    "issues/ISS-0006-Question.md": f'type: issue\nid: ISS-0006\ntitle: "Question"\nstatus: open\n{P}\nquestion: |\n  Keep the slot, or drop it?\n  Recommendation: keep it.',
    "issues/ISS-0007-Listed.md": f'type: issue\nid: ISS-0007\ntitle: "Listed"\nstatus: open\n{P}\nquestion:\n  - "Which of the two?"',
    "issues/ISS-0008-Answered.md": f'type: issue\nid: ISS-0008\ntitle: "Answered"\nstatus: fixed\n{P}\nquestion: "Decided."',
    "issues/ISS-0009-Blank.md": f'type: issue\nid: ISS-0009\ntitle: "Blank"\nstatus: open\n{P}\nquestion: ""',
    "tasks/TASK-0001-Task.md": f'type: task\nid: TASK-0001\ntitle: "Task"\nstatus: backlog\n{P}\ncheck: "Not an issue."\nquestion: "Not an issue either."',
}
DOTTED = {"ISS-0001", "ISS-0005", "ISS-0006", "ISS-0007"}


def _index(tmp_path: Path) -> Index:
    docs = tmp_path / "docs"
    for rel, front in NOTES.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"---\n{front}\n---\n\n# Note\n", encoding="utf-8")
    return Index.build(docs)


def _record(index: Index, nid: str):
    return index.get(index.by_id(nid))


def test_needs_human_is_true_only_for_an_issue_that_waits_on_you(tmp_path: Path) -> None:
    index = _index(tmp_path)
    squares = cockpit.PhaseSquares(index)
    got = {nid for nid in ("ISS-0001", "ISS-0002", "ISS-0003", "ISS-0004", "ISS-0005",
                          "ISS-0006", "ISS-0007", "ISS-0008", "ISS-0009", "TASK-0001")
           if squares.needs_human(_record(index, nid))}
    assert got == DOTTED


def test_the_phase_strip_draws_the_dot_and_the_header_counts_it(tmp_path: Path) -> None:
    (phase,) = [p for p in cockpit.stats_payload(_index(tmp_path))["phases"] if p["key"] == "PHASE-0001"]
    items = {i["id"]: i for i in [*phase["features"], *phase["loose"]]}
    assert {nid for nid, i in items.items() if i.get("attn")} == DOTTED
    assert items["ISS-0002"].get("attn") is None        # open, no check: plain hollow
    assert phase["waiting"] == len(DOTTED)


def test_the_context_card_and_the_worker_card_draw_the_dot(tmp_path: Path) -> None:
    index = _index(tmp_path)
    squares = cockpit.PhaseSquares(index)
    assert cockpit._context_square(squares, _record(index, "ISS-0001"))["attn"] is True
    assert cockpit._context_square(squares, _record(index, "ISS-0006"))["attn"] is True
    assert cockpit._context_square(squares, _record(index, "ISS-0002"))["attn"] is False
    session = {"session_id": "s", "tickets": [], "agents": [], "agents_done": []}
    enrich_workers(index, session, {"item": {"id": "ISS-0001"}})
    worker = {sq["id"]: sq for sq in session["squares"]}
    assert {nid for nid, sq in worker.items() if sq.get("attn")} == DOTTED & set(worker)
    assert {"ISS-0001", "ISS-0002", "ISS-0006"} <= set(worker)
    assert worker["ISS-0002"].get("attn") is None


def test_the_badge_does_not_count_the_dot(tmp_path: Path) -> None:
    ids = {str(i.get("id", "")) for i in badges_payload(_index(tmp_path)).get("items", [])}
    assert not ids & DOTTED, ids


def test_the_question_text_is_read_as_the_validator_reads_it(tmp_path: Path) -> None:
    from project_os_cockpit.owner_check import issue_question, waits_on_owner
    index = _index(tmp_path)
    assert issue_question(_record(index, "ISS-0006")) == "Keep the slot, or drop it?\nRecommendation: keep it."
    assert issue_question(_record(index, "ISS-0007")) == "Which of the two?"
    for nid in ("ISS-0002", "ISS-0008", "ISS-0009", "TASK-0001"):
        assert issue_question(_record(index, nid)) == "", nid
        assert not waits_on_owner(_record(index, nid)), nid
