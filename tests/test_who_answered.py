"""The record says whether Edwin or an agent made a write ([[TASK-0754]]).

Only the desktop shell holds the sidecar's secret, and it adds it to every
write the cockpit window sends. So a write carrying it is Edwin's, recorded
under his OS username, and the body cannot change that unless it names a
delegated principal. Any other write is an agent's: a claim to be a person is
recorded as `agent`, and an agent's own label is kept.

Nothing is refused for lacking the secret (Edwin, 2026-10-29: "Record who,
refuse nothing").

These go through `POST /api/notes/transition` with a note, because its
Decision record line names who acted and can be read back from the file.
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


def test_a_signed_write_may_name_a_delegated_principal(sidecar) -> None:
    """Edwin, 2026-10-14: a principal answers through something holding the
    secret, and is recorded as itself."""
    port, note = sidecar
    assert _accept(port, SECRET, actor="agent:principal")[0] == 200
    assert _recorded(note) == "agent:principal"
