"""A decision for a planned phase waits (ADR-0044 / FEAT-0165 / TASK-0697).

Each owed decision is given the phases it belongs to, found through its own
`phase:`, else `parent:`, `implements:`, `covers:` and the older names, up to
three links away. When every one of those phases is `planned` or `deferred`
it rests: it leaves the badges and is still served, marked resting, with the
reason "waiting for a later phase". ADR-0028's rule runs first, and this one
can only rest more.

Each test fails when one promise breaks:

- a requirement of a planned phase rests, and the same requirement counts once
  the phase is active;
- a decision in two phases counts when one is active, and is drawn under it;
- a decision of a done phase counts, under No phase (`none`);
- an ADR without a phase counts under `none`, one with a planned phase rests;
- a requirement ADR-0028 rests stays resting in an active phase;
- triage is always `none`, even when the issue names a phase;
- the phase is found three links away and not four;
- the badge total leaves resting rows out, the payload serves them marked,
  `counts_by_kind` equals the counted rows, and the navigator marks a resting
  row as quiet rather than owed;
- every served verb is Approve, Triage, Decide, Accept or Run, and "walk" is
  in no label.
"""

from __future__ import annotations

import json
from pathlib import Path

from project_os_cockpit import cockpit, obligations
from project_os_cockpit.index import Index

NOTES = {
    "phases/PHASE-001-Now.md": 'type: phase\nid: PHASE-001\ntitle: "Now"\nstatus: active',
    "phases/PHASE-002-Later.md": 'type: phase\nid: PHASE-002\ntitle: "Later"\nstatus: planned',
    "phases/PHASE-003-Parked.md": 'type: phase\nid: PHASE-003\ntitle: "Parked"\nstatus: deferred',
    "phases/PHASE-004-Past.md": 'type: phase\nid: PHASE-004\ntitle: "Past"\nstatus: done',
    # A feature being built in each phase, so ADR-0028's rule keeps their
    # requirements owed and only ADR-0044's can rest them.
    "features/now/FEAT-0001-Now.md": 'type: feature\nid: FEAT-0001\ntitle: "Now"\nstatus: doing\nphase: "[[PHASE-001-Now]]"',
    "features/later/FEAT-0002-Later.md": 'type: feature\nid: FEAT-0002\ntitle: "Later"\nstatus: doing\nphase: "[[PHASE-002-Later]]"',
    "features/parked/FEAT-0003-Parked.md": 'type: feature\nid: FEAT-0003\ntitle: "Parked"\nstatus: doing\nphase: "[[PHASE-003-Parked]]"',
    "features/past/FEAT-0004-Past.md": 'type: feature\nid: FEAT-0004\ntitle: "Past"\nstatus: doing\nphase: "[[PHASE-004-Past]]"',
    "features/shipped/FEAT-0005-Shipped.md": 'type: feature\nid: FEAT-0005\ntitle: "Shipped"\nstatus: done\nphase: "[[PHASE-001-Now]]"',
    "requirements/REQ-0001-Now.md": 'type: requirement\nid: REQ-0001\ntitle: "Now"\nstatus: draft\nimplements: "[[FEAT-0001-Now]]"',
    "requirements/REQ-0002-Later.md": 'type: requirement\nid: REQ-0002\ntitle: "Later"\nstatus: draft\nimplements: "[[FEAT-0002-Later]]"',
    "requirements/REQ-0003-Parked.md": 'type: requirement\nid: REQ-0003\ntitle: "Parked"\nstatus: draft\nimplements: "[[FEAT-0003-Parked]]"',
    "requirements/REQ-0004-Past.md": 'type: requirement\nid: REQ-0004\ntitle: "Past"\nstatus: draft\nimplements: "[[FEAT-0004-Past]]"',
    "requirements/REQ-0005-Shipped.md": 'type: requirement\nid: REQ-0005\ntitle: "Shipped"\nstatus: draft\nimplements: "[[FEAT-0005-Shipped]]"',
    # A manual test covering a feature in each of two phases, one planned.
    "tests/TST-0001-Both.md": 'type: test\nid: TST-0001\ntitle: "Both"\nstatus: ready\ncovers: ["[[FEAT-0001-Now]]", "[[FEAT-0002-Later]]"]',
    "tests/TST-0002-Later.md": 'type: test\nid: TST-0002\ntitle: "Later"\nstatus: ready\ncovers: ["[[FEAT-0002-Later]]"]',
    "decisions/ADR-0001-Loose.md": 'type: adr\nid: ADR-0001\ntitle: "Loose"\nstatus: proposed',
    "decisions/ADR-0002-Later.md": 'type: adr\nid: ADR-0002\ntitle: "Later"\nstatus: proposed\nphase: "[[PHASE-002-Later]]"',
    "designs/DES-0001-Now.md": 'type: design\nid: DES-0001\ntitle: "Now"\nstatus: proposed\nphase: "[[PHASE-001-Now]]"',
    "issues/ISS-0001-Read-Me.md": 'type: issue\nid: ISS-0001\ntitle: "Read me"\nstatus: triage\nphase: "[[PHASE-002-Later]]"',
}


def _build(tmp_path: Path, **changes: str) -> Index:
    docs = tmp_path / "docs"
    notes = {**NOTES, **changes}
    for rel, front in notes.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"---\n{front}\n---\n\n# Note\n", encoding="utf-8")
    return Index.build(docs)


def _decisions(badges: dict) -> list[dict]:
    """The served rows less the standing documents, which this small corpus
    lacks and which keep their own verbs (Create, Write, Resolve)."""
    return [r for r in badges["items"] if r["type"] != obligations.STANDING_OBLIGATION_KIND]


def _served(index: Index) -> dict[str, dict]:
    return {str(r["id"]): r for r in _decisions(obligations.badges_payload(index))}


def test_a_requirement_of_a_planned_phase_rests_and_counts_once_the_phase_starts(tmp_path: Path) -> None:
    rows = _served(_build(tmp_path / "a"))
    assert rows["REQ-0002"]["counted"] is False
    assert rows["REQ-0002"]["resting"] is True
    assert rows["REQ-0002"]["reason"] == "waiting for a later phase"
    assert rows["REQ-0002"]["phases"] == ["PHASE-002"]
    assert rows["REQ-0002"]["group"] == "PHASE-002"
    # Deferred waits too.
    assert rows["REQ-0003"]["counted"] is False and rows["REQ-0003"]["group"] == "PHASE-003"
    # The same requirement once Edwin starts the phase.
    started = _build(tmp_path / "b", **{
        "phases/PHASE-002-Later.md": 'type: phase\nid: PHASE-002\ntitle: "Later"\nstatus: active'})
    row = _served(started)["REQ-0002"]
    assert row["counted"] is True and row["resting"] is False and row["group"] == "PHASE-002"


def test_a_decision_in_two_phases_counts_when_one_is_active(tmp_path: Path) -> None:
    rows = _served(_build(tmp_path))
    assert rows["TST-0001"]["phases"] == ["PHASE-001", "PHASE-002"]
    assert rows["TST-0001"]["counted"] is True
    assert rows["TST-0001"]["group"] == "PHASE-001"
    assert rows["TST-0002"]["counted"] is False, "a test only of a planned phase counted"
    assert rows["TST-0002"]["verb"] == "Run"


def test_a_decision_of_a_done_phase_counts_under_no_phase(tmp_path: Path) -> None:
    row = _served(_build(tmp_path))["REQ-0004"]
    assert row["phases"] == ["PHASE-004"]
    assert row["counted"] is True and row["group"] == "none"


def test_an_adr_without_a_phase_counts_and_one_with_a_planned_phase_rests(tmp_path: Path) -> None:
    rows = _served(_build(tmp_path))
    assert rows["ADR-0001"]["phases"] == [] and rows["ADR-0001"]["group"] == "none"
    assert rows["ADR-0001"]["counted"] is True
    assert rows["ADR-0002"]["counted"] is False and rows["ADR-0002"]["group"] == "PHASE-002"
    assert rows["DES-0001"]["counted"] is True and rows["DES-0001"]["group"] == "PHASE-001"


def test_a_requirement_adr_0028_rests_stays_resting_in_an_active_phase(tmp_path: Path) -> None:
    row = _served(_build(tmp_path))["REQ-0005"]
    assert row["phases"] == ["PHASE-001"]
    assert row["counted"] is False
    assert row["reason"] == "no feature in flight"
    # Rested by both rules, it gives ADR-0028's reason, because that rule runs
    # first and ADR-0044's only rests more (decision 6).
    both = _served(_build(tmp_path / "both", **{
        "features/gone/FEAT-0008-Gone.md": 'type: feature\nid: FEAT-0008\ntitle: "Gone"\nstatus: done\nphase: "[[PHASE-002-Later]]"',
        "requirements/REQ-0008-Gone.md": 'type: requirement\nid: REQ-0008\ntitle: "Gone"\nstatus: draft\nimplements: "[[FEAT-0008-Gone]]"',
    }))["REQ-0008"]
    assert (both["counted"], both["reason"]) == (False, "no feature in flight")


def test_triage_is_always_under_no_phase(tmp_path: Path) -> None:
    row = _served(_build(tmp_path))["ISS-0001"]
    assert row["counted"] is True, "triage of an issue naming a planned phase rested"
    assert row["phases"] == [] and row["group"] == "none"
    assert row["verb"] == "Triage"


def test_the_phase_is_found_three_links_away_and_not_four(tmp_path: Path) -> None:
    # TST-0003 covers REQ-0006, which implements FEAT-0006, whose parent is
    # FEAT-0007, which names PHASE-002: three links. TST-0004 adds one more.
    chain = {
        "features/c/FEAT-0007-Top.md": 'type: feature\nid: FEAT-0007\ntitle: "Top"\nstatus: doing\nphase: "[[PHASE-002-Later]]"',
        "features/c/FEAT-0006-Mid.md": 'type: feature\nid: FEAT-0006\ntitle: "Mid"\nstatus: doing\nparent: "[[FEAT-0007-Top]]"',
        "requirements/REQ-0006-Low.md": 'type: requirement\nid: REQ-0006\ntitle: "Low"\nstatus: approved\nimplements: "[[FEAT-0006-Mid]]"',
        "requirements/REQ-0007-Lower.md": 'type: requirement\nid: REQ-0007\ntitle: "Lower"\nstatus: approved\nparent: "[[REQ-0006-Low]]"',
        "tests/TST-0003-Three.md": 'type: test\nid: TST-0003\ntitle: "Three"\nstatus: ready\ncovers: ["[[REQ-0006-Low]]"]',
        "tests/TST-0004-Four.md": 'type: test\nid: TST-0004\ntitle: "Four"\nstatus: ready\ncovers: ["[[REQ-0007-Lower]]"]',
    }
    index = _build(tmp_path, **chain)
    three = index.get(index.by_id("TST-0003"))
    four = index.get(index.by_id("TST-0004"))
    assert obligations.phase_ids(three, index) == ("PHASE-002",)
    assert obligations.phase_ids(four, index) == ()


def test_the_badges_leave_resting_rows_out_and_still_serve_them(tmp_path: Path) -> None:
    index = _build(tmp_path)
    badges = obligations.badges_payload(index)
    counted = [r for r in _decisions(badges) if r["counted"]]
    resting = [r for r in _decisions(badges) if not r["counted"]]
    standing = len(badges["items"]) - len(_decisions(badges))
    assert {r["id"] for r in counted} == {"REQ-0001", "REQ-0004", "TST-0001", "ADR-0001", "DES-0001", "ISS-0001"}
    assert {r["id"] for r in resting} == {"REQ-0002", "REQ-0003", "REQ-0005", "TST-0002", "ADR-0002"}
    assert all(r["resting"] for r in resting)
    assert badges["total"] == len(counted) + standing == sum(badges["views"].values())
    assert badges["resting"] == {"features": {"requirement": 3}, "tests": {"test": 1}, "intent": {"adr": 1}}
    # `counts_by_kind` still equals the counted owed rows.
    by_kind = obligations.counts_by_kind(index)
    assert sum(sum(k.values()) for k in by_kind.values()) == badges["total"]
    assert by_kind["features"] == {"requirement": 2}
    # The navigator marks a resting row quiet, never owed, so the tree and
    # the badge cannot disagree.
    rows = []
    for group in cockpit.nav_payload(index, mode="features")["groups"]:
        if group["key"] in ("needs-you", "suppressed"):
            continue          # the shortcut lists; the tree is what is asked
        for item in group["items"]:
            rows.append(item)
            rows.extend(item.get("children") or [])
    marks = {r["id"]: (bool(r.get("owed")), bool(r.get("suppressed"))) for r in rows if r.get("id", "").startswith("REQ-")}
    assert marks["REQ-0001"] == (True, False)
    assert marks["REQ-0002"] == (False, True)


def test_every_verb_is_one_of_five_and_nothing_says_walk(tmp_path: Path) -> None:
    badges = obligations.badges_payload(_build(tmp_path))
    assert {r["verb"] for r in _decisions(badges)} == {"Approve", "Triage", "Decide", "Accept", "Run"}
    assert "walk" not in json.dumps(badges).lower()
