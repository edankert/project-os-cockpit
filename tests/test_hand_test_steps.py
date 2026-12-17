"""The steps a person runs for a test note (ISS-0332, TASK-0845).

A test with a `command:` is run by a machine, except for the `hand_steps:` a
note keeps for a person. The release test decides that in
`Check.hand_parts`; the cockpit's panel, runner and checks card must count
the same steps, numbered as the note numbers them under `## Steps`.
"""

from __future__ import annotations

import json
from pathlib import Path

from project_os_cockpit import card_checks, cockpit
from project_os_cockpit.index import Index

STEPS = """# A test

## Purpose

- a bullet before the procedure is not a step

## Steps

1. Open the app.
   - Expected: it opens.
2. Press the green button. Expect: the light turns on.
   - nested bullet that is not a numbered step
   - another nested bullet
3. Press the red button.
4. Close the app.

## Expected

- nothing here is a step
"""


def _record(tmp_path: Path, fm: dict, body: str = STEPS, note_id: str = "TST-0900"):
    docs = tmp_path / "docs"
    path = docs / "tests" / "acceptance" / f"{note_id}-A-Test.md"
    path.parent.mkdir(parents=True, exist_ok=True)
    head = {"type": "[[test]]", "id": note_id, "title": "A test", "status": "active",
            "level": "acceptance", **fm}
    path.write_text("---\n" + "\n".join(f"{k}: {json.dumps(v)}" for k, v in head.items())
                    + "\n---\n\n" + body, encoding="utf-8")
    index = Index.build(docs)
    return index, index.get(index.by_id(note_id))


def _numbers(steps) -> list[int]:
    return [s["n"] for s in steps]


def test_the_runner_and_the_checks_card_read_the_helper_not_every_list_item() -> None:
    src = Path(cockpit.__file__).parent
    assert "hand_test_steps(record)" in (src / "server.py").read_text(encoding="utf-8")
    assert "hand_test_steps(record)" in (src / "card_checks.py").read_text(encoding="utf-8")
    assert "manual_test_steps(record.body" not in (src / "card_checks.py").read_text(encoding="utf-8")


def test_a_command_keeps_only_the_hand_steps_under_their_own_numbers(tmp_path) -> None:
    _index, record = _record(tmp_path, {"command": "npm test", "hand_steps": [2, 4]})
    steps = cockpit.hand_test_steps(record)
    assert _numbers(steps) == [2, 4]
    assert steps[0]["text"] == "Press the green button"
    assert steps[0]["expected"] == "the light turns on."
    assert steps[1]["text"] == "Close the app."


def test_a_command_with_no_hand_steps_leaves_nothing_for_a_person(tmp_path) -> None:
    _index, record = _record(tmp_path, {"command": "npm test"})
    assert cockpit.hand_test_steps(record) == []


def test_no_command_keeps_every_step_and_hand_steps_are_ignored(tmp_path) -> None:
    _index, record = _record(tmp_path, {"hand_steps": [2]})
    steps = cockpit.hand_test_steps(record)
    assert [s["text"] for s in steps] == [
        s["text"] for s in cockpit.manual_test_steps(record.body)]
    assert len(steps) == 6          # the two nested bullets are list items here, as before


def test_commands_alone_name_a_platform_and_so_keep_every_step(tmp_path) -> None:
    _index, record = _record(tmp_path, {"commands": {"android": "gradle test"}})
    assert len(cockpit.hand_test_steps(record)) == len(cockpit.manual_test_steps(record.body))


def test_a_broken_hand_steps_keeps_every_step(tmp_path) -> None:
    every = None
    for broken in ([9], ["two"], "2", []):
        _index, record = _record(tmp_path, {"command": "npm test", "hand_steps": broken})
        every = every or cockpit.manual_test_steps(record.body)
        assert cockpit.hand_test_steps(record) == every, broken


def test_nested_lines_under_a_step_do_not_shift_the_numbers(tmp_path) -> None:
    # Step 3 is the 5th list item (two nested bullets sit above it) but is step 3 to hand_steps.
    _index, record = _record(tmp_path, {"command": "npm test", "hand_steps": [3]})
    steps = cockpit.hand_test_steps(record)
    assert _numbers(steps) == [3]
    assert steps[0]["text"] == "Press the red button."


def test_the_panel_row_and_the_checks_card_count_the_same_steps(tmp_path) -> None:
    index, record = _record(tmp_path, {"command": "npm test", "hand_steps": [1, 3]})
    row = cockpit._test_as_surface(index, record, 90)
    assert row["steps"] == 2
    assert [s["n"] for s in card_checks._steps(record)] == [1, 3]
    index, record = _record(tmp_path, {"command": "npm test"}, note_id="TST-0901")
    assert cockpit._test_as_surface(index, record, 90)["steps"] == 0
    assert card_checks._steps(record) == []


def test_the_review_payload_sends_the_runner_the_same_steps(tmp_path) -> None:
    # server.py sends payload["steps"] = cockpit.hand_test_steps(record): same list, same numbers.
    _index, record = _record(tmp_path, {"command": "npm test", "hand_steps": [4]})
    assert _numbers(cockpit.hand_test_steps(record)) == [4]
    declared = cockpit.manual_test_step_state(record.body, cockpit.hand_test_steps(record))
    assert declared["declared"] == 1
