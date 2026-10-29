"""The record says whether Edwin or an agent made a write ([[TASK-0754]]).

Only the desktop shell holds the sidecar's secret, and it adds it to every
write the cockpit window sends. So a write carrying it is Edwin's, recorded
under his OS username, and the body cannot change that: not with another
person's name, and not with `agent:principal` ([[TASK-0785]], review
finding 1). Any other write is an agent's: a claim to be a person is recorded
as `agent`, and an agent's own label is kept.

Nothing is refused for lacking the secret (Edwin, 2026-10-29: "Record who,
refuse nothing").

Three routes are tried, each with the name read back from the file it
wrote: `POST /api/notes/transition` (the Decision record line),
`POST /api/notes/tick` (the tick line's `(who, date)`) and
`POST /api/notes/review` (`reviewed_by:`). Each route reads the name
through `_who`; a route that read it from the body would fail its tests here.
"""

from __future__ import annotations

import getpass
from pathlib import Path

import pytest

from test_agent_hooks import SECRET, _make_workspace, _post, _spin_up

ISSUE = """---
type: "[[issue]]"
id: ISS-0001
aliases: ["ISS-0001"]
title: "First issue"
status: triage
severity: high
created: 2026-10-29
updated: 2026-10-29
---

# First issue

- [ ] the box is ticked
"""


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "issues").mkdir()
    note = docs / "issues" / "ISS-0001-First-Issue.md"
    note.write_text(ISSUE, encoding="utf-8")
    _server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, note
    finally:
        httpd.shutdown()


def _accept(port: int, secret: str | None, **claim: str) -> tuple[int, dict]:
    return _post(port, "/api/notes/transition",
                 {"id": "ISS-0001", "to": "open", "note": "looks real", **claim}, secret)


def _recorded(note: Path) -> str:
    """The name in the Decision record line's brackets."""
    line = next(ln for ln in note.read_text(encoding="utf-8").splitlines()
                if ln.startswith("> [!note] Accept"))
    return line.rsplit("(", 1)[1].rstrip(")")


def test_a_write_from_the_cockpit_window_is_edwins(sidecar) -> None:
    port, note = sidecar
    status, body = _accept(port, SECRET)
    assert status == 200, body
    assert _recorded(note) == "user:" + getpass.getuser()


def test_a_write_without_the_secret_claiming_edwin_is_recorded_as_an_agents(sidecar) -> None:
    port, note = sidecar
    status, body = _accept(port, None, actor="user:edwin")
    assert status == 200, ("nothing is refused for lacking the secret", body)
    assert _recorded(note) == "agent"


def test_a_write_without_the_secret_or_a_name_is_an_agents(sidecar) -> None:
    port, note = sidecar
    assert _accept(port, None)[0] == 200
    assert _recorded(note) == "agent"


def test_an_agent_keeps_its_own_label(sidecar) -> None:
    port, note = sidecar
    assert _accept(port, None, actor="model:claude-opus-5")[0] == 200
    assert _recorded(note) == "model:claude-opus-5"


def test_a_wrong_secret_is_no_secret(sidecar) -> None:
    port, note = sidecar
    assert _accept(port, "x" * 64, actor="user:edwin")[0] == 200
    assert _recorded(note) == "agent"


@pytest.mark.parametrize("claim", ["user:mallory", "agent:principal", "model:claude-opus-5"])
def test_a_signed_write_is_edwins_whatever_the_body_names(sidecar, claim) -> None:
    """No caller holding the secret sends a name of its own (TASK-0785), so
    a body's name is never taken: the secret is the only proof of who."""
    port, note = sidecar
    assert _accept(port, SECRET, actor=claim)[0] == 200
    assert _recorded(note) == "user:" + getpass.getuser()


# ---- the tick route -------------------------------------------------------

def _tick(port: int, secret: str | None, **claim: str) -> tuple[int, dict]:
    return _post(port, "/api/notes/tick",
                 {"id": "ISS-0001", "criterion": "the box is ticked",
                  "evidence": "accepted in cockpit run", **claim}, secret)


def _ticked_by(note: Path) -> str:
    """The name in the tick line's closing `(who, date)`."""
    line = next(ln for ln in note.read_text(encoding="utf-8").splitlines()
                if ln.startswith("- [x] the box is ticked"))
    return line.rsplit("(", 1)[1].split(",", 1)[0]


def test_a_signed_tick_is_edwins_whatever_the_body_names(sidecar) -> None:
    port, note = sidecar
    status, body = _tick(port, SECRET, actor="user:mallory")
    assert status == 200, body
    assert _ticked_by(note) == "user:" + getpass.getuser()


def test_an_unsigned_tick_claiming_edwin_is_an_agents(sidecar) -> None:
    port, note = sidecar
    status, body = _tick(port, None, actor="user:edwin")
    assert status == 200, body
    assert _ticked_by(note) == "agent"


# ---- the review-verdict route --------------------------------------------

def _review(port: int, secret: str | None, **claim: str) -> tuple[int, dict]:
    return _post(port, "/api/notes/review",
                 {"id": "ISS-0001", "verdict": "plan-accepted", **claim}, secret)


def _reviewed_by(note: Path) -> str:
    line = next(ln for ln in note.read_text(encoding="utf-8").splitlines()
                if ln.startswith("reviewed_by:"))
    return line.split(":", 1)[1].strip().strip('"')


def test_a_signed_review_verdict_is_edwins_whatever_the_body_names(sidecar) -> None:
    port, note = sidecar
    status, body = _review(port, SECRET, reviewer="user:mallory")
    assert status == 200, body
    assert _reviewed_by(note) == "user:" + getpass.getuser()


def test_an_unsigned_review_verdict_claiming_edwin_is_an_agents(sidecar) -> None:
    port, note = sidecar
    status, body = _review(port, None, reviewer="user:edwin")
    assert status == 200, body
    assert _reviewed_by(note) == "agent"
