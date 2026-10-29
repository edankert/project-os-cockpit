"""A design round, judged from the bar (FEAT-0174, TASK-0772, DES-0018
"Everything stays in the cockpit").

An agent files a `design` card naming a DES note, its round's HTML page and
the round's boards. The bar frames the page in the centre pane, as the viewer
does today (ADR-0042), so no step opens a web browser. Edwin picks a board and
pins numbered comments to boards; Send writes one line under the design's
"Revisions" and sends the chosen board and every comment, with its board, to
the session that asked.

**A comment's board is FEAT-0069's anchor.** A comment is pinned to a named
board, never to a coordinate; the anchor is `review.normalise_anchor`'s
`{"variant": <board>}`, the same allow-list FEAT-0069's annotations use.

**Where the click lands.** The framed page is sandboxed and cannot reach the
cockpit, so a click inside it pins nothing yet. A comment is pinned from the
board's button in the bar. A message from the frame to the window is the
channel FEAT-0176's ADR (ADR-0046) decides; once it exists, a click on a board
in the page can pin the same comment.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from . import cards as cards_mod
from . import note_writes
from . import review as review_mod

MAX_BOARDS = 9
MAX_COMMENTS = 50
MAX_COMMENT = 1000
PAGE_SUFFIXES = (".html", ".htm")


def _record(index: Any, note_id: str) -> Any:
    try:
        path = note_writes.resolve_note(index, note_id)
    except note_writes.WriteError as exc:
        raise cards_mod.CardError(exc.message) from None
    return index.get(path)


def _page(raw: dict[str, Any], record: Any, ctx: cards_mod.FileContext) -> str:
    """The round's page as a path under docs/. Named on the card (`page`,
    docs-relative or beside the note), or the note's own `asset:`."""
    payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    named = str(payload.get("page") or raw.get("page") or "").strip()
    if not named:
        named = str((record.frontmatter or {}).get("asset") or "").strip() if record else ""
    if not named:
        raise cards_mod.CardError(
            f"a design card names its round's HTML page (page), and {ctx.note_id} has no asset")
    root = ctx.docs_root.resolve()
    beside = Path(ctx.note_rel).parent
    for candidate in (Path(named.lstrip("/")), beside / named):
        try:
            full = (root / candidate).resolve()
            rel = full.relative_to(root).as_posix()
        except (OSError, ValueError):
            continue
        if full.suffix.lower() in PAGE_SUFFIXES and full.is_file():
            return rel
    raise cards_mod.CardError(f"{named!r} is not an HTML page under docs/ for {ctx.note_id}'s round")


def _boards(raw: dict[str, Any]) -> list[str]:
    payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    given = payload.get("boards", raw.get("boards"))
    if not isinstance(given, list):
        given = []
    out: list[str] = []
    for b in given:
        name = " ".join(str(b or "").split())[:80]
        if name and name not in out:
            out.append(name)
    if not out:
        raise cards_mod.CardError('a design card names the round\'s boards (boards: ["A", "B"])')
    if len(out) > MAX_BOARDS:
        raise cards_mod.CardError(f"a round has at most {MAX_BOARDS} boards in the bar")
    return out


def check(raw: dict[str, Any], ctx: cards_mod.FileContext) -> dict[str, Any]:
    record = _record(ctx.index, ctx.note_id)
    note_type = (getattr(record, "note_type", "") or "").lower()
    if note_type != "design":
        raise cards_mod.CardError(f"a design card names a DES note; {ctx.note_id} is a {note_type or 'note'}")
    return {"page": _page(raw, record, ctx), "boards": _boards(raw)}


def _board(boards: list[str], value: Any, what: str) -> str:
    try:
        n = int(value)
    except (TypeError, ValueError):
        raise cards_mod.CardError(f"{what} {value!r} is not a board number") from None
    if not 1 <= n <= len(boards):
        raise cards_mod.CardError(f"this round has {len(boards)} boards; {what} {n} is not one")
    return boards[n - 1]


def comments(boards: list[str], given: Any) -> list[dict[str, Any]]:
    """Numbered comments, each pinned to a board by FEAT-0069's anchor."""
    if given in (None, ""):
        return []
    if not isinstance(given, list):
        raise cards_mod.CardError("comments must be a list")
    if len(given) > MAX_COMMENTS:
        raise cards_mod.CardError(f"at most {MAX_COMMENTS} comments in one round")
    out = []
    for c in given:
        c = c if isinstance(c, dict) else {}
        text = " ".join(str(c.get("text") or "").split())[:MAX_COMMENT]
        if not text:
            raise cards_mod.CardError(f"comment {len(out) + 1} has no words")
        board = _board(boards, c.get("board"), f"comment {len(out) + 1}'s board")
        out.append({"n": len(out) + 1, "board": board, "text": text,
                    "anchor": review_mod.normalise_anchor({"variant": board})})
    return out


def _who(card: dict[str, Any]) -> str:
    by = str((card.get("answer") or {}).get("by") or "")
    return "Edwin" if by.startswith("user:") else (by or "an agent")


def _plural(n: int, word: str) -> str:
    return f"{n} {word}{'' if n == 1 else 's'}"


def answer(card: dict[str, Any], ctx: cards_mod.AnswerContext) -> dict[str, Any] | None:
    ans = dict(card.get("answer") or {})
    verb = ans.get("verb")
    if verb not in ("accept", "change"):
        # Decline and Reply are a question's: a Decision record line, then
        # the session is told.
        ctx.record(card)
        return ctx.deliver(card)

    p = card.get("payload") or {}
    boards = [str(b) for b in p.get("boards") or []]
    sent = ans.get("payload") or {}
    pinned = comments(boards, sent.get("comments"))
    chosen = sent.get("board")
    board = _board(boards, chosen, "board") if chosen not in (None, "") else ""
    if verb == "accept" and not board:
        raise cards_mod.CardError("Send needs a chosen board; pick one, or send the round back with Change")
    note_id = str(card["note_id"])
    page = str(p.get("page") or "")
    words = str(ans.get("text") or "")
    tail = f"(card {card.get('card_id')}, answered by {ctx.who})"
    if verb == "accept":
        line = (f"Board {board} chosen in the cockpit, with {_plural(len(pinned), 'comment')}; "
                f"sent to the agent for the next round {tail}.")
        head = f"{_who(card)} chose board {board} of {note_id}'s round ({page}) in the cockpit"
    else:
        lean = f", leaning to board {board}" if board else ""
        line = (f"Sent back for another round in the cockpit{lean}, with {_plural(len(pinned), 'comment')}: "
                f"{words} {tail}.")
        head = f"{_who(card)} sent {note_id}'s round ({page}) back for another round in the cockpit{lean}"
    note_writes.append_revision(ctx.index, note_id, reason=line)
    listed = "\n".join(f"{c['n']}. [board {c['board']}] {c['text']}" for c in pinned) or "(none)"
    prompt = (f"{head} (card {card.get('card_id')}): {card.get('title')}\n"
              + (f"What to change: {words}\n" if words else "")
              + f"Comments, each with its board:\n{listed}\n"
              f"A line is written under \"Revisions\" in {note_id}. Draw the next round from this.")
    now = ctx.update(answer={**ans, "prompt": prompt, "board": board, "comments": pinned})
    return ctx.deliver(now or card) or now


cards_mod.register_kind("design", check=check, answer=answer)
