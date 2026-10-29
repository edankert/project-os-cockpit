"""`cockpit ask`: an agent files a card from any terminal (FEAT-0173,
TASK-0763).

Each test runs the real command against a real sidecar and reads the card
back from the sidecar, because the card in the bar is what Edwin sees.
"""

from __future__ import annotations

import json
import threading
import time
from pathlib import Path

import pytest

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


def test_wait_stays_until_the_answer_and_prints_it_and_it_is_not_typed_in_too(
        sidecar, capsys, monkeypatch: pytest.MonkeyPatch) -> None:
    port = sidecar
    monkeypatch.setattr(cli, "ASK_POLL_SECONDS", 0.05)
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
    # The agent read the answer from the command; it is not typed in again.
    assert body["card"]["delivery"]["state"] == "not-sent"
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
    monkeypatch.setattr(server_mod, "CARD_WAITER_FRESH_SECONDS", 0.0)
    _post(port, "/api/agent-hook", {"hook_event_name": "SessionStart", "session_id": "s-1",
                                    "agent": "claude", "_cockpit_plugin": True})
    assert _ask(port, "--note", "REQ-0109", "--session", "s-1", "--wait", "Reword it?") == 130
    [card] = _cards(port)
    time.sleep(0.01)
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "decline"}, SECRET)
    assert status == 200 and body["card"]["delivery"]["state"] == "sent"
    [delivery] = _get(port, "/api/cockpit/deliveries?session=s-1")["deliveries"]
    assert card["card_id"] in delivery["prompt"]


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
