"""A question left unanswered for 24 hours lapses into the assumption the
agent stated with it (FEAT-0178, DES-0018 D2).

**Edwin confirmed this reading of D2 on 2026-10-29 ("yes").** His first
answer was "go with the suggestion", and DES-0018 named no suggestion, so the
main session wrote its reading down and asked: lapse after 24 hours into the
stated assumption, never for a permission prompt, anything destructive or a
judgment reserved for Edwin. `LAPSE_ENABLED` still turns the whole thing off.

**What is typed into a session is fixed wording.** A card is filed without
the shell's secret, so its title and assumption are an agent's words, and it
can name any session. The message a lapse delivers therefore carries only the
card's ID and its note's ID, which the sidecar checked when the card was
filed; the session reads the assumption in the note.

The 24 hours are not set here. They are `escalation.DEFAULT_POLICY["question"]`
(FEAT-0076), the one place a kind's timeout is decided. This module is the
code that applies that rule to cards, which nothing did before.

A card lapses only when all of these hold. Each is a separate check below, so
a test can remove one and watch it fail:

* it is still waiting (open, or put away with Later);
* it carries an assumption (an agent that stated none gets no lapse);
* it is not a permission prompt, whatever the policy table says;
* it is not an `accept` card, which asks for a human-owned transition
  (REQ-0026);
* it is not marked `destructive` or `reserved`;
* its kind's policy has a timeout and a default, and the card is older than
  the timeout, counted from when it was filed (Later does not restart it).

This module registers no card kind: its name starts with `card_` so
`cards._load_kinds` imports it, and that import must do nothing but define
these functions.
"""

from __future__ import annotations

import datetime as _dt
import logging
from typing import Any, Callable

from . import cards as cards_mod
from . import escalation

log = logging.getLogger("project_os_cockpit.card_lapse")

#: The off switch. True is how the lapse ships (TASK-0782); False makes
#: `sweep` do nothing and `why_not` say so.
LAPSE_ENABLED = True

#: How often the timer in `server` looks for cards that are due.
SWEEP_SECONDS = 60

#: Said on every lapse's Decision record line and in the message to the agent.
RESTS_ON = "This lapse follows DES-0018 D2, which Edwin confirmed on 2026-10-29."

#: Kinds that never lapse, with the reason in words. Checked before the
#: policy table, so a policy line added later cannot make them lapse.
NEVER_LAPSE_KINDS: dict[str, str] = {
    "permission": "a permission prompt asks to act outside the record; it waits",
    "accept": "it asks Edwin for a human-owned transition (REQ-0026); it waits",
}


def timeout_hours(kind: str, policy: dict[str, dict[str, Any]] | None = None) -> float | None:
    """The hours a card of this kind waits before it lapses, from
    `escalation.DEFAULT_POLICY`; None when the kind has no lapse."""
    table = policy if policy is not None else escalation.DEFAULT_POLICY
    line = table.get(kind)
    if not line or not line.get("default"):
        return None
    hours = line.get("timeout_hours")
    return float(hours) if hours is not None else None


def why_not(card: dict[str, Any], *, now: _dt.datetime | None = None,
            policy: dict[str, dict[str, Any]] | None = None,
            enabled: bool | None = None) -> str | None:
    """Why this card does not lapse now, in words; None when it lapses."""
    on = LAPSE_ENABLED if enabled is None else enabled
    if not on:
        return "the lapse is switched off"
    if card.get("status") not in cards_mod.LIVE:
        return "it is not waiting"
    if not str(card.get("assumption") or "").strip():
        return "the agent stated no assumption"
    kind = str(card.get("kind") or "question")
    if kind in NEVER_LAPSE_KINDS:
        return NEVER_LAPSE_KINDS[kind]
    if card.get("destructive"):
        return "it is marked destructive"
    if card.get("reserved") or kind in escalation.RESERVES_JUDGMENT:
        return "the judgment is reserved for Edwin"
    hours = timeout_hours(kind, policy)
    if hours is None:
        return f"a {kind} card has no lapse policy"
    filed = cards_mod._parse(card.get("created"))
    if filed is None:
        return "it has no filing time, so it cannot be aged"
    now = now or cards_mod._now()
    if (now - filed).total_seconds() < hours * 3600:
        return f"it is under {hours:g} hours old"
    return None


def record_text(card: dict[str, Any], hours: float) -> str:
    """The Decision record line for a lapse."""
    return (f"{card.get('title')}\n→ Lapsed: no answer in {hours:g} hours, so the agent went on "
            f"with its stated assumption: {card.get('assumption')}\n{RESTS_ON} "
            f"It can still be overturned with an answer.")


def delivery_text(card: dict[str, Any], hours: float) -> str:
    """What a session is told when a card lapses: the session that asked, or
    a later one (`cards.delivery_text` puts "An earlier session in this
    project filed this card." in front of it for a later one)."""
    # Only the two IDs, never the card's title or assumption: those are an
    # unsigned agent's words, and this text is typed into a Claude session.
    # No "your card": the same words must read right to a session that did
    # not file the card.
    return (f"No answer came in {hours:g} hours to card {card.get('card_id')} in the cockpit "
            f"about {card.get('note_id')}, so it lapsed into the assumption the agent stated with it. "
            f"Read it under \"Decision record\" in {card.get('note_id')} and go on with it. "
            f"This is not an answer from Edwin, and he can still overturn it.")


def sweep(store: "cards_mod.CardStore", *, record: Callable[[dict[str, Any], str], None],
          deliver: Callable[[dict[str, Any]], Any] | None = None,
          now: _dt.datetime | None = None,
          policy: dict[str, dict[str, Any]] | None = None,
          enabled: bool | None = None) -> list[dict[str, Any]]:
    """Lapse every card that is due; return the cards as they now are.

    `record(card, text)` writes the Decision record line. The card is closed
    first, so two sweeps cannot lapse it twice, and put back if the note
    cannot be written: a lapse with no line in the note would be a decision
    nobody can find. `deliver(card)` tells the session that asked; it is the
    cockpit's own act, so it is not held to the signed-answer rule (TASK-0782).

    When the note cannot be written the card is put back, but only if Edwin
    has not answered it meanwhile (`CardStore.revert_lapse`). The failure is
    written on the card as `lapse_error` and logged the first time only, so a
    renamed note shows once instead of every minute (TASK-0788).
    """
    now = now or cards_mod._now()
    done: list[dict[str, Any]] = []
    for card in store.all():
        if why_not(card, now=now, policy=policy, enabled=enabled) is not None:
            continue
        hours = timeout_hours(str(card.get("kind") or "question"), policy) or 0.0
        closed = store.finish(card["card_id"], "lapsed")
        if closed is None:
            continue
        lapse = {"at": cards_mod._iso(now), "hours": hours, "assumption": card.get("assumption"),
                 "rests_on": RESTS_ON, "delivery_text": delivery_text(card, hours)}
        closed = store.update(card["card_id"], lapse=lapse) or closed
        try:
            record(closed, record_text(closed, hours))
        except Exception as exc:  # noqa: BLE001 - any failure to write puts the card back
            if store.revert_lapse(card["card_id"], str(card.get("status"))):
                first = not card.get("lapse_error")
                store.update(card["card_id"], lapse_error={
                    "at": cards_mod._iso(now), "message": f"{type(exc).__name__}: {exc}"})
                if first:
                    log.warning("card %s could not lapse: its note %s was not written (%s: %s); "
                                "retrying each sweep, logged once", card["card_id"],
                                card.get("note_id"), type(exc).__name__, exc)
            continue
        if card.get("lapse_error"):
            closed = store.update(card["card_id"], lapse_error=None) or closed
        if deliver is not None:
            closed = deliver(closed) or closed
        done.append(closed)
    return done


def unanswered(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Lapsed cards Edwin has not answered since, oldest first."""
    out = [c for c in items if c.get("status") == "lapsed" and c.get("lapse") and not c.get("answer")]
    return sorted(out, key=lambda c: str((c.get("lapse") or {}).get("at") or ""))
