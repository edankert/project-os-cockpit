"""A card for any row on the overview that waits on Edwin (FEAT-0177,
TASK-0779, DES-0018 D10).

The overview's rows come from the obligations payload (`obligations.py`), not
from the card store. Selecting a row puts its card in the bar above the
terminal, so each kind of row needs a card. `card_for_row` makes one on
request and files it in the store, so the bar answers it like any other card.

Which card a row becomes:

- A requirement, ADR, decision, design or feature to decide becomes an
  `accept` card.
- A test to run becomes a `checks` card.
- An issue at triage becomes a `triage` card, whose options are the moves the
  server allows at `triage` (`card_triage.py`).
- An agent's question is already a card. Asked for by its card ID, the row is
  that card, unchanged.

**What plugs in later.** The `accept` and `checks` kinds get their own
modules from FEAT-0174 (`card_item.py`, TASK-0771) and FEAT-0175
(`card_checks.py`, TASK-0773). Until they land, `cards.handlers` draws and
answers both as a question. When they land, nothing here changes: the kind's
`check` runs below exactly as it does when an agent files a card, and its
`answer` runs when Edwin answers.

**A row no card can answer** returns a card that is not filed: it opens the
row's note or page and offers Later only. That covers a standing document, a
release gate, the review ledger's agent requests, any type with no entry in
`ROW_KINDS`, and a row whose kind's `check` refuses it (a feature, once
TASK-0771 refuses notes with no human move). Opening it never fails.

A card made here is asked by `ASKER`, "the overview". The bar shows such a
card only while it is open from the list. Pressing Esc on it, or Later,
withdraws it (`withdraw`), so the store, and Deck reading
`GET /api/cockpit/cards`, keep no open card for a row nobody answered. The
row itself stays on the overview. Filing the same row again while its card
is open returns that card, so there is at most one per row.

Edwin asked such a card himself, by selecting the row, so its answer is
delivered to no session: it is written into the note and nothing else.
`CardStore.deliveries` leaves these cards out, so FEAT-0173's
`deliver_waiting_answers` never hands one to the next session as "an
earlier session's card".
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from . import cards as cards_mod
from . import note_writes, obligations

#: Who asked, on every card made from a row. Edwin asked it himself, so its
#: answer goes to no session (`cards.ROW_ASKER`, `CardStore.deliveries`).
ASKER = cards_mod.ROW_ASKER

#: The card kind each row type becomes. A type not here gets the Later-only
#: card. `cards.KINDS` accepts all three, so each is filed even before its
#: module exists.
ROW_KINDS: dict[str, str] = {
    "requirement": "accept",
    "adr": "accept",
    "decision": "accept",
    "design": "accept",
    "feature": "accept",
    "test": "checks",
    "issue": "triage",
}

#: The kind of the card that is not filed: the bar offers Later only.
ROW_ONLY_KIND = "row"


class RowNotFound(LookupError):
    """No overview row, and no live card, has this ID."""


def find_row(index: Any, row_id: str) -> dict[str, Any] | None:
    """The overview row with this ID, counted or resting, as the obligations
    payload serves it."""
    want = (row_id or "").strip()
    if not want:
        return None
    for item in obligations.badges_payload(index).get("items") or []:
        if str(item.get("id") or "") == want:
            return dict(item)
    return None


def note_of(index: Any, docs_root: Path, ref: str) -> tuple[str, str, float | None]:
    """The note a row names: (ID, path under docs/, mtime), or blanks."""
    text = (ref or "").strip()
    if not text:
        return "", "", None
    try:
        path = note_writes.resolve_note(index, text)
    except note_writes.WriteError:
        return "", "", None
    record = index.get(path)
    note_id = record.note_id if record is not None and record.note_id else text
    try:
        rel = path.resolve().relative_to(Path(docs_root).resolve()).as_posix()
        mtime = path.stat().st_mtime
    except (ValueError, OSError):
        return "", "", None
    return note_id, rel, mtime


def card_body(row: dict[str, Any]) -> dict[str, Any] | None:
    """What filing the row's card sends, or None when no kind answers it."""
    kind = ROW_KINDS.get(str(row.get("type") or ""))
    if kind is None or not row.get("rel"):
        return None
    row_id = str(row.get("id") or "")
    verb = str(row.get("verb") or "Decide")
    body: dict[str, Any] = {
        "kind": kind,
        "note": row_id,
        "title": f"{verb} {row_id}: {row.get('title') or row_id}",
        "session_id": "",
        "payload": {"row": {"id": row_id, "type": row.get("type"), "verb": verb}},
    }
    if kind == "triage":
        from . import card_triage

        body["options"] = [m["label"] for m in card_triage.moves()]
    return body


def row_only_card(row: dict[str, Any], reason: str = "") -> dict[str, Any]:
    """The card for a row no kind answers: it opens the row's note or page
    and offers Later only. Not filed; its `card_id` is empty."""
    row_id = str(row.get("id") or "")
    target = str(row.get("rel") or row.get("action") or row.get("url") or "")
    verb = str(row.get("verb") or "Open")
    return {
        "card_id": "",
        "kind": ROW_ONLY_KIND,
        "note_id": row_id or verb,
        "note_rel": target,
        "title": f"{verb} {row_id}: {row.get('title') or row_id}" if row_id else str(row.get("title") or verb),
        "body": reason or ("The bar cannot answer this kind of item yet. "
                           "Open it to act on it there, or put it off with Later."),
        "passage": {},
        "options": [],
        "parts": [],
        "asked_by": ASKER,
        "status": "open",
        "row": {"id": row_id, "type": row.get("type"), "verb": verb},
    }


def card_for_row(row_id: str, *, index: Any, docs_root: Path,
                 store: cards_mod.CardStore) -> dict[str, Any]:
    """The card for one overview row: `{card, filed, reason}`.

    A live card asked for by its own ID is returned as it is. Otherwise the
    row is looked up in the obligations payload and its card filed; filing
    the same row again returns the same open card. Raises `RowNotFound` when
    neither exists.
    """
    want = (row_id or "").strip()
    own = store.get(want) if want else None
    if own is not None and own.get("status") in cards_mod.LIVE:
        return {"card": own, "filed": True, "reason": ""}
    row = find_row(index, want)
    if row is None:
        raise RowNotFound(f"nothing on the overview is called {want!r}")
    body = card_body(row)
    if body is None:
        return {"card": row_only_card(row), "filed": False, "reason": "no card kind answers this row"}
    note_id, rel, mtime = note_of(index, docs_root, body["note"])
    if not note_id:
        return {"card": row_only_card(row), "filed": False, "reason": f"{want} is not a note"}
    try:
        check = cards_mod.handlers(body["kind"]).check
        if check is not None:
            payload = check(body, cards_mod.FileContext(
                index=index, docs_root=Path(docs_root), note_id=note_id, note_rel=rel))
            if payload is not None:
                body = {**body, "payload": payload}
        card = store.file(body, note_id=note_id, note_rel=rel, note_mtime=mtime, asked_by=ASKER)
    except cards_mod.CardError as exc:
        return {"card": row_only_card(row, f"The bar cannot answer this yet: {exc}. "
                                           "Open it to act on it there, or put it off with Later."),
                "filed": False, "reason": str(exc)}
    return {"card": card, "filed": True, "reason": ""}


def withdraw(card_id: str, *, store: cards_mod.CardStore) -> dict[str, Any] | None:
    """Close a row's card that was left unanswered, writing nothing into its
    note. Returns the card, or None when it was already finished. Refuses a
    card the overview did not ask for, so an agent's question is never
    withdrawn by leaving it."""
    want = (card_id or "").strip()
    card = store.get(want) if want else None
    if card is None:
        raise cards_mod.CardError(f"no card {want!r}")
    if card.get("asked_by") != ASKER:
        raise cards_mod.CardError(
            f"card {want} was asked by {card.get('asked_by') or 'an agent'}, not the overview; "
            "only a row's own card is withdrawn by leaving it")
    return store.finish(want, "withdrawn")
