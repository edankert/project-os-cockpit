"""The item the main session is working on now, as a trail (FEAT-0163 / TASK-0691).

The strip above the terminal opens on this trail: phase ▸ feature ▸ task, or
phase ▸ issue, each with its title and status. The overview opens on the
trail's phase (TASK-0694). Both read it from ``/api/cockpit/state`` as
``now``, so the two can never name different work.

**Which item.** FEAT-0163 decision 2, in this order:

1. the ticket the main session last wrote or created during its current
   prompt that is not at a terminal status;
2. otherwise the ticket the main session last wrote or created;
3. otherwise the snapshot's focus item, the most specific slot first.

Only the main session's own writes and creates choose it. An agent's
tickets never do, and nor does a read: a session reads a dozen notes to
change one. A change note is never the Now item either. It records work
done on another ticket, and the close-out that writes it would otherwise
move the trail off the work at the last moment.

**The trail.** The item, its parent (a task's feature or issue, a
requirement's feature, the feature a test covers), and its phase (the
item's own ``phase:``, else its parent's). A link that does not resolve is
left out, never invented.
"""

from __future__ import annotations

import datetime as _dt
import re
from typing import Any

from . import cockpit, statuses
from .cockpit import focus_block
from .index import Index
from .owner_check import issue_check

#: The focus slots, the most specific first (TASK-0691).
FOCUS_SLOTS = ("task", "issue", "feature", "phase")

#: Where each type names its parent, in the order tried.
PARENT_FIELDS: dict[str, tuple[str, ...]] = {
    "task": ("parent",),
    "requirement": ("implements",),
    "test": ("covers", "verifies", "features"),
}

_ID = re.compile(r"[A-Z]{2,6}-\d{3,4}")


def _parse(ts: Any) -> float | None:
    try:
        return _dt.datetime.fromisoformat(str(ts)).timestamp()
    except (TypeError, ValueError):
        return None


def _record(index: Index, note_id: str | None) -> Any:
    if not note_id:
        return None
    path = index.by_id(note_id)
    return index.get(path) if path is not None else None


def _item(record: Any) -> dict[str, Any]:
    return {
        "id": record.note_id or "",
        "title": record.title or record.note_id or "",
        "status": record.status or "",
        "type": (record.note_type or "").lower(),
        "rel": record.rel_path,
    }


def _first_id(value: Any) -> str | None:
    values = value if isinstance(value, (list, tuple)) else [value]
    for v in values:
        hit = _ID.search(str(v or ""))
        if hit:
            return hit.group(0)
    return None


def _parent(index: Index, record: Any) -> Any:
    for field in PARENT_FIELDS.get((record.note_type or "").lower(), ()):
        found = _record(index, _first_id(record.frontmatter.get(field)))
        if found is not None:
            return found
    return None


def _phase(index: Index, record: Any, parent: Any) -> Any:
    if (record.note_type or "").lower() == "phase":
        return None
    for source in (record, parent):
        if source is None:
            continue
        found = _record(index, _first_id(source.frontmatter.get("phase")))
        if found is not None and (found.note_type or "").lower() == "phase":
            return found
    return None


def trail(index: Index, record: Any) -> dict[str, Any]:
    """The item, its parent and its phase, each worded as the strip shows it."""
    parent = _parent(index, record)
    phase = _phase(index, record, parent)
    return {
        "item": _item(record),
        "parent": _item(parent) if parent is not None else None,
        "phase": _item(phase) if phase is not None else None,
    }


def _feature_of(index: Index, record: Any) -> Any:
    if (record.note_type or "").lower() == "feature":
        return record
    parent = _parent(index, record)
    if parent is not None and (parent.note_type or "").lower() == "feature":
        return parent
    return None


def _written(ticket: dict[str, Any]) -> float | None:
    """When the worker last wrote or created this ticket; None for a read."""
    times = [_parse((ticket.get(how) or {}).get("last")) for how in ("write", "create")]
    times = [t for t in times if t is not None]
    return max(times) if times else None


def _choose(index: Index, session: dict[str, Any]) -> tuple[Any, str]:
    """(record, source) from the main session's own tickets, or (None, '')."""
    started = _parse(session.get("prompt_started"))
    written: list[tuple[float, Any]] = []
    for ticket in session.get("tickets") or []:
        if str(ticket.get("id") or "").upper().startswith("CHG-"):
            continue
        when = _written(ticket)
        record = _record(index, ticket.get("id"))
        if when is None or record is None:
            continue
        written.append((when, record))
    written.sort(key=lambda pair: pair[0], reverse=True)
    for when, record in written:
        if started is not None and when >= started and not statuses.is_completed(record.status):
            return record, "prompt"
    if written:
        return written[0][1], "session"
    return None, ""


def _focus_record(index: Index, focus: dict[str, Any] | None) -> Any:
    items = (focus or {}).get("items") or {}
    for slot in FOCUS_SLOTS:
        found = _record(index, (items.get(slot) or {}).get("id"))
        if found is not None:
            return found
    return None


def _agents_elsewhere(
    index: Index, session: dict[str, Any], now: dict[str, Any],
) -> dict[str, dict[str, list[dict[str, Any]]]]:
    """For each running or just-stopped agent, the phases and features its
    tickets belong to that are not the trail's (FEAT-0163 criterion 10).
    An agent with any ticket on the trail is left out: a reviewer that reads
    the Now feature and an ADR from another phase is reviewing the Now work."""
    on_trail = {
        (part or {}).get("id")
        for part in (now.get("parent"), now.get("item"))
    }
    trail_phase = (now.get("phase") or {}).get("id")
    out: dict[str, dict[str, list[dict[str, Any]]]] = {}
    for agent in [*(session.get("agents") or []), *(session.get("agents_done") or [])]:
        phases: dict[str, dict[str, Any]] = {}
        features: dict[str, dict[str, Any]] = {}
        touches_trail = False
        for ticket in agent.get("tickets") or []:
            record = _record(index, ticket.get("id"))
            if record is None:
                continue
            feature = _feature_of(index, record)
            phase = _phase(index, record, _parent(index, record))
            if record.note_id in on_trail or (feature is not None and feature.note_id in on_trail):
                touches_trail = True
            if feature is not None:
                features.setdefault(feature.note_id, _item(feature))
            if phase is not None and phase.note_id != trail_phase:
                phases.setdefault(phase.note_id, _item(phase))
        if not touches_trail and (phases or features):
            out[str(agent.get("id"))] = {
                "phases": list(phases.values()), "features": list(features.values()),
            }
    return out


def enrich_tickets(index: Index, session: dict[str, Any] | None) -> None:
    """Add each ticket's title and status from the index, in place, on the
    main session and on every agent, for the strip's tooltips (TASK-0692).
    A ticket the index does not carry (a note created in a worktree, say)
    keeps its ID alone."""
    if not isinstance(session, dict):
        return
    workers = [session, *(session.get("agents") or []), *(session.get("agents_done") or [])]
    for worker in workers:
        for ticket in worker.get("tickets") or []:
            record = _record(index, ticket.get("id"))
            if record is not None:
                ticket["title"] = record.title or ""
                ticket["status"] = record.status or ""
                ticket["rel"] = ticket.get("rel") or record.rel_path


# ---- the note each worker is on, and line 3's squares (TASK-0705) ----
#
# Line 3 of a worker card shows the tasks of the feature the worker is on,
# read from the notes (FEAT-0167, decision 7). Each square is built by
# `cockpit.PhaseSquares`, the code that builds the overview's, so a note is
# the same square on both.

#: The types the overview's phase row lists under a feature or loose.
_PHASE_CHILD_TYPES = ("task", "requirement", "issue", "test")


def _agent_choice(index: Index, agent: dict[str, Any]) -> Any:
    """The note an agent is on: the ticket it last wrote or created that is
    not finished, else the one it last wrote or created, else the one it read
    most. The Now item's rule, with every ticket inside the agent's own run,
    and reads as the last resort because a reviewer or an Explore agent
    writes nothing. A change note never counts."""
    written: list[tuple[float, Any]] = []
    read: list[tuple[int, float, Any]] = []
    for ticket in agent.get("tickets") or []:
        if str(ticket.get("id") or "").upper().startswith("CHG-"):
            continue
        record = _record(index, ticket.get("id"))
        if record is None:
            continue
        when = _written(ticket)
        if when is not None:
            written.append((when, record))
        mark = ticket.get("read") or {}
        if mark:
            read.append((int(mark.get("count") or 0), _parse(mark.get("last")) or 0.0, record))
    written.sort(key=lambda pair: pair[0], reverse=True)
    for _when, record in written:
        if not statuses.is_completed(record.status):
            return record
    if written:
        return written[0][1]
    if read:
        return max(read, key=lambda r: (r[0], r[1]))[2]
    return None


def _kind(record: Any) -> str:
    return (record.note_type or "task").lower()


def _feature_tasks(index: Index, feature: Any) -> list[Any]:
    """A feature's tasks in its `tasks:` order; one the list misses comes
    after, by ID."""
    order = {
        _first_id(entry): i for i, entry in enumerate(feature.frontmatter.get("tasks") or [])
    }
    tasks = [
        rec for rec in index.notes_by_type("task")
        if (parent := _parent(index, rec)) is not None and parent.note_id == feature.note_id
    ]
    return sorted(tasks, key=lambda r: (order.get(r.note_id, len(order)), r.note_id or ""))


def _phase_items(index: Index, phase: Any) -> list[Any]:
    """A phase's features, then its items with no feature in the phase, as the
    overview's phase row groups them."""
    features = [
        rec for rec in index.notes_by_type("feature")
        if (found := _phase(index, rec, None)) is not None and found.note_id == phase.note_id
    ]
    ids = {f.note_id for f in features}
    loose = []
    for kind in _PHASE_CHILD_TYPES:
        for rec in index.notes_by_type(kind):
            parent = _parent(index, rec)
            found = _phase(index, rec, parent)
            if found is None or found.note_id != phase.note_id:
                continue
            feature = _feature_of(index, rec)
            if feature is None or feature.note_id not in ids:
                loose.append(rec)
    return [*features, *loose]


def worker_squares(index: Index, record: Any, squares: Any) -> list[dict[str, Any]]:
    """Line 3's squares for a worker on ``record``: its feature's tasks; or,
    with no feature, its phase's features and loose items; or, with neither,
    the note alone."""
    feature = _feature_of(index, record)
    if feature is not None:
        notes = _feature_tasks(index, feature)
    else:
        phase = record if _kind(record) == "phase" else _phase(index, record, _parent(index, record))
        notes = _phase_items(index, phase) if phase is not None else [record]
    return [squares.item(rec, _kind(rec)) for rec in notes]


def enrich_workers(
    index: Index, session: dict[str, Any] | None, now: dict[str, Any] | None,
) -> None:
    """Add `on` and `squares` to the main session and to every agent, in
    place. Main is on the Now item, so the card and the context's first line
    name the same note. A worker on no note gets neither key.

    `on.title` and `on.rel` name the note for the overview's Now, in detail
    (TASK-0710). `on.phase` is the phase that note belongs to: the note's own `phase:`,
    else its parent's, or the note itself when it is a phase, else ''. The
    overview's phase list puts the worker's dot on it (FEAT-0168 decision 2,
    TASK-0709). `on.check` is the check text when the note is an issue that
    waits on your check, and absent otherwise (TASK-0809)."""
    if not isinstance(session, dict):
        return
    squares = cockpit.PhaseSquares(index)
    main = _record(index, ((now or {}).get("item") or {}).get("id"))
    workers = [
        (session, main),
        *((agent, _agent_choice(index, agent))
          for agent in [*(session.get("agents") or []), *(session.get("agents_done") or [])]),
    ]
    for worker, record in workers:
        if record is None:
            continue
        if (record.note_type or "").lower() == "phase":
            phase = record
        else:
            phase = _phase(index, record, _parent(index, record))
        worker["on"] = {
            "id": record.note_id or "", "type": _kind(record),
            "title": record.title or "", "rel": record.rel_path,
            "phase": (phase.note_id or "") if phase is not None else "",
        }
        # An issue that waits on your check says so on its worker's card
        # (TASK-0809), by the overview's rule (`owner_check.py`).
        check = issue_check(record)
        if check:
            worker["on"]["check"] = check
        worker["squares"] = worker_squares(index, record, squares)


def now_payload(index: Index, session: dict[str, Any] | None) -> dict[str, Any] | None:
    """What ``/api/cockpit/state`` serves as ``now``, or None when there is
    neither a live session's ticket nor a focus item to name."""
    block = focus_block(index)
    focus = _focus_record(index, block)
    record, source = (None, "")
    if isinstance(session, dict):
        record, source = _choose(index, session)
    if record is None:
        record, source = focus, "focus"
    if record is None:
        return None
    out: dict[str, Any] = {"source": source, **trail(index, record)}
    focus_ids = {(slot or {}).get("id") for slot in ((block or {}).get("items") or {}).values()}
    out["is_focus"] = record.note_id in focus_ids
    out["focus"] = None if out["is_focus"] or focus is None else _item(focus)
    out["agents"] = _agents_elsewhere(index, session, out) if isinstance(session, dict) else {}
    return out
