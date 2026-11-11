"""What waits on a person before a built feature can close (FEAT-0168 / TASK-0727).

`verification_owed_payload` lists, for each built feature in an active phase,
its acceptance tests not yet passing and whether its review is owed. Each test
fails when one promise breaks:

- only a feature in an active phase whose tasks are all done is listed;
- a walk is a test a person runs (no `command:`) covering the feature that
  has not been run: by the release ledger where the repo has one, else by
  `passing`, the next-worker card's rule (TASK-0811);
- the review is owed while the feature has no `review_verdict`;
- a feature with nothing owed is left out, and the total counts each thing;
- the route serves it, and the obligation badge does not count it (REQ-0037);
- an issue is listed while it has a non-empty `check:` and is not terminal,
  in any phase or none, and counts once in the total (TASK-0808).
"""

from __future__ import annotations

import json
from http import HTTPStatus
from pathlib import Path

from project_os_cockpit.index import Index
from project_os_cockpit.verification_owed import verification_owed_payload
from test_test_runs import _get, _serve


def _note(path: Path, front: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"---\n{front}---\n\n# {path.stem}\n", encoding="utf-8")


def _corpus(root: Path) -> Path:
    docs = root / "docs"
    _note(docs / "phases" / "PHASE-045-Active.md",
          'type: "[[phase]]"\nid: PHASE-045\ntitle: "The cockpit in layers"\nstatus: active\n')
    _note(docs / "phases" / "PHASE-046-Planned.md",
          'type: "[[phase]]"\nid: PHASE-046\ntitle: "Later"\nstatus: planned\n')

    def feature(fid: str, phase: str, tasks: list[str], verdict: str = "") -> None:
        _note(docs / "features" / fid / f"{fid}-F.md",
              f'type: "[[feature]]"\nid: {fid}\ntitle: "{fid} title"\nstatus: doing\n'
              f'phase: "[[{phase}]]"\nreview_verdict: "{verdict}"\n')
        for n, status in enumerate(tasks):
            tid = f"TASK-{fid[-2:]}{n:02d}"
            _note(docs / "features" / fid / "plan" / "tasks" / f"{tid}-T.md",
                  f'type: "[[task]]"\nid: {tid}\ntitle: "t"\nstatus: {status}\nparent: "[[{fid}]]"\n')

    def test(tid: str, covers: str, status: str, level: str = "acceptance", command: str = "") -> None:
        line = f'command: "{command}"\n' if command else ""
        _note(docs / "tests" / f"{tid}-T.md",
              f'type: "[[test]]"\nid: {tid}\ntitle: "{tid} walk"\nstatus: {status}\n'
              f'level: {level}\ncovers: ["[[{covers}]]"]\n{line}')

    feature("FEAT-0901", "PHASE-045", ["done", "done"])                 # built, walk + review owed
    feature("FEAT-0902", "PHASE-045", ["done"], verdict="approved")     # built, walk owed only
    feature("FEAT-0903", "PHASE-045", ["done", "doing"])                # not built yet
    feature("FEAT-0904", "PHASE-046", ["done"])                          # built, phase not active
    feature("FEAT-0905", "PHASE-045", ["done"], verdict="approved")     # built, nothing owed
    feature("FEAT-0906", "PHASE-045", [])                                # no tasks: not built
    test("TST-0901", "FEAT-0901", "active")
    test("TST-0902", "FEAT-0902", "active")
    test("TST-0903", "FEAT-0902", "active")                              # walked: in the ledger
    test("TST-0904", "FEAT-0901", "active", level="unit", command="pytest -q")   # a machine runs it
    test("TST-0905", "FEAT-0905", "active")                              # walked: in the ledger
    test("TST-0906", "FEAT-0903", "active")
    test("TST-0907", "FEAT-0904", "active")
    # An acceptance test rests at `active`; its run is in the release ledger.
    from project_os_cockpit import ledger
    for check in ("TST-0903", "TST-0905"):
        ledger.append(docs, "macos", check=check, mark="pass", by="user:edwin", reason="walked it")

    def issue(iid: str, status: str, check: str | None, phase: str = "") -> None:
        line = "" if check is None else f"check: {json.dumps(check)}\n"
        _note(docs / "issues" / f"{iid}-I.md",
              f'type: "[[issue]]"\nid: {iid}\ntitle: "{iid} title"\nstatus: {status}\n'
              f'phase: "{phase}"\n{line}')

    issue("ISS-0902", "open", "On an iPad, relaunch: the trainer is still set up.", phase="[[PHASE-046]]")
    issue("ISS-0901", "triage", "  Tap Add Rider: a second rider is made.  ")   # no phase at all
    issue("ISS-0903", "fixed", "Already checked.")                              # terminal
    issue("ISS-0904", "declined", "Will not be checked.")                       # terminal
    issue("ISS-0905", "open", "")                                               # empty check
    issue("ISS-0906", "open", None)                                             # no check field
    return docs


def test_only_built_features_in_active_phases_are_listed_with_what_they_owe(tmp_path: Path) -> None:
    out = verification_owed_payload(Index.build(_corpus(tmp_path)))
    got = [(f["id"], [w["id"] for w in f["tests"]], f["review"]) for f in out["features"]]
    assert got == [("FEAT-0901", ["TST-0901"], True), ("FEAT-0902", ["TST-0902"], False)]
    assert out["total"] == 5
    first = out["features"][0]
    assert (first["phase"], first["phase_title"]) == ("PHASE-045", "The cockpit in layers")
    assert first["rel"] == "features/FEAT-0901/FEAT-0901-F.md"
    assert first["tests"][0]["rel"] == "tests/TST-0901-T.md"


def test_nothing_owed_is_an_empty_list(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    _note(docs / "phases" / "PHASE-045-A.md", 'type: "[[phase]]"\nid: PHASE-045\ntitle: "A"\nstatus: active\n')
    assert verification_owed_payload(Index.build(docs)) == {"features": [], "issues": [], "total": 0}


def test_each_open_issue_with_a_check_is_listed_in_any_phase(tmp_path: Path) -> None:
    out = verification_owed_payload(Index.build(_corpus(tmp_path)))
    assert out["issues"] == [
        {"id": "ISS-0901", "title": "ISS-0901 title", "rel": "issues/ISS-0901-I.md",
         "status": "triage", "check": "Tap Add Rider: a second rider is made."},
        {"id": "ISS-0902", "title": "ISS-0902 title", "rel": "issues/ISS-0902-I.md",
         "status": "open", "check": "On an iPad, relaunch: the trainer is still set up."},
    ]


def test_issues_alone_are_listed_and_counted(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    _note(docs / "issues" / "ISS-0364-I.md",
          'type: "[[issue]]"\nid: ISS-0364\ntitle: "Forgotten trainer"\nstatus: open\n'
          'check: "Relaunch: the trainer is still set up."\n')
    out = verification_owed_payload(Index.build(docs))
    assert [i["id"] for i in out["issues"]] == ["ISS-0364"]
    assert (out["features"], out["total"]) == ([], 1)


def test_the_route_serves_it_and_the_badge_does_not_count_it(tmp_path: Path) -> None:
    _corpus(tmp_path)
    httpd, base = _serve(tmp_path)
    try:
        status, _ctype, body = _get(f"{base}/api/cockpit/verification-owed")
        assert status == HTTPStatus.OK
        served = json.loads(body)
        assert served["total"] == 5
        assert [i["id"] for i in served["issues"]] == ["ISS-0901", "ISS-0902"]
        _s, _c, badges = _get(f"{base}/api/cockpit/obligations")
        owed = json.loads(badges)
        assert not any(str(i.get("id", "")).startswith("TST-09") for i in owed.get("items", [])), owed
        # ISS-0901 is on the badge for its triage, which is not this list's
        # doing; an open issue's check adds nothing to it.
        assert "ISS-0902" not in {str(i.get("id", "")) for i in owed.get("items", [])}, owed
    finally:
        httpd.shutdown()


def test_a_ledgered_acceptance_test_is_owed_until_the_ledger_has_its_pass(tmp_path: Path) -> None:
    from project_os_cockpit import ledger
    docs = _corpus(tmp_path)
    ledger.append(docs, "macos", check="TST-0901", mark="pass", by="user:edwin", reason="walked it")
    ledger.append(docs, "macos", check="TST-0902", mark="fail", by="user:edwin", reason="broke")
    out = verification_owed_payload(Index.build(docs))
    got = [(f["id"], [w["id"] for w in f["tests"]], f["review"]) for f in out["features"]]
    # TST-0901 is run, so only FEAT-0901's review is left; a fail is still owed.
    assert got == [("FEAT-0901", [], True), ("FEAT-0902", ["TST-0902"], False)]
    assert out["features"][1]["tests"][0]["status"] == "active"
