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

An issue waits on its owner's decision by the same shape of rule: a non-empty
``question:`` and a status that is not terminal (TASK-0812). The validator's
ISSUE-QUESTION asks for that field on an issue that waits on the owner.
:func:`waits_on_owner` is either one, and it is what gives the issue's square
DES-0004's attention dot (``cockpit.PhaseSquares.needs_human``).
"""

from __future__ import annotations

from typing import Any

from .index import Index
from .statuses import COMPLETED_STATUSES


def _open_issue(record: Any) -> bool:
    """True when ``record`` is an issue whose status is not terminal."""
    if record is None or str(record.note_type or "").strip().lower() != "issue":
        return False
    return str(record.status or "").strip().lower() not in COMPLETED_STATUSES


def _text(raw: Any) -> str:
    """A frontmatter field as stripped text: a string, or a list's non-empty
    items joined by line breaks; "" for anything else."""
    if isinstance(raw, str):
        return raw.strip()
    if isinstance(raw, list):
        return "\n".join(str(x).strip() for x in raw if isinstance(x, str) and x.strip())
    return ""


def issue_check(record: Any) -> str:
    """The check ``record`` waits on its owner for, or "" when it waits on
    none: it is not an issue, its status is terminal, or ``check:`` is empty
    or not text."""
    if not _open_issue(record):
        return ""
    raw = record.frontmatter.get("check")
    return raw.strip() if isinstance(raw, str) else ""


def issue_question(record: Any) -> str:
    """The question ``record`` waits on its owner to decide, or "" when it
    waits on none: it is not an issue, its status is terminal, or
    ``question:`` is empty (TASK-0812)."""
    if not _open_issue(record):
        return ""
    return _text(record.frontmatter.get("question"))


def waits_on_owner(record: Any) -> bool:
    """True when ``record`` is an open issue that waits on its owner's check
    or on its owner's decision (TASK-0812)."""
    return bool(issue_check(record) or issue_question(record))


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
