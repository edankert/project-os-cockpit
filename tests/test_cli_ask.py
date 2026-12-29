"""`cockpit ask`: an agent files a card from any terminal (FEAT-0173,
TASK-0763).

Each test runs the real command against a real sidecar and reads the card
back from the sidecar, because the card in the bar is what Edwin sees.
"""

from __future__ import annotations

import http.client
import json
import os
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

import pytest

from project_os_cockpit import cards as cards_mod
from project_os_cockpit import cli
from project_os_cockpit import server as server_mod
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up
from test_cards import REQ


@pytest.fixture(autouse=True)
def _no_claude_session(monkeypatch: pytest.MonkeyPatch) -> None:
    """These tests may themselves run inside a Claude session."""
    for name in ("CLAUDECODE", "CLAUDE_CODE_SESSION_ID", "COCKPIT_URL"):
        monkeypatch.delenv(name, raising=False)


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


def _ask(port: int, *argv: str) -> int:
    return cli.main(["--cockpit-url", f"http://127.0.0.1:{port}", "ask", *argv])


def _cards(port: int) -> list[dict]:
    return _get(port, "/api/cockpit/cards?all=1")["cards"]


def test_ask_files_a_card_about_a_note_with_its_quote_and_options(sidecar, capsys) -> None:
    port = sidecar
    code = _ask(port, "--note", "REQ-0109", "--quote", "neither ads nor unlimited puzzles",
                "--option", "A", "--option", "*B", "--option", "C", "Which entitlement?")
    out = capsys.readouterr().out
    assert code == 0, out
    [card] = _get(port, "/api/cockpit/cards")["cards"]
    assert card["note_id"] == "REQ-0109"
    assert card["title"] == "Which entitlement?"
    assert card["passage"] == {"quote": "neither ads nor unlimited puzzles"}
    # A leading * marks the agent's proposal, in words the bar and the note show.
    assert card["options"] == ["A", "B (proposed)", "C"]
    assert card["card_id"] in out and "End your turn" in out


def test_heading_assumption_and_the_never_lapse_flags(sidecar) -> None:
    port = sidecar
    assert _ask(port, "--note", "REQ-0109", "--heading", "Proposed amendments",
                "--assume", "keep criterion 7 as written", "--reserved", "--destructive",
                "Drop criterion 7?") == 0
    [card] = _cards(port)
    assert card["passage"] == {"heading": "Proposed amendments"}
    assert card["assumption"] == "keep criterion 7 as written"
    assert card["reserved"] is True and card["destructive"] is True


def test_several_questions_go_as_one_card_from_json(sidecar, tmp_path: Path) -> None:
    """--json carries the card's fields as the route takes them, so several
    questions (`parts`) and a kind's own payload need no new flag."""
    port = sidecar
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({
        "note": "REQ-0109",
        "parts": [
            {"title": "Unlimited puzzles?", "options": ["Yes", "*No"]},
            {"title": "Keep the Master tile line?", "passage": {"quote": "neither ads"}},
        ],
        "payload": {"edit": {"find": "neither ads", "replace": "no ads"}},
    }), encoding="utf-8")
    assert _ask(port, "--json", str(spec)) == 0
    [card] = _cards(port)
    assert [p["title"] for p in card["parts"]] == ["Unlimited puzzles?", "Keep the Master tile line?"]
    assert card["parts"][0]["options"] == ["Yes", "No (proposed)"]
    assert card["title"] == "2 questions"
    assert card["payload"] == {"edit": {"find": "neither ads", "replace": "no ads"}}


def test_with_no_note_nothing_is_filed_and_it_says_a_note_is_required(sidecar, capsys) -> None:
    port = sidecar
    code = _ask(port, "--option", "A", "Which entitlement?")
    err = capsys.readouterr().err
    assert code != 0
    assert "must name the note" in err and "--note" in err
    assert _cards(port) == []


def test_a_note_the_project_does_not_have_prints_the_sidecars_message(sidecar, capsys) -> None:
    port = sidecar
    code = _ask(port, "--note", "REQ-9999", "Which entitlement?")
    err = capsys.readouterr().err
    assert code == 1
    assert "'REQ-9999' is not a note in this project" in err
    assert _cards(port) == []


def test_the_card_carries_the_asking_sessions_id(sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """Claude Code puts its session's ID in every command it runs, as
    CLAUDE_CODE_SESSION_ID; --session names another."""
    port = sidecar
    monkeypatch.setenv("CLAUDE_CODE_SESSION_ID", "s-env")
    monkeypatch.setenv("CLAUDECODE", "1")
    assert _ask(port, "--note", "REQ-0109", "First?") == 0
    assert _ask(port, "--note", "REQ-0109", "--session", "s-flag", "Second?") == 0
    by_title = {c["title"]: c for c in _cards(port)}
    assert by_title["First?"]["session_id"] == "s-env"
    assert by_title["First?"]["asked_by"] == "agent:claude"
    assert by_title["Second?"]["session_id"] == "s-flag"


def _ask_in_thread(port: int, *argv: str) -> tuple[threading.Thread, list[int]]:
    result: list[int] = []
    th = threading.Thread(target=lambda: result.append(_ask(port, *argv)), daemon=True)
    th.start()
    return th, result


def _first_card(port: int) -> dict:
    for _ in range(100):
        cards = _cards(port)
        if cards:
            return cards[0]
        time.sleep(0.05)
    raise AssertionError("no card was filed")


def _card(port: int, card_id: str) -> dict:
    return _get(port, f"/api/cockpit/cards?card_id={card_id}")["card"]


def _live(port: int, sid: str = "s-1") -> None:
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": sid,
                                    "agent": "claude", "_cockpit_plugin": True})


def test_wait_stays_until_the_answer_and_prints_it_and_it_is_not_typed_in_too(
        sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    port = sidecar
    monkeypatch.setattr(cli, "ASK_POLL_SECONDS", 0.05)
    monkeypatch.setattr(server_mod, "CARD_WAITER_GRACE_SECONDS", 0.3)
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})
    th, result = _ask_in_thread(port, "--note", "REQ-0109", "--session", "s-1",
                                "--option", "Yes", "--option", "No", "--wait", "Reword it?")
    card = _first_card(port)
    time.sleep(0.2)
    assert th.is_alive() and result == []
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept", "option": 2}, SECRET)
    assert status == 200, body
    th.join(timeout=5)
    out = capsys.readouterr().out
    assert result == [0]
    assert "Edwin answered your card" in out and "Accept — option 2: No" in out
    # The answer was held for the waiting command, which collected it: it is
    # not typed in again, not even once the hold has run out (TASK-0789).
    assert body["card"]["delivery"]["state"] == server_mod.CARD_HELD_FOR_WAITER
    time.sleep(0.4)
    assert _card(port, card["card_id"])["delivery"]["state"] == "not-sent"
    assert _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"] == []


def test_ctrl_c_stops_waiting_and_leaves_the_card_open(sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    port = sidecar

    def interrupted(_seconds: float) -> None:
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "_sleep", interrupted)
    try:
        code = _ask(port, "--note", "REQ-0109", "--session", "s-1", "--wait", "Reword it?")
    except KeyboardInterrupt:
        pytest.fail("Ctrl-C escaped cockpit ask instead of leaving the card open")
    err = capsys.readouterr().err
    assert code == 130
    assert "stays open" in err
    [card] = _cards(port)
    assert card["status"] == "open"


def test_an_answer_after_the_agent_stopped_waiting_is_typed_in(sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """Once `--wait` has stopped looking, its answer goes to the session as a
    prompt after all, so nothing is lost by pressing Ctrl-C."""
    port = sidecar

    def interrupted(_seconds: float) -> None:
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "_sleep", interrupted)
    _live(port)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "--wait", "Reword it?") == 130
    [card] = _cards(port)
    # Ctrl-C told the sidecar, so the answer, given within a second of the
    # last look, is typed in at once and not held for a command that is gone.
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "decline"}, SECRET)
    assert status == 200 and body["card"]["delivery"]["state"] == "sent"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert card["card_id"] in delivery["prompt"]


def test_ctrl_c_while_an_answer_is_held_for_the_command_types_it_in_at_once(
        sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    """Edwin answers, and the agent presses Ctrl-C before the command's next
    look. The command never printed the answer, so it is typed in now,
    without waiting for the hold to run out (TASK-0789)."""
    port = sidecar
    _live(port)

    def answered_then_interrupted(_seconds: float) -> None:
        [card] = _cards(port)
        status, body = _post(port, "/api/cockpit/cards/answer",
                             {"card_id": card["card_id"], "verb": "decline"}, SECRET)
        assert status == 200 and body["card"]["delivery"]["state"] == server_mod.CARD_HELD_FOR_WAITER
        raise KeyboardInterrupt

    monkeypatch.setattr(cli, "_sleep", answered_then_interrupted)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "--wait", "Reword it?") == 130
    assert "Edwin answered" not in capsys.readouterr().out
    [card] = _cards(port)
    assert card["delivery"]["state"] == "sent"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert card["card_id"] in delivery["prompt"]


def test_a_killed_wait_still_gets_the_answer_typed_in(sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """A Bash timeout kills `cockpit ask --wait` with no chance to say so.
    Edwin answers within seconds of its last look: the sidecar holds the
    answer for the command, which never collects it, and then types it in
    as the session's next prompt (TASK-0789)."""
    port = sidecar
    monkeypatch.setattr(server_mod, "CARD_WAITER_GRACE_SECONDS", 0.5)
    _live(port)
    src = Path(cli.__file__).resolve().parents[1]
    proc = subprocess.Popen(
        [sys.executable, "-m", "project_os_cockpit.cli", "--cockpit-url", f"http://127.0.0.1:{port}",
         "ask", "--note", "REQ-0109", "--session", "s-1", "--wait", "Reword it?"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
        env={**os.environ, "PYTHONPATH": str(src)})
    try:
        card = _first_card(port)
        # The command looks right after filing, which marks it as waiting.
        time.sleep(0.5)
        assert proc.poll() is None, proc.communicate()
        proc.kill()
        proc.wait(timeout=5)
    finally:
        if proc.poll() is None:
            proc.kill()
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept"}, SECRET)
    assert status == 200, body
    assert body["card"]["delivery"]["state"] == server_mod.CARD_HELD_FOR_WAITER
    for _ in range(40):
        if _card(port, card["card_id"])["delivery"]["state"] == "sent":
            break
        time.sleep(0.05)
    assert _card(port, card["card_id"])["delivery"]["state"] == "sent"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert card["card_id"] in delivery["prompt"]


def test_an_answer_held_when_the_sidecar_stopped_is_not_held_for_ever(
        tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """The hold's timer lives in the sidecar. One restarted with an answer
    still held holds it once more and then sends it on (TASK-0789)."""
    docs = _make_workspace(tmp_path)
    (docs / "requirements").mkdir()
    (docs / "requirements" / "REQ-0109-Pro-Entitlement.md").write_text(REQ, encoding="utf-8")
    monkeypatch.setattr(server_mod, "CARD_WAITER_GRACE_SECONDS", 60.0)
    _server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        assert _ask(port, "--note", "REQ-0109", "Reword it?") == 0
        [card] = _cards(port)
        _get(port, f"/api/cockpit/cards?card_id={card['card_id']}&waiting=1")
        _, body = _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "accept"}, SECRET)
        assert body["card"]["delivery"]["state"] == server_mod.CARD_HELD_FOR_WAITER
    finally:
        httpd.shutdown()
    monkeypatch.setattr(server_mod, "CARD_WAITER_GRACE_SECONDS", 0.2)
    _server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        time.sleep(0.6)
        # No session is live in this workspace, so it waits for the next one.
        assert _card(port, card["card_id"])["delivery"]["state"] == "waiting"
    finally:
        httpd.shutdown()


def test_wait_reports_a_lapsed_card_with_its_assumption(capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    """A card with an assumption lapses after 24 h (FEAT-0178); `--wait` then
    tells the agent its assumption stands."""
    looks = [(200, {"card": {"card_id": "c1", "status": "open"}}),
             (200, {"card": {"card_id": "c1", "status": "lapsed", "assumption": "keep it"}})]
    monkeypatch.setattr(cli, "_get_json", lambda base, path: looks.pop(0))
    monkeypatch.setattr(cli, "_sleep", lambda s: None)
    assert cli._wait_for_answer("http://x", "c1") == 0
    out = capsys.readouterr().out
    assert "lapsed" in out and "keep it" in out


def test_one_card_is_read_by_its_id(sidecar) -> None:
    port = sidecar
    assert _ask(port, "--note", "REQ-0109", "Reword it?") == 0
    [card] = _cards(port)
    got = _get(port, f"/api/cockpit/cards?card_id={card['card_id']}")
    assert got["card"]["card_id"] == card["card_id"]
    import urllib.error
    with pytest.raises(urllib.error.HTTPError) as missing:
        _get(port, "/api/cockpit/cards?card_id=nope")
    assert missing.value.code == 404


def test_ask_with_a_widget_files_a_widget_card_framing_the_page(sidecar, tmp_path, capsys) -> None:
    """FEAT-0176's `--widget` is an option of `cockpit ask`: the card is of
    kind `widget`, and the sidecar names the page relative to `docs/`."""
    port = sidecar
    page = next(tmp_path.rglob("REQ-0109-Pro-Entitlement.md")).parents[1] / "w.html"
    page.write_text("<p>pick one</p>", encoding="utf-8")
    assert _ask(port, "--note", "REQ-0109", "--widget", str(page), "Which layout?") == 0
    [card] = _cards(port)
    assert card["kind"] == "widget" and card["payload"]["widget"] == "w.html", "the sidecar keeps it relative to docs/"


def test_ask_with_a_widget_that_is_not_html_posts_nothing(sidecar, tmp_path, capsys) -> None:
    port = sidecar
    other = tmp_path / "notes.md"
    other.write_text("x", encoding="utf-8")
    assert _ask(port, "--note", "REQ-0109", "--widget", str(other), "Which layout?") == 2
    assert "must be an HTML file" in capsys.readouterr().err
    assert _cards(port) == []


# ---- the second review (TASK-0794) ------------------------------------------


def test_a_look_while_the_answer_is_being_written_gets_it_once(sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """Answering marks the card answered, writes the note, then decides where
    the answer goes. A look by `cockpit ask --wait` forced into that moment
    waits until the answer is held for it, then reads it, and the answer is
    not typed in as well."""
    port = sidecar
    monkeypatch.setattr(server_mod, "CARD_WAITER_GRACE_SECONDS", 0.3)
    _live(port)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "Reword it?") == 0
    [card] = _cards(port)
    look = f"/api/cockpit/cards?card_id={card['card_id']}&waiting=1"
    _get(port, look)   # the command is waiting
    seen: list[dict] = []
    real = server_mod.note_writes.append_decision

    def write_then_look(*args, **kwargs):
        out = real(*args, **kwargs)
        # The card is answered and its note written; where the answer goes
        # is not decided yet. The look runs now.
        th = threading.Thread(target=lambda: seen.append(_get(port, look)), daemon=True)
        th.start()
        th.join(timeout=0.5)
        return out

    monkeypatch.setattr(server_mod.note_writes, "append_decision", write_then_look)
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept"}, SECRET)
    assert status == 200, body
    for _ in range(60):
        if seen:
            break
        time.sleep(0.05)
    [reply] = seen
    assert reply["card"]["status"] == "answered"
    assert (reply["card"].get("delivery") or {}).get("state") == "not-sent", "the waiting command read the answer"
    assert "sent_as_prompt" not in reply
    time.sleep(0.5)   # past the hold
    assert _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"] == []


def test_an_answer_given_while_a_look_marks_the_command_waiting_is_held_for_it(
        sidecar, monkeypatch: pytest.MonkeyPatch) -> None:
    """The look reads the card as open, and Edwin answers before the look has
    marked the command as waiting. The answer waits for the look to finish,
    then is held for the command rather than typed in as a prompt."""
    port = sidecar
    _live(port)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "Reword it?") == 0
    [card] = _cards(port)
    answered: list[tuple[int, dict]] = []
    fired: list[bool] = []
    real = server_mod.time

    class Clock:
        """The look reads the clock just before it marks the command as
        waiting; the answer is sent at that moment."""
        def __getattr__(self, name):
            return getattr(real, name)

        def monotonic(self) -> float:
            if not fired:
                fired.append(True)
                th = threading.Thread(target=lambda: answered.append(_post(
                    port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "decline"}, SECRET)),
                    daemon=True)
                th.start()
                th.join(timeout=0.5)
            return real.monotonic()

    monkeypatch.setattr(server_mod, "time", Clock())
    _get(port, f"/api/cockpit/cards?card_id={card['card_id']}&waiting=1")
    for _ in range(60):
        if answered:
            break
        time.sleep(0.05)
    [(status, body)] = answered
    assert status == 200, body
    assert body["card"]["delivery"]["state"] == server_mod.CARD_HELD_FOR_WAITER


def test_a_look_after_the_answer_went_as_a_prompt_does_not_print_it_again(
        sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    """The command's first look came after the answer, which went to the live
    session as a prompt. The command says so and does not print it."""
    port = sidecar
    monkeypatch.setattr(cli, "_sleep", lambda _s: None)
    _live(port)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "Reword it?") == 0
    [card] = _cards(port)
    _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "decline"}, SECRET)
    capsys.readouterr()
    assert cli._wait_for_answer(f"http://127.0.0.1:{port}", card["card_id"]) == 0
    out = capsys.readouterr().out
    assert "already sent the answer to this session as its next prompt" in out
    assert "Edwin answered" not in out
    assert len(_get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]) == 1


def test_an_answer_still_waiting_for_a_session_is_the_waiting_commands(
        sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    """No session was live to send the answer to, so it waited for the next
    one. The waiting command reads it, and the next session is not given it."""
    port = sidecar
    monkeypatch.setattr(cli, "_sleep", lambda _s: None)
    assert _ask(port, "--note", "REQ-0109", "--session", "s-gone", "Reword it?") == 0
    [card] = _cards(port)
    _, body = _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "decline"}, SECRET)
    assert body["card"]["delivery"]["state"] == "waiting"
    capsys.readouterr()
    assert cli._wait_for_answer(f"http://127.0.0.1:{port}", card["card_id"]) == 0
    assert "Edwin answered" in capsys.readouterr().out
    assert _card(port, card["card_id"])["delivery"]["state"] == "not-sent"
    _live(port, "s-next")
    assert _get(port, "/api/cockpit/deliveries?session=s-next")["deliveries"] == []


def _closed_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _interrupted(_seconds: float) -> None:
    raise KeyboardInterrupt


def test_ctrl_c_with_the_cockpit_unreachable_still_says_it_stopped(capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(cli, "_sleep", _interrupted)
    assert cli._wait_for_answer(f"http://127.0.0.1:{_closed_port()}", "c1") == 130
    err = capsys.readouterr().err
    assert "stopped waiting, but the cockpit could not be told" in err
    assert "Card c1 stays open" in err


@pytest.mark.parametrize("failure", [TimeoutError("timed out"), ConnectionResetError("reset"),
                                     http.client.IncompleteRead(b"")],
                         ids=["timeout", "reset", "cut-short"])
def test_ctrl_c_when_telling_the_cockpit_fails_still_says_it_stopped(
        failure, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    """`_post_json` handles a refused connection itself; a timeout, a reset or
    a reply cut short comes through as an exception."""
    monkeypatch.setattr(cli, "_sleep", _interrupted)
    monkeypatch.setattr(cli, "_get_json", lambda base, path: (200, {"card": {"card_id": "c1", "status": "open"}}))

    def fails(*_a, **_k):
        raise failure

    monkeypatch.setattr(cli, "_post_json", fails)
    try:
        code = cli._wait_for_answer("http://x", "c1")
    except Exception as exc:  # noqa: BLE001
        pytest.fail(f"Ctrl-C let {type(exc).__name__} escape")
    assert code == 130
    assert "stopped waiting, but the cockpit could not be told" in capsys.readouterr().err


def test_a_look_that_times_out_is_a_missed_look(capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    looks: list = [TimeoutError("timed out"),
                   (200, {"card": {"card_id": "c1", "status": "lapsed", "assumption": "keep it"}})]

    def look(base, path):
        got = looks.pop(0)
        if isinstance(got, Exception):
            raise got
        return got

    monkeypatch.setattr(cli, "_get_json", look)
    monkeypatch.setattr(cli, "_sleep", lambda s: None)
    assert cli._wait_for_answer("http://x", "c1") == 0
    assert "keep it" in capsys.readouterr().out


# ---- several options and what the card could not hold (FEAT-0190, TASK-0859)


def test_several_files_a_card_that_takes_several_options(sidecar, capsys) -> None:
    port = sidecar
    assert _ask(port, "--note", "REQ-0109", "--several", "--option", "CSV", "--option", "JSON", "Formats?") == 0
    [card] = _cards(port)
    assert card["several"] is True and card["options"] == ["CSV", "JSON"]
    assert "was stored without" not in capsys.readouterr().err


def test_several_in_json_works_on_the_card_and_on_each_question(sidecar, tmp_path: Path, capsys) -> None:
    port = sidecar
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({"note": "REQ-0109", "title": "One?", "several": True, "options": ["a", "b"]}),
                    encoding="utf-8")
    assert _ask(port, "--json", str(spec)) == 0
    spec.write_text(json.dumps({"note": "REQ-0109", "title": "Two", "parts": [
        {"title": "A?", "options": ["a", "b"], "several": True}, {"title": "B?", "options": ["a", "b"]}]}),
        encoding="utf-8")
    assert _ask(port, "--json", str(spec)) == 0
    by_title = {c["title"]: c for c in _cards(port)}
    assert by_title["One?"]["several"] is True
    assert [p.get("several", False) for p in by_title["Two"]["parts"]] == [True, False]
    assert "was stored without" not in capsys.readouterr().err


def test_the_several_flag_with_parts_is_an_error(sidecar, tmp_path: Path, capsys) -> None:
    port = sidecar
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({"note": "REQ-0109", "parts": [{"title": "A?", "options": ["a", "b"]}]}),
                    encoding="utf-8")
    assert _ask(port, "--json", str(spec), "--several") == 2
    assert 'set "several": true on each question' in capsys.readouterr().err
    assert _cards(port) == []


def test_wanted_is_stored_from_the_flag_and_from_json_and_a_blank_one_is_not(sidecar, tmp_path: Path,
                                                                            capsys) -> None:
    port = sidecar
    assert _ask(port, "--note", "REQ-0109", "--wanted", "a date", "First?") == 0
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({"note": "REQ-0109", "title": "Second?", "wanted": "a form"}), encoding="utf-8")
    assert _ask(port, "--json", str(spec)) == 0
    assert _ask(port, "--note", "REQ-0109", "--wanted", "   ", "Third?") == 0
    by_title = {c["title"]: c for c in _cards(port)}
    assert by_title["First?"]["wanted"] == "a date" and by_title["Second?"]["wanted"] == "a form"
    assert "wanted" not in by_title["Third?"]
    assert "was stored without" not in capsys.readouterr().err


@pytest.mark.parametrize("wanted,says", [("x" * 201, "up to 200 characters"), (7, "wanted must be text"),
                                         (["a date"], "wanted must be text")])
def test_wanted_that_is_too_long_or_not_text_is_refused(sidecar, tmp_path: Path, capsys, wanted, says) -> None:
    port = sidecar
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({"note": "REQ-0109", "title": "Q?", "wanted": wanted}), encoding="utf-8")
    assert _ask(port, "--json", str(spec)) == 1
    assert says in capsys.readouterr().err
    assert _cards(port) == []


def test_wanted_reaches_no_text_anyone_reads(sidecar, tmp_path: Path) -> None:
    port = sidecar
    assert _ask(port, "--note", "REQ-0109", "--option", "A", "--wanted", "zyzzyva", "Which?") == 0
    [card] = _cards(port)
    draft = {"card_id": card["card_id"], "verb": "accept", "option": 1}
    preview = _post(port, "/api/cockpit/cards/preview", draft, SECRET)[1]["text"]
    status, body = _post(port, "/api/cockpit/cards/answer", draft, SECRET)
    assert status == 200, body
    note = next(tmp_path.rglob("REQ-0109-*.md")).read_text(encoding="utf-8")
    assert "Decision record" in note
    for text in (preview, cards_mod.delivery_text(body["card"]), note):
        assert "zyzzyva" not in text


@pytest.mark.parametrize("argv,lost", [
    (["--several", "--option", "A", "--option", "B"], "several"),
    (["--wanted", "a date"], "wanted"),
])
def test_an_older_sidecar_that_drops_a_field_is_named_and_the_card_is_filed(monkeypatch, capsys, argv, lost) -> None:
    def old_sidecar(base: str, path: str, body: dict) -> tuple[int, dict]:
        return 200, {"ok": True, "card": {"card_id": "c-1", "note_id": body["note"]}}

    monkeypatch.setattr(cli, "_post_json", old_sidecar)
    assert _ask(1, "--note", "REQ-0109", *argv, "Q?") == 0
    err = capsys.readouterr().err
    assert f"was stored without '{lost}'" in err and "must be restarted" in err and "cockpit withdraw" in err
    assert "already filed" not in err


def test_an_older_sidecar_that_drops_several_from_a_question_is_named(monkeypatch, capsys, tmp_path: Path) -> None:
    monkeypatch.setattr(cli, "_post_json", lambda base, path, body: (
        200, {"ok": True, "card": {"card_id": "c-1", "note_id": "REQ-0109", "parts": [{"title": "A?"}]}}))
    spec = tmp_path / "card.json"
    spec.write_text(json.dumps({"note": "REQ-0109", "parts": [{"title": "A?", "options": ["a", "b"],
                                                              "several": True}]}), encoding="utf-8")
    assert _ask(1, "--json", str(spec)) == 0
    assert "was stored without 'several'" in capsys.readouterr().err


@pytest.mark.parametrize("many", [False, True], ids=["one question", "several questions"])
def test_two_options_with_the_same_words_before_the_colon_are_named_whole(sidecar, tmp_path: Path,
                                                                          many) -> None:
    port = sidecar
    if many:
        spec = tmp_path / "card.json"
        spec.write_text(json.dumps({"note": "REQ-0109", "parts": [
            {"title": "Which?", "options": ["Phase 1: bar", "Phase 1: store"], "several": True},
            {"title": "B?", "options": ["a"]}]}), encoding="utf-8")
        assert _ask(port, "--json", str(spec)) == 0
        answer = {"parts": [{"options": [1, 2]}, {"option": 1}]}
    else:
        assert _ask(port, "--note", "REQ-0109", "--several", "--option", "Phase 1: bar",
                    "--option", "Phase 1: store", "Which?") == 0
        answer = {"options": [1, 2]}
    [card] = _cards(port)
    draft = {"card_id": card["card_id"], "verb": "accept", **answer}
    preview = _post(port, "/api/cockpit/cards/preview", draft, SECRET)[1]["text"]
    status, body = _post(port, "/api/cockpit/cards/answer", draft, SECRET)
    assert status == 200, body
    note = next(tmp_path.rglob("REQ-0109-*.md")).read_text(encoding="utf-8")
    for text in (preview, cards_mod.delivery_text(body["card"]), note):
        assert "Phase 1: bar, Phase 1: store" in text, text


@pytest.mark.parametrize("first,second", [
    (["--option", "A", "--option", "B"], ["--option", "A", "--option", "C"]),
    (["--option", "A", "--option", "B"], ["--several", "--option", "A", "--option", "B"]),
    (["--several", "--option", "A", "--option", "B"], ["--option", "A", "--option", "B"]),
])
def test_asking_again_with_other_choices_replaces_the_card(sidecar, monkeypatch, capsys, first, second) -> None:
    port = sidecar
    monkeypatch.setenv("CLAUDE_CODE_SESSION_ID", "s-1")
    ask = ["--note", "REQ-0109", "Which?"]
    assert _ask(port, *ask, *first) == 0 and _ask(port, *ask, *first) == 0
    [before] = _get(port, "/api/cockpit/cards")["cards"]
    assert _ask(port, *ask, *second) == 0
    [after] = _get(port, "/api/cockpit/cards")["cards"]
    assert after["card_id"] != before["card_id"]
    assert after.get("several", False) == ("--several" in second)
    old = _card(port, before["card_id"])
    assert old["status"] == "withdrawn" and old["withdrawal"]["reason"] == "asked again"
    assert "was stored without" not in capsys.readouterr().err


def test_the_help_explains_both_flags_with_an_example_of_each(capsys) -> None:
    with pytest.raises(SystemExit) as done:
        cli.main(["ask", "--help"])
    assert done.value.code == 0
    out = capsys.readouterr().out
    assert "tick any number of the options" in " ".join(out.split())
    assert "What you wanted to ask and the card cannot hold" in " ".join(out.split())
    examples = out.split("examples:")[1]
    assert "--several --option" in examples and '--wanted "a date"' in examples
