"""A decision and a check verdict refuse an agent that names no charter ([[ISS-0324]]).

`POST /api/notes/acceptance-run` has refused a witness named `agent:…` since
TASK-0334, unless the name carries its charter and delegation (REQ-0029).
`POST /api/notes/decide` and `POST /api/notes/mark-check` accepted any
non-empty name, so an agent could record a design decision or a check verdict
under `agent:claude` and be read as standing behind it. TASK-0825 gives them
the same rule, held once in `note_writes.refuse_undelegated_agent`.

**What still passes, and why.** Without the shell's secret, the sidecar
records a write that sends no name, or claims a `user:` name, as the bare name
`agent` (TASK-0754). Edwin decided on 2026-10-29 to "record who, refuse
nothing", so that name, and an agent's own label such as `model:…`, are still
accepted. Each test below that says so is the guard against widening the rule
by accident.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from project_os_cockpit import charter, note_writes
from project_os_cockpit.index import Index
from test_agent_hooks import _post, _spin_up

DELEGATE = charter.witness("c" * 64, "p" * 40)
REFUSED = ["agent:claude", "agent:principal", "Agent:Worker"]
ACCEPTED = ["user:edwin", "agent", "model:claude-opus-5", DELEGATE]

ADR = ('---\ntype: "[[adr]]"\nid: ADR-0001\naliases: ["ADR-0001"]\n'
       'title: "A gate"\nstatus: proposed\nupdated: 2026-11-20\n---\n\n# A gate\n')
CHECK = ('---\ntype: "[[test]]"\nid: TST-0001\naliases: ["TST-0001"]\ntitle: "C"\n'
         'level: acceptance\nstatus: active\narea: "A"\nmark: todo\n'
         'verdict_date: ""\nverdict_reason: ""\ninvalidated_by: {}\n'
         'automation: manual\ncovers: ["[[FEAT-0001]]"]\n---\n\n# C\n')
FEATURE = ('---\ntype: "[[feature]]"\nid: FEAT-0001\ntitle: "T"\n'
           'status: done\n---\n\n# T\n')


def _docs(tmp_path: Path, *, ledger: bool) -> Path:
    """An ADR to decide and a check to mark; with `ledger`, one Android
    ledger, so a verdict with no platform goes to it ([[ISS-0272]])."""
    docs = tmp_path / "docs"
    for sub in ("decisions", "features", "tests/acceptance"):
        (docs / sub).mkdir(parents=True)
    (docs / "decisions" / "ADR-0001-Gate.md").write_text(ADR, encoding="utf-8")
    (docs / "features" / "FEAT-0001-T.md").write_text(FEATURE, encoding="utf-8")
    (docs / "tests" / "acceptance" / "TST-0001-C.md").write_text(CHECK, encoding="utf-8")
    if ledger:
        (docs / "releases" / "ledgers").mkdir(parents=True)
        (docs / "releases" / "ledgers" / "WORKING-android.json").write_text(
            json.dumps({"platform": "android", "entries": []}), encoding="utf-8")
    return docs


def _files(docs: Path) -> dict[str, bytes]:
    return {str(p.relative_to(docs)): p.read_bytes()
            for p in sorted(docs.rglob("*")) if p.is_file()}


# ---- the write functions --------------------------------------------------

@pytest.mark.parametrize("name", REFUSED)
def test_a_decision_from_an_agent_naming_no_charter_is_refused(tmp_path: Path, name: str) -> None:
    docs = _docs(tmp_path, ledger=False)
    before = _files(docs)
    with pytest.raises(note_writes.WriteError) as exc:
        note_writes.stamp_decision(Index.build(docs), "ADR-0001", reviewer=name, accept=True)
    assert "names no charter" in exc.value.message
    assert "decision" in exc.value.message
    assert _files(docs) == before, "a refused decision must write nothing"


@pytest.mark.parametrize("name", ACCEPTED)
def test_a_decision_from_a_person_a_delegate_or_an_unnamed_agent_is_recorded(
        tmp_path: Path, name: str) -> None:
    docs = _docs(tmp_path, ledger=False)
    result = note_writes.stamp_decision(Index.build(docs), "ADR-0001", reviewer=name, accept=True)
    assert result["status"] == "accepted"
    assert name in (docs / "decisions" / "ADR-0001-Gate.md").read_text(encoding="utf-8")


@pytest.mark.parametrize("name", REFUSED)
def test_a_check_verdict_from_an_agent_naming_no_charter_is_refused(tmp_path: Path, name: str) -> None:
    docs = _docs(tmp_path, ledger=True)
    before = _files(docs)
    with pytest.raises(note_writes.WriteError) as exc:
        note_writes.record_verdict(
            docs, Index.build(docs), check_id="TST-0001", platform="android",
            verdict="pass", by=name)
    assert "names no charter" in exc.value.message
    assert "check verdict" in exc.value.message
    assert _files(docs) == before, "a refused verdict must append nothing to the ledger"


@pytest.mark.parametrize("name", ACCEPTED)
def test_a_check_verdict_from_a_person_a_delegate_or_an_unnamed_agent_is_recorded(
        tmp_path: Path, name: str) -> None:
    docs = _docs(tmp_path, ledger=True)
    result = note_writes.record_verdict(
        docs, Index.build(docs), check_id="TST-0001", platform="android",
        verdict="pass", by=name)
    assert result["mark"] == "pass"
    ledger = (docs / "releases" / "ledgers" / "WORKING-android.json").read_text(encoding="utf-8")
    assert json.dumps(name)[1:-1] in ledger


def test_a_needs_re_run_names_no_tester_and_is_not_checked(tmp_path: Path) -> None:
    """An invalidation records the change that caused it, not a tester, so a
    name in `by` plays no part in it."""
    docs = _docs(tmp_path, ledger=True)
    (docs / "changes").mkdir()
    (docs / "changes" / "CHG-20261120-X.md").write_text(
        '---\ntype: "[[change]]"\nid: CHG-20261120-X\ntitle: "X"\nstatus: merged\n---\n\n# X\n',
        encoding="utf-8")
    result = note_writes.record_verdict(
        docs, Index.build(docs), check_id="TST-0001", platform="android",
        verdict="needs-re-run", by="agent:claude", change="CHG-20261120-X")
    assert result["invalidated_by"]


def test_the_acceptance_run_keeps_its_refusal_word_for_word(tmp_path: Path) -> None:
    """The rule moved into the shared helper; the message Deck displays for an
    acceptance run must not change with it."""
    docs = tmp_path / "docs"
    (docs / "features").mkdir(parents=True)
    (docs / "features" / "FEAT-0001-T.md").write_text(
        FEATURE.replace("status: done", "status: doing\nacceptance: requested"), encoding="utf-8")
    with pytest.raises(note_writes.WriteError) as exc:
        note_writes.stamp_acceptance_run(
            Index.build(docs), "FEAT-0001", passed=1, failed=0, skipped=0, actor="agent:principal")
    assert exc.value.message == (
        "'agent:principal' is a delegate but names no charter — a delegated "
        "acceptance must carry its charter and delegation (REQ-0029)")


# ---- through a live sidecar, without the shell's secret --------------------

@pytest.fixture()
def sidecar(request, tmp_path: Path):
    docs = _docs(tmp_path, ledger=request.param)
    _server, httpd, port = _spin_up(docs)
    try:
        yield port, docs
    finally:
        httpd.shutdown()
        httpd.server_close()


@pytest.mark.parametrize("sidecar", [False], indirect=True)
def test_decide_refuses_an_agent_naming_no_charter_and_changes_nothing(sidecar) -> None:
    port, docs = sidecar
    before = _files(docs)
    status, body = _post(port, "/api/notes/decide",
                         {"id": "ADR-0001", "accept": True, "reviewer": "agent:claude"})
    assert status == 400 and body["ok"] is False, body
    assert "names no charter" in body["error"]
    assert _files(docs) == before


@pytest.mark.parametrize("sidecar", [False], indirect=True)
def test_decide_still_records_an_unsigned_write_that_sends_no_name(sidecar) -> None:
    port, docs = sidecar
    status, body = _post(port, "/api/notes/decide", {"id": "ADR-0001", "accept": True})
    assert status == 200, body
    assert 'reviewed_by: "agent"' in (docs / "decisions" / "ADR-0001-Gate.md").read_text(encoding="utf-8")


@pytest.mark.parametrize("sidecar", [True, False], indirect=True,
                         ids=["ledger-branch", "pre-ledger-branch"])
def test_mark_check_refuses_an_agent_naming_no_charter_and_changes_nothing(sidecar) -> None:
    port, docs = sidecar
    before = _files(docs)
    status, body = _post(port, "/api/notes/mark-check",
                         {"id": "TST-0001", "verdict": "pass", "by": "agent:claude"})
    assert status == 400 and body["ok"] is False, body
    assert "names no charter" in body["error"]
    assert _files(docs) == before


@pytest.mark.parametrize("sidecar", [True, False], indirect=True,
                         ids=["ledger-branch", "pre-ledger-branch"])
def test_mark_check_still_records_an_unsigned_write_that_sends_no_name(sidecar) -> None:
    port, docs = sidecar
    before = _files(docs)
    status, body = _post(port, "/api/notes/mark-check", {"id": "TST-0001", "verdict": "pass"})
    assert status == 200, body
    assert _files(docs) != before, "the verdict was accepted but nothing was written"
