"""A whole item, accepted or sent back from the bar (FEAT-0174, TASK-0771,
DES-0018 round 3 scenario 5).

A card of kind `accept` asks Edwin to judge a whole note: a requirement, an
ADR, a design or an issue at triage. **The moves are the status row's**: the
card offers what `note_writes.legal_actions` offers for the note's type and
status, which is what `GET /api/notes/actions` returns. The bar holds no list
of statuses (REQ-0026).

Each move is shown under one of the five answers: Accept for the forward move
(`Approve` or `Accept` in `HUMAN_TRANSITIONS`), Decline for the terminal one
(`Decline` or `Supersede`), and any other move, such as an issue's `Defer`,
as one of the card's own options. Defer is not Later: Later puts the card
away and changes nothing, Defer writes `deferred`.

- **Accept and Decline** go through `stamp_transition`, so they make the
  status row's change and its Decision record line, and only with Edwin's
  signature (FEAT-0170): an unsigned answer leaves the card open.
- **Change** sends the item back. It needs one line, which is written as a
  Decision record line and delivered to the session.
- **A feature at review** (reading (a), assumed until Edwin answers FEAT-0174's
  open question): Accept records Edwin's review verdict and asks the agent to
  close the feature out. It moves no status; `done` stays the agent's.
- A card for a note with no human move today is refused when it is filed.
"""

from __future__ import annotations

from typing import Any

from . import cards as cards_mod
from . import note_writes

#: Which of the five answers each status-row verb is shown under. Every other
#: verb is the card's own option. Both words of each pair are here so the
#: mapping holds before and after TASK-0760 renames Approve and Supersede.
ANSWER_OF_VERB = {
    "accept": "accept", "approve": "accept",
    "decline": "decline", "supersede": "decline",
}


def _state(index: Any, note_id: str) -> tuple[str, str]:
    """The note's type and status, as the index has them now."""
    try:
        path = note_writes.resolve_note(index, note_id)
    except note_writes.WriteError as exc:
        raise cards_mod.CardError(exc.message) from None
    record = index.get(path)
    if record is None:
        raise cards_mod.CardError(f"{note_id} is not a note this index knows")
    return (record.note_type or "").strip().lower(), (record.status or "").strip().lower()


def at_review(note_type: str, status: str) -> bool:
    return note_type == "feature" and status == "review"


def moves(note_type: str, status: str) -> list[dict[str, Any]]:
    """The status row's moves for this note, each with the answer it is
    shown under: `accept`, `decline` or `option`."""
    return [
        {"verb": a["verb"], "to": a["to"], "confirm": bool(a.get("confirm")),
         "answer": ANSWER_OF_VERB.get(str(a["verb"]).lower(), "option")}
        for a in note_writes.legal_actions(note_type, status)
    ]


def check(raw: dict[str, Any], ctx: cards_mod.FileContext) -> dict[str, Any]:
    note_type, status = _state(ctx.index, ctx.note_id)
    if at_review(note_type, status):
        return {"type": note_type, "status": status, "moves": [], "review": True}
    offered = moves(note_type, status)
    if not offered:
        raise cards_mod.CardError(
            f"{ctx.note_id} is a {note_type or 'note'} at {status or 'no status'!r}: the cockpit offers "
            "no human move for it today, so there is nothing to accept or send back (REQ-0026)")
    return {"type": note_type, "status": status, "moves": offered, "review": False}


def _who(card: dict[str, Any]) -> str:
    by = str((card.get("answer") or {}).get("by") or "")
    return "Edwin" if by.startswith("user:") else (by or "an agent")


def _record_text(card: dict[str, Any]) -> str:
    asker = card.get("asked_by") or "an agent"
    words = str((card.get("answer") or {}).get("text") or "")
    return f"Answered in the bar, asked by {asker}: {card.get('title')}" + (f"\n→ {words}" if words else "")


def _signed(ctx: cards_mod.AnswerContext, does: str) -> None:
    """Refuse an unsigned answer, naming what it would have done: a feature
    at review records a verdict and moves no status (TASK-0804)."""
    if not ctx.signed:
        raise cards_mod.CardError(
            f"only Edwin's answer, signed by the cockpit window, {does} (FEAT-0170); "
            "this answer was not signed")


def answer(card: dict[str, Any], ctx: cards_mod.AnswerContext) -> dict[str, Any] | None:
    ans = dict(card.get("answer") or {})
    verb = ans.get("verb")
    note_id = str(card["note_id"])

    if verb in ("change", "reply"):
        # Sent back: one line, written into the note and sent to the session.
        ctx.record(card)
        return ctx.deliver(card)

    note_type, status = _state(ctx.index, note_id)
    _signed(ctx, "records a review verdict" if at_review(note_type, status) else "moves a status")

    if at_review(note_type, status):
        if verb != "accept":
            raise cards_mod.CardError(
                f"{note_id} is a feature at review: accept it, or send it back with Change")
        result = note_writes.record_human_review(ctx.index, note_id, reviewer=ctx.who,
                                                 note=_record_text(card))
        kept = (f"Its review verdict was already {result['review_verdict']!r} and is kept; "
                if result["kept"] else "Your review verdict, approved, is in its frontmatter; ")
        prompt = (f"{_who(card)} accepted {note_id} at review in the cockpit (card {card.get('card_id')}): "
                  f"{card.get('title')}\n{kept}the acceptance is under \"Decision record\".\n"
                  f"Close {note_id} out now: the close-out skill moves it to done once its tests and gates pass. "
                  "The cockpit has not changed its status.")
        now = ctx.update(answer={**ans, "prompt": prompt})
        return ctx.deliver(now or card) or now

    offered = moves(note_type, status)
    wanted = str((ans.get("payload") or {}).get("move") or "").strip().lower()
    if verb == "accept" and wanted:
        move = next((m for m in offered if m["verb"].lower() == wanted and m["answer"] == "option"), None)
        if move is None:
            raise cards_mod.CardError(f"{note_id} at {status!r} offers no move {wanted!r} now")
    else:
        move = next((m for m in offered if m["answer"] == verb), None)
        if move is None:
            raise cards_mod.CardError(
                f"{note_id} is a {note_type} at {status!r}; it offers no {verb} move now"
                + (f" (offered: {', '.join(m['verb'] for m in offered)})" if offered else ""))
    note_writes.stamp_transition(ctx.index, note_id, to_status=move["to"], actor=ctx.who,
                                 note=_record_text(card))
    words = f" — {ans['text']}" if ans.get("text") else ""
    prompt = (f"{_who(card)} answered your card in the cockpit about {note_id} (card {card.get('card_id')}): "
              f"{card.get('title')}\n{move['verb']}: {note_id} moved from {status} to {move['to']}{words}.\n"
              f"It is written into {note_id} under \"Decision record\".")
    now = ctx.update(answer={**ans, "prompt": prompt, "move": move["verb"], "to": move["to"]})
    return ctx.deliver(now or card) or now


cards_mod.register_kind("accept", check=check, answer=answer)
