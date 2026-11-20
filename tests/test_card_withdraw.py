"""An agent takes back a question that has gone out of date, and declining a
question whose note was guessed writes nothing into that note (ISS-0331,
TASK-0816).

Each test sends real requests to a sidecar and reads the note file back,
because the note, not the card, is the record.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from project_os_cockpit import cards as cards_mod
from project_os_cockpit import cli
from test_agent_hooks import SECRET, _post
from test_cards import _file, _showing, sidecar  # noqa: F401 -- `sidecar` is the fixture

GUESSED = {"asked_with": "AskUserQuestion", "note_inferred_from": "snapshot"}


def _withdraw(port: int, card_id: str, session: str = "s-1", reason: str = "settled in the terminal"):
    return _post(port, "/api/cockpit/cards/withdraw",
                 {"card_id": card_id, "session_id": session, "reason": reason})


def _answer(port: int, card_id: str, verb: str, **extra):
    return _post(port, "/api/cockpit/cards/answer", {"card_id": card_id, "verb": verb, **extra}, SECRET)


# ---- A: the session that asked withdraws its card ---------------------------

def test_the_session_that_asked_withdraws_its_card_and_nothing_is_written(sidecar) -> None:
    port, note, _ = sidecar
    before = note.read_text(encoding="utf-8")
    card = _file(port)[1]["card"]
    status, body = _withdraw(port, card["card_id"])
    assert status == 200, body
    assert body["card"]["status"] == "withdrawn"
    assert body["card"]["withdrawal"]["reason"] == "settled in the terminal"
    assert _showing(port) == [], "a withdrawn card leaves the bar"
    assert note.read_text(encoding="utf-8") == before, "withdrawing wrote into the note"


def test_another_sessions_card_is_not_withdrawn(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _withdraw(port, card["card_id"], session="s-2")
    assert status == 400 and "another session" in body["error"], body
    assert [c["card_id"] for c in _showing(port)] == [card["card_id"]]


def test_withdrawing_names_the_session_or_is_refused(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port)[1]["card"]
    status, body = _withdraw(port, card["card_id"], session="")
    assert status == 400 and "which session" in body["error"], body
    assert len(_showing(port)) == 1


def test_a_card_no_session_asked_is_not_withdrawn(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port, session_id="")[1]["card"]
    status, body = _withdraw(port, card["card_id"], session="s-1")
    assert status == 400 and "names no session" in body["error"], body
    assert len(_showing(port)) == 1


def test_an_answered_card_is_not_withdrawn_and_the_refusal_says_where_the_answer_is(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port)[1]["card"]
    assert _answer(port, card["card_id"], "accept", option=1)[0] == 200
    status, body = _withdraw(port, card["card_id"])
    assert status == 400 and "already answered" in body["error"] and "REQ-0109" in body["error"], body


def test_an_unknown_card_is_not_found(sidecar) -> None:
    port, _note, _ = sidecar
    status, body = _withdraw(port, "nosuchcard")
    assert status == 404 and "no card" in body["error"], body


def test_a_rows_card_is_withdrawn_by_leaving_its_row_not_by_an_agent(tmp_path: Path) -> None:
    store = cards_mod.CardStore(tmp_path)
    card = store.file({"title": "Accept REQ-0110?", "kind": "accept", "session_id": "s-1"},
                      note_id="REQ-0110", note_rel="requirements/REQ-0110.md", note_mtime=None,
                      asked_by=cards_mod.ROW_ASKER)
    with pytest.raises(cards_mod.CardError, match="leaving its row"):
        store.withdraw(card["card_id"], session_id="s-1")
    assert store.get(card["card_id"])["status"] == "open"


def test_cockpit_withdraw_takes_the_card_back(sidecar, capsys) -> None:
    port, _note, _ = sidecar
    card = _file(port)[1]["card"]
    url = f"http://127.0.0.1:{port}"
    code = cli.main(["--cockpit-url", url, "withdraw", card["card_id"], "--session", "s-1",
                     "--reason", "settled"])
    out = capsys.readouterr()
    assert code == 0, out.err
    assert f"card {card['card_id']} about REQ-0109 is withdrawn" in out.out
    assert _showing(port) == []
    # A second try is refused with the reason, and the command fails.
    assert cli.main(["--cockpit-url", url, "withdraw", card["card_id"], "--session", "s-1"]) == 1
    assert "already withdrawn" in capsys.readouterr().err
    # A card that never existed is named as such (TASK-0823).
    assert cli.main(["--cockpit-url", url, "withdraw", "c-nope", "--session", "s-1"]) == 1
    assert "no card 'c-nope'" in capsys.readouterr().err


def test_cockpit_withdraw_against_an_older_sidecar_says_so(capsys) -> None:
    """TASK-0823: a sidecar that predates the route answers a bare 404, and the
    command said only "HTTP 404"."""
    import http.server
    import threading

    class Old(http.server.BaseHTTPRequestHandler):
        def do_POST(self):  # noqa: N802 -- the stdlib's name
            self.send_error(404)

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Old)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        code = cli.main(["--cockpit-url", f"http://127.0.0.1:{srv.server_address[1]}", "withdraw", "c1",
                         "--session", "s-1", "--reason", "settled"])
    finally:
        srv.shutdown()
    err = capsys.readouterr().err
    assert code == 1
    assert "has no withdraw route" in err and "Restart the cockpit" in err
    assert "HTTP 404" not in err


def test_cockpit_ask_says_how_to_take_the_card_back(sidecar, capsys) -> None:
    port, _note, _ = sidecar
    code = cli.main(["--cockpit-url", f"http://127.0.0.1:{port}", "ask", "--note", "REQ-0109",
                     "--session", "s-1", "Keep criterion 7?"])
    out = capsys.readouterr().out
    assert code == 0
    card_id = _showing(port)[0]["card_id"]
    assert f'cockpit withdraw {card_id} --reason "<why>"' in out


# ---- B: Decline on a guessed note writes nothing ----------------------------

def test_declining_a_card_on_a_guessed_note_writes_nothing_into_it(sidecar) -> None:
    port, note, _ = sidecar
    before = note.read_text(encoding="utf-8")
    card = _file(port, payload=GUESSED)[1]["card"]
    status, body = _answer(port, card["card_id"], "decline")
    assert status == 200, body
    assert body["card"]["status"] == "answered"
    assert body["card"]["answer"]["into_note"] is False
    assert note.read_text(encoding="utf-8") == before, "a Decline on a guessed note was written into it"
    assert _showing(port) == [], "the declined card still leaves the bar"


def test_the_agent_is_told_a_guessed_notes_decline_was_not_written(sidecar) -> None:
    port, _note, _ = sidecar
    card = _file(port, payload=GUESSED)[1]["card"]
    answered = _answer(port, card["card_id"], "decline")[1]["card"]
    told = cards_mod.delivery_text(answered)
    assert "It is not written into REQ-0109" in told
    assert "It is written into" not in told


def test_accepting_a_card_on_a_guessed_note_is_still_written(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port, payload=GUESSED)[1]["card"]
    answered = _answer(port, card["card_id"], "accept", option=1)[1]["card"]
    assert answered["answer"]["into_note"] is True
    assert "Accept — option 1: Yes, reword criterion 7" in note.read_text(encoding="utf-8")
    assert 'It is written into REQ-0109 under "Decision record".' in cards_mod.delivery_text(answered)


def test_declining_a_card_on_a_named_note_is_still_written(sidecar) -> None:
    port, note, _ = sidecar
    card = _file(port)[1]["card"]
    answered = _answer(port, card["card_id"], "decline")[1]["card"]
    assert answered["answer"]["into_note"] is True
    text = note.read_text(encoding="utf-8")
    assert "## Decision record" in text and "Decline" in text


@pytest.mark.parametrize("verb, guessed, written", [
    ("decline", True, False),
    ("decline", False, True),
    ("accept", True, True),
    ("change", True, True),
    ("reply", True, True),
])
def test_only_a_decline_on_a_guessed_note_stays_out_of_it(verb: str, guessed: bool, written: bool) -> None:
    card = {"payload": GUESSED if guessed else {}, "answer": {"verb": verb}}
    assert cards_mod.goes_into_note(card) is written


def test_a_card_the_question_dialog_filed_is_withdrawn_by_its_session(sidecar) -> None:
    # The plugin files the dialog's card with the session's own ID and a
    # guessed note (register.ts); the same session takes it back.
    port, note, _ = sidecar
    before = note.read_text(encoding="utf-8")
    card = _file(port, payload=GUESSED, session_id="s-dialog")[1]["card"]
    assert _withdraw(port, card["card_id"], session="s-1")[0] == 400
    status, body = _withdraw(port, card["card_id"], session="s-dialog")
    assert status == 200 and body["card"]["status"] == "withdrawn", body
    assert note.read_text(encoding="utf-8") == before


def test_an_overlong_unknown_card_id_is_not_found(sidecar) -> None:
    port, _note, _ = sidecar
    assert _withdraw(port, "x" * 60)[0] == 404
