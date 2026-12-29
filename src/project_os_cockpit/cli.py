"""Tiny ``cockpit`` CLI for in-terminal agents (TASK-0049).

Designed to be called from the LLM CLI session running inside the
cockpit's embedded terminal. Discovers the cockpit's HTTP base URL via
the ``COCKPIT_URL`` env var (set by ``terminal.py`` when spawning
ttyd's shell). Commands POST to the cockpit server which then
broadcasts an SSE event to every open browser tab.

Example::

    cockpit focus FEAT-0006
    cockpit focus docs/features/cockpit/FEAT-0006-Cockpit-Layout.md
    cockpit focus /docs/changes/CHG-20260522-Foo.md

``cockpit ask`` files a card that Edwin answers in the bar above the
terminal (FEAT-0173)::

    cockpit ask --note REQ-0109 --quote "..." --option A --option "*B" "Which entitlement?"

``--several`` lets him tick more than one option, and ``--wanted`` says what the
card could not hold (FEAT-0190).
"""

from __future__ import annotations

import argparse
import http.client

from . import agents
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


def _walk_up_for_discovery(start: Path) -> str:
    """Walk up from ``start`` looking for ``.cockpit/url`` — the file the
    cockpit server writes on startup so any-terminal CLIs can find it.

    Returns the URL string (without trailing slash) or ``""`` if no
    discovery file is found before reaching the filesystem root.
    """
    here = start.resolve()
    while True:
        candidate = here / ".cockpit" / "url"
        if candidate.is_file():
            try:
                return candidate.read_text(encoding="utf-8").strip().rstrip("/")
            except OSError:
                return ""
        parent = here.parent
        if parent == here:
            return ""
        here = parent


def _default_base_url() -> str:
    """Cockpit URL, discovered in priority order:

    1. ``COCKPIT_URL`` env (set automatically when the embedded ttyd
       spawns its shell).
    2. ``<ancestor>/.cockpit/url`` walking up from CWD (lets an LLM in
       any terminal under the project tree drive a running cockpit).
    """
    env = os.environ.get("COCKPIT_URL", "").strip().rstrip("/")
    if env:
        return env
    return _walk_up_for_discovery(Path.cwd())


_NO_COCKPIT_MSG = (
    "cockpit: no running cockpit found. Either:\n"
    "  - run this from inside a directory served by a cockpit "
    "(it writes .cockpit/url at startup), or\n"
    "  - set COCKPIT_URL=http://host:port explicitly."
)


def _post_json(base: str, path: str, body: dict) -> tuple[int, dict]:
    """POST JSON to the cockpit; return (status, parsed-body)."""
    if not base:
        print(_NO_COCKPIT_MSG, file=sys.stderr)
        return 0, {}
    url = base + path
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            status = resp.status
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read().decode("utf-8")
        except Exception:
            raw = ""
        status = exc.code
    except urllib.error.URLError as exc:
        print(f"cockpit: cannot reach {url}: {exc.reason}", file=sys.stderr)
        return 0, {}
    try:
        parsed = json.loads(raw) if raw else {}
    except ValueError:
        parsed = {"raw": raw}
    return status, parsed


def _get_json(base: str, path: str) -> tuple[int, dict]:
    """GET JSON from the cockpit; return (status, parsed-body)."""
    if not base:
        print(_NO_COCKPIT_MSG, file=sys.stderr)
        return 0, {}
    url = base + path
    try:
        with urllib.request.urlopen(url, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            status = resp.status
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read().decode("utf-8")
        except Exception:
            raw = ""
        status = exc.code
    except urllib.error.URLError as exc:
        print(f"cockpit: cannot reach {url}: {exc.reason}", file=sys.stderr)
        return 0, {}
    try:
        parsed = json.loads(raw) if raw else {}
    except ValueError:
        parsed = {"raw": raw}
    return status, parsed


# ---- `cockpit ask --widget` (FEAT-0176, TASK-0777) -------------------------
#
# Kept apart from `cmd_ask` (TASK-0763) so the two merged cleanly: `_ask_parser`
# calls `add_widget_option`, and `_ask_body` calls `apply_widget_option` and
# reports the `ValueError` it may raise, so `cockpit ask` exits 2.

def add_widget_option(parser: argparse.ArgumentParser) -> None:
    parser.add_argument(
        "--widget", default=None, metavar="FILE",
        help=("an HTML page under the project's docs/ to frame in the bar; a click "
              "in it only proposes an answer, and Edwin sends it (ADR-0046)"),
    )


def apply_widget_option(body: dict, path: str | None, *, cwd: Path | None = None) -> dict:
    """Make the card `body` a widget card framing `path`. Returns `body`.

    The path is sent absolute, so it means the same file whatever directory
    the agent is in. The sidecar decides whether it lies inside its `docs/`
    and refuses it otherwise; this only refuses what is plainly wrong here.
    """
    if not path:
        return body
    given = Path(path).expanduser()
    if not given.is_absolute():
        given = (cwd or Path.cwd()) / given
    target = given.resolve()
    if not target.is_file():
        raise ValueError(f"--widget {path}: no such file")
    if target.suffix.lower() not in (".html", ".htm"):
        raise ValueError(f"--widget {path}: a widget must be an HTML file")
    payload = body.get("payload") if isinstance(body.get("payload"), dict) else {}
    body["kind"] = "widget"
    body["payload"] = {**payload, "widget": str(target)}
    return body


def cmd_signal(args: argparse.Namespace) -> int:
    """``cockpit signal <state> [--target X] [--agent Y] [--message Z]``
    (FEAT-0013 / TASK-0078).

    Posts to ``/api/cockpit/agent-state`` so the cockpit can surface
    the agent's state in the workspace rail (FEAT-0010) and on OS
    notifications (FEAT-0012). Discovery follows the existing
    ``COCKPIT_URL`` / ``.cockpit/url`` walk-up chain so it works from
    any terminal under the project tree.
    """
    base = args.cockpit_url or _default_base_url()
    body: dict[str, object] = {"state": args.state}
    if args.target:
        body["target"] = args.target
    if args.agent:
        body["agent"] = args.agent
    if args.message:
        body["message"] = args.message
    status, parsed = _post_json(base, "/api/cockpit/agent-state", body)
    if status == 0:
        return 1
    if status >= 400 or not parsed.get("ok"):
        msg = parsed.get("error") or f"HTTP {status}"
        print(f"cockpit signal: {msg}", file=sys.stderr)
        return 1
    print(f"cockpit signal -> {args.state}")
    return 0


def cmd_dispatch(args: argparse.Namespace) -> int:
    """``cockpit dispatch <ID>`` — queue agent work on a note from any
    terminal (FEAT-0025 / TASK-0136). The desktop shell picks the
    request up (SSE when the workspace is open, fetch-on-attach
    otherwise), resolves the verb template, and types it into the
    workspace terminal or its dispatch queue."""
    base = args.cockpit_url or _default_base_url()
    body: dict = {"id": args.id, "enqueue": True}
    if args.verb:
        body["verb"] = args.verb
    if args.agent:
        body["agent"] = args.agent
    status, payload = _post_json(base, "/api/cockpit/dispatch", body)
    if status == 0:
        return 1
    if status >= 400 or not payload.get("ok"):
        print(f"cockpit: dispatch failed: {payload.get('error', status)}",
              file=sys.stderr)
        return 1
    verb = args.verb or "default verb"
    print(f"cockpit: queued {verb} for {args.id} — the desktop shell "
          "will deliver it to the workspace terminal.")
    return 0


def cmd_focus(args: argparse.Namespace) -> int:
    base = args.cockpit_url or _default_base_url()
    status, body = _post_json(base, "/api/cockpit/focus", {"target": args.target})
    if status == 0:
        return 1
    if status >= 400 or not body.get("ok"):
        msg = body.get("error") or f"HTTP {status}"
        print(f"cockpit focus: {msg}", file=sys.stderr)
        return 1
    print(f"cockpit -> {body.get('url')}")
    return 0


#: How often `cockpit ask --wait` looks at its card. The sidecar counts the
#: agent as waiting for 10 s after each look (server.CARD_WAITER_FRESH_SECONDS),
#: and holds an answer for it for 6 s (server.CARD_WAITER_GRACE_SECONDS).
ASK_POLL_SECONDS = 2.0
#: Looks in a row that may fail before `--wait` gives up: about a minute,
#: long enough for the sidecar to restart.
ASK_MISSES = 30
#: The mark an option carries to say it is the agent's proposal.
PROPOSED_MARK = "*"
PROPOSED_SUFFIX = " (proposed)"
_sleep = time.sleep
#: What a request to the sidecar can raise past `_get_json` and `_post_json`,
#: which handle a refused connection themselves: a timeout or a connection
#: dropped mid-reply (`OSError`), or a reply cut short (`HTTPException`).
_UNREACHABLE = (OSError, http.client.HTTPException)


def _ask_parser(sub: "argparse._SubParsersAction[argparse.ArgumentParser]") -> argparse.ArgumentParser:
    """Every argument of ``cockpit ask`` (FEAT-0173), in one place."""
    p = sub.add_parser(
        "ask",
        help="Ask Edwin through the bar above the terminal: a card about a note.",
        description=(
            "File a card that Edwin answers in the cockpit's bar. The card must name a note. "
            "His answer is written into that note under 'Decision record' and arrives as your "
            "next prompt, so end your turn after asking (or use --wait)."
        ),
        epilog=(
            "examples:\n"
            "  cockpit ask --note REL-0001 --several --option CSV --option JSON --option XML \\\n"
            "      \"Which export formats?\"\n"
            "  cockpit ask --note REL-0001 --option \"This week\" --option \"Next week\" --wanted \"a date\" \\\n"
            "      \"When do you want to do the release test?\""
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("question", nargs="?", default=None,
                   help="The request in one line. Optional with --json.")
    p.add_argument("--note", default=None, help="The note the question is about (required), e.g. REQ-0109.")
    p.add_argument("--quote", default=None, help="The passage in the note the question is about, quoted.")
    p.add_argument("--heading", default=None, help="The heading in the note, in place of a quote.")
    p.add_argument("--option", action="append", default=None, dest="options",
                   help="One option, repeated. A leading '*' marks your proposal: --option '*Keep it'.")
    p.add_argument("--several", action="store_true",
                   help="The owner may tick any number of the options, not one (2 to 9 options). With several "
                        "questions in --json, set \"several\": true on each question instead.")
    p.add_argument("--wanted", default=None, metavar="WHAT",
                   help="What you wanted to ask and the card cannot hold, such as a number, a date or a form "
                        "(up to 200 characters). File the nearest question and say it here. It is only counted: "
                        "the bar and the note do not show it.")
    p.add_argument("--body", default=None, help="More context, under the request.")
    p.add_argument("--assume", default=None, dest="assumption",
                   help="What you will assume if Edwin does not answer in 24 hours (FEAT-0178). "
                        "The card then closes as lapsed and you go on with it. The cockpit cannot tell what "
                        "a question asks for: a question that asks for a destructive act or for Edwin's "
                        "judgment (an acceptance, a verdict, a human-owned status) must use --destructive "
                        "or --reserved instead, or it will lapse.")
    p.add_argument("--reserved", action="store_true", help="A judgment reserved for Edwin: never lapses.")
    p.add_argument("--destructive", action="store_true", help="Destructive if wrong: never lapses.")
    p.add_argument("--kind", default=None, help="The card's kind (default: question).")
    p.add_argument("--json", default=None, dest="json_file", metavar="FILE",
                   help="The card's fields as JSON ('-' reads stdin): several questions as 'parts', "
                        "a proposed edit as 'kind' and 'payload'. Flags given override its fields.")
    p.add_argument("--session", default=None,
                   help="The asking session's ID (default: $CLAUDE_CODE_SESSION_ID).")
    p.add_argument("--asked-by", default=None, help="Who asks, as the record names them (default: agent:claude in Claude Code).")
    p.add_argument("--wait", action="store_true",
                   help="Stay until Edwin answers and print the answer. Ctrl-C stops waiting; the card stays open.")
    p.set_defaults(func=cmd_ask)
    add_widget_option(p)   # FEAT-0176
    return p


def _mark_proposed(options: Any) -> Any:
    """'*B' becomes 'B (proposed)': the bar shows it, and the note records it."""
    if not isinstance(options, list):
        return options
    out = []
    for o in options:
        text = str(o).strip()
        if text.startswith(PROPOSED_MARK) and text[1:].strip():
            text = text[1:].strip() + PROPOSED_SUFFIX
        out.append(text)
    return out


def _ask_body(args: argparse.Namespace) -> tuple[dict[str, Any] | None, str]:
    """The card ``cockpit ask`` files, or None and why not."""
    body: dict[str, Any] = {}
    if args.json_file:
        try:
            raw = sys.stdin.read() if args.json_file == "-" else Path(args.json_file).read_text(encoding="utf-8")
            body = json.loads(raw)
        except (OSError, ValueError) as exc:
            return None, f"cannot read {args.json_file}: {exc}"
        if not isinstance(body, dict):
            return None, f"{args.json_file} must hold a JSON object: the card's fields"
    if args.note:
        body["note"] = args.note
    if args.question:
        body["title"] = args.question
    passage = body.get("passage") if isinstance(body.get("passage"), dict) else {}
    if isinstance(body.get("passage"), str):
        passage = {"quote": body["passage"]}
    if args.quote:
        passage["quote"] = args.quote
    if args.heading:
        passage["heading"] = args.heading
    if passage:
        body["passage"] = passage
    if args.options:
        body["options"] = args.options
    body["options"] = _mark_proposed(body.get("options") or [])
    if isinstance(body.get("parts"), list):
        body["parts"] = [{**p, "options": _mark_proposed(p.get("options") or [])} if isinstance(p, dict) else p
                         for p in body["parts"]]
    if args.several:
        if body.get("parts"):
            return None, ('--several is for a card with one question: set "several": true on each question '
                          'in parts that takes several options')
        body["several"] = True
    for key in ("body", "assumption", "kind", "wanted"):
        if getattr(args, key):
            body[key] = getattr(args, key)
    if isinstance(body.get("wanted"), str) and not body["wanted"].strip():
        del body["wanted"]
    if args.reserved:
        body["reserved"] = True
    if args.destructive:
        body["destructive"] = True
    session = args.session or body.get("session_id") or os.environ.get("CLAUDE_CODE_SESSION_ID", "")
    if session:
        body["session_id"] = session
    asked_by = args.asked_by or body.get("asked_by") or ("agent:claude" if os.environ.get("CLAUDECODE") else "")
    if asked_by:
        body["asked_by"] = asked_by
    if not str(body.get("note") or "").strip():
        return None, ("a card must name the note it is about: add --note with its ID, such as "
                      "--note REQ-0109, and quote the passage with --quote")
    if not str(body.get("title") or "").strip() and not body.get("parts"):
        return None, "say what you are asking: the question in one line, or 'parts' in --json"
    try:
        apply_widget_option(body, getattr(args, "widget", None))   # FEAT-0176
    except ValueError as exc:
        return None, str(exc)
    return body, ""


def _not_kept(body: dict[str, Any], card: dict[str, Any]) -> list[str]:
    """The fields sent that the stored card lacks: a sidecar started before
    FEAT-0190 ignores them and files the card without."""
    lost = []
    sent = [p for p in (body.get("parts") or []) if isinstance(p, dict) and p.get("several") is True]
    kept = [p for p in (card.get("parts") or []) if isinstance(p, dict) and p.get("several") is True]
    if (body.get("several") is True and card.get("several") is not True) or len(kept) < len(sent):
        lost.append("several")
    if body.get("wanted") and not card.get("wanted"):
        lost.append("wanted")
    return lost


def cmd_ask(args: argparse.Namespace) -> int:
    """``cockpit ask --note ID [--quote …] [--option …] "question"``: file a
    card for Edwin to answer in the bar (FEAT-0173, DES-0018)."""
    body, why = _ask_body(args)
    if body is None:
        print(f"cockpit ask: {why}", file=sys.stderr)
        return 2
    base = args.cockpit_url or _default_base_url()
    status, reply = _post_json(base, "/api/cockpit/cards", body)
    if status == 0:
        return 1
    if status >= 400 or not reply.get("ok"):
        print(f"cockpit ask: {reply.get('error') or f'HTTP {status}'}", file=sys.stderr)
        return 1
    card = reply.get("card") or {}
    card_id = str(card.get("card_id") or "")
    print(f"cockpit ask: card {card_id} about {card.get('note_id')} is in the bar above the terminal.")
    for field in _not_kept(body, card):
        print(f"cockpit ask: card {card_id} was stored without '{field}'. Either this question was already filed "
              f"without it (take it back with `cockpit withdraw {card_id} --reason \"asked again\"` and ask again), "
              "or the cockpit runs an older version and must be restarted.", file=sys.stderr)
    if not args.wait:
        print("Edwin's answer will arrive as your next prompt and is written into the note. End your turn now.")
        print(f"If the question goes out of date before he answers, take it back: "
              f"cockpit withdraw {card_id} --reason \"<why>\"")
        return 0
    return _wait_for_answer(base, card_id)


def _withdraw_parser(sub: "argparse._SubParsersAction[argparse.ArgumentParser]") -> argparse.ArgumentParser:
    """``cockpit withdraw`` (TASK-0816)."""
    p = sub.add_parser(
        "withdraw",
        help="Take back a card this session asked, because the question no longer applies.",
        description=(
            "Close a card your own session filed, with cockpit ask, the question dialog or a proposed "
            "edit, once it no longer applies. The card leaves the bar and nothing is written into its "
            "note. A card another session asked, one the overview asked, and one Edwin has already "
            "answered (an accepted edit included) are refused."
        ),
    )
    p.add_argument("card_id", help="The card's ID, as cockpit ask or the dialog's message printed it.")
    p.add_argument("--reason", default="", help="Why the question no longer applies, in one line.")
    p.add_argument("--session", default=None,
                   help="The session that asked (default: $CLAUDE_CODE_SESSION_ID).")
    p.set_defaults(func=cmd_withdraw)
    return p


def cmd_withdraw(args: argparse.Namespace) -> int:
    """``cockpit withdraw CARD --reason …``: take back this session's card."""
    session = args.session or os.environ.get("CLAUDE_CODE_SESSION_ID", "")
    base = args.cockpit_url or _default_base_url()
    status, reply = _post_json(base, "/api/cockpit/cards/withdraw",
                               {"card_id": args.card_id, "session_id": session, "reason": args.reason})
    if status == 0:
        return 1
    if status >= 400 or not reply.get("ok"):
        why = reply.get("error")
        if not why and status == 404:
            # A sidecar started before `withdraw` existed answers a route it
            # does not know with a bare 404 (TASK-0823).
            why = ("the cockpit's sidecar has no withdraw route; it was started before `cockpit withdraw` "
                   "existed. Restart the cockpit, then try again")
        print(f"cockpit withdraw: {why or f'HTTP {status}'}", file=sys.stderr)
        return 1
    card = reply.get("card") or {}
    print(f"cockpit withdraw: card {card.get('card_id')} about {card.get('note_id')} is withdrawn and has "
          "left the bar. Nothing was written into the note.")
    return 0


def _wait_for_answer(base: str, card_id: str) -> int:
    """Look at the card until it is answered, lapses or is withdrawn, then
    print what happened. Ctrl-C stops waiting and leaves the card open."""
    from . import cards as cards_mod

    print("Waiting for Edwin's answer. Ctrl-C stops waiting; the card stays open.", flush=True)
    path = f"/api/cockpit/cards?card_id={urllib.parse.quote(card_id)}&waiting=1"
    misses = 0
    try:
        while True:
            try:
                status, reply = _get_json(base, path)
            except _UNREACHABLE as exc:
                # A timeout or a dropped connection mid-reply is a missed
                # look, like a refused one (TASK-0794).
                print(f"cockpit: no reply from {base}: {exc}", file=sys.stderr)
                status, reply = 0, {}
            card = reply.get("card") if status == 200 else None
            if not isinstance(card, dict):
                if status == 404:
                    print(f"cockpit ask: card {card_id} is gone from the cockpit.", file=sys.stderr)
                    return 1
                misses += 1
                if misses >= ASK_MISSES:
                    print(f"cockpit ask: the cockpit stopped answering. Card {card_id} stays open; "
                          "the answer will arrive as your next prompt.", file=sys.stderr)
                    return 1
            else:
                misses = 0
                state = card.get("status")
                if reply.get("sent_as_prompt"):
                    # The sidecar had already sent the answer to the session
                    # as its next prompt, so it is not printed here as well
                    # (TASK-0794).
                    print(f"Card {card_id} was {state}, and the cockpit has already sent "
                          "the answer to this session as its next prompt. End your turn now to read it.")
                    return 0
                if state == "answered":
                    print(cards_mod.delivery_text(card))
                    return 0
                if state == "lapsed":
                    print(f"Card {card_id} lapsed unanswered. Your assumption stands: "
                          f"{card.get('assumption') or '(none was given)'}")
                    return 0
                if state == "withdrawn":
                    print(f"cockpit ask: card {card_id} was withdrawn unanswered.", file=sys.stderr)
                    return 1
            _sleep(ASK_POLL_SECONDS)
    except KeyboardInterrupt:
        # Tell the sidecar, so an answer it is holding for this command is
        # typed in now. A command killed outright cannot say so; the sidecar
        # then types the answer in once its hold runs out (TASK-0789).
        # `_post_json` reports a refused connection itself and returns 0; a
        # timeout or a dropped connection mid-reply comes through as an
        # `OSError`, a garbled reply as an `HTTPException`. Whatever happens,
        # the agent is told it stopped waiting (TASK-0794).
        told = False
        try:
            status, _reply = _post_json(base, "/api/cockpit/cards/stop-waiting", {"card_id": card_id})
            told = 200 <= status < 300
        except KeyboardInterrupt:
            pass
        except _UNREACHABLE as exc:
            print(f"cockpit: no reply from {base}: {exc}", file=sys.stderr)
        if told:
            print(f"\ncockpit ask: stopped waiting. Card {card_id} stays open; "
                  "Edwin's answer will arrive as your next prompt.", file=sys.stderr)
        else:
            print(f"\ncockpit ask: stopped waiting, but the cockpit could not be told. Card {card_id} "
                  "stays open; Edwin's answer will still arrive as your next prompt, a few seconds "
                  "after he gives it.", file=sys.stderr)
        return 130


def cmd_state(args: argparse.Namespace) -> int:
    base = args.cockpit_url or _default_base_url()
    status, body = _get_json(base, "/api/cockpit/state")
    if status == 0:
        return 1
    if status >= 400:
        print(f"cockpit state: HTTP {status}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(body, ensure_ascii=False, indent=2))
        return 0
    _print_state_pretty(body)
    return 0


def cmd_history(args: argparse.Namespace) -> int:
    base = args.cockpit_url or _default_base_url()
    status, body = _get_json(base, "/api/cockpit/state")
    if status == 0:
        return 1
    if status >= 400:
        print(f"cockpit history: HTTP {status}", file=sys.stderr)
        return 1
    events = body.get("history") or []
    if args.limit and args.limit > 0:
        events = events[: args.limit]
    if args.json:
        print(json.dumps(events, ensure_ascii=False, indent=2))
        return 0
    if not events:
        print("(no recent navigation)")
        return 0
    for ev in events:
        src = ev.get("source", "?")
        ts = ev.get("ts", "")
        url = ev.get("url", "")
        tail = ""
        if src == "agent" and ev.get("target"):
            tail = f"  [{ev['target']}]"
        elif src == "user" and ev.get("tab_id"):
            tail = f"  [tab {ev['tab_id'][:8]}]"
        print(f"{ts}  {src:5s}  {url}{tail}")
    return 0


def _print_state_pretty(body: dict) -> None:
    agent = body.get("agent_focus")
    agent_state = body.get("agent_state")
    user = body.get("user_view")
    tabs = body.get("tabs") or []
    history = body.get("history") or []
    if agent_state:
        # FEAT-0013 — one-line summary: state + (target, agent, message) + ts
        # + (decayed-from?) so `cockpit state` callers see at a glance
        # whether the agent is busy, waiting, or has aged out.
        meta_bits: list[str] = []
        if agent_state.get("target"):
            meta_bits.append(f"target: {agent_state['target']}")
        if agent_state.get("agent"):
            meta_bits.append(f"agent: {agent_state['agent']}")
        if agent_state.get("message"):
            meta_bits.append(f"message: {agent_state['message']}")
        if agent_state.get("decayed_from"):
            meta_bits.append(f"decayed from: {agent_state['decayed_from']}")
        suffix = f"  ({', '.join(meta_bits)})" if meta_bits else ""
        print(
            f"agent state : {agent_state.get('state', '?')}{suffix}  "
            f"@ {agent_state.get('ts', '')}"
        )
    if agent:
        print(
            f"agent focus : {agent.get('target', '?')}  ({agent.get('url', '')})  "
            f"@ {agent.get('ts', '')}"
        )
    else:
        print("agent focus : (none yet)")
    if user:
        print(f"user view   : {user.get('url', '')}  @ {user.get('ts', '')}")
    else:
        print("user view   : (no live tabs)")
    if tabs:
        print(f"tabs        : {len(tabs)} live")
        for t in tabs:
            follow = "follow" if t.get("following") else "manual"
            print(
                f"  - {t.get('tab_id', '')[:8]}  {follow:6s}  {t.get('url', '')}  "
                f"@ {t.get('last_seen', '')}"
            )
    else:
        print("tabs        : 0 live (no open cockpit tabs)")
    if history:
        recent = history[:5]
        print(f"history     : {len(history)} events (showing {len(recent)})")
        for ev in recent:
            src = ev.get("source", "?")
            tail = ""
            if src == "agent" and ev.get("target"):
                tail = f"  [{ev['target']}]"
            print(f"  - {src:5s}  {ev.get('url', '')}{tail}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="cockpit",
        description="Drive the project-os-cockpit window from inside the embedded terminal.",
    )
    parser.add_argument(
        "--cockpit-url",
        default=None,
        help="Override COCKPIT_URL env var (e.g. http://127.0.0.1:8770).",
    )
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_focus = sub.add_parser(
        "focus",
        help="Navigate every open cockpit tab to a note (by ID, path, or URL).",
    )
    p_focus.add_argument(
        "target",
        help="Note ID (FEAT-0006), docs-rel path, or full URL (/docs/...).",
    )
    p_focus.set_defaults(func=cmd_focus)

    _ask_parser(sub)
    _withdraw_parser(sub)

    p_state = sub.add_parser(
        "state",
        help="Show current cockpit state (agent focus, user view, live tabs).",
    )
    p_state.add_argument(
        "--json", action="store_true",
        help="Emit the raw JSON snapshot instead of the human-readable form.",
    )
    p_state.set_defaults(func=cmd_state)

    p_history = sub.add_parser(
        "history",
        help="Show recent navigation events (both agent focuses and user nav).",
    )
    p_history.add_argument(
        "--limit", type=int, default=10,
        help="Maximum events to show (default: 10).",
    )
    p_history.add_argument(
        "--json", action="store_true",
        help="Emit the raw JSON list instead of the human-readable form.",
    )
    p_history.set_defaults(func=cmd_history)

    p_signal = sub.add_parser(
        "signal",
        help="Declare the agent's state (busy / waiting / done / error / idle).",
        description=(
            "Post the agent's current state to the cockpit so the "
            "workspace rail can show 'this workspace needs me' "
            "(waiting), 'doing work' (busy), or 'idle / done'."
        ),
    )
    p_signal.add_argument(
        "state",
        choices=["busy", "waiting", "done", "error", "idle"],
        help="The state to declare.",
    )
    p_signal.add_argument(
        "--target",
        default=None,
        help="Note ID / path the agent is working on or blocked by.",
    )
    p_signal.add_argument(
        "--agent",
        default=None,
        help="Agent name (e.g. claude, codex, aider). Freeform.",
    )
    p_signal.add_argument(
        "--message",
        default=None,
        help="Short human-readable reason (mostly used with waiting / error).",
    )
    p_signal.set_defaults(func=cmd_signal)

    p_dispatch = sub.add_parser(
        "dispatch",
        help="queue agent work on a note (delivered by the desktop shell)",
    )
    p_dispatch.add_argument("id", help="note ID, e.g. TASK-0115")
    p_dispatch.add_argument("--verb", help="registry verb key (default: the type's default verb)")
    # Choices come from the registry (ISS-0032), not a second hardcoded list.
    p_dispatch.add_argument("--agent", choices=list(agents.AGENT_IDS),
                            help="agent preference")
    p_dispatch.set_defaults(func=cmd_dispatch)

    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
