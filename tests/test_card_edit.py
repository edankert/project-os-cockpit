"""A proposed edit, judged from the bar (FEAT-0174, TASK-0769 and TASK-0770).

Each test sends real requests to a sidecar and reads the note file back: the
file must not change until the agent applies an accepted edit (DES-0018 D5).
A note change is announced on the server's bus, as the watcher does.
"""

from __future__ import annotations

import time
from pathlib import Path

import pytest

from project_os_cockpit import card_edit
from project_os_cockpit.events import FileEvent
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

REQ = """---
type: "[[requirement]]"
id: REQ-0109
aliases: ["REQ-0109"]
title: "Pro entitlement"
status: active
created: 2026-10-29
updated: 2026-10-29
---

# Pro entitlement

## Acceptance criteria

6. The paywall names the price before the purchase sheet opens.
7. The description mentions neither ads nor unlimited puzzles.
"""

OLD = "neither ads nor unlimited puzzles"
NEW = "neither ads nor unlimited custom puzzles"


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "requirements").mkdir()
    note = docs / "requirements" / "REQ-0109-Pro-Entitlement.md"
    note.write_text(REQ, encoding="utf-8")
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, note, server
    finally:
        httpd.shutdown()


def _file(port: int, **card) -> tuple[int, dict]:
    body = {"note": "REQ-0109", "kind": "edit", "title": "Reword criterion 7",
            "payload": {"old": OLD, "new": NEW}, "session_id": "s-1", **card}
    return _post(port, "/api/cockpit/cards", body)


def _answer(port: int, card: dict, verb: str, **more) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": verb, **more}, SECRET)


def _showing(port: int) -> list[dict]:
    return _get(port, "/api/cockpit/cards")["cards"]


def _write(server, note: Path, text: str) -> None:
    """Edit the note as an agent would, and tell the bus as the watcher does."""
    note.write_text(text, encoding="utf-8")
    rel = note.relative_to(server.docs_root).as_posix()
    server.bus.publish(FileEvent(kind="modified", rel_path=rel, abs_path=note))


def _live_session(port: int) -> None:
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})


# ---- TASK-0769: filing and drawing ------------------------------------------


def test_an_edit_card_carries_the_old_and_the_new_text(sidecar) -> None:
    port, note, _ = sidecar
    status, body = _file(port)
    assert status == 200, body
    payload = body["card"]["payload"]
    assert payload["old"] == OLD and payload["new"] == NEW
    assert payload["state"] == "proposed"
    assert note.read_text(encoding="utf-8") == REQ, "filing changes nothing in the note"


def test_filing_is_refused_when_the_old_text_is_not_in_the_note(sidecar) -> None:
    port, _note, _ = sidecar
    status, body = _file(port, payload={"old": "unlimited custom puzzles", "new": "x"})
    assert status == 400 and "not in REQ-0109" in body["error"]
    assert _showing(port) == []


def test_filing_is_refused_without_both_texts_or_when_they_are_the_same(sidecar) -> None:
    port, _note, _ = sidecar
    assert "needs the old text" in _file(port, payload={"new": NEW})[1]["error"]
    assert "needs the new text" in _file(port, payload={"old": OLD})[1]["error"]
    assert "same as the old" in _file(port, payload={"old": OLD, "new": OLD})[1]["error"]
    assert _showing(port) == []


def test_filing_is_refused_when_the_old_text_names_more_than_one_place(sidecar) -> None:
    port, _note, _ = sidecar
    status, body = _file(port, payload={"old": "The ", "new": "A "})
    assert status == 400 and "appears 2 times" in body["error"]


def test_the_texts_may_come_at_the_cards_top_level(sidecar) -> None:
    """`cockpit ask --json` (TASK-0763) may send them beside the title."""
    port, _note, _ = sidecar
    status, body = _file(port, payload=None, old=OLD, new=NEW)
    assert status == 200, body
    assert body["card"]["payload"]["old"] == OLD


def test_a_deletion_is_an_empty_new_text(sidecar) -> None:
    port, _note, _ = sidecar
    status, body = _file(port, payload={"old": " nor unlimited puzzles", "new": ""})
    assert status == 200, body
    assert body["card"]["payload"]["new"] == ""


def test_the_card_says_when_the_old_text_is_gone_and_again_when_it_is_back(sidecar) -> None:
    """FEAT-0174 open question 2: a passage that moved or was edited after
    filing is not drawn; the card says so."""
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _write(server, note, REQ.replace(OLD, "neither ads nor puzzles"))
    [shown] = _showing(port)
    assert shown["card_id"] == card["card_id"] and shown["payload"]["state"] == "gone"
    _write(server, note, REQ)
    assert _showing(port)[0]["payload"]["state"] == "proposed"


def test_a_change_to_another_note_leaves_the_card_alone(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    other = note.parent / "REQ-0110-Other.md"
    _write(server, other, REQ.replace("REQ-0109", "REQ-0110").replace(OLD, NEW))
    [shown] = _showing(port)
    assert shown["payload"]["state"] == "waiting", "the other note holding the new text closes nothing"


# ---- TASK-0770: answering --------------------------------------------------


def test_accept_asks_the_session_to_apply_it_and_writes_nothing(sidecar) -> None:
    port, note, _ = sidecar
    _live_session(port)
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "accept")
    assert status == 200, body
    assert note.read_text(encoding="utf-8") == REQ, "the cockpit does not write the note's text"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    prompt = delivery["prompt"]
    assert prompt.startswith("Edwin accepted your proposed edit to REQ-0109")
    assert "docs/requirements/REQ-0109-Pro-Entitlement.md" in prompt
    assert f"----- old text -----\n{OLD}\n" in prompt
    assert f"----- new text -----\n{NEW}\n" in prompt
    assert "has not changed the note" in prompt


def test_an_accepted_edit_waits_until_the_note_holds_the_new_text(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    [shown] = _showing(port)
    assert shown["card_id"] == card["card_id"] and shown["payload"]["state"] == "waiting"
    _write(server, note, REQ.replace("6. The paywall", "6. Now the paywall"))
    assert _showing(port)[0]["payload"]["state"] == "waiting", "an unrelated edit does not close it"
    _write(server, note, REQ.replace(OLD, NEW))
    assert _showing(port) == [], "the card closes once the note matches"
    [closed] = _get(port, "/api/cockpit/cards?all=1")["cards"]
    assert closed["status"] == "answered" and closed["payload"]["state"] == "applied"


def test_a_new_text_already_in_the_note_does_not_close_the_card_early(sidecar, tmp_path) -> None:
    port, note, server = sidecar
    card = _file(port, payload={"old": "neither ads", "new": "The paywall"})[1]["card"]
    assert card["payload"]["new_seen"] == 1
    _answer(port, card, "accept")
    _write(server, note, REQ + "\n")
    assert _showing(port)[0]["payload"]["state"] == "waiting"
    _write(server, note, REQ.replace("neither ads", "The paywall"))
    assert _showing(port) == []


def test_a_waiting_edit_keeps_its_acceptance_whatever_else_is_sent(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    status, _body = _answer(port, card, "decline")
    assert status == 200
    [shown] = _showing(port)
    assert shown["payload"]["state"] == "waiting"
    assert shown["answer"]["verb"] == "accept" and shown["answer"]["prompt"].startswith("Edwin accepted")
    assert note.read_text(encoding="utf-8") == REQ, "the decline wrote nothing"


def test_an_accepted_deletion_closes_when_the_old_text_is_gone(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port, payload={"old": " nor unlimited puzzles", "new": ""})[1]["card"]
    _answer(port, card, "accept")
    assert len(_showing(port)) == 1
    _write(server, note, REQ.replace(" nor unlimited puzzles", ""))
    assert _showing(port) == []


def test_accept_is_refused_when_the_old_text_is_gone(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _write(server, note, REQ.replace(OLD, "neither ads nor puzzles"))
    status, body = _answer(port, card, "accept")
    assert status == 409 and "no longer in REQ-0109" in body["error"]
    assert _showing(port)[0]["status"] == "open"


def test_decline_writes_a_decision_record_line_and_leaves_the_text(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "decline", text="Keep the plain wording.")
    assert status == 200, body
    text = note.read_text(encoding="utf-8")
    assert "## Decision record" in text
    assert "Declined a proposed edit, asked by agent" in text
    assert f"Proposed: replace “{OLD}” with “{NEW}”" in text
    assert "→ Keep the plain wording." in text
    assert f"7. The description mentions {OLD}." in text, "the passage is untouched"
    assert _showing(port) == []


def test_change_sends_edwins_words_as_a_revised_proposal(sidecar) -> None:
    port, note, _ = sidecar
    _live_session(port)
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "change", text="Say 'user-made' rather than 'custom'.")
    assert status == 200, body
    assert note.read_text(encoding="utf-8") == REQ
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert delivery["prompt"].startswith("Edwin asked you to revise your proposed edit to REQ-0109")
    assert "Say 'user-made' rather than 'custom'." in delivery["prompt"]
    assert "File a revised edit card" in delivery["prompt"]


def test_an_accepted_edit_for_an_ended_session_waits_for_the_next_one(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port, session_id="s-gone")[1]["card"]
    status, body = _answer(port, card, "accept")
    assert status == 200 and body["card"]["delivery"]["state"] == "waiting"
    assert body["card"]["answer"]["prompt"].startswith("Edwin accepted your proposed edit")


def test_applied_counts_the_new_text_against_the_filing() -> None:
    p = {"old": "a b", "new": "a b c", "new_seen": 0}
    assert not card_edit.applied("x a b y", p)
    assert card_edit.applied("x a b c y", p)
    assert not card_edit.applied("a b c", {**p, "new_seen": 1})
    assert card_edit.applied("x y", {"old": "a b", "new": "", "new_seen": 0})


def test_an_accepted_edit_whose_session_ended_reaches_the_next_session(sidecar) -> None:
    """TASK-0770: "the session that asked, or the next one". The accepted edit
    stays open while it waits for the agent, and its request still reaches
    the next session started in the project (FEAT-0173's waiting answers)."""
    from test_card_delivery import _start

    port, note, _ = sidecar
    card = _file(port, session_id="s-gone")[1]["card"]
    status, body = _answer(port, card, "accept")
    assert status == 200, body
    assert body["card"]["status"] == "open" and body["card"]["delivery"]["state"] == "waiting"
    _start(port, "s-next")
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-next")["deliveries"]
    assert delivery["prompt"].startswith("An earlier session in this project filed this card. Edwin accepted")
    assert f"----- new text -----\n{NEW}\n" in delivery["prompt"]
    assert note.read_text(encoding="utf-8") == REQ


# ---- the review of FEAT-0174: edits that only cut words, and a deleted note ----


def test_filing_records_how_often_each_text_was_already_there(sidecar) -> None:
    port, _note, _ = sidecar
    p = _file(port, payload={"old": "neither ads nor unlimited puzzles", "new": "neither ads"})[1]["card"]["payload"]
    assert (p["old_seen"], p["new_seen"]) == (1, 1), "the new text is already inside the old one"


@pytest.mark.parametrize("old,new", [
    ("neither ads nor unlimited puzzles", "neither ads"),   # words cut from the end
    ("unlimited puzzles.", "unlimited puzzles"),            # a full stop dropped
])
def test_an_accepted_edit_that_only_cuts_words_closes_the_card(sidecar, old, new) -> None:
    """The reviewers' defect: the new text was counted at filing inside the
    old one, so its count never rose and the card waited for ever."""
    port, note, server = sidecar
    card = _file(port, payload={"old": old, "new": new})[1]["card"]
    _answer(port, card, "accept")
    assert _showing(port)[0]["payload"]["state"] == "waiting"
    _write(server, note, REQ.replace(old, new))
    assert _showing(port) == [], "the card closes once the old text is gone where the new text stands"
    [closed] = _get(port, "/api/cockpit/cards?all=1")["cards"]
    assert closed["status"] == "answered" and closed["payload"]["state"] == "applied"


def test_a_cut_edit_does_not_close_while_the_old_text_is_still_there(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port, payload={"old": "neither ads nor unlimited puzzles", "new": "neither ads"})[1]["card"]
    _answer(port, card, "accept")
    _write(server, note, REQ + "\nAn unrelated line.\n")
    assert _showing(port)[0]["payload"]["state"] == "waiting"


@pytest.mark.parametrize("p,text,expected", [
    # new inside old: the dog example from the review
    ({"old": "The dog barks loudly at night", "new": "The dog barks", "new_seen": 1, "old_seen": 1},
     "The dog barks loudly at night", False),
    ({"old": "The dog barks loudly at night", "new": "The dog barks", "new_seen": 1, "old_seen": 1},
     "The dog barks", True),
    # the whole passage deleted instead: the new text was lost, so not applied
    ({"old": "The dog barks loudly at night", "new": "The dog barks", "new_seen": 1, "old_seen": 1},
     "Nothing here", False),
    # old inside new: the old text stays; only the new count shows it
    ({"old": "neither ads", "new": "neither ads nor x", "new_seen": 0, "old_seen": 1}, "neither ads", False),
    ({"old": "neither ads", "new": "neither ads nor x", "new_seen": 0, "old_seen": 1}, "neither ads nor x", True),
    # an ordinary rewording needs the new text and the old one gone
    ({"old": "cat", "new": "dog", "new_seen": 0, "old_seen": 1}, "a cat", False),
    ({"old": "cat", "new": "dog", "new_seen": 0, "old_seen": 1}, "a cat and a dog", False),
    ({"old": "cat", "new": "dog", "new_seen": 0, "old_seen": 1}, "a dog", True),
    # a deletion
    ({"old": "x y", "new": "", "new_seen": 0, "old_seen": 1}, "x y z", False),
    ({"old": "x y", "new": "", "new_seen": 0, "old_seen": 1}, "z", True),
    # a card filed before old_seen existed still works
    ({"old": "cat", "new": "dog", "new_seen": 0}, "a dog", True),
    ({"old": "a b", "new": "a b c", "new_seen": 0}, "a b c", True),
    ({"old": "a b c", "new": "a b", "new_seen": 1}, "a b", True),
])
def test_applied_for_each_shape_of_edit(p, text, expected) -> None:
    assert card_edit.applied(text, p) is expected


def _eventually(check, seconds: float = 3.0) -> bool:
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if check():
            return True
        time.sleep(0.05)
    return check()


def test_a_waiting_edit_whose_note_is_deleted_is_withdrawn_and_says_why(sidecar) -> None:
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    note.unlink()
    rel = note.relative_to(server.docs_root).as_posix()
    server.bus.publish(FileEvent(kind="deleted", rel_path=rel, abs_path=note))
    # The sidecar looks again half a second later before it gives up on the
    # note (TASK-0795); a note still missing then is gone.
    assert _eventually(lambda: _showing(port) == []), "the card is not left waiting for a note that is gone"
    [closed] = _get(port, "/api/cockpit/cards?all=1")["cards"]
    assert closed["status"] == "withdrawn"
    assert closed["payload"]["state"] == "note-gone" and closed["payload"]["note_gone"]


def test_a_note_rewritten_in_place_is_not_taken_for_a_deleted_one(sidecar) -> None:
    """An editor that saves by delete-and-rename emits `deleted` for a file
    that is back by the time the card looks."""
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    rel = note.relative_to(server.docs_root).as_posix()
    server.bus.publish(FileEvent(kind="deleted", rel_path=rel, abs_path=note))
    assert _showing(port)[0]["payload"]["state"] == "waiting"


def test_a_note_deleted_and_written_again_by_an_editor_keeps_its_waiting_edit(sidecar) -> None:
    """Some editors save by deleting the file and writing it again. A read in
    that instant finds no note; the sidecar looks again before it withdraws
    the card, and by then the note is back (TASK-0795)."""
    port, note, server = sidecar
    card = _file(port)[1]["card"]
    _answer(port, card, "accept")
    text = note.read_text(encoding="utf-8")
    note.unlink()
    rel = note.relative_to(server.docs_root).as_posix()
    server.bus.publish(FileEvent(kind="deleted", rel_path=rel, abs_path=note))
    time.sleep(0.1)
    note.write_text(text, encoding="utf-8")
    server.bus.publish(FileEvent(kind="created", rel_path=rel, abs_path=note))
    time.sleep(1.0)
    [waiting] = _showing(port)
    assert waiting["status"] == "open" and waiting["payload"]["state"] == "waiting"


def test_an_accepted_edit_cannot_be_withdrawn_by_the_agent(sidecar) -> None:
    # Review finding on TASK-0816: an accepted edit stays open until the agent
    # makes it, and withdrawing it then would drop Edwin's acceptance unrecorded.
    port, _note, _ = sidecar
    card = _file(port)[1]["card"]
    assert _answer(port, card, "accept")[0] == 200
    status, body = _post(port, "/api/cockpit/cards/withdraw", {"card_id": card["card_id"], "session_id": "s-1"})
    assert status == 400 and "already answered and waits for you" in body["error"], body
    [shown] = _showing(port)
    assert shown["payload"]["state"] == "waiting" and shown["answer"]["verb"] == "accept"


def test_an_edit_nobody_has_answered_can_be_withdrawn(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _post(port, "/api/cockpit/cards/withdraw", {"card_id": card["card_id"], "session_id": "s-1"})
    assert status == 200 and body["card"]["status"] == "withdrawn", body
    assert _showing(port) == [] and note.read_text(encoding="utf-8") == REQ
