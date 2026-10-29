"""A design round, judged from the bar (FEAT-0174, TASK-0772).

The card names a DES note, its round's HTML page and its boards. Send writes
one line under the note's "Revisions" and sends the chosen board and every
comment, with its board, to the session that asked. Each test reads the note
file back.
"""

from __future__ import annotations

import getpass
from pathlib import Path

import pytest

from project_os_cockpit import note_writes
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

DES = """---
type: "[[design]]"
id: DES-0042
aliases: ["DES-0042"]
title: "The answer bar"
status: proposed
asset: "DES-0042-round-2.html"
created: 2026-10-29
updated: 2026-10-29
---

# The answer bar

## Revisions

- 2026-10-28 — Round 1.

## Review

Not reviewed.
"""

BOARDS = ["A — one line", "B — a card that grows", "C — a drawer"]


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "designs").mkdir()
    note = docs / "designs" / "DES-0042-The-Answer-Bar.md"
    note.write_text(DES, encoding="utf-8")
    (docs / "designs" / "DES-0042-round-2.html").write_text("<!doctype html><p>boards</p>", encoding="utf-8")
    (docs / "designs" / "DES-0042-round-1.html").write_text("<!doctype html><p>old</p>", encoding="utf-8")
    (docs / "requirements").mkdir()
    (docs / "requirements" / "REQ-0001-X.md").write_text(
        '---\ntype: "[[requirement]]"\nid: REQ-0001\ntitle: "X"\nstatus: proposed\n---\n\n# X\n', encoding="utf-8")
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, note, server
    finally:
        httpd.shutdown()


def _file(port: int, **card) -> tuple[int, dict]:
    body = {"note": "DES-0042", "kind": "design", "title": "Round 2: where the bar sits",
            "payload": {"boards": BOARDS}, "session_id": "s-1", **card}
    return _post(port, "/api/cockpit/cards", body)


def _answer(port: int, card: dict, verb: str, **more) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": verb, **more}, SECRET)


def _live_session(port: int) -> None:
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})


def test_a_design_card_names_the_note_its_page_and_its_boards(sidecar) -> None:
    port, _note, _ = sidecar
    status, body = _file(port)
    assert status == 200, body
    assert body["card"]["payload"] == {"page": "designs/DES-0042-round-2.html", "boards": BOARDS}


def test_the_page_may_be_named_on_the_card(sidecar) -> None:
    port, _note, _ = sidecar
    for page in ("designs/DES-0042-round-1.html", "DES-0042-round-1.html"):
        status, body = _file(port, payload={"boards": BOARDS, "page": page}, title=f"Round 1 via {page}")
        assert status == 200, body
        assert body["card"]["payload"]["page"] == "designs/DES-0042-round-1.html"


def test_a_design_card_is_refused_without_a_page_boards_or_a_design(sidecar) -> None:
    port, _note, _ = sidecar
    assert "not an HTML page" in _file(port, payload={"boards": BOARDS, "page": "nope.html"})[1]["error"]
    assert "not an HTML page" in _file(port, payload={"boards": BOARDS, "page": "DES-0042-The-Answer-Bar.md"})[1]["error"]
    assert "not an HTML page" in _file(port, payload={"boards": BOARDS, "page": "../../etc/passwd.html"})[1]["error"]
    assert "names the round's boards" in _file(port, payload={})[1]["error"]
    status, body = _file(port, note="REQ-0001")
    assert status == 400 and "names a DES note" in body["error"]
    assert _get(port, "/api/cockpit/cards")["cards"] == []


def test_send_writes_one_revision_line_and_sends_the_board_and_comments(sidecar) -> None:
    port, note, _ = sidecar
    _live_session(port)
    card = _file(port)[1]["card"]
    comments = [{"board": 2, "text": "Too tall at 700 px."}, {"board": 1, "text": "Keep the quiet line."},
                {"board": 2, "text": "Move Later to the right."}]
    status, body = _answer(port, card, "accept", payload={"board": 2, "comments": comments})
    assert status == 200, body
    text = note.read_text(encoding="utf-8")
    revisions = text.split("## Revisions", 1)[1].split("## Review", 1)[0]
    lines = [ln for ln in revisions.splitlines() if ln.startswith("- ")]
    assert len(lines) == 2, "exactly one line is added"
    assert lines[1].startswith(f"- {note_writes._today()} — Board B — a card that grows chosen in the cockpit, with 3 comments")
    assert f"answered by user:{getpass.getuser()}" in lines[1]
    assert "## Review\n\nNot reviewed." in text, "the next section is untouched"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    prompt = delivery["prompt"]
    assert "chose board B — a card that grows of DES-0042's round (designs/DES-0042-round-2.html)" in prompt
    assert "1. [board B — a card that grows] Too tall at 700 px." in prompt
    assert "2. [board A — one line] Keep the quiet line." in prompt
    assert "3. [board B — a card that grows] Move Later to the right." in prompt
    pinned = body["card"]["answer"]["comments"]
    assert [c["n"] for c in pinned] == [1, 2, 3]
    assert pinned[1]["anchor"] == {"variant": "A — one line"}, "FEAT-0069's anchor: a named board, never a coordinate"


def test_send_needs_a_chosen_board(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "accept", payload={"comments": [{"board": 1, "text": "x"}]})
    assert status == 409 and "needs a chosen board" in body["error"]
    assert note.read_text(encoding="utf-8") == DES


def test_a_comment_on_a_board_the_round_does_not_have_is_refused(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "accept", payload={"board": 1, "comments": [{"board": 4, "text": "x"}]})
    assert status == 409 and "3 boards" in body["error"]
    assert _answer(port, card, "accept", payload={"board": 1, "comments": [{"board": 1, "text": " "}]})[0] == 409
    assert note.read_text(encoding="utf-8") == DES


def test_change_sends_the_round_back_for_another(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "change", text="Try a drawer that opens upward.",
                           payload={"comments": [{"board": 3, "text": "Closer."}]})
    assert status == 200, body
    text = note.read_text(encoding="utf-8")
    assert "Sent back for another round in the cockpit, with 1 comment: Try a drawer that opens upward." in text
    prompt = body["card"]["answer"]["prompt"]
    assert "What to change: Try a drawer that opens upward." in prompt
    assert "1. [board C — a drawer] Closer." in prompt


def test_decline_is_a_decision_record_line(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    assert _answer(port, card, "decline")[0] == 200
    text = note.read_text(encoding="utf-8")
    assert "## Decision record" in text
    assert text.count("- 2026-") == 1, "no revision line"


def test_words_over_several_lines_still_make_one_revision_line(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _answer(port, card, "change", text="Try a drawer.\n\n## Not a heading\n- not an item")
    assert status == 200, body
    text = note.read_text(encoding="utf-8")
    assert "with 0 comments: Try a drawer. ## Not a heading - not an item" in text
    assert "\n## Not a heading" not in text and "\n- not an item" not in text
