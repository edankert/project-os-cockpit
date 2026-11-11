"""The worker that comes next, from the focus item's lifecycle (FEAT-0167 / TASK-0706).

Each test fails when one promise breaks:

- a feature in focus at `review` gets the independent reviewer, "Reviews <FEAT>";
- so does a feature whose tasks are all finished and which has no verdict;
- the reviewer waits for every manual test covering the feature that has not
  been run, and for no automated or retired one; an acceptance test has been
  run when no platform's ledger still owes it, any other when it is passing;
- a feature with a verdict, unfinished tasks or no tasks, a task in focus, and
  no focus at all each give none;
- a reviewer already running gives none;
- an issue in focus that waits on your check gets main, "Closes <ISS> once you
  have done its check", with the check text; one with no check, or a finished
  one, gives none (TASK-0809);
- `/api/cockpit/state` serves it as `next_worker`, or null.
"""

from __future__ import annotations

import json
import threading
import urllib.request
from pathlib import Path

from project_os_cockpit import ledger
from project_os_cockpit.index import Index
from project_os_cockpit.next_worker import next_worker
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

FEATURE = "features/f/FEAT-0001-Cards.md"


def _docs(tmp_path: Path, *, feature: dict | None = None, tasks: tuple[str, ...] = ("done", "done"),
          tests: dict[str, dict] | None = None, focus_task: str = "") -> Path:
    docs = tmp_path / "docs"
    fm = {"type": "feature", "id": "FEAT-0001", "title": "The cards", "status": "doing",
          "review_verdict": "", **(feature or {})}
    notes = {FEATURE: fm}
    for n, status in enumerate(tasks, 1):
        notes[f"features/f/plan/tasks/TASK-000{n}-T.md"] = {
            "type": "task", "id": f"TASK-000{n}", "title": f"Task {n}", "status": status,
            "parent": "[[FEAT-0001-Cards]]"}
    for nid, extra in (tests or {}).items():
        notes[f"tests/acceptance/{nid}-Walk.md"] = {
            "type": "test", "id": nid, "title": f"{nid} walk", "status": "draft", "command": "",
            "covers": ["[[FEAT-0001-Cards]]"], **extra}
    for rel, front in notes.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        lines = []
        for key, value in front.items():
            if isinstance(value, list):
                lines.append(f"{key}:")
                lines += [f'  - "{v}"' for v in value]
            else:
                lines.append(f'{key}: "{value}"')
        path.write_text("---\n" + "\n".join(lines) + "\n---\n\n# Note\n", encoding="utf-8")
    (tmp_path / "SNAPSHOT.yaml").write_text(
        f'focus:\n  phase: ""\n  feature: "FEAT-0001"\n  task: "{focus_task}"\n  note: "test"\n',
        encoding="utf-8",
    )
    return docs


def _next(docs: Path, session: dict | None = None) -> dict | None:
    return next_worker(Index.build(docs), session)


def test_a_feature_at_review_gets_the_independent_reviewer(tmp_path: Path) -> None:
    got = _next(_docs(tmp_path, feature={"status": "review"}, tasks=("doing",)))
    assert got == {
        "type": "independent-reviewer",
        "colour": "reviewer",
        "on": {"id": "FEAT-0001", "type": "feature", "title": "The cards", "rel": FEATURE},
        "does": "Reviews FEAT-0001",
        "waits_for": None,
        "waits_on": [],
        "text": "Reviews FEAT-0001",
    }


def test_a_feature_with_every_task_finished_and_no_verdict_gets_it_too(tmp_path: Path) -> None:
    # A cancelled task is finished too.
    got = _next(_docs(tmp_path, tasks=("done", "cancelled")))
    assert got is not None and got["does"] == "Reviews FEAT-0001"


def test_it_waits_for_the_manual_tests_not_yet_passing(tmp_path: Path) -> None:
    docs = _docs(tmp_path, tests={
        "TST-0001": {},
        "TST-0002": {"status": "passing"},
        "TST-0003": {"status": "failing"},
        "TST-0004": {"command": "pytest -q"},     # a machine runs it
        "TST-0005": {"status": "retired"},        # no longer owed
    })
    got = _next(docs)
    assert got["waits_on"] == ["TST-0001", "TST-0003"]
    assert got["waits_for"] == "you have run TST-0001 and TST-0003"
    assert got["text"] == "Reviews FEAT-0001 once you have run TST-0001 and TST-0003"


def test_an_acceptance_test_has_been_run_when_no_ledger_owes_it(tmp_path: Path) -> None:
    # It rests at `active`; its verdict is in the release ledger (ADR-0037).
    docs = _docs(tmp_path, tests={
        "TST-0001": {"status": "active", "level": "acceptance"},
        "TST-0002": {"status": "active", "level": "acceptance"},
        "TST-0003": {"status": "active", "level": "acceptance"},
    })
    # No ledger at all: nothing has recorded a run.
    assert _next(docs)["waits_on"] == ["TST-0001", "TST-0002", "TST-0003"]
    ledger.append(docs, "macos", check="TST-0001", mark="pass", by="user:edwin", reason="walked it")
    ledger.append(docs, "macos", check="TST-0002", mark="fail", by="user:edwin", reason="broke")
    assert _next(docs)["waits_on"] == ["TST-0002", "TST-0003"]
    # A second platform with a ledger still owes TST-0001.
    ledger.append(docs, "ios", check="TST-0003", mark="pass", by="user:edwin", reason="walked it")
    assert _next(docs)["waits_on"] == ["TST-0001", "TST-0002", "TST-0003"]
    ledger.append(docs, "ios", check="TST-0001", mark="pass", by="user:edwin", reason="walked it")
    assert _next(docs)["waits_on"] == ["TST-0002", "TST-0003"]
    # `passing` on an acceptance note is not where its run is recorded.
    docs = _docs(tmp_path / "b", tests={"TST-0009": {"status": "passing", "level": "acceptance"}})
    assert _next(docs)["waits_on"] == ["TST-0009"]


def test_one_test_and_three_tests_are_worded_as_a_person_writes_them(tmp_path: Path) -> None:
    one = _next(_docs(tmp_path / "one", tests={"TST-0001": {}}))
    assert one["text"] == "Reviews FEAT-0001 once you have run TST-0001"
    three = _next(_docs(tmp_path / "three", tests={"TST-0001": {}, "TST-0002": {}, "TST-0003": {}}))
    assert three["waits_for"] == "you have run TST-0001, TST-0002 and TST-0003"


def test_a_feature_with_a_verdict_already_gives_none(tmp_path: Path) -> None:
    assert _next(_docs(tmp_path, feature={"review_verdict": "approved"})) is None


def test_a_feature_with_work_left_or_no_tasks_gives_none(tmp_path: Path) -> None:
    assert _next(_docs(tmp_path / "left", tasks=("done", "doing"))) is None
    assert _next(_docs(tmp_path / "none", tasks=())) is None


def test_a_cancelled_feature_gives_none(tmp_path: Path) -> None:
    assert _next(_docs(tmp_path, feature={"status": "cancelled"})) is None


def test_a_task_in_focus_gives_none(tmp_path: Path) -> None:
    # Even a task at `review`: the rule is about features.
    assert _next(_docs(tmp_path, feature={"status": "review"}, tasks=("review",), focus_task="TASK-0001")) is None


def test_no_focus_gives_none(tmp_path: Path) -> None:
    docs = _docs(tmp_path, feature={"status": "review"})
    (tmp_path / "SNAPSHOT.yaml").write_text('focus:\n  phase: ""\n  feature: ""\n  task: ""\n', encoding="utf-8")
    assert _next(docs) is None


def test_a_reviewer_already_running_gives_none(tmp_path: Path) -> None:
    docs = _docs(tmp_path, feature={"status": "review"})
    running = {"agents": [{"id": "a1", "type": "independent-reviewer"}], "agents_done": []}
    assert _next(docs, running) is None
    # One that has finished does not count: its verdict is what settles it.
    done = {"agents": [], "agents_done": [{"id": "a1", "type": "independent-reviewer"}]}
    assert _next(docs, done) is not None
    assert _next(docs, {"agents": [{"id": "a2", "type": "planner"}]}) is not None


def test_the_state_route_serves_next_worker(tmp_path: Path) -> None:
    for name, feature, want in (("review", {"status": "review"}, "Reviews FEAT-0001"),
                                ("quiet", {"review_verdict": "approved"}, None)):
        docs = _docs(tmp_path / name, feature=feature)
        server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
        httpd = _NoDNSThreadingHTTPServer(
            ("127.0.0.1", 0),
            _make_handler(server.docs_root, server.index, server.bus,
                          cockpit_state=server.cockpit_state, agent_tracker=server.agent_tracker),
        )
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        try:
            url = f"http://127.0.0.1:{httpd.server_address[1]}/api/cockpit/state"
            with urllib.request.urlopen(url, timeout=3) as resp:
                snap = json.loads(resp.read())
            assert "next_worker" in snap
            assert (snap["next_worker"] or {}).get("text") == want
        finally:
            httpd.shutdown()
            httpd.server_close()


def _issue_focus(tmp_path: Path, status: str, check: str | None) -> Path:
    docs = _docs(tmp_path)
    line = "" if check is None else f'check: "{check}"\n'
    (docs / "issues").mkdir(parents=True, exist_ok=True)
    (docs / "issues" / "ISS-0364-Forgotten.md").write_text(
        f'---\ntype: issue\nid: ISS-0364\ntitle: "Forgotten trainer"\nstatus: {status}\n{line}---\n\n# Note\n',
        encoding="utf-8")
    (tmp_path / "SNAPSHOT.yaml").write_text(
        'focus:\n  phase: ""\n  feature: ""\n  task: ""\n  issue: "ISS-0364"\n  note: "test"\n',
        encoding="utf-8")
    return docs


def test_an_issue_in_focus_that_waits_on_your_check_gets_main_to_close_it(tmp_path: Path) -> None:
    got = _next(_issue_focus(tmp_path, "open", "On an iPad, relaunch: the trainer is still set up."))
    assert got == {
        "type": "main",
        "colour": "main",
        "on": {"id": "ISS-0364", "type": "issue", "title": "Forgotten trainer",
               "rel": "issues/ISS-0364-Forgotten.md"},
        "does": "Closes ISS-0364",
        "waits_for": "you have done its check",
        "waits_on": [],
        "check": "On an iPad, relaunch: the trainer is still set up.",
        "text": "Closes ISS-0364 once you have done its check",
    }


def test_an_issue_in_focus_with_no_check_or_finished_gives_none(tmp_path: Path) -> None:
    assert _next(_issue_focus(tmp_path / "a", "open", None)) is None
    assert _next(_issue_focus(tmp_path / "b", "open", "")) is None
    assert _next(_issue_focus(tmp_path / "c", "fixed", "Relaunch.")) is None
