"""The commits not pushed, grouped by feature (FEAT-0168 / TASK-0712).

The overview's Since the last push section (DES-0017 plate 1) shows how many
commits are not pushed and, for each feature, how many of them are its and
the latest one's subject. This module serves that grouping.

**Which feature a commit belongs to** (FEAT-0168, decision 3). A commit goes
to the first feature its subject names. When it names no feature, it goes to
the parent feature of the first task it names. Anything else is "no
feature": a commit that names only an issue, a change note, or nothing.

Only an ID that resolves to a note counts. A subject naming ``FEAT-9999``,
which no note carries, is read as if it did not name it.

**The commits are git_state's** (:func:`git_state.read`): the range from the
upstream to HEAD, newest first, uncapped. A repository with no upstream, or
one git cannot count against, answers ``total: None``, never zero, for the
same reason ``GitState.ahead`` does: "nothing to push" and "cannot tell" are
different facts.

This is a new route, ``/api/cockpit/unpushed``, rather than a parameter on
``/api/cockpit/commits``. That route serves the latest N commits whether
pushed or not, and caches on HEAD. A push moves the upstream and leaves HEAD
where it was, so a grouping cached there would outlive the push it describes.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from . import git_state
from .index import Index
from .now_trail import _feature_of, _record

SCHEMA_VERSION = 1

#: The IDs a subject can name, in the order it names them.
_ID_RE = re.compile(r"\b((?:FEAT|TASK)-\d{2,})\b")


def feature_of_subject(index: Index, subject: str) -> Any:
    """The feature note a commit subject belongs to, or None for no feature."""
    named = _ID_RE.findall(subject or "")
    for note_id in named:
        if note_id.startswith("FEAT-"):
            record = _record(index, note_id)
            if record is not None and (record.note_type or "").lower() == "feature":
                return record
    for note_id in named:
        if note_id.startswith("TASK-"):
            record = _record(index, note_id)
            if record is not None and (record.note_type or "").lower() == "task":
                return _feature_of(index, record)
    return None


def unpushed_payload(
    project_root: Path, index: Index, *, fresh: bool = False,
) -> dict[str, Any]:
    """``{total, kind, groups}``: one group per feature, newest first, then
    "no feature" last.

    ``total`` is the count of commits not pushed, or None when it is unknown.
    ``kind`` is git_state's remote kind (``backup``, ``deploy``, ``none``), so
    the renderer can refuse a push to a deploy remote without asking again.
    Each group carries the feature's ``id``, ``title`` and ``rel`` (all ''
    or None for no feature), its ``count``, and the latest commit's
    ``subject``, ``sha`` and ``when``.
    """
    state = (git_state.read_fresh if fresh else git_state.read)(project_root)
    groups: dict[str, dict[str, Any]] = {}
    for commit in state.commits:          # newest first
        feature = feature_of_subject(index, commit.subject)
        key = feature.note_id if feature is not None else ""
        group = groups.get(key)
        if group is None:
            group = groups[key] = {
                "id": key,
                "title": (feature.title or key) if feature is not None else "",
                "rel": feature.rel_path if feature is not None else None,
                "count": 0,
                "subject": commit.subject, "sha": commit.sha, "when": commit.when,
            }
        group["count"] += 1
    ordered = [g for k, g in groups.items() if k] + ([groups[""]] if "" in groups else [])
    return {
        "schema_version": SCHEMA_VERSION,
        "total": state.ahead,
        "kind": state.kind,
        "groups": ordered,
    }
