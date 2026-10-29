"""The `triage` card: an issue at triage, answered in the bar (FEAT-0177,
TASK-0781, DES-0018 round 3 scenario 10).

The card's options are the moves the server allows for an issue at `triage`
(`note_writes.HUMAN_TRANSITIONS`), read here and never listed anywhere else.
Accept is offered once per severity, because triaging an issue is deciding
how bad it is (TASK-0284): "Accept as high", then "Defer" and "Decline".

Answering with an option makes that move through `stamp_transition`, the
same status change and the same Decision record line the status row writes.
Only an answer carrying the shell's secret may make it (REQ-0026,
FEAT-0170). Accept or Decline with no option makes the plain Accept or
Decline move. Change and Reply move nothing: they are written into the note
and sent to the session, as for a question.
"""

from __future__ import annotations

from typing import Any

from . import cards as cards_mod
from . import note_writes

#: The order severities are offered in, worst first. Only the ones
#: `note_writes.SEVERITIES` accepts are offered.
SEVERITY_ORDER = ("critical", "high", "medium", "low")


def moves() -> list[dict[str, str]]:
    """The options a triage card offers, in order: `{label, to, severity}`."""
    out: list[dict[str, str]] = []
    for verb, to in note_writes.HUMAN_TRANSITIONS.get("issue", {}).get("triage", ()):
        if to == "open":
            for sev in SEVERITY_ORDER:
                if sev in note_writes.SEVERITIES:
                    out.append({"label": f"{verb} as {sev}", "to": to, "severity": sev})
        else:
            out.append({"label": verb, "to": to, "severity": ""})
    return out


def _check(raw: dict[str, Any], ctx: cards_mod.FileContext) -> dict[str, Any]:
    """A triage card names an issue at triage, and offers the server's moves."""
    path = note_writes.resolve_note(ctx.index, ctx.note_id)
    record = ctx.index.get(path)
    kind = (getattr(record, "note_type", "") or "").strip().lower()
    status = (getattr(record, "status", "") or "").strip().lower()
    if kind != "issue" or status != "triage":
        raise cards_mod.CardError(
            f"a triage card names an issue at triage; {ctx.note_id} is a {kind or 'note'} at {status or 'no status'}")
    offered = [m["label"] for m in moves()]
    sent = [str(o).strip() for o in (raw.get("options") or []) if str(o).strip()]
    if sent and sent != offered:
        raise cards_mod.CardError(
            "a triage card offers the moves the server allows at triage: " + ", ".join(offered))
    payload = dict(raw.get("payload") or {}) if isinstance(raw.get("payload"), dict) else {}
    payload["moves"] = moves()
    return payload


def _move(card: dict[str, Any]) -> dict[str, str] | None:
    """The move an answer asks for, or None for Change and Reply."""
    ans = card.get("answer") or {}
    verb = ans.get("verb")
    listed = (card.get("payload") or {}).get("moves") or moves()
    chosen = ans.get("option")
    if chosen and verb in ("accept", "decline"):
        try:
            n = int(chosen)
        except (TypeError, ValueError):
            raise cards_mod.CardError(f"option {chosen!r} is not a number") from None
        if not 1 <= n <= len(listed):
            raise cards_mod.CardError(
                f"this triage card offers {len(listed)} moves; option {n} is not one of them")
        return listed[n - 1]
    if verb == "accept":
        # The plain Accept move, with no severity.
        if any(m["to"] == "open" for m in listed):
            return {"label": "Accept", "to": "open", "severity": ""}
        return None
    if verb == "decline":
        return next((m for m in listed if m["to"] == "declined"), None)
    return None


def _answer(card: dict[str, Any], ctx: cards_mod.AnswerContext) -> dict[str, Any] | None:
    move = _move(card)
    if move is None:
        ctx.record(card)
        return ctx.deliver(card)
    if not ctx.signed:
        raise cards_mod.CardError(
            "only Edwin, from the cockpit window, may triage an issue (REQ-0026)")
    # The status row writes a Decision record line only when a reason is
    # given; an answer from the bar always leaves one, naming the move.
    said = str((card.get("answer") or {}).get("text") or "").strip()
    note_writes.stamp_transition(
        ctx.index, card["note_id"], to_status=move["to"], actor=ctx.who,
        severity=move.get("severity") or "",
        note=f"Answered in the bar: {move['label']}." + (f"\n{said}" if said else ""))
    # Re-read the note now, not when the watcher gets to it, so the overview
    # fetched the moment the answer returns no longer lists the issue
    # (ISS-0264, as the server's `_reindex` does for its own writes).
    path = ctx.index.by_id(card["note_id"])
    if path is not None:
        ctx.index.invalidate(path)
    ctx.update(moved={"to": move["to"], "severity": move.get("severity") or ""})
    return ctx.deliver(card)


cards_mod.register_kind("triage", check=_check, answer=_answer)
