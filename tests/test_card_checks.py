"""The `checks` card: a test note's steps checked in the bar, written to the
ledger the way the release test page writes it (FEAT-0175, DES-0018).

Each test sends real requests to a sidecar. The ledger file and the notes are
read back from disk, because they, not the card, are the record.
"""

from __future__ import annotations

import getpass
import json
import re
from pathlib import Path

import pytest

from project_os_cockpit import card_checks, cards as cards_mod, note_writes
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

ROOT = Path(__file__).resolve().parent.parent

TST = """---
type: "[[test]]"
id: {id}
aliases: ["{id}"]
title: "{title}"
status: active
created: 2026-10-29
updated: 2026-10-29
scope: feature
level: acceptance
---

# {title}

## Steps

1. Open the project.
   Expected: the project opens at once.
2. Press the green button. Expect: the light turns on.
3. Close the window.
"""

NO_STEPS = TST.replace("## Steps", "## Background").replace("1. Open", "Open").replace(
    "2. Press", "Press").replace("3. Close", "Close")
NOT_ACCEPTANCE = TST.replace("level: acceptance", "level: unit")


def _write_tst(docs: Path, note_id: str, text: str, title: str = "The light turns on") -> Path:
    (docs / "tests" / "acceptance").mkdir(parents=True, exist_ok=True)
    path = docs / "tests" / "acceptance" / f"{note_id}-The-Light.md"
    path.write_text(text.format(id=note_id, title=title), encoding="utf-8")
    return path


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    for note_id in ("TST-0900", "TST-0901"):
        _write_tst(docs, note_id, TST)
    _write_tst(docs, "TST-0902", NO_STEPS)
    _write_tst(docs, "TST-0903", NOT_ACCEPTANCE)
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, docs, server
    finally:
        httpd.shutdown()


def _file(port: int, note: str = "TST-0900", **card) -> tuple[int, dict]:
    body = {"note": note, "kind": "checks", "platform": "ios", "session_id": "s-1", **card}
    return _post(port, "/api/cockpit/cards", body)


def _send(port: int, card_id: str, results: list[dict], secret: str | None = SECRET,
          verb: str = "accept", **extra) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card_id, "verb": verb, "payload": {"results": results}, **extra}, secret)


def _all_pass() -> list[dict]:
    return [{"n": n, "result": "pass", "reason": ""} for n in (1, 2, 3)]


def _ledger(docs: Path, platform: str = "ios") -> list[dict]:
    path = docs / "releases" / "ledgers" / f"WORKING-{platform}.json"
    return json.loads(path.read_text(encoding="utf-8"))["entries"] if path.exists() else []


# ---- filing (TASK-0773) -----------------------------------------------------


def test_a_checks_card_keeps_the_notes_steps_and_the_platform(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port)
    assert status == 200, body
    card = body["card"]
    assert card["kind"] == "checks" and card["note_id"] == "TST-0900"
    assert card["payload"]["platform"] == "ios"
    assert [s["n"] for s in card["payload"]["steps"]] == [1, 2, 3]
    assert card["payload"]["steps"][0] == {
        "n": 1, "text": "Open the project.", "expected": "the project opens at once."}
    assert card["payload"]["steps"][1]["expected"] == "the light turns on."
    assert "expected" not in card["payload"]["steps"][2]
    assert card["title"] == "Check The light turns on", "an agent that gives no title gets the test's"


def test_the_steps_come_from_the_note_never_from_the_agent(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port, payload={"steps": [{"n": 1, "text": "Invented"}], "platform": "ios"})
    assert status == 200
    assert [s["text"] for s in body["card"]["payload"]["steps"]][0] == "Open the project."


def test_a_test_with_no_steps_is_refused(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port, note="TST-0902")
    assert status == 400 and "no steps" in body["error"]
    assert _get(port, "/api/cockpit/cards")["cards"] == []


def test_a_note_that_is_not_an_acceptance_test_is_refused(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port, note="TST-0903")
    assert status == 400 and "acceptance test" in body["error"]


def test_a_card_with_no_platform_to_record_on_is_refused_when_filed(sidecar) -> None:
    port, docs, _ = sidecar
    status, body = _post(port, "/api/cockpit/cards", {"note": "TST-0900", "kind": "checks"})
    assert status == 400 and "no platform" in body["error"]
    # One ledger on disk is unambiguous, as it is on the release test page.
    ledgers = docs / "releases" / "ledgers"
    ledgers.mkdir(parents=True)
    (ledgers / "WORKING-android.json").write_text(json.dumps({"platform": "android", "entries": []}))
    status, body = _post(port, "/api/cockpit/cards", {"note": "TST-0900", "kind": "checks"})
    assert status == 200 and body["card"]["payload"]["platform"] == "android"
    # Two ledgers and no open release is a real question, and the agent answers it.
    (ledgers / "WORKING-ios.json").write_text(json.dumps({"platform": "ios", "entries": []}))
    status, body = _post(port, "/api/cockpit/cards", {"note": "TST-0901", "kind": "checks"})
    assert status == 400 and "no platform" in body["error"]
    status, body = _post(port, "/api/cockpit/cards", {"note": "TST-0901", "kind": "checks", "platform": "ios"})
    assert status == 200


def test_a_platform_that_cannot_be_a_file_name_is_refused(sidecar) -> None:
    port, _docs, _ = sidecar
    status, body = _file(port, platform="../etc")
    assert status == 400 and "platform" in body["error"]


def test_nothing_is_written_before_send(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    assert _ledger(docs) == []
    assert _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "later"}, SECRET)[0] == 200
    assert _ledger(docs) == []
    assert not (docs / "issues").exists()
    assert "Decision record" not in (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text()


# ---- Send writes what the release test page writes (TASK-0775) -------------


def _entry_without_the_check(entry: dict) -> dict:
    return {k: v for k, v in entry.items() if k not in ("check", "date")}


# What the release test page writes for the same results. These literals are
# copied from the page's format, not made by `card_checks.roll_up`: the page's
# `rtNoteResults` (desktop/src/renderer/release-test.ts) joins each line of a
# result that is not a pass as `check N: <reason>` with `; `, and gives the
# note the most serious result. desktop/tests/bar-checks.test.mjs runs
# `rtNoteResults` itself against the bar's roll-up on the same results.
PAGE_FORMAT = [
    ([{"n": 1, "result": "pass", "reason": ""}, {"n": 2, "result": "pass", "reason": ""},
      {"n": 3, "result": "pass", "reason": ""}], "pass", ""),
    ([{"n": 1, "result": "pass", "reason": ""}, {"n": 2, "result": "partial", "reason": "slow"},
      {"n": 3, "result": "na", "reason": "no window on iOS"}],
     "partial", "check 2: slow; check 3: no window on iOS"),
    ([{"n": 1, "result": "blocked", "reason": "no device"}, {"n": 2, "result": "pass", "reason": ""},
      {"n": 3, "result": "pass", "reason": ""}], "blocked", "check 1: no device"),
    ([{"n": 1, "result": "pass", "reason": ""}, {"n": 2, "result": "fail", "reason": "stays dark"},
      {"n": 3, "result": "partial", "reason": "title wrong"}],
     "fail", "check 2: stays dark; check 3: title wrong"),
    ([{"n": 1, "result": "na", "reason": "not here"}, {"n": 2, "result": "na", "reason": "nor here"},
      {"n": 3, "result": "na", "reason": "nor there"}],
     "na", "check 1: not here; check 2: nor here; check 3: nor there"),
]


@pytest.mark.parametrize("results,mark,reason", PAGE_FORMAT)
def test_roll_up_is_pinned_to_the_text_the_release_test_page_writes(results, mark, reason) -> None:
    """Pins `roll_up` to a literal in the page's format. It fails if the bar's
    wording drifts from `rtNoteResults`'s `check N:`."""
    assert card_checks.roll_up(results) == (mark, reason)


@pytest.mark.parametrize("results,mark,reason", PAGE_FORMAT)
def test_send_writes_the_event_the_mark_check_route_writes_for_the_same_result(
        sidecar, results, mark, reason) -> None:
    """The release test page records a test note through `mark-check` with the
    result and reason in its own format (the literals above). Send must leave
    the same event for the same results: the same result and words, witness
    and method."""
    port, docs, _ = sidecar
    card = _file(port, note="TST-0900")[1]["card"]
    status, body = _send(port, card["card_id"], results)
    assert status == 200, body

    status, body = _post(port, "/api/notes/mark-check", {
        "id": "TST-0901", "verdict": mark, "reason": reason, "platform": "ios", "method": "manual"}, SECRET)
    assert status == 200, body

    by_check = {e["check"]: e for e in _ledger(docs)}
    assert set(by_check) == {"TST-0900", "TST-0901"}
    assert _entry_without_the_check(by_check["TST-0900"]) == _entry_without_the_check(by_check["TST-0901"])
    assert by_check["TST-0900"].get("reason", "") == reason
    assert by_check["TST-0900"]["by"] == f"user:{getpass.getuser()}"
    assert by_check["TST-0900"]["method"] == "manual"


def test_the_result_rank_is_the_release_test_pages() -> None:
    text = (ROOT / "desktop" / "src" / "renderer" / "release-test.ts").read_text(encoding="utf-8")
    block = re.search(r"const RT_RANK[^=]*=\s*\{(.*?)\};", text, re.S)
    assert block, "the release test page's rank table was not found"
    page = {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", block.group(1))}
    assert card_checks.RANK == page


def test_the_most_serious_result_wins_and_na_is_below_pass() -> None:
    assert card_checks.worst(["pass", "na"]) == "pass"
    assert card_checks.worst(["na", "na"]) == "na"
    assert card_checks.worst(["pass", "partial", "blocked"]) == "blocked"
    assert card_checks.worst(["blocked", "fail", "partial"]) == "fail"
    assert card_checks.roll_up([
        {"n": 1, "result": "pass", "reason": ""}, {"n": 2, "result": "fail", "reason": "dark"}]) == (
        "fail", "check 2: dark")


def test_who_answered_comes_from_the_secret_not_the_body(sidecar) -> None:
    port, docs, _ = sidecar
    a = _file(port, note="TST-0900")[1]["card"]
    status, _ = _send(port, a["card_id"], _all_pass(), by="user:mallory", actor="user:mallory",
                      answered_by="user:mallory")
    assert status == 200
    b = _file(port, note="TST-0901")[1]["card"]
    assert _send(port, b["card_id"], _all_pass(), secret=None, by="user:edwin")[0] == 200
    by_check = {e["check"]: e["by"] for e in _ledger(docs)}
    assert by_check["TST-0900"] == f"user:{getpass.getuser()}"
    assert by_check["TST-0901"] == "agent", "an unsigned answer is an agent's, whatever it claims"


def test_a_walk_that_passes_leaves_the_test_passing_in_the_ledger(sidecar) -> None:
    from project_os_cockpit import ledger

    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    assert _send(port, card["card_id"], _all_pass())[0] == 200
    assert ledger.verdicts(docs, "ios")["TST-0900"].mark == "pass"


def test_send_is_refused_until_every_step_has_a_result_and_a_line_where_one_is_owed(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    short = _all_pass()[:2]
    status, body = _send(port, card["card_id"], short)
    assert status == 409 and "step 3 has no result" in body["error"]
    bad = _all_pass()
    bad[1] = {"n": 2, "result": "fail", "reason": "  "}
    status, body = _send(port, card["card_id"], bad)
    assert status == 409 and "step 2 is fail and needs one line" in body["error"]
    bad[1] = {"n": 2, "result": "excused", "reason": "x"}
    status, body = _send(port, card["card_id"], bad)
    assert status == 409 and "step 2 has no result" in body["error"], "the bar offers five results"
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept"}, SECRET)
    assert status == 409 and "every step" in body["error"]
    assert _ledger(docs) == [] and not (docs / "issues").exists()
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [card["card_id"]], (
        "a refused Send leaves the card open")


def test_a_line_that_cites_a_note_that_does_not_exist_writes_nothing(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = _all_pass()
    results[0] = {"n": 1, "result": "partial", "reason": "see ISS-9999"}
    status, body = _send(port, card["card_id"], results)
    assert status == 409 and "ISS-9999" in body["error"]
    assert _ledger(docs) == []


def test_the_answer_is_written_into_the_test_note_and_says_what_was_written(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = _all_pass()
    results[1] = {"n": 2, "result": "partial", "reason": "light is dim"}
    assert _send(port, card["card_id"], results)[0] == 200
    text = (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text(encoding="utf-8")
    assert "## Decision record" in text
    assert "Checked 3 steps in the bar: 2 pass, 1 partial. Wrote partial for TST-0900 to the ios ledger." in text
    assert f"(user:{getpass.getuser()})" in text
    assert _get(port, "/api/cockpit/cards")["cards"] == []


def test_a_decline_writes_no_ledger_event(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    status, _ = _post(port, "/api/cockpit/cards/answer", {"card_id": card["card_id"], "verb": "decline"}, SECRET)
    assert status == 200
    assert _ledger(docs) == [] and not (docs / "issues").exists()
    assert "Decline" in (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text(encoding="utf-8")


# ---- a failed step becomes an issue at triage (TASK-0775) ------------------


def _issues(docs: Path) -> list[Path]:
    return sorted((docs / "issues").glob("ISS-*.md")) if (docs / "issues").exists() else []


def test_each_failed_step_becomes_an_issue_at_triage_linking_the_test_and_the_step(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = [{"n": 1, "result": "fail", "reason": "the project never opens"},
               {"n": 2, "result": "pass", "reason": ""},
               {"n": 3, "result": "fail", "reason": "the window stays"}]
    status, body = _send(port, card["card_id"], results)
    assert status == 200, body
    made = _issues(docs)
    assert [p.name.split("-")[1] for p in made] == ["0001", "0002"]
    first = made[0].read_text(encoding="utf-8")
    assert "status: triage" in first
    assert f"reported_by: user:{getpass.getuser()}" in first or f'reported_by: "user:{getpass.getuser()}"' in first
    assert 'related: ["[[TST-0900]]"]' in first
    assert "**Step 1:** Open the project." in first
    assert "**Expected:** the project opens at once." in first
    assert "**Observed:** the project never opens" in first
    assert "step 1 failed" in first
    assert "**Step 3:** Close the window." in made[1].read_text(encoding="utf-8")
    assert "(not written in the test)" in made[1].read_text(encoding="utf-8")
    note = (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text(encoding="utf-8")
    assert "Filed ISS-0001 for step 1, ISS-0002 for step 3 at triage." in note
    (entry,) = _ledger(docs)
    assert (entry.get("result") or entry.get("mark")) == "fail"
    assert entry["reason"] == "check 1: the project never opens; check 3: the window stays"


def test_a_pass_or_a_partial_files_no_issue(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = _all_pass()
    results[0] = {"n": 1, "result": "partial", "reason": "slow"}
    results[2] = {"n": 3, "result": "blocked", "reason": "no device"}
    assert _send(port, card["card_id"], results)[0] == 200
    assert _issues(docs) == []


def test_an_issue_from_an_unsigned_answer_is_reported_by_an_agent(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = _all_pass()
    results[1] = {"n": 2, "result": "fail", "reason": "dark"}
    assert _send(port, card["card_id"], results, secret=None)[0] == 200
    (issue,) = _issues(docs)
    assert re.search(r'reported_by: "?agent"?', issue.read_text(encoding="utf-8"))


def test_an_answer_that_fails_after_the_ledger_is_sent_again_without_doing_it_twice(sidecar, monkeypatch) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = [{"n": 1, "result": "fail", "reason": "one"}, {"n": 2, "result": "pass", "reason": ""},
               {"n": 3, "result": "fail", "reason": "three"}]
    real = note_writes.create_issue
    calls = {"n": 0}

    def flaky(*args, **kwargs):
        calls["n"] += 1
        if calls["n"] == 2:
            raise note_writes.WriteError("the disk is full")
        return real(*args, **kwargs)

    monkeypatch.setattr(note_writes, "create_issue", flaky)
    status, body = _send(port, card["card_id"], results)
    assert status == 409 and "the disk is full" in body["error"]
    assert len(_ledger(docs)) == 1 and len(_issues(docs)) == 1
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [card["card_id"]]

    status, body = _send(port, card["card_id"], results)
    assert status == 200, body
    assert len(_ledger(docs)) == 1, "the event is not written a second time"
    assert [p.name.split("-")[1] for p in _issues(docs)] == ["0001", "0002"], "the first issue is not filed again"


def test_an_issue_filed_for_a_step_that_no_longer_fails_is_named_as_not_applying(sidecar, monkeypatch) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    first = [{"n": 1, "result": "fail", "reason": "one"}, {"n": 2, "result": "pass", "reason": ""},
             {"n": 3, "result": "fail", "reason": "three"}]
    real = note_writes.create_issue
    calls = {"n": 0}

    def flaky(*args, **kwargs):
        calls["n"] += 1
        if calls["n"] == 2:
            raise note_writes.WriteError("the disk is full")
        return real(*args, **kwargs)

    monkeypatch.setattr(note_writes, "create_issue", flaky)
    assert _send(port, card["card_id"], first)[0] == 409
    # ISS-0001 for step 1 is filed. Step 1 now passes, and step 3 still fails.
    second = [{"n": 1, "result": "pass", "reason": ""}] + first[1:]
    status, body = _send(port, card["card_id"], second)
    assert status == 200, body
    note = (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text(encoding="utf-8")
    assert "Filed ISS-0001 for step 1, ISS-0002 for step 3 at triage." in note
    assert "No longer applies, still open from an earlier Send: ISS-0001 for step 1." in note
    assert "ISS-0002 for step 3." not in note.split("No longer applies")[1]


def test_an_answer_with_no_earlier_issue_names_nothing_as_not_applying(sidecar) -> None:
    port, docs, _ = sidecar
    card = _file(port)[1]["card"]
    results = _all_pass()
    results[1] = {"n": 2, "result": "fail", "reason": "dark"}
    assert _send(port, card["card_id"], results)[0] == 200
    note = (docs / "tests" / "acceptance" / "TST-0900-The-Light.md").read_text(encoding="utf-8")
    assert "No longer applies" not in note


def test_a_checks_kind_is_found_by_its_module_name() -> None:
    assert cards_mod.handlers("checks").check is card_checks._check
    assert cards_mod.handlers("checks").answer is card_checks._answer
