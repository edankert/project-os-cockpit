"""`GET /api/cockpit/project-row`: where the project stands, for the project
row in the agent strip above the cockpit's terminal (FEAT-0162 / TASK-0682).

The row replaces the project line above the Claude prompt in cockpit
terminals, so each fact here is worded as that line worded it. Each test
fails when one promise breaks:

- a running test run reads as `test-status.py --segment` reads it, a run
  whose runner is gone reads as stopped, and a finished run stays for ten
  minutes and then goes;
- CI is named while it runs and after it failed, red before running, and not
  at all when it is green or unknown;
- the validator's counts are left out until a report exists, and a
  REVIEW-STALE finding is counted once;
- the needs-you total is the badges' own and is never worded as 0;
- the checks count is the open issues that wait on your check, with their
  IDs, and says nothing at zero (TASK-0810);
- the routing hint's word is project-os's plugin's for the same category,
  and the hint script runs again only when SNAPSHOT.yaml changes;
- the route refuses another machine and answers a failure with a 500.
"""

from __future__ import annotations

import json
import re
from datetime import timedelta
from http import HTTPStatus
from pathlib import Path

from project_os_cockpit import project_row
from project_os_cockpit.index import Index

from test_test_runs import HOST, NOW, _ci, _get, _repo, _run, _serve, _write, _write_run

REPO = Path(__file__).resolve().parents[1]


def _tests(root: Path, *, alive=lambda pid: True, now=NOW):
    return project_row.tests_fact(root, now=now, host=HOST, alive=alive)


def _write_ci(root: Path, data: dict) -> None:
    _write(root / ".project-os" / "ci" / "latest.json", data)


# ---- tests ------------------------------------------------------------------


def test_a_running_run_reads_as_the_segment_does(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    _write_run(root, _run())
    fact = _tests(root)
    # Three of five finished; one failing, one timed out; command 4 has run
    # 8 minutes and done 12 of its 60.
    assert fact == {"state": "running", "live": True, "text": "tests 3/5 ✗1 ⏱1 ▶ TST-0004 12/60 8m"}


def test_a_run_whose_runner_is_gone_reads_as_stopped(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    _write_run(root, _run())
    fact = _tests(root, alive=lambda pid: False)
    # The running command is interrupted, so it counts under ✗.
    assert fact == {"state": "stopped", "live": False, "text": "tests stopped 3/5 ✗2 ⏱1"}


def test_a_finished_run_stays_ten_minutes_and_then_goes(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    run = _run(state="failing", finished="2026-10-22T11:25:03Z")
    run["commands"] = run["commands"][:3]
    _write_run(root, run)
    assert _tests(root)["text"] == "tests ✗1 ⏱1 TST-0022 +1"
    assert _tests(root, now=NOW + timedelta(minutes=10))["text"] == "tests ✗1 ⏱1 TST-0022 +1"
    assert _tests(root, now=NOW + timedelta(minutes=10, seconds=1)) is None

    passed = _run(state="passing", finished="2026-10-22T11:25:03Z")
    passed["commands"] = [dict(c, state="passing") for c in passed["commands"][:3]]
    _write_run(root, passed)
    assert _tests(root) == {"state": "passing", "live": False, "text": "tests passed 3/3"}


def test_no_run_file_is_no_fact(tmp_path: Path) -> None:
    assert _tests(_repo(tmp_path)) is None


# ---- CI ---------------------------------------------------------------------


def test_a_red_workflow_is_named_before_a_running_one(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    _write_ci(root, _ci())
    fact = project_row.ci_fact(root, now=NOW)
    # validate-docs is running again, but its last finished run failed, so it
    # stays red, marked as running (ci-status.py's segment_text).
    assert fact["state"] == "failed"
    assert fact["text"] == "CI ✗ android-tests, validate-docs ▶, lint 8bf1562"
    assert fact["url"].startswith("https://github.com/")


def test_a_running_workflow_says_how_long_it_has_run(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    data = _ci()
    green = data["workflows"][2]["last_finished"]
    running = dict(data["workflows"][1]["latest"])
    data["workflows"] = [{"name": "validate-docs", "latest": running, "last_finished": green}]
    _write_ci(root, data)
    fact = project_row.ci_fact(root, now=NOW)
    # Created 10:40:00, now 11:25:03.
    assert fact == {"state": "running", "text": "CI ▶ validate-docs aaaa111 45m",
                    "url": running["url"]}


def test_green_or_unknown_ci_is_no_fact(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    assert project_row.ci_fact(root, now=NOW) is None
    data = _ci()
    data["workflows"] = [data["workflows"][2]]
    _write_ci(root, data)
    assert project_row.ci_fact(root, now=NOW) is None
    _write(root / ".project-os" / "ci" / "latest.json", "not json")
    assert project_row.ci_fact(root, now=NOW) is None


# ---- the project card's health line (FEAT-0169 / TASK-0714) ----------------


def _health(root: Path, *, alive=lambda pid: True, now=NOW):
    return project_row.health_fact(root, now=now, host=HOST, alive=alive)


def test_the_health_line_names_red_ci_with_its_age_and_says_green(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    _write_ci(root, _ci())
    ci = _health(root)["ci"]
    # Red workflows by name; the newest failure finished at 11:02, 23 minutes
    # before NOW.
    assert ci["state"] == "failed" and ci["bad"] and ci["glyph"] == "✕"
    assert ci["text"] == "CI android-tests, validate-docs, lint · 23 min"
    assert ci["url"].startswith("https://github.com/")
    data = _ci()
    data["workflows"] = [data["workflows"][2]]
    _write_ci(root, data)
    # Green is said, unlike the strip's ci_fact, which leaves it out.
    assert _health(root)["ci"] == {"state": "passed", "glyph": "✓", "text": "CI", "bad": False, "url": ""}
    assert project_row.ci_fact(root, now=NOW) is None


def test_a_running_workflow_with_nothing_red_reads_as_running(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    data = _ci()
    green = data["workflows"][2]["last_finished"]
    data["workflows"] = [{"name": "validate-docs", "latest": data["workflows"][1]["latest"], "last_finished": green}]
    _write_ci(root, data)
    assert _health(root)["ci"] == {"state": "running", "glyph": "▶", "text": "CI validate-docs", "bad": False, "url": ""}


def test_unknown_ci_and_no_test_run_are_none_never_green(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    assert _health(root) == {"ci": None, "tests": None}
    _write(root / ".project-os" / "ci" / "latest.json", "not json")
    assert _health(root)["ci"] is None
    data = _ci()
    data["workflows"] = [{"name": "never-ran", "latest": {}, "last_finished": {}}]
    _write_ci(root, data)
    assert _health(root)["ci"] is None, "a workflow that never finished read as green"


def test_the_latest_test_run_stays_on_the_card_however_old(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    _write_run(root, _run())
    # Three of five finished: 60%, two of them bad.
    assert _health(root)["tests"] == {"state": "running", "glyph": "●", "text": "tests running 60% · 2 failing", "bad": True}
    assert _health(root, alive=lambda pid: False)["tests"]["text"] == "tests stopped 3/5"
    failed = _run(state="failing", finished="2026-10-22T11:25:03Z")
    _write_run(root, failed)
    later = NOW + timedelta(days=3)
    assert _tests(root, now=later) is None, "the strip's ten minutes changed"
    assert _health(root, now=later)["tests"]["text"].endswith("failing")
    passed = _run(state="passing", finished="2026-10-22T11:25:03Z")
    passed["commands"] = [dict(c, state="passing") for c in passed["commands"]]
    _write_run(root, passed)
    assert _health(root, now=later)["tests"] == {"state": "passing", "glyph": "✓", "text": "tests 5/5", "bad": False}


# ---- the validator ----------------------------------------------------------


def test_the_validator_counts_wait_for_a_report_and_count_review_stale_once() -> None:
    assert project_row.validator_fact(None) is None
    assert project_row.validator_fact({"state": "unavailable", "errors": [], "warnings": []}) is None
    report = {
        "state": "failing",
        "errors": [{"code": "VERIFY"}, {"code": "REVIEW"}, {"code": "REVIEW-STALE"}],
        "warnings": [{"code": "REVIEW-STALE"}, {"code": "RELEASE-TEST"}],
    }
    assert project_row.validator_fact(report) == {
        "errors": 2, "review_stale": 2, "text": "2 validator errors · 2 review-stale"}
    assert project_row.validator_fact({"state": "ok", "errors": [], "warnings": []}) == {
        "errors": 0, "review_stale": 0, "text": ""}


# ---- needs you and focus ----------------------------------------------------


def _note(path: Path, note_type: str, note_id: str, status: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f'---\ntype: "[[{note_type}]]"\nid: {note_id}\ntitle: "{note_id}"\nstatus: {status}\n---\n\n# {note_id}\n',
        encoding="utf-8",
    )


def _project(tmp_path: Path, owed: int, focus: str = "") -> Path:
    root = _repo(tmp_path)
    for n in range(1, owed + 1):
        _note(root / "docs" / "issues" / f"ISS-000{n}-x.md", "issue", f"ISS-000{n}", "triage")
    _note(root / "docs" / "features" / "f" / "plan" / "tasks" / "TASK-0009-t.md", "task", "TASK-0009", "doing")
    (root / "SNAPSHOT.yaml").write_text(f"version: 1\nfocus:\n{focus}  note: \"\"\n", encoding="utf-8")
    return root


def test_needs_you_is_the_badges_total_and_never_worded_as_zero(tmp_path: Path, monkeypatch) -> None:
    index = Index.build(_project(tmp_path, 2) / "docs")
    real = project_row._obligations.badges_payload(index)["total"]
    assert project_row.needs_you_fact(index)["total"] == real
    for total, text in ((0, ""), (1, "1 needs you"), (2, "2 need you")):
        monkeypatch.setattr(project_row._obligations, "badges_payload", lambda _i, t=total: {"total": t})
        assert project_row.needs_you_fact(index) == {"total": total, "text": text}


def test_the_focus_is_the_most_specific_item_with_its_phase(tmp_path: Path) -> None:
    root = _project(tmp_path, 0, focus='  task: "TASK-0009"\n  feature: "FEAT-0003"\n  phase: "PHASE-001"\n')
    fact = project_row.focus_fact(Index.build(root / "docs"))
    assert fact == {"id": "TASK-0009", "status": "doing", "phase": "PHASE-001",
                    "rel": "features/f/plan/tasks/TASK-0009-t.md",
                    "text": "TASK-0009 doing · PHASE-001"}
    root = _project(tmp_path / "none", 0, focus='  task: ""\n')
    assert project_row.focus_fact(Index.build(root / "docs")) is None



def _issue(root: Path, nid: str, status: str, check: str | None) -> None:
    line = "" if check is None else f'check: "{check}"\n'
    path = root / "docs" / "issues" / f"{nid}-i.md"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f'---\ntype: issue\nid: {nid}\ntitle: "{nid}"\nstatus: {status}\n{line}---\n\n# I\n',
                    encoding="utf-8")


def test_the_checks_count_is_the_open_issues_that_wait_on_your_check(tmp_path: Path) -> None:
    root = _project(tmp_path, 0)
    assert project_row.checks_fact(Index.build(root / "docs")) == {"total": 0, "ids": [], "text": ""}
    _issue(root, "ISS-0402", "open", "Relaunch: the trainer is still set up.")
    assert project_row.checks_fact(Index.build(root / "docs")) == {
        "total": 1, "ids": ["ISS-0402"], "text": "1 check for you"}
    _issue(root, "ISS-0401", "triage", "Tap Save: the ride is in History.")
    _issue(root, "ISS-0403", "fixed", "Already done.")
    _issue(root, "ISS-0404", "open", None)
    _issue(root, "ISS-0405", "open", "")
    assert project_row.checks_fact(Index.build(root / "docs")) == {
        "total": 2, "ids": ["ISS-0401", "ISS-0402"], "text": "2 checks for you"}

# ---- the routing hint -------------------------------------------------------


def test_the_route_words_are_project_os_plugins_words() -> None:
    plugin = (REPO / "tools" / "adapters" / "claude-code" / "plugin" / "hooks" / "register.ts").read_text()
    block = re.search(r"const ROUTES: Record<string, string> = \{(.*?)\n\}", plugin, re.S).group(1)
    theirs = dict(re.findall(r"'([^']+)': '([^']+)'", block))
    assert theirs == project_row.ROUTES


def test_the_route_is_read_from_the_hint_script_and_only_again_on_a_snapshot_change(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    (root / "SNAPSHOT.yaml").write_text("version: 1\n", encoding="utf-8")
    script = root / project_row.HINT_SCRIPT
    script.parent.mkdir(parents=True)
    runs = root / "runs.txt"
    script.write_text(
        "#!/bin/bash\n"
        f"echo x >> '{runs}'\n"
        "echo \"project-os: focus item TASK-0009 is 'doing', phase PHASE-001 (execution): hand a run of more than about ten tool calls to a subagent with the note's path.\"\n",
        encoding="utf-8",
    )
    reader = project_row.RouteReader(root)
    assert reader.route() == "hand over long runs"
    assert reader.route() == "hand over long runs"
    assert runs.read_text().count("x") == 1
    (root / "SNAPSHOT.yaml").write_text("version: 1\nfocus: {}\n", encoding="utf-8")
    reader.route()
    assert runs.read_text().count("x") == 2


def test_a_repo_without_the_hint_script_has_no_route(tmp_path: Path) -> None:
    root = _repo(tmp_path)
    (root / "SNAPSHOT.yaml").write_text("version: 1\n", encoding="utf-8")
    assert project_row.RouteReader(root).route() is None
    assert project_row.parse_route("project-os: no focus item resolved: nothing in flight.") is None


def test_this_repos_hint_script_gives_a_route_the_row_knows() -> None:
    assert project_row.RouteReader(REPO).route() in project_row.ROUTES.values()


# ---- the route --------------------------------------------------------------


def test_the_route_answers_every_fact(tmp_path: Path) -> None:
    root = _project(tmp_path, 2, focus='  task: "TASK-0009"\n')
    httpd, base = _serve(root)
    try:
        status, _ctype, body = _get(f"{base}/api/cockpit/project-row")
        assert status == HTTPStatus.OK
        row = json.loads(body)
        _s, _c, badges = _get(f"{base}/api/cockpit/obligations")
        assert row["needs_you"]["total"] == json.loads(badges)["total"]
        assert row["focus"]["id"] == "TASK-0009"
        assert set(row) == {"schema_version", "focus", "validator", "needs_you", "checks", "tests", "ci", "health", "route"}
        assert row["checks"] == {"total": 0, "ids": [], "text": ""}
        assert row["health"] == {"ci": None, "tests": None}
        # No validator report yet, no run file, no CI file: left out, not 0.
        assert row["validator"] is None and row["tests"] is None and row["ci"] is None
    finally:
        httpd.shutdown()


def test_another_machine_is_refused(tmp_path: Path) -> None:
    root = _project(tmp_path, 1)
    httpd, base = _serve(root, client="10.0.0.7")
    try:
        status, _ctype, body = _get(f"{base}/api/cockpit/project-row")
        assert status == HTTPStatus.FORBIDDEN
        assert b"needs_you" not in body
    finally:
        httpd.shutdown()


def test_a_failure_is_a_500_and_never_a_zero(tmp_path: Path, monkeypatch) -> None:
    root = _project(tmp_path, 1)

    def broken(index):
        raise RuntimeError("the registry is unreadable")

    monkeypatch.setattr(project_row._obligations, "badges_payload", broken)
    httpd, base = _serve(root)
    try:
        status, _ctype, body = _get(f"{base}/api/cockpit/project-row")
        assert status == HTTPStatus.INTERNAL_SERVER_ERROR
        data = json.loads(body)
        assert data["ok"] is False and "needs_you" not in data
    finally:
        httpd.shutdown()
