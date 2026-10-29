"""The `widget` card: an agent's own HTML page, framed in the bar (FEAT-0176,
[[ADR-0046]]).

An agent files a widget card with `cockpit ask --widget <file>`. The bar
frames that file with `sandbox="allow-scripts"`, and a click in the page can
only propose an answer to the cockpit window. Edwin sends it with the
cockpit's own Send button, which answers the card with Accept and the
proposed text.

This module does two things on the sidecar:

- **Filing.** The page must be an HTML file inside the project's `docs/`,
  because the bar frames it through `/framed/<path>`, which serves only
  `docs/`. A path outside it, a missing file and a file that is not HTML are
  refused. The card keeps the path relative to `docs/` in
  `payload["widget"]`.
- **Answering.** Send is an Accept whose text is the proposal shown beside
  it. An Accept with no text would record that Edwin accepted nothing in
  particular, so it is refused and the card stays open. Every other answer
  is recorded and delivered as a question's is.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from . import cards

#: The files a widget may be. The bar frames them; anything else would show
#: as text or download.
WIDGET_SUFFIXES = (".html", ".htm")


def _resolve(raw_path: str, docs_root: Path) -> Path | None:
    """The widget's file, if `raw_path` names one inside `docs_root`.

    Accepted spellings: an absolute path (what the CLI sends), a path
    relative to `docs/`, or one starting `docs/`. Resolved before the
    containment check, so `..` and a symlink out of `docs/` both fail.
    """
    root = docs_root.resolve()
    text = raw_path.strip()
    if not text:
        return None
    given = Path(text)
    candidates = [given] if given.is_absolute() else [root / given]
    if not given.is_absolute() and given.parts[:1] == ("docs",):
        candidates.append(root / Path(*given.parts[1:]))
    for candidate in candidates:
        target = candidate.resolve()
        try:
            target.relative_to(root)
        except ValueError:
            continue
        if target.is_file():
            return target
    return None


def check(raw: dict[str, Any], ctx: cards.FileContext) -> dict[str, Any]:
    payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    named = str(payload.get("widget") or raw.get("widget") or "").strip()
    if not named:
        raise cards.CardError("a widget card needs its page: --widget <an HTML file under docs/>")
    target = _resolve(named, ctx.docs_root)
    if target is None:
        raise cards.CardError(
            f"a widget must be a file inside this project's docs/; {named!r} is not one")
    if target.suffix.lower() not in WIDGET_SUFFIXES:
        raise cards.CardError(f"a widget must be an HTML file; {named!r} is not")
    rel = target.relative_to(ctx.docs_root.resolve()).as_posix()
    return {**payload, "widget": rel}


def answer(card: dict[str, Any], ctx: cards.AnswerContext) -> dict[str, Any] | None:
    given = card.get("answer") or {}
    if given.get("verb") == "accept" and not str(given.get("text") or "").strip():
        raise cards.CardError(
            "Send needs the widget's proposal; nothing was proposed, so nothing was sent")
    ctx.record(card)
    return ctx.deliver(card)


cards.register_kind("widget", check=check, answer=answer)
