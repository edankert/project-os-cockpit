"""A proposed edit to a note, judged from the bar (FEAT-0174, TASK-0769 and
TASK-0770, DES-0018 D5).

An agent files an `edit` card with the note's old text and the new text it
proposes. While the card shows, the note above draws the change as a tracked
change (`bar-edit.ts`); the file on disk does not change.

**The agent applies an accepted edit, not the cockpit** (Edwin, D5). Accept
sends the session that asked a prompt naming the note, the old text and the
new text. The card then waits, "accepted, waiting for the edit", and closes
once the note contains the new text. Decline writes a Decision record line and
leaves the text alone. Change sends Edwin's words back as a revised proposal.

The card's `payload` holds the edit and its state:

- `old`, `new`: the texts, exactly as the note's file has them.
- `new_seen`, `old_seen`: how often the new and the old text were in the
  note when the card was filed, so a new text that is a common phrase does
  not close the card before the agent has done anything, and a new text that
  is part of the old one (words cut) still closes it (`applied`).
- `state`: `proposed`; `gone` when the old text is no longer in the note
  (it moved or was edited after the card was filed, FEAT-0174 open question
  2), in which case the bar says so and draws nothing; `waiting` once
  accepted; `applied` once the note matches.
"""

from __future__ import annotations

from typing import Any

from . import cards as cards_mod
from . import note_writes

#: How long either text may be. An edit is a passage, not a rewrite.
MAX_EDIT = 4000
#: How much of each text a Decision record line quotes.
QUOTE_CHARS = 600


def _texts(raw: dict[str, Any]) -> tuple[Any, Any]:
    """The old and new texts, from `payload` or from the card's top level
    (`cockpit ask --json` may send either)."""
    payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    old = payload.get("old", raw.get("old"))
    new = payload.get("new", raw.get("new"))
    return old, new


def _read(docs_root: Any, note_rel: str) -> str:
    try:
        return (docs_root / note_rel).read_text(encoding="utf-8")
    except OSError as exc:
        raise cards_mod.CardError(f"the note cannot be read: {exc}") from None


def applied(text: str, payload: dict[str, Any]) -> bool:
    """Whether the note now holds the proposal.

    Filing counts how often each text was already in the note (`new_seen`,
    `old_seen`), because a text can be in the note before the agent does
    anything. A card filed before `old_seen` existed has the one old text the
    filing required, so `old_seen` defaults to 1.

    - A deletion (`new` empty): the old text is gone.
    - The new text is part of the old (words cut): the new text was counted
      at filing inside the old one, so its count cannot rise. The edit is
      applied once the old text is gone and the new text has not been lost.
    - The old text is part of the new (words added): the old text stays, so
      only the new text's count can show it rising.
    - Any other rewording: the new text's count rose and the old text is gone.
    """
    new = str(payload.get("new") or "")
    old = str(payload.get("old") or "")
    new_seen = int(payload.get("new_seen") or 0)
    old_seen = int(payload.get("old_seen") or 1)
    if not new:
        return old not in text
    if new in old:
        return text.count(old) < old_seen and text.count(new) >= new_seen
    if old in new:
        return text.count(new) > new_seen
    return text.count(new) > new_seen and text.count(old) < old_seen


def check(raw: dict[str, Any], ctx: cards_mod.FileContext) -> dict[str, Any]:
    old, new = _texts(raw)
    if not isinstance(old, str) or not old.strip():
        raise cards_mod.CardError("an edit card needs the old text: the passage as the note has it now (old)")
    if new is None:
        raise cards_mod.CardError("an edit card needs the new text (new); an empty string deletes the passage")
    if not isinstance(new, str):
        raise cards_mod.CardError("the new text must be a string")
    if len(old) > MAX_EDIT or len(new) > MAX_EDIT:
        raise cards_mod.CardError(f"an edit is at most {MAX_EDIT} characters on each side")
    if old == new:
        raise cards_mod.CardError("the new text is the same as the old; there is nothing to judge")
    text = _read(ctx.docs_root, ctx.note_rel)
    found = text.count(old)
    if found == 0:
        raise cards_mod.CardError(
            f"the old text is not in {ctx.note_id}; quote it exactly as the note's file has it")
    if found > 1:
        raise cards_mod.CardError(
            f"the old text appears {found} times in {ctx.note_id}; quote enough of it to name one place")
    return {"old": old, "new": new, "new_seen": text.count(new) if new else 0,
            "old_seen": found, "state": "proposed"}


def changed(card: dict[str, Any], text: str | None, store: cards_mod.CardStore) -> dict[str, Any] | None:
    """The note changed: close an accepted edit the agent has applied, and say
    whether a proposed edit's old text is still there to be drawn."""
    payload = dict(card.get("payload") or {})
    state = payload.get("state") or "proposed"
    if text is None:
        # The note is gone from its path (deleted, or moved): there is nothing
        # left to draw or to apply, so the card is withdrawn and says why
        # (the review of FEAT-0174). The sidecar passes None only when the
        # note is still missing half a second after it was first found
        # missing, so an editor that saves by deleting the file and writing
        # it again does not withdraw the card (TASK-0795).
        store.update(card["card_id"], payload={**payload, "state": "note-gone",
                                               "note_gone": cards_mod._iso(cards_mod._now())})
        return store.finish(card["card_id"], "withdrawn")
    if state == "waiting":
        if not applied(text, payload):
            return None
        store.update(card["card_id"], payload={**payload, "state": "applied",
                                               "applied": cards_mod._iso(cards_mod._now())})
        return store.finish(card["card_id"], "answered")
    now = "proposed" if str(payload.get("old") or "") in text else "gone"
    if now == state:
        return None
    return store.update(card["card_id"], payload={**payload, "state": now})


def _who(card: dict[str, Any]) -> str:
    by = str((card.get("answer") or {}).get("by") or "")
    return "Edwin" if by.startswith("user:") else (by or "an agent")


def _block(label: str, text: str) -> str:
    return f"----- {label} -----\n{text}\n----- end of {label} -----"


def accept_prompt(card: dict[str, Any]) -> str:
    """What the session that asked is told to do once Edwin accepts."""
    p = card.get("payload") or {}
    new = str(p.get("new") or "")
    closes = ("the card closes when the note contains the new text" if new
              else "the card closes when the old text is gone from the note")
    return (
        f"{_who(card)} accepted your proposed edit to {card.get('note_id')} in the cockpit "
        f"(card {card.get('card_id')}): {card.get('title')}\n"
        f"Apply it now. In docs/{card.get('note_rel')}, replace the old text with the new text, exactly.\n"
        f"{_block('old text', str(p.get('old') or ''))}\n"
        f"{_block('new text', new)}\n"
        f"The cockpit has not changed the note; {closes}."
    )


def change_prompt(card: dict[str, Any]) -> str:
    words = str((card.get("answer") or {}).get("text") or "")
    return (
        f"{_who(card)} asked you to revise your proposed edit to {card.get('note_id')} in the cockpit "
        f"(card {card.get('card_id')}): {card.get('title')}\n"
        f"What to change: {words}\n"
        f"The note is unchanged. File a revised edit card (kind edit) with the old text and your new text."
    )


def _quote(text: str) -> str:
    one = " ".join(text.split())
    return one if len(one) <= QUOTE_CHARS else one[:QUOTE_CHARS - 1] + "…"


def answer(card: dict[str, Any], ctx: cards_mod.AnswerContext) -> dict[str, Any] | None:
    ans = dict(card.get("answer") or {})
    verb = ans.get("verb")
    payload = dict(card.get("payload") or {})
    if payload.get("state") == "waiting":
        # An accepted edit takes only Later, which never reaches here. Any
        # other answer is set aside: the acceptance and its prompt stay, so
        # the session can still be told (FEAT-0173's next-session rule).
        return ctx.update(status="open", answer=payload.get("accepted_answer"))
    text = _read(ctx.docs_root, str(card.get("note_rel") or ""))

    if verb == "accept":
        if applied(text, payload):
            # The note already says what was proposed: nothing to ask for.
            return ctx.update(payload={**payload, "state": "applied"})
        if str(payload.get("old") or "") not in text:
            raise cards_mod.CardError(
                f"the old text is no longer in {card.get('note_id')}, so there is nothing to apply; "
                "Decline the edit, or ask for a new one with Change")
        accepted = {**ans, "prompt": accept_prompt(card)}
        now = ctx.update(status="open",
                         payload={**payload, "state": "waiting", "accepted_answer": accepted},
                         answer=accepted)
        # The card stays live until the note matches; if the agent applied
        # the edit between filing and Accept, `changed` closes it on the next
        # write, and the check above already closed it.
        return ctx.deliver(now or card) or now

    if verb in ("change", "reply"):
        now = ctx.update(answer={**ans, "prompt": change_prompt(card)})
        return ctx.deliver(now or card) or now

    if verb == "decline":
        asker = card.get("asked_by") or "an agent"
        old, new = str(payload.get("old") or ""), str(payload.get("new") or "")
        record = (f"{card.get('title')}\n"
                  + (f"Proposed: replace “{_quote(old)}” with “{_quote(new)}”" if new
                     else f"Proposed: delete “{_quote(old)}”")
                  + (f"\n→ {ans['text']}" if ans.get("text") else ""))
        note_writes.append_decision(ctx.index, str(card["note_id"]),
                                    verb=f"Declined a proposed edit, asked by {asker}",
                                    actor=ctx.who, text=record)
        return ctx.deliver(card)

    raise cards_mod.CardError(f"{verb!r} is not an answer an edit card takes")


cards_mod.register_kind("edit", check=check, answer=answer, changed=changed)
