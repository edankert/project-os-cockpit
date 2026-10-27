"""What waits on you is drawn under its phase on the features page (FEAT-0165 /
TASK-0698).

The features navigator is a tree of phases, so each waiting row is put at the
top of its phase's group (`_waiting_under_phases`). Every other page keeps its
leading `Needs you` group. Each test fails when one promise breaks:

- a counted row sits at the top of its active phase, marked owed, and leaves
  the leading group;
- a row resting for a planned or deferred phase sits at the top of that phase,
  marked suppressed, and is not listed again in the Quiet group;
- a counted row whose group is `none` stays in the leading group;
- a row ADR-0028 rests stays in the Quiet group;
- each moved row also keeps its own place in the tree;
- the features badge counts only the counted rows;
- a page with no phase tree keeps its leading group.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from project_os_cockpit import cockpit, obligations
from project_os_cockpit.index import Index

from test_decision_phases import _build


def _groups(index: Index, mode: str = "features") -> dict[str, dict]:
    return {str(g["key"]): g for g in cockpit.nav_payload(index, mode=mode)["groups"]}


def _ids(group: dict) -> list[str]:
    return [str(i["id"]) for i in group.get("items") or []]


def _waiting(group: dict) -> list[str]:
    return [str(i["id"]) for i in group.get("items") or [] if i.get("waiting")]


def test_a_counted_row_sits_at_the_top_of_its_active_phase(tmp_path: Path) -> None:
    groups = _groups(_build(tmp_path))
    now = groups["PHASE-001"]
    assert _ids(now)[0] == "REQ-0001"
    first = now["items"][0]
    assert first["owed"] is True and first["owed_verb"] == "Approve"
    assert "suppressed" not in first
    assert first["url"].endswith("REQ-0001-Now.md")
    assert "REQ-0001" not in _ids(groups["needs-you"])


def test_a_row_resting_for_a_planned_phase_sits_under_it_in_grey(tmp_path: Path) -> None:
    groups = _groups(_build(tmp_path))
    for phase, req in (("PHASE-002", "REQ-0002"), ("PHASE-003", "REQ-0003")):
        assert _waiting(groups[phase]) == [req], phase
        row = groups[phase]["items"][0]
        assert row["suppressed"] is True
        assert "owed" not in row and "action" not in row, "a resting row offered its action"
    # Listed once: not again in the Quiet group, which keeps ADR-0028's rows.
    quiet = groups["suppressed"]
    assert _ids(quiet) == ["REQ-0005"]
    assert quiet["label"].startswith("Quiet · 1")


def test_a_counted_row_with_no_phase_stays_in_the_leading_group(tmp_path: Path) -> None:
    groups = _groups(_build(tmp_path))
    # REQ-0004's only phase is done, so it counts under `none`.
    assert _ids(groups["needs-you"]) == ["REQ-0004"]
    assert _waiting(groups["PHASE-004"]) == []


def test_nothing_waits_twice_at_the_top_and_each_row_keeps_its_place(tmp_path: Path) -> None:
    groups = _groups(_build(tmp_path))
    tops = [i for g in groups.values() for i in _waiting(g)]
    assert sorted(tops) == ["REQ-0001", "REQ-0002", "REQ-0003"]
    assert len(tops) == len(set(tops))
    # The structural copy under its feature is still there.
    feat = next(i for i in groups["PHASE-002"]["items"] if i["id"] == "FEAT-0002")
    assert "REQ-0002" in [c["id"] for c in feat.get("children") or []]


def test_the_features_badge_counts_only_the_counted_rows(tmp_path: Path) -> None:
    index = _build(tmp_path)
    groups = _groups(index)
    counted = [i for g in groups.values() for i in g["items"] if i.get("owed") and (i.get("waiting") or g["key"] == "needs-you")]
    assert obligations.badges_payload(index)["views"]["features"] == len(counted) == 2


def test_a_page_with_no_phase_tree_keeps_its_leading_group(tmp_path: Path) -> None:
    groups = _groups(_build(tmp_path), mode="intent")
    assert "needs-you" in groups
    assert all(not i.get("waiting") for g in groups.values() for i in g["items"])
    assert cockpit._VIEWS_WITH_A_PHASE_TREE == frozenset({"features"})


def test_this_repository_draws_the_planned_requirements_under_phase_029() -> None:
    index = Index.build(Path(__file__).resolve().parents[1] / "docs")
    groups = _groups(index)
    if "PHASE-029" not in groups or groups["PHASE-029"].get("status") != "planned":
        pytest.skip("PHASE-029 has started or gone; DES-0017's example no longer applies")
    waiting = _waiting(groups["PHASE-029"])
    assert {"REQ-0032", "REQ-0034"} <= set(waiting), waiting
