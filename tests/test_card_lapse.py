"""A question unanswered for 24 hours lapses into its stated assumption
(FEAT-0178, TASK-0782, TASK-0783).

The clock is injected: the unit tests pass `now`, and the sidecar tests move
`cards._now` forward. Nothing sleeps.
"""

from __future__ import annotations

import datetime as _dt
from pathlib import Path

from project_os_cockpit import card_lapse
from project_os_cockpit import cards as cards_mod
from project_os_cockpit import escalation
from test_agent_hooks import SECRET, _get, _post
from test_cards import sidecar  # noqa: F401  (a pytest fixture)

T0 = _dt.datetime(2026, 10, 29, 9, 0, 0, tzinfo=_dt.timezone.utc)
ASSUME = "keep the current wording"


def _hours(n: float) -> _dt.datetime:
    return T0 + _dt.timedelta(hours=n)


def _store(tmp_path: Path, monkeypatch, **card) -> tuple["cards_mod.CardStore", dict]:
    monkeypatch.setattr(cards_mod, "_now", lambda: T0)
    store = cards_mod.CardStore(tmp_path)
    filed = store.file({"title": "Reword criterion 7?", "assumption": ASSUME, "session_id": "s-1", **card},
                       note_id="REQ-0109", note_rel="requirements/REQ-0109.md",
                       note_mtime=1.0, asked_by="model:claude-opus-5")
    return store, filed


def _sweep(store, now, **kw):
    lines: list[tuple[str, str]] = []
    done = card_lapse.sweep(store, record=lambda c, text: lines.append((c["card_id"], text)), now=now, **kw)
    return done, lines


# ---- the 24 hours -----------------------------------------------------------


def test_a_card_with_an_assumption_lapses_after_the_policy_hours(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch)
    hours = escalation.DEFAULT_POLICY["question"]["timeout_hours"]
    assert hours == 24
    assert _sweep(store, _hours(hours - 0.01))[0] == []
    assert store.get(card["card_id"])["status"] == "open"
    done, lines = _sweep(store, _hours(hours))
    assert [c["card_id"] for c in done] == [card["card_id"]]
    assert store.get(card["card_id"])["status"] == "lapsed"
    text = lines[0][1]
    assert "Lapsed" in text and ASSUME in text
    assert "D2" in text and "confirmed on 2026-10-29" in text


def test_the_hours_come_from_the_policy_not_a_second_constant(tmp_path, monkeypatch) -> None:
    store, _card = _store(tmp_path, monkeypatch)
    policy = {"question": {"timeout_hours": 2, "default": "x"}}
    assert _sweep(store, _hours(1.9), policy=policy)[0] == []
    assert len(_sweep(store, _hours(2), policy=policy)[0]) == 1


def test_a_card_put_away_with_later_counts_from_when_it_was_filed(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch)
    monkeypatch.setattr(cards_mod, "_now", lambda: _hours(20))
    store.answer(card["card_id"], verb="later", by="user:edwin")
    assert store.get(card["card_id"])["status"] == "later"
    assert len(_sweep(store, _hours(24))[0]) == 1


def test_a_card_lapses_once(tmp_path, monkeypatch) -> None:
    store, _card = _store(tmp_path, monkeypatch)
    assert len(_sweep(store, _hours(25))[0]) == 1
    assert _sweep(store, _hours(26))[0] == []


# ---- what never lapses ------------------------------------------------------


def test_a_card_without_an_assumption_never_lapses(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch, assumption="")
    assert _sweep(store, _hours(500))[0] == []
    assert store.get(card["card_id"])["status"] == "open"


def test_a_destructive_card_never_lapses(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch, destructive=True)
    assert _sweep(store, _hours(500))[0] == []
    assert store.get(card["card_id"])["status"] == "open"


def test_a_reserved_card_never_lapses(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch, reserved=True)
    assert _sweep(store, _hours(500))[0] == []
    assert store.get(card["card_id"])["status"] == "open"


def test_an_accept_card_never_lapses_even_if_the_policy_gave_it_a_default(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch, kind="accept")
    policy = {"accept": {"timeout_hours": 1, "default": "accepted"},
              "question": {"timeout_hours": 24, "default": "x"}}
    assert _sweep(store, _hours(500), policy=policy)[0] == []
    assert store.get(card["card_id"])["status"] == "open"


def test_a_permission_prompt_never_lapses_even_if_the_policy_gave_it_a_default(tmp_path, monkeypatch) -> None:
    """A permission prompt is not a card today, so the card is built by hand;
    the rule must hold if one ever is."""
    store, card = _store(tmp_path, monkeypatch)
    store.update(card["card_id"], kind="permission")
    policy = {"permission": {"timeout_hours": 1, "default": "granted"}}
    assert _sweep(store, _hours(500), policy=policy)[0] == []
    assert store.get(card["card_id"])["status"] == "open"
    assert escalation.DEFAULT_POLICY["permission"]["default"] is None


def test_the_off_switch_stops_every_lapse(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch)
    monkeypatch.setattr(card_lapse, "LAPSE_ENABLED", False)
    assert _sweep(store, _hours(500))[0] == []
    assert store.get(card["card_id"])["status"] == "open"
    assert card_lapse.why_not(store.get(card["card_id"]), now=_hours(500)) == "the lapse is switched off"


def test_a_failed_note_write_leaves_the_card_waiting(tmp_path, monkeypatch) -> None:
    store, card = _store(tmp_path, monkeypatch)

    def refuse(_c, _t):
        raise OSError("read-only")

    assert card_lapse.sweep(store, record=refuse, now=_hours(25)) == []
    assert store.get(card["card_id"])["status"] == "open"
    assert not store.get(card["card_id"]).get("lapse")


def test_the_module_registers_no_card_kind() -> None:
    assert "lapse" not in cards_mod._HANDLERS and "card_lapse" not in cards_mod._HANDLERS
    cards_mod._load_kinds()
    assert not any("lapse" in k for k in cards_mod._HANDLERS)


# ---- through the sidecar ----------------------------------------------------


def _later(monkeypatch, hours: float) -> None:
    now = cards_mod._now()
    monkeypatch.setattr(cards_mod, "_now", lambda: now + _dt.timedelta(hours=hours))


def _ask(port, **extra) -> dict:
    body = {"note": "REQ-0109", "title": "Reword criterion 7?", "assumption": ASSUME,
            "session_id": "s-1", **extra}
    return _post(port, "/api/cockpit/cards", body)[1]["card"]


def test_serving_the_cards_lapses_one_that_is_due_and_writes_the_note(sidecar, monkeypatch) -> None:  # noqa: F811
    port, note, _server = sidecar
    card = _ask(port)
    assert _get(port, "/api/cockpit/cards")["lapsed"] == []
    _later(monkeypatch, 25)
    data = _get(port, "/api/cockpit/cards")
    assert data["cards"] == []
    [lapsed] = data["lapsed"]
    assert lapsed["card_id"] == card["card_id"] and lapsed["status"] == "lapsed"
    text = note.read_text(encoding="utf-8")
    assert "Lapsed unanswered" in text and ASSUME in text
    assert "D2" in text and "(cockpit)" in text


def test_a_lapse_is_told_to_the_session_that_asked_as_a_lapse(sidecar, monkeypatch) -> None:  # noqa: F811
    port, _note, _server = sidecar
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})
    _ask(port)
    _later(monkeypatch, 25)
    [lapsed] = _get(port, "/api/cockpit/cards")["lapsed"]
    assert lapsed["delivery"]["state"] == "sent"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert "not an answer from Edwin" in delivery["prompt"] and "lapsed" in delivery["prompt"]
    assert "REQ-0109" in delivery["prompt"]
    assert ASSUME not in delivery["prompt"], (
        "an agent's words are typed into a session: the assumption must be read from the note")


def test_with_no_live_session_the_lapse_waits_for_the_next_one(sidecar, monkeypatch) -> None:  # noqa: F811
    port, _note, _server = sidecar
    _ask(port, session_id="s-gone")
    _later(monkeypatch, 25)
    [lapsed] = _get(port, "/api/cockpit/cards")["lapsed"]
    assert lapsed["delivery"]["state"] == "waiting"


def test_a_destructive_or_reserved_card_is_still_open_after_a_day(sidecar, monkeypatch) -> None:  # noqa: F811
    port, _note, _server = sidecar
    _ask(port, title="Delete the old notes?", destructive=True)
    _ask(port, title="Release it?", reserved=True)
    # An accept card is not filed here: REQ-0109 is `active`, and FEAT-0174's
    # `accept` kind refuses a note with no human move. That an accept card
    # never lapses is shown by the unit test above.
    _later(monkeypatch, 49)
    data = _get(port, "/api/cockpit/cards")
    assert data["lapsed"] == [] and len(data["cards"]) == 2


def test_a_lapsed_card_can_be_overturned_and_the_lapse_stays_in_the_note(sidecar, monkeypatch) -> None:  # noqa: F811
    port, note, _server = sidecar
    card = _ask(port)
    _later(monkeypatch, 25)
    assert len(_get(port, "/api/cockpit/cards")["lapsed"]) == 1
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "reply", "text": "No, reword it."}, SECRET)
    assert status == 200, body
    assert body["card"]["status"] == "answered" and body["card"]["lapse"]
    text = note.read_text(encoding="utf-8")
    assert "Lapsed unanswered" in text and "Answered after the question lapsed" in text
    assert "No, reword it." in text and "stays on the record" in text
    assert _get(port, "/api/cockpit/cards")["lapsed"] == []
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card["card_id"], "verb": "accept"}, SECRET)[0] == 400


def test_a_lapsed_card_is_not_put_away_with_later(sidecar, monkeypatch) -> None:  # noqa: F811
    port, _note, _server = sidecar
    card = _ask(port)
    _later(monkeypatch, 25)
    _get(port, "/api/cockpit/cards")
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "later"}, SECRET)
    assert status == 400 and "Later does not apply" in body["error"]
    assert len(_get(port, "/api/cockpit/cards")["lapsed"]) == 1


def test_a_failed_overturn_leaves_the_card_lapsed(sidecar, monkeypatch) -> None:  # noqa: F811
    port, _note, _server = sidecar
    card = _ask(port)
    _later(monkeypatch, 25)
    _get(port, "/api/cockpit/cards")
    from project_os_cockpit import note_writes

    def refuse(*_a, **_k):
        raise note_writes.WriteError("the note is locked")

    monkeypatch.setattr(note_writes, "append_decision", refuse)
    status, _body = _post(port, "/api/cockpit/cards/answer",
                          {"card_id": card["card_id"], "verb": "accept"}, SECRET)
    assert status == 409
    assert len(_get(port, "/api/cockpit/cards")["lapsed"]) == 1


def test_a_lapse_whose_session_ended_reaches_the_next_session(sidecar, monkeypatch) -> None:  # noqa: F811
    """TASK-0782: a lapse with no live session waits, and the next session
    started in the project is told, in the same fixed words (FEAT-0173)."""
    from test_card_delivery import _start

    port, _note, _server = sidecar
    card = _ask(port, session_id="s-gone")
    _later(monkeypatch, 25)
    [lapsed] = _get(port, "/api/cockpit/cards")["lapsed"]
    assert lapsed["delivery"]["state"] == "waiting"
    _start(port, "s-next")
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-next")["deliveries"]
    assert delivery["prompt"].startswith("An earlier session in this project filed this card. No answer came")
    assert card["card_id"] in delivery["prompt"] and ASSUME not in delivery["prompt"]
    assert _get(port, f"/api/cockpit/cards?card_id={card['card_id']}")["card"]["delivery"]["session"] == "s-next"


# ---- the review's findings (TASK-0788) --------------------------------------


def _answered_lapse() -> dict:
    return {"card_id": "c9", "note_id": "REQ-0109", "title": "t", "session_id": "s-1",
            "lapse": {"assumption": ASSUME}, "answer": {"verb": "reply", "text": "x", "by": "user:edwin"}}


def test_the_message_reads_right_to_the_session_that_asked_and_to_a_later_one(sidecar, monkeypatch) -> None:  # noqa: F811
    """Finding 4: one wording, with no "your card" that a later session cannot
    own and no agent text, behind the lead that names an earlier session."""
    from test_card_delivery import _start

    port, _note, _server = sidecar
    _start(port, "s-1")
    _ask(port)
    _ask(port, session_id="s-gone", title="Another?")
    _later(monkeypatch, 25)
    _get(port, "/api/cockpit/cards")
    [asked] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert asked["prompt"].startswith("No answer came in 24 hours to card ")
    assert "earlier session" not in asked["prompt"] and "your card" not in asked["prompt"]
    _start(port, "s-next")
    [later] = _get(port, "/api/cockpit/deliveries?session=s-next")["deliveries"]
    assert later["prompt"].startswith("An earlier session in this project filed this card. No answer came")
    assert "your card" not in later["prompt"] and "you stated" not in later["prompt"]
    assert ASSUME not in asked["prompt"] + later["prompt"]


def test_an_answer_that_overturns_a_lapse_says_it_replaces_the_assumption(sidecar, monkeypatch) -> None:  # noqa: F811
    """Finding 5, to the session that asked and to a later one."""
    from test_card_delivery import _start

    port, _note, _server = sidecar
    _start(port, "s-1")
    card = _ask(port)
    _later(monkeypatch, 25)
    _get(port, "/api/cockpit/cards")
    status, _body = _post(port, "/api/cockpit/cards/answer",
                          {"card_id": card["card_id"], "verb": "reply", "text": "No, reword it."}, SECRET)
    assert status == 200
    prompts = [d["prompt"] for d in _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]]
    [answer] = [p for p in prompts if "answered your card" in p]
    assert "replaces the assumption your card lapsed into, which was sent to you." in answer
    assert ASSUME not in answer
    assert "replaces the assumption that card lapsed into" in cards_mod.delivery_text(
        _answered_lapse(), to_session="s-other")


def test_an_overturned_lapse_no_session_was_sent_does_not_say_it_was(sidecar, monkeypatch) -> None:  # noqa: F811
    """TASK-0797: no session was live when the card lapsed, so the lapse
    waited. Edwin overturns it before any session starts. The session that
    gets the answer is told the card lapsed and that no session was sent the
    lapse, and the lapse is not sent after it."""
    from test_card_delivery import _start

    port, _note, _server = sidecar
    card = _ask(port)
    _later(monkeypatch, 25)
    _get(port, "/api/cockpit/cards")
    lapsed = _get(port, f"/api/cockpit/cards?card_id={card['card_id']}")["card"]
    assert lapsed["delivery"]["state"] == "waiting"
    status, _body = _post(port, "/api/cockpit/cards/answer",
                          {"card_id": card["card_id"], "verb": "reply", "text": "No, reword it."}, SECRET)
    assert status == 200
    _start(port, "s-1")
    [answer] = [d["prompt"] for d in _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]]
    assert "answered your card" in answer
    assert "Before this answer, your card lapsed into the assumption it was filed with." in answer
    assert "No session had been sent that lapse" in answer
    assert "was sent to you" not in answer and "told about" not in answer


def test_an_overturned_lapse_sent_to_another_session_says_so() -> None:
    card = {**_answered_lapse(), "lapse": {"assumption": ASSUME, "told": True, "told_session": "s-1"}}
    assert "which was sent to you." in cards_mod.delivery_text(card, to_session="s-1")
    to_next = cards_mod.delivery_text(card, to_session="s-next")
    assert "which was sent to another session in this project." in to_next
    assert "sent to you" not in to_next


def test_overturning_records_whether_the_lapse_had_been_sent(tmp_path, monkeypatch) -> None:
    for state, extra, told, session in [
            ("sent", {"session": "s-9", "did": "d1"}, True, "s-9"),
            ("not-sent", {"reason": "the agent that asked read it (cockpit ask --wait)"}, True, "s-1"),
            ("waiting", {}, False, ""),
            ("held-for-waiter", {}, False, "")]:
        store, card = _store(tmp_path / state, monkeypatch)
        _sweep(store, _hours(25))
        store.update(card["card_id"], delivery={"state": state, **extra})
        store.answer(card["card_id"], verb="reply", text="No.", by="user:edwin")
        lapse = store.get(card["card_id"])["lapse"]
        assert (lapse["told"], lapse["told_session"]) == (told, session), state


def test_an_answer_without_a_lapse_does_not_mention_one() -> None:
    card = {**_answered_lapse(), "lapse": None}
    assert "replaces" not in cards_mod.delivery_text(card)


def test_a_failed_note_write_does_not_undo_an_answer_given_meanwhile(tmp_path, monkeypatch) -> None:
    """Finding 6: Edwin answers while the note is being written."""
    store, card = _store(tmp_path, monkeypatch)

    def answer_then_fail(_c, _t):
        store.answer(card["card_id"], verb="reply", text="No.", by="user:edwin")
        raise OSError("read-only")

    assert card_lapse.sweep(store, record=answer_then_fail, now=_hours(25)) == []
    after = store.get(card["card_id"])
    assert after["status"] == "answered" and after["answer"]["text"] == "No."


def test_a_note_that_cannot_be_written_is_logged_once_and_recorded(tmp_path, monkeypatch, caplog) -> None:
    """Finding 7: a renamed note is retried each sweep but says why once."""
    store, card = _store(tmp_path, monkeypatch)

    def refuse(_c, _t):
        raise OSError("no such note")

    with caplog.at_level("WARNING", logger="project_os_cockpit.card_lapse"):
        for k in range(3):
            assert card_lapse.sweep(store, record=refuse, now=_hours(25 + k)) == []
    warnings = [r for r in caplog.records if r.name == "project_os_cockpit.card_lapse"]
    assert len(warnings) == 1 and card["card_id"] in warnings[0].getMessage()
    assert "no such note" in store.get(card["card_id"])["lapse_error"]["message"]
    # Once the note can be written, the card lapses and the error is cleared.
    done, _lines = _sweep(store, _hours(30))
    assert len(done) == 1 and not store.get(card["card_id"]).get("lapse_error")


def test_building_a_handler_starts_no_timer_and_the_loop_stops_with_its_event(tmp_path) -> None:
    """Finding 8: the timer belongs to the running server, not to each handler."""
    import threading
    import time

    from project_os_cockpit.server import _card_lapse_loop
    from test_agent_hooks import _make_workspace, _spin_up

    def timers():
        return [t for t in threading.enumerate() if t.name == "cockpit-card-lapse"]

    before = len(timers())
    _server, httpd, _port = _spin_up(_make_workspace(tmp_path))
    try:
        assert len(timers()) == before
    finally:
        httpd.shutdown()
    stop = threading.Event()
    ticks: list[int] = []
    th = threading.Thread(target=_card_lapse_loop, args=(stop, lambda: ticks.append(1), 0.01))
    th.start()
    time.sleep(0.1)
    stop.set()
    th.join(timeout=2)
    assert not th.is_alive() and ticks


def test_a_loop_survives_a_sweep_that_raises() -> None:
    import threading

    from project_os_cockpit.server import _card_lapse_loop

    stop = threading.Event()
    calls: list[int] = []

    def sweep():
        calls.append(1)
        if len(calls) == 1:
            raise RuntimeError("boom")
        stop.set()

    _card_lapse_loop(stop, sweep, 0.001)
    assert len(calls) == 2


def test_ask_help_says_which_questions_must_be_marked(capsys) -> None:
    """Finding 9: the cockpit cannot tell what a question asks for."""
    import pytest

    from project_os_cockpit import cli

    with pytest.raises(SystemExit):
        cli.main(["ask", "--help"])
    out = " ".join(capsys.readouterr().out.split())
    assert "--destructive or --reserved" in out and "will lapse" in out
