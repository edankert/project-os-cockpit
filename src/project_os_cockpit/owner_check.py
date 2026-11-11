"""Which issues wait for the owner to check a fix by hand (TASK-0808).

An issue waits on its owner's check when its frontmatter has a non-empty
``check:`` field and its status is not terminal. The field sits beside
``question:`` in the issue template and says, in one or two sentences, what
to do, on what device, and what the owner should see: *"On an iPad, connect a
trainer, force-quit the app, relaunch it and pick the rider: the trainer is
still set up and reconnects with one tap."*

It is the issue's own field, not an acceptance test. your-trainer caps the
checks its owner runs by hand per release (its ADR-0020), and every acceptance
test joins its release ledger, so a one-off check an issue owes stays out of
that suite.

Terminal is :data:`statuses.COMPLETED_STATUSES`: fixed, closed, declined and
the rest of the done and archived bands. Issues are not limited to active
phases: an issue's subject is the issue itself (ADR-0028).

Four surfaces read this one rule: the overview's "Waiting on you to verify"
(``verification_owed.py``), each worker card's ``on`` (``now_trail.py``), the
next-worker card (``next_worker.py``) and each project card's count
(``project_row.py``).
"""

from __future__ import annotations

from typing import Any

from .index import Index
from .statuses import COMPLETED_STATUSES


def issue_check(record: Any) -> str:
    """The check ``record`` waits on its owner for, or "" when it waits on
    none: it is not an issue, its status is terminal, or ``check:`` is empty
    or not text."""
    if record is None or str(record.note_type or "").strip().lower() != "issue":
        return ""
    if str(record.status or "").strip().lower() in COMPLETED_STATUSES:
        return ""
    raw = record.frontmatter.get("check")
    return raw.strip() if isinstance(raw, str) else ""


def issues_waiting(index: Index) -> list[dict[str, Any]]:
    """Every issue that waits on its owner's check, sorted by ID, as
    ``{id, title, rel, status, check}``."""
    out = []
    for record in index.notes_by_type("issue"):
        check = issue_check(record)
        if not check or not record.note_id:
            continue
        out.append({
            "id": record.note_id, "title": record.title or "", "rel": record.rel_path,
            "status": str(record.status or "").strip().lower(), "check": check,
        })
    return sorted(out, key=lambda row: row["id"])
