"""A whole item, accepted or sent back from the bar (FEAT-0174, TASK-0771).

The card's moves are the status row's: the same list `GET /api/notes/actions`
gives, the same status change and the same Decision record line through
`stamp_transition`, and only with Edwin's signature. Each test reads the note
file back.
"""

from __future__ import annotations

import getpass
import re
from pathlib import Path

import pytest

from project_os_cockpit import card_item, note_writes
from project_os_cockpit.events import FileEvent
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

NOTES = {
    "requirements/REQ-0201-Export.md": ("requirement", "REQ-0201", "proposed"),
    "requirements/REQ-0202-Import.md": ("requirement", "REQ-0202", "proposed"),
    "issues/ISS-0301-Crash.md": ("issue", "ISS-0301", "triage"),
    "features/f/FEAT-0401-Sync.md": ("feature", "FEAT-0401", "review"),
    "features/f/FEAT-0402-Share.md": ("feature", "FEAT-0402", "doing"),
}


def _note(kind: str, nid: str, status: str, extra: str = "") -> str:
    return (f'---\ntype: "[[{kind}]]"\nid: {nid}\naliases: ["{nid}"]\ntitle: "{nid}"\n'
            f'status: {status}\ncreated: 2026-10-29\nupdated: 2026-10-29\n{extra}---\n\n# {nid}\n\nBody.\n')


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    for rel, (kind, nid, status) in NOTES.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        extra = 'reviewed_by: ""\nreview_date: ""\nreview_verdict: ""\n' if kind == "feature" else ""
        path.write_text(_note(kind, nid, status, extra), encoding="utf-8")
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, docs, server
    finally:
        httpd.shutdown()


def _file(port: int, note: str, **card) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards", {"note": note, "kind": "accept", "title": f"Accept {note}?",
                                              "session_id": "s-1", **card})


def _answer(port: int, card: dict, verb: str, secret: str | None = SECRET, **more) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": verb, **more}, secret)


def _text(docs: Path, rel: str) -> str:
    return (docs / rel).read_text(encoding="utf-8")


def _status(docs: Path, rel: str) -> str:
    return re.search(r"^status: \"?([a-z-]+)", _text(docs, rel), re.M).group(1)


def _seen(server, docs: Path, rel: str) -> None:
    """Tell the index a note changed, as the watcher does."""
    server.bus.publish(FileEvent(kind="modified", rel_path=rel, abs_path=docs / rel))


def test_an_accept_card_offers_the_moves_the_status_row_offers(sidecar) -> None:
    port, _docs, _ = sidecar
    for note, nid in (("REQ-0201", "REQ-0201"), ("ISS-0301", "ISS-0301")):
        status, body = _file(port, note)
        assert status == 200, body
        rel = next(r for r, v in NOTES.items() if v[1] == nid)
        actions = _get(port, f"/api/notes/actions?id={nid}")["actions"]
        moves = body["card"]["payload"]["moves"]
        assert [(m["verb"], m["to"]) for m in moves] == [(a["verb"], a["to"]) for a in actions], rel
    req, iss = _get(port, "/api/cockpit/cards")["cards"]
    assert {m["verb"]: m["answer"] for m in req["payload"]["moves"]} == {"Accept": "accept", "Decline": "decline"}
    assert {m["verb"]: m["answer"] for m in iss["payload"]["moves"]} == {
        "Accept": "accept", "Defer": "option", "Decline": "decline"}, "Defer is the card's own option, not Later"


def test_a_card_for_a_note_with_no_human_move_is_refused_with_the_reason(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port, "FEAT-0402")
    assert status == 400
    assert "feature at 'doing'" in body["error"] and "no human move" in body["error"]
    assert "REQ-0026" in body["error"]


def test_accept_makes_the_status_rows_change_and_record(sidecar) -> None:
    """The bar and the status row write the same record: the same status and
    the same Decision record heading, through `stamp_transition`."""
    port, docs, server = sidecar
    a, b = "requirements/REQ-0201-Export.md", "requirements/REQ-0202-Import.md"
    status, body = _post(port, "/api/notes/transition",
                         {"id": "REQ-0202", "to": "approved", "note": "Fine."}, SECRET)
    assert status == 200, body
    card = _file(port, "REQ-0201")[1]["card"]
    status, body = _answer(port, card, "accept")
    assert status == 200, body
    assert _status(docs, a) == _status(docs, b) == "approved"
    heading = f"> [!note] Accept — {note_writes._today()} (user:{getpass.getuser()})"
    assert heading in _text(docs, a) and heading in _text(docs, b)
    assert "Answered in the bar, asked by agent: Accept REQ-0201?" in _text(docs, a)


def test_decline_makes_the_status_rows_terminal_move(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port, "REQ-0201")[1]["card"]
    assert _answer(port, card, "decline")[0] == 200
    assert _status(docs, "requirements/REQ-0201-Export.md") == "cancelled"
    assert "> [!note] Decline — " in _text(docs, "requirements/REQ-0201-Export.md")


def test_defer_is_the_cards_own_option_on_an_issue_at_triage(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port, "ISS-0301")[1]["card"]
    status, body = _answer(port, card, "accept", payload={"move": "Defer"})
    assert status == 200, body
    assert _status(docs, "issues/ISS-0301-Crash.md") == "deferred"
    assert "> [!note] Defer — " in _text(docs, "issues/ISS-0301-Crash.md")
    assert "Defer: ISS-0301 moved from triage to deferred" in body["card"]["answer"]["prompt"]


def test_accept_on_an_issue_at_triage_opens_it(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port, "ISS-0301")[1]["card"]
    assert _answer(port, card, "accept")[0] == 200
    assert _status(docs, "issues/ISS-0301-Crash.md") == "open"


def test_a_move_without_edwins_signature_is_refused_and_the_card_stays(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port, "REQ-0201")[1]["card"]
    status, body = _answer(port, card, "accept", secret=None)
    assert status == 409 and "signed" in body["error"] and "moves a status" in body["error"]
    assert _status(docs, "requirements/REQ-0201-Export.md") == "proposed"
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [card["card_id"]]


def test_a_move_no_longer_offered_is_refused(sidecar) -> None:
    """The moves are read again when Edwin answers; a note that moved since
    the card was filed is not moved twice."""
    port, docs, server = sidecar
    card = _file(port, "REQ-0201")[1]["card"]
    _post(port, "/api/notes/transition", {"id": "REQ-0201", "to": "approved"}, SECRET)
    _seen(server, docs, "requirements/REQ-0201-Export.md")
    status, body = _answer(port, card, "decline")
    assert status == 409 and "offers no decline move now" in body["error"]
    assert _status(docs, "requirements/REQ-0201-Export.md") == "approved"


def test_change_sends_the_item_back_with_one_line(sidecar) -> None:
    port, docs, _ = sidecar
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})
    card = _file(port, "REQ-0201")[1]["card"]
    assert _answer(port, card, "change")[0] == 400, "sending back needs the line"
    status, body = _answer(port, card, "change", text="Name the export format.")
    assert status == 200, body
    text = _text(docs, "requirements/REQ-0201-Export.md")
    assert _status(docs, "requirements/REQ-0201-Export.md") == "proposed", "sending back moves nothing"
    assert "## Decision record" in text and "Name the export format." in text
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert "Change — Name the export format." in delivery["prompt"]


def test_accepting_a_feature_at_review_records_the_verdict_and_asks_for_close_out(sidecar) -> None:
    """Reading (a) of FEAT-0174's open question: no human `review → done`."""
    port, docs, _ = sidecar
    rel = "features/f/FEAT-0401-Sync.md"
    status, body = _file(port, "FEAT-0401")
    assert status == 200 and body["card"]["payload"]["review"] is True
    status, body = _answer(port, body["card"], "accept")
    assert status == 200, body
    text = _text(docs, rel)
    assert _status(docs, rel) == "review", "done stays the agent's close-out (REQ-0026)"
    assert f'reviewed_by: "user:{getpass.getuser()}"' in text
    assert 'review_verdict: "approved"' in text
    assert "> [!note] Accepted at review — " in text
    prompt = body["card"]["answer"]["prompt"]
    assert "accepted FEAT-0401 at review" in prompt and "Close FEAT-0401 out now" in prompt


def test_accepting_a_feature_keeps_another_reviewers_verdict(sidecar) -> None:
    port, docs, server = sidecar
    rel = "features/f/FEAT-0401-Sync.md"
    path = docs / rel
    path.write_text(path.read_text(encoding="utf-8").replace(
        'review_verdict: ""', 'review_verdict: "changes-requested"'), encoding="utf-8")
    _seen(server, docs, rel)
    card = _file(port, "FEAT-0401")[1]["card"]
    status, body = _answer(port, card, "accept")
    assert status == 200, body
    assert 'review_verdict: "changes-requested"' in _text(docs, rel), "a verdict is answered, not flipped"
    assert "already 'changes-requested' and is kept" in body["card"]["answer"]["prompt"]


def test_an_unsigned_accept_at_review_is_refused_for_what_it_would_record(sidecar) -> None:
    """The answer records a verdict and moves no status, so the refusal says
    so (TASK-0804, found by TST-0109's agent pre-walk)."""
    port, docs, _ = sidecar
    card = _file(port, "FEAT-0401")[1]["card"]
    status, body = _answer(port, card, "accept", secret=None)
    assert status == 409 and "records a review verdict" in body["error"], body
    assert "moves a status" not in body["error"]
    text = _text(docs, "features/f/FEAT-0401-Sync.md")
    assert 'review_verdict: ""' in text and "Accepted at review" not in text


def test_a_feature_at_review_is_not_declined(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port, "FEAT-0401")[1]["card"]
    status, body = _answer(port, card, "decline")
    assert status == 409 and "send it back with Change" in body["error"]
    assert "Decision record" not in _text(docs, "features/f/FEAT-0401-Sync.md")


def test_the_mapping_covers_the_words_before_and_after_the_rename() -> None:
    assert [m["answer"] for m in card_item.moves("requirement", "proposed")] == ["accept", "decline"]
    assert [m["answer"] for m in card_item.moves("adr", "proposed")] == ["accept", "decline"]
    assert card_item.moves("task", "doing") == []


def test_the_next_request_after_an_answer_sees_the_note_it_wrote(sidecar) -> None:
    """ISS-0264's rule for every write route: no watcher runs here, so only
    the route's own re-read makes the new status visible to the next request."""
    port, _docs, _ = sidecar
    before = _get(port, "/api/notes/actions?id=REQ-0201")["actions"]
    card = _file(port, "REQ-0201")[1]["card"]
    assert _answer(port, card, "accept")[0] == 200
    after = _get(port, "/api/notes/actions?id=REQ-0201")["actions"]
    assert after != before, "the next read still sees the requirement as it was before the answer"


def _design(docs: Path, status: str) -> str:
    rel = f"designs/DES-0501-Round-{status}.md"
    path = docs / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(_note("design", "DES-0501", status), encoding="utf-8")
    return rel


def test_an_accept_card_on_a_proposed_design_offers_accept_and_decline_and_accepts(sidecar) -> None:
    """The review of FEAT-0174: `accept` cards on a design were unchecked.
    A design at `proposed` has the status row's two moves."""
    port, docs, server = sidecar
    rel = _design(docs, "proposed")
    _seen(server, docs, rel)
    status, body = _file(port, "DES-0501")
    assert status == 200, body
    p = body["card"]["payload"]
    assert p["type"] == "design" and p["review"] is False
    assert [(m["verb"], m["to"], m["answer"]) for m in p["moves"]] == [
        ("Accept", "accepted", "accept"), ("Decline", "cancelled", "decline")]
    assert _answer(port, body["card"], "accept")[0] == 200
    assert _status(docs, rel) == "accepted"
    assert "> [!note] Accept — " in _text(docs, rel)


def test_an_accept_card_on_a_design_at_another_status_is_refused_with_the_reason(sidecar) -> None:
    port, docs, server = sidecar
    rel = _design(docs, "accepted")
    _seen(server, docs, rel)
    status, body = _file(port, "DES-0501")
    assert status == 400, body
    assert body == {"ok": False, "error": (
        "DES-0501 is a design at 'accepted': the cockpit offers no human move for it today, "
        "so there is nothing to accept or send back (REQ-0026)")}
