"""An answer reaches the next session when the session that asked has ended
(FEAT-0173, TASK-0764).

Each test drives a real sidecar with the hook events a Claude session sends
and reads the deliveries back, because a delivery is what the cockpit plugin
types into a session.
"""

from __future__ import annotations

import threading
from pathlib import Path

import pytest

from project_os_cockpit import agent_hooks
from project_os_cockpit import cards as cards_mod
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up
from test_cards import REQ


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "requirements").mkdir()
    (docs / "requirements" / "REQ-0109-Pro-Entitlement.md").write_text(REQ, encoding="utf-8")
    _server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port
    finally:
        httpd.shutdown()


def _start(port: int, sid: str, **extra) -> None:
    body = {"hook_event_name": "SessionStart", "session_id": sid, "agent": "claude",
            "_cockpit_plugin": True, "source": "startup", **extra}
    status, reply = _post(port, "/api/agent-hook", body)
    assert status == 200, reply


def _end(port: int, sid: str) -> None:
    status, reply = _post(port, "/api/agent-hook", {"hook_event_name": "SessionEnd", "session_id": sid,
                                                    "agent": "claude", "_cockpit_plugin": True})
    assert status == 200, reply


def _answered(port: int, title: str, session: str = "s-gone") -> dict:
    """A card from a session that is not live, answered by Edwin: its answer waits."""
    status, body = _post(port, "/api/cockpit/cards", {"note": "REQ-0109", "title": title,
                                                      "options": ["Yes", "No"], "session_id": session})
    assert status == 200, body
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": body["card"]["card_id"], "verb": "accept", "option": 1}, SECRET)
    assert status == 200, body
    assert body["card"]["delivery"]["state"] == "waiting"
    return body["card"]


def _card(port: int, card_id: str) -> dict:
    return _get(port, f"/api/cockpit/cards?card_id={card_id}")["card"]


def _deliveries(port: int, sid: str) -> list[dict]:
    return _get(port, f"/api/cockpit/deliveries?session={sid}")["deliveries"]


def test_the_next_session_gets_each_waiting_answer_oldest_first(sidecar) -> None:
    port = sidecar
    first = _answered(port, "First?")
    second = _answered(port, "Second?")
    _start(port, "s-next")
    got = _deliveries(port, "s-next")
    assert [d["prompt"].split("(card ")[1][:12] for d in got] == [first["card_id"], second["card_id"]]
    for card in (first, second):
        after = _card(port, card["card_id"])["delivery"]
        assert after["state"] == "sent" and after["session"] == "s-next"
        assert after["did"] in {d["did"] for d in got}


def test_waiting_answers_are_listed_by_when_they_were_answered(tmp_path: Path) -> None:
    """Answers within one second of each other keep the order they were
    given in; the sidecar test above cannot tell, so the store is asked."""
    store = cards_mod.CardStore(tmp_path)
    for title, at in (("Late", "2026-10-29T10:00:05Z"), ("Early", "2026-10-29T10:00:01Z")):
        card = store.file({"title": title}, note_id="REQ-1", note_rel="r.md", note_mtime=1.0, asked_by="agent")
        store.update(card["card_id"], status="answered", answer={"verb": "accept", "at": at},
                     delivery={"state": "waiting"})
    assert [c["title"] for c in store.deliveries("waiting")] == ["Early", "Late"]
    assert store.deliveries("sent") == []


def test_an_answer_is_given_to_one_session_only(sidecar) -> None:
    port = sidecar
    card = _answered(port, "Only once?")
    _start(port, "s-a")
    _start(port, "s-b")
    assert len(_deliveries(port, "s-a")) == 1
    assert _deliveries(port, "s-b") == []
    assert _card(port, card["card_id"])["delivery"]["session"] == "s-a"


def test_two_sessions_starting_together_do_not_both_get_it(sidecar) -> None:
    port = sidecar
    _answered(port, "Race?")
    sids = [f"s-{n}" for n in range(6)]
    threads = [threading.Thread(target=_start, args=(port, sid)) for sid in sids]
    for th in threads:
        th.start()
    for th in threads:
        th.join(timeout=5)
    assert sum(len(_deliveries(port, sid)) for sid in sids) == 1


def test_a_session_that_ends_before_it_is_typed_in_leaves_the_answer_waiting_again(sidecar) -> None:
    port = sidecar
    card = _answered(port, "Again?")
    _start(port, "s-short")
    [given] = _deliveries(port, "s-short")
    _end(port, "s-short")
    after = _card(port, card["card_id"])["delivery"]
    assert after["state"] == "waiting"
    assert after["after"] == {"session": "s-short", "did": given["did"]}
    # The first delivery is withdrawn, so a resumed s-short cannot run it too.
    assert all(d["did"] != given["did"] for d in _get(port, "/api/cockpit/deliveries")["deliveries"])
    _start(port, "s-later")
    [again] = _deliveries(port, "s-later")
    assert card["card_id"] in again["prompt"]
    assert _card(port, card["card_id"])["delivery"]["session"] == "s-later"


def test_a_delivery_already_being_submitted_is_not_given_again(sidecar) -> None:
    """A prompt the plugin had claimed may have started a turn nobody
    reported (FEAT-0158), so it is never handed to a second session."""
    port = sidecar
    card = _answered(port, "Claimed?")
    _start(port, "s-claim")
    [given] = _deliveries(port, "s-claim")
    status, _ = _post(port, "/api/cockpit/deliveries/claim", {"did": given["did"]})
    assert status == 200
    _end(port, "s-claim")
    assert _card(port, card["card_id"])["delivery"]["state"] == "sent"
    _start(port, "s-other")
    assert _deliveries(port, "s-other") == []


def test_the_prompt_names_who_answered_and_whose_card_it_was(sidecar) -> None:
    port = sidecar
    _answered(port, "Who?")
    _start(port, "s-next")
    [given] = _deliveries(port, "s-next")
    assert given["prompt"].startswith("Edwin answered a card an earlier session in this project filed")
    card = {"card_id": "c1", "note_id": "REQ-1", "title": "q", "session_id": "s-1",
            "answer": {"verb": "decline", "by": "model:claude-opus-5"}}
    assert cards_mod.delivery_text(card).startswith("model:claude-opus-5 answered your card")
    assert cards_mod.delivery_text(card, to_session="s-1").startswith("model:claude-opus-5 answered your card")


def test_a_compaction_or_a_session_without_the_plugin_takes_nothing(sidecar) -> None:
    """Compaction is the same session carrying on; a session the plugin does
    not speak for cannot have a prompt submitted."""
    port = sidecar
    card = _answered(port, "Not yet?")
    _start(port, "s-compact", source="compact")
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-bare",
                                    "agent": "claude", "source": "startup"})
    assert _deliveries(port, "s-compact") == [] and _deliveries(port, "s-bare") == []
    assert _card(port, card["card_id"])["delivery"]["state"] == "waiting"


def test_an_answer_whose_asker_is_still_running_waits_for_it_not_for_a_new_session(
        sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """The prompt queue is full when Edwin answers, so the answer cannot be
    given to the session that asked, which is still running. A session
    started meanwhile is not handed it as an earlier session's card; the
    asker gets it at its next pause, once the queue has room (TASK-0789)."""
    port = sidecar
    _start(port, "s-asker")
    status, body = _post(port, "/api/cockpit/cards", {"note": "REQ-0109", "title": "Mine?",
                                                      "options": ["Yes", "No"], "session_id": "s-asker"})
    assert status == 200, body
    card_id = body["card"]["card_id"]
    monkeypatch.setattr(agent_hooks, "DELIVERIES_MAX_OPEN", 0)
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card_id, "verb": "accept", "option": 1}, SECRET)
    assert status == 200, body
    assert body["card"]["delivery"]["state"] == "waiting"
    monkeypatch.setattr(agent_hooks, "DELIVERIES_MAX_OPEN", 30)
    _start(port, "s-new")
    assert _deliveries(port, "s-new") == []
    assert _card(port, card_id)["delivery"]["state"] == "waiting"
    status, reply = _post(port, "/api/agent-hook", {"hook_event_name": "Stop", "session_id": "s-asker",
                                                    "agent": "claude", "_cockpit_plugin": True})
    assert status == 200, reply
    [given] = _deliveries(port, "s-asker")
    assert given["prompt"].startswith("Edwin answered your card")
    after = _card(port, card_id)["delivery"]
    assert after["state"] == "sent" and after["session"] == "s-asker" and after["did"] == given["did"]
