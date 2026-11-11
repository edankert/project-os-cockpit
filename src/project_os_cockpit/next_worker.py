"""The worker that comes next, from the focus item's lifecycle (FEAT-0167 / TASK-0706).

The worker cards end with a dashed card for the worker the lifecycle of the
item in focus calls for next, before it has started. Its line 2 says what it
will do and what it waits for: "Reviews FEAT-0163 once you have run TST-0099".
The sidecar writes those words, so the cockpit and any other reader (Deck)
say the same thing.

**Two rules.** A feature in focus gets the independent reviewer when it is at
``review``, or when every one of its tasks is finished and it carries no
review verdict (FEAT-0167, decision 4). If a manual test covering the feature
has not been run, the reviewer waits for the person to run it.

An issue in focus that waits on your check (``owner_check.py``) gets main,
which closes the issue once you have done the check: "Closes ISS-0364 once
you have done its check" (TASK-0809). Closing an issue is the agent's
close-out step (``STATUSES.md``, issue ``fixed``). The check text is served
as ``check``, for the card's hover.

Any other focus item, or any other state, names no next worker.

**Has it been run.** A manual test at ``level: acceptance`` rests at
``active`` and keeps its verdict in the release ledger, not on the note
(STATUSES.md, ADR-0037). It has been run when no platform with a ledger
still owes it, by ``ledger.owed``, the predicate the release gate reads. A
repository with no ledger has recorded no run. Any other manual test has been
run when it is ``passing``.

**Before it has started.** While an independent reviewer is running in the
session, it is a worker with its own card, so no next worker is named.
"""

from __future__ import annotations

from typing import Any

from . import ledger, statuses
from .cockpit import _is_manual_test, _test_feature_ids, focus_block
from .index import Index
from .now_trail import _feature_tasks, _focus_record
from .owner_check import issue_check

#: The agent kind the review rule names, as Claude Code reports it.
REVIEWER = "independent-reviewer"
#: The worker colour slot the cards use for it (`WORKER_COLOUR_BY_KIND`).
REVIEWER_COLOUR = "reviewer"
#: The worker that closes an issue once you have done its check (TASK-0809).
MAIN = "main"


def _norm(value: Any) -> str:
    return str(value or "").strip().lower()


def _reviewer_running(session: dict[str, Any] | None) -> bool:
    agents = (session.get("agents") or []) if isinstance(session, dict) else []
    return any(_norm(agent.get("type")) == REVIEWER for agent in agents)


def unrun_checks(index: Index, feature: Any) -> list[Any]:
    """The manual tests covering ``feature`` that have not been run, as
    records sorted by ID. A retired or superseded test is no longer owed.

    The overview's "Waiting on you to verify" reads this too (TASK-0811), so
    the dashed card and the section agree on which test is still owed."""
    platforms: list[str] | None = None
    out = []
    for test in index.notes_by_type("test"):
        if not test.note_id or feature.note_id not in _test_feature_ids(index, test):
            continue
        status = _norm(test.status)
        if not _is_manual_test(test) or status in statuses.BANDS["archived"]:
            continue
        if _norm(test.frontmatter.get("level")) == "acceptance":
            if platforms is None:
                platforms = ledger.platforms(index.docs_root)
            if platforms and not any(
                ledger.owed(index.docs_root, p, [test.note_id]) for p in platforms
            ):
                continue
        elif status == "passing":
            continue
        out.append(test)
    return sorted(out, key=lambda t: t.note_id)


def _unrun_checks(index: Index, feature: Any) -> list[str]:
    """The IDs of :func:`unrun_checks`."""
    return [t.note_id for t in unrun_checks(index, feature)]


def _joined(ids: list[str]) -> str:
    return ids[0] if len(ids) == 1 else f"{', '.join(ids[:-1])} and {ids[-1]}"


def next_worker(index: Index, session: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """What ``/api/cockpit/state`` serves as ``next_worker``, or None."""
    feature = _focus_record(index, focus_block(index))
    if feature is not None and _norm(feature.note_type) == "issue":
        return _closes_issue(feature)
    if feature is None or _norm(feature.note_type) != "feature":
        return None
    status = _norm(feature.status)
    if status in statuses.BANDS["archived"]:
        return None
    tasks = _feature_tasks(index, feature)
    finished = bool(tasks) and all(statuses.is_completed(task.status) for task in tasks)
    unreviewed = not str(feature.frontmatter.get("review_verdict") or "").strip()
    if not (status == "review" or (finished and unreviewed)):
        return None
    if _reviewer_running(session):
        return None
    does = f"Reviews {feature.note_id}"
    waits = _unrun_checks(index, feature)
    waits_for = f"you have run {_joined(waits)}" if waits else None
    return {
        "type": REVIEWER,
        "colour": REVIEWER_COLOUR,
        "on": {
            "id": feature.note_id or "",
            "type": "feature",
            "title": feature.title or feature.note_id or "",
            "rel": feature.rel_path,
        },
        "does": does,
        "waits_for": waits_for,
        "waits_on": waits,
        "text": f"{does} once {waits_for}" if waits_for else does,
    }


def _closes_issue(issue: Any) -> dict[str, Any] | None:
    """Main, to close ``issue`` once you have done its check, or None when the
    issue waits on no check of yours (TASK-0809)."""
    check = issue_check(issue)
    if not check:
        return None
    does = f"Closes {issue.note_id}"
    waits_for = "you have done its check"
    return {
        "type": MAIN,
        "colour": MAIN,
        "on": {
            "id": issue.note_id or "",
            "type": "issue",
            "title": issue.title or issue.note_id or "",
            "rel": issue.rel_path,
        },
        "does": does,
        "waits_for": waits_for,
        "waits_on": [],
        "check": check,
        "text": f"{does} once {waits_for}",
    }
