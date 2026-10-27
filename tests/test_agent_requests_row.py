"""The open agent requests wait on you, under No phase (FEAT-0165 / TASK-0719).

The review ledger (`.cockpit/review-requests.json`) is where agents leave
proposals and questions for a person. Each open entry is a note-less waiting
row on the overview, group `none`, verb Review, opening `~review`. Each test
fails when one promise breaks:

- each open entry is one row, and a resolved entry is none;
- with no open entry there is no row and nothing on the badge;
- the overview's badge and the total include them, counted in the one walk;
- the number of rows equals what the review page lists from the ledger;
- the rows name the verb Review, the kind's noun, and the review page.
"""

from __future__ import annotations

from pathlib import Path

from project_os_cockpit import cockpit, obligations
from project_os_cockpit.index import Index
from project_os_cockpit.review import ReviewStore

from test_decision_phases import _build


def _with_ledger(tmp_path: Path) -> tuple[Index, ReviewStore]:
    index = _build(tmp_path)
    store = ReviewStore(tmp_path)
    store.add("review", title="Design for your review: DES-0001", items=["DES-0001"])
    store.add("question", title="Which phase does REQ-0002 belong to?")
    done = store.add("review", title="Already accepted")
    store.resolve(str(done["request_id"]), "accepted")
    return index, store


def _rows(badges: dict) -> list[dict]:
    return [r for r in badges["items"] if r["type"] == obligations.REVIEW_REQUEST_KIND]


def test_each_open_entry_is_a_row_and_a_resolved_one_is_not(tmp_path: Path) -> None:
    index, _ = _with_ledger(tmp_path)
    rows = _rows(obligations.badges_payload(index))
    assert sorted(r["title"] for r in rows) == [
        "Design for your review: DES-0001", "Which phase does REQ-0002 belong to?",
    ]
    for r in rows:
        assert r["view"] == "overview"
        assert r["group"] == "none" and r["phases"] == []
        assert r["counted"] is True
        assert r["verb"] == "Review"
        assert r["url"] == "~review" and r["action"] == "~review"
    assert sorted(r["detail"] for r in rows) == ["proposal", "question"]


def test_no_open_entry_no_row(tmp_path: Path) -> None:
    index = _build(tmp_path)
    store = ReviewStore(tmp_path)
    one = store.add("review", title="Done with")
    store.resolve(str(one["request_id"]), "rejected")
    badges = obligations.badges_payload(index)
    assert _rows(badges) == []
    assert badges["views"]["overview"] == 0
    assert "agent request" not in badges["breakdown"].get("overview", {})
    # And none at all without a ledger file.
    assert _rows(obligations.badges_payload(_build(tmp_path / "bare"))) == []


def test_the_overview_badge_and_the_total_include_them(tmp_path: Path) -> None:
    index, _ = _with_ledger(tmp_path)
    badges = obligations.badges_payload(index)
    assert badges["views"]["overview"] == 2
    assert badges["breakdown"]["overview"] == {"agent request": 2}
    assert badges["total"] == sum(badges["views"].values())
    assert obligations.counts_by_kind(index)["overview"]["agent request"] == 2
    assert badges["verbs"]["agent request"] == "Review"
    assert badges["nouns"]["agent request"] == ["agent request", "agent requests"]


def test_the_count_equals_what_the_review_page_lists_from_the_ledger(tmp_path: Path) -> None:
    index, store = _with_ledger(tmp_path)
    queue = cockpit.review_queue_payload(index, store)
    listed = [
        e for g in queue["groups"] if g["key"] in ("proposals", "questions")
        for e in g["items"] if e.get("request_id")
    ]
    rows = _rows(obligations.badges_payload(index))
    assert sorted(str(e["request_id"]) for e in listed) == sorted(r["id"] for r in rows)
