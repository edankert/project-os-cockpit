"""What waits on a person before a built feature can close (FEAT-0168 / TASK-0727).

A feature whose tasks are all done is built, but it stays open until a person
walks its acceptance tests and its independent review is recorded
(`tools/instructions/QUALITY.md`). On 2026-10-27 PHASE-045's five features sat
there, and nothing on the overview said they waited on Edwin.

This payload lists, for each built feature in an active phase:

* **tests**: the tests a person runs (no `command:`) that cover the feature
  and have not been run, by ``next_worker.unrun_checks``, the rule the
  next-worker card reads (TASK-0811). An acceptance test has been run when no
  platform's release ledger still owes it, because its result lives in the
  ledger and its status stays `active`; any other such test when it is
  `passing`. Before TASK-0811 this read the status alone, so in a repo with a
  ledger every acceptance test was listed as owed for good;
* **review**: whether its independent review is still owed, meaning the
  feature carries no `review_verdict`.

It also lists each **issue that waits on the person's check** (TASK-0808):
an issue with a non-empty ``check:`` that is not at a terminal status, by the
rule in ``owner_check.py``. Issues are not limited to active phases, because
an issue's subject is the issue itself (ADR-0028).

**It counts on no badge.** [[REQ-0037]] keeps acceptance tests off the
obligation badge by construction, and this payload is read by the overview
alone. The features are bounded to active phases and the issues to those that
name a check, so it is a short list, never the corpus of checks REQ-0037
guards against.
"""

from __future__ import annotations

import re
from typing import Any

from .index import Index, NoteRecord
from .next_worker import unrun_checks
from .owner_check import issues_waiting
from .statuses import COMPLETED_STATUSES

# Three digits as well as four: phase IDs are `PHASE-045`.
_ID_RE = re.compile(r"\b([A-Z]{2,6}-\d{3,4})\b")


def _ids(value: Any) -> list[str]:
    out: list[str] = []
    for item in (value if isinstance(value, list) else [value] if value else []):
        for m in _ID_RE.finditer(str(item)):
            if m.group(1) not in out:
                out.append(m.group(1))
    return out


def _status(record: NoteRecord) -> str:
    return str(record.status or "").strip().lower()


def verification_owed_payload(index: Index) -> dict[str, Any]:
    active_phases = {
        r.note_id: r.title or "" for r in index.notes_by_type("phase")
        if r.note_id and _status(r) == "active"
    }

    tasks_of: dict[str, list[str]] = {}
    for task in index.notes_by_type("task"):
        for parent in _ids(task.frontmatter.get("parent"))[:1]:
            tasks_of.setdefault(parent, []).append(_status(task))

    features: list[dict[str, Any]] = []
    for feat in index.notes_by_type("feature"):
        fid = feat.note_id or ""
        if not fid or _status(feat) in COMPLETED_STATUSES:
            continue
        phase = next(iter(_ids(feat.frontmatter.get("phase"))), "")
        if phase not in active_phases:
            continue
        tasks = tasks_of.get(fid, [])
        # Built: it has tasks, and every one of them is finished.
        if not tasks or any(s not in COMPLETED_STATUSES for s in tasks):
            continue
        owed_tests = [
            {"id": t.note_id or "", "title": t.title or "", "rel": t.rel_path, "status": _status(t)}
            for t in unrun_checks(index, feat)
        ]
        review = not str(feat.frontmatter.get("review_verdict") or "").strip()
        if not owed_tests and not review:
            continue
        features.append({
            "id": fid, "title": feat.title or "", "rel": feat.rel_path,
            "phase": phase, "phase_title": active_phases[phase],
            "tests": owed_tests, "review": review,
        })
    features.sort(key=lambda r: (r["phase"], r["id"]))
    issues = issues_waiting(index)
    return {
        "features": features,
        "issues": issues,
        "total": sum(len(f["tests"]) + (1 if f["review"] else 0) for f in features) + len(issues),
    }
