"""What waits on Edwin, as cards for the bar above the terminal (FEAT-0172,
DES-0018).

A card is one request for Edwin's judgment: an agent's question, an item to
accept, a proposed edit, a list of checks, a design round, an agent's widget.
**Every card names the note it is about.** On 2026-10-29 a session left three
bare questions in a terminal with nothing to read them against; a card that
names no note is refused, so that cannot happen through the bar.

Each card is answered with one of five answers (D1): Accept, Change, Reply,
Decline and Later, plus any options it carries. Later is not a no: the card
comes back at the next pause, after an hour, or when its note changes,
whichever comes first.

The card is the question; the note is the record of the answer. An answer is
written into the note as a dated Decision record line (`note_writes`), and the
card keeps the answer so the session that asked can be told (FEAT-0173).

Cards live in `.cockpit/cards.json`, beside the approvals, so they survive a
sidecar restart. They are runtime state about sessions, not the project's
record, which is why they are not under `docs/`. The file also keeps when a
session last paused, so a card put away with Later still comes back at the
next pause after a restart.
"""

from __future__ import annotations

import datetime as _dt
import importlib
import json
import pkgutil
import re
import threading
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

STORE_REL = Path(".cockpit") / "cards.json"

#: The five answers every card takes (DES-0018 D1), in the order the bar
#: shows them, with the key that answers each.
ANSWERS: tuple[tuple[str, str, str], ...] = (
    ("accept", "Accept", "a"),
    ("change", "Change", "c"),
    ("reply", "Reply", "r"),
    ("decline", "Decline", "d"),
    ("later", "Later", "l"),
)
VERBS = tuple(v for v, _label, _key in ANSWERS)

#: What a card can ask for. A kind's own behaviour lives in a module named
#: `card_<kind>.py` beside this one (TASK-0761, below); a kind named here
#: with no module is filed, drawn and answered as a question.
KINDS = ("question", "accept", "edit", "checks", "design", "widget", "triage")

#: Statuses. `open` is showing; `later` is put away until it is due again;
#: the rest are finished.
LIVE = ("open", "later")
FINISHED = ("answered", "lapsed", "withdrawn")

#: Who asked a card Edwin opened himself from an overview row (FEAT-0177,
#: `card_rows.ASKER`). Its answer is written into the note and goes to no
#: session, so `deliveries` leaves it out.
ROW_ASKER = "the overview"

#: How long Later puts a card away when nothing else brings it back.
LATER_SECONDS = 3600

#: Limits, so one agent cannot fill the bar or the file.
MAX_OPEN = 50
MAX_TEXT = 4000
MAX_OPTIONS = 9
#: The fewest options a question that takes several may offer (FEAT-0190).
SEVERAL_MIN = 2
#: How much `wanted` holds: what the agent wanted to ask and the card could not.
WANTED_LIMIT = 200
#: An option with no description is its own label, cut here in the record.
LABEL_LIMIT = 120
#: What the plugin adds to a question from Claude Code's dialog that allows
#: several options, for a sidecar older than the `several` field.
SEVERAL_WORDS = "(any number may be chosen)"
DIALOG_TOOL = "AskUserQuestion"


class CardError(ValueError):
    """A card or an answer the store refuses, with the reason in words."""


class NoSuchCard(CardError):
    """The card asked for is not in the store (a route answers 404)."""


def _now() -> _dt.datetime:
    return _dt.datetime.now(_dt.timezone.utc)


def _iso(t: _dt.datetime) -> str:
    return t.strftime("%Y-%m-%dT%H:%M:%SZ")


def _parse(ts: Any) -> _dt.datetime | None:
    if not isinstance(ts, str) or not ts:
        return None
    try:
        return _dt.datetime.strptime(ts, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=_dt.timezone.utc)
    except ValueError:
        return None


def _text(value: Any, limit: int = MAX_TEXT) -> str:
    return str(value or "").strip()[:limit]


def _passage(raw: Any) -> dict[str, str]:
    """A quote from the note, or a heading in it. Either may be empty."""
    if isinstance(raw, str):
        return {"quote": _text(raw, 600)} if raw.strip() else {}
    if not isinstance(raw, dict):
        return {}
    out = {}
    for key in ("quote", "heading"):
        if _text(raw.get(key), 600):
            out[key] = _text(raw.get(key), 600)
    return out


#: How much of one option the card keeps. An option from Claude Code's
#: question dialog is its label and its description; 200 cut 50 of the 417
#: options filed across the fleet by 2026-11-20 mid-sentence.
OPTION_LIMIT = 600


def _option_text(value: Any) -> str:
    """One option, cut at `OPTION_LIMIT` with an ellipsis that says so."""
    text = str(value or "").strip()
    if len(text) <= OPTION_LIMIT:
        return text
    cut = text[:OPTION_LIMIT - 1]
    # At a word, unless that loses more than a fifth (one long word).
    space = cut.rfind(" ")
    if space > OPTION_LIMIT * 4 // 5:
        cut = cut[:space]
    return cut.rstrip() + "…"


def _options(raw: Any) -> list[str]:
    if not isinstance(raw, list):
        return []
    return [_option_text(o) for o in raw if _option_text(o)][:MAX_OPTIONS]


# ---- questions that take several options (FEAT-0190) ----------------------


def _several(raw: dict[str, Any], where: str) -> bool:
    if "several" not in raw:
        return False
    if not isinstance(raw["several"], bool):
        raise CardError(f"{where}: several must be true or false")
    return raw["several"]


def _option_count(raw: Any) -> int:
    return len([o for o in raw if _option_text(o)]) if isinstance(raw, list) else 0


def _check_several_count(options: Any, where: str) -> None:
    """Counted before `_options` drops anything after the ninth, so that no
    option of a several-option question disappears unseen."""
    n = _option_count(options)
    if not SEVERAL_MIN <= n <= MAX_OPTIONS:
        raise CardError(f"{where} takes several options, so it needs {SEVERAL_MIN} to "
                        f"{MAX_OPTIONS} of them; it has {n}")


def _number(value: Any) -> int | None:
    """An option number as an answer sends it, or None when it is no whole
    number. `true` and `1.7` are not read as 1 (TASK-0861)."""
    if isinstance(value, bool) or (isinstance(value, float) and not value.is_integer()):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _labels(raw: Any, options: list[str]) -> list[str] | None:
    """The options' own names, as the question dialog has them, or None when
    they do not fit the options. A card is never refused for its labels."""
    if not isinstance(raw, list) or len(raw) != len(options):
        return None
    out = [x.strip() if isinstance(x, str) else "" for x in raw]
    fits = all(label and option.startswith(label) for label, option in zip(out, options))
    return out if fits else None


def _question_shape(question: dict[str, Any]) -> tuple[list[str], bool]:
    """What can be chosen on a question and how many, for telling whether a
    question was asked again with other choices."""
    return (question.get("options") or [], bool(question.get("several")))


def _dialog_words(title: Any, options: Any, dialog: bool) -> tuple[str, bool]:
    """The title without the old plugin's "(any number may be chosen)", and
    whether it had them. Only for a card from Claude Code's dialog, and only
    when the options fit a question that takes several."""
    text = str(title or "").strip()
    if (dialog and text.endswith(SEVERAL_WORDS)
            and SEVERAL_MIN <= _option_count(options) <= MAX_OPTIONS):
        return text[:-len(SEVERAL_WORDS)].rstrip(), True
    return text, False


#: `barSplitOption`'s mark (`desktop/src/renderer/answer-bar.ts`).
_MARKED = re.compile(r"\s*\((?:recommended|proposed)\)(?=: |\Z)", re.IGNORECASE)


def _split_label(option: str) -> tuple[str, bool]:
    """An option's label and whether a description follows it, split as the
    bar splits it (`barSplitOption`), keeping "(Recommended)"."""
    marked = _MARKED.search(option)
    at = option.find(": ")
    if marked:
        return option[:marked.end()].strip(), bool(option[marked.end() + 2:].strip())
    if 0 < at <= 60:
        return option[:at].strip(), True
    return option.strip(), False


def option_names(options: list[str], labels: list[str] | None = None) -> list[str]:
    """Every option of a question as the record names it: its label, which is
    the dialog's own when `labels` came with the card, else the part before
    the description. An option with no description is cut at `LABEL_LIMIT`.
    When two options would then get the same name, all of them are named by
    their full text. A name with a comma is quoted so that a list of them can
    be read back."""
    if labels and len(labels) == len(options):
        split = [(label, label != option) for option, label in zip(options, labels)]
    else:
        split = [_split_label(option) for option in options]
    names = [label if described or len(label) <= LABEL_LIMIT else label[:LABEL_LIMIT - 1].rstrip() + "…"
             for label, described in split]
    if len(set(names)) < len(names):
        names = list(options)
    return [f'"{name}"' if "," in name else name for name in names]


def _named(question: dict[str, Any], numbers: list[int]) -> str:
    """The ticked options of a question (a card, or an entry of `parts`)."""
    names = option_names(question.get("options") or [], question.get("labels"))
    return ", ".join(names[n - 1] for n in numbers)


class CardStore:
    """The cards of one project, persisted."""

    def __init__(self, project_root: Path) -> None:
        self._path = project_root / STORE_REL
        self._lock = threading.Lock()
        self._items: list[dict[str, Any]] = []
        #: When a session in the project last paused (its Stop), kept with
        #: the cards so a restart does not forget it (FEAT-0172 review).
        self._last_pause: str | None = None
        self._load()

    def _load(self) -> None:
        try:
            raw = json.loads(self._path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        # A file written before the pause was kept is a bare list of cards.
        if isinstance(raw, dict):
            pause = raw.get("last_pause")
            self._last_pause = pause if isinstance(pause, str) and pause else None
            raw = raw.get("cards")
        if isinstance(raw, list):
            self._items = [i for i in raw if isinstance(i, dict) and i.get("card_id")]

    def _persist_locked(self) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self._path.with_suffix(".tmp")
        tmp.write_text(json.dumps({"cards": self._items, "last_pause": self._last_pause}, indent=2),
                       encoding="utf-8")
        tmp.replace(self._path)

    # ---- the pause ---------------------------------------------------------

    @property
    def last_pause(self) -> str | None:
        return self._last_pause

    def pause(self, now: _dt.datetime | None = None) -> list[dict[str, Any]]:
        """A session in the project paused (its Stop). Returns the cards put
        away with Later that this pause brings back, for the caller to
        publish: nothing else tells the bar to look again."""
        now = now or _now()
        stamp = _iso(now)
        with self._lock:
            before = self._last_pause
            self._last_pause = stamp
            back = []
            waiting = False
            for item in self._items:
                if item.get("status") != "later":
                    continue
                waiting = True
                if not self._due(item, {}, before, now) and self._due(item, {}, stamp, now):
                    back.append(dict(item))
            # A pause matters only to a card put away before it, so with no
            # card put away there is nothing to keep.
            if waiting:
                self._persist_locked()
            return back

    def next_due(self, now: _dt.datetime | None = None) -> str | None:
        """The earliest time a card put away with Later comes back by the
        clock, or None. The bar sets one timer to it."""
        now = now or _now()
        with self._lock:
            times = [t for t in (_parse((i.get("later") or {}).get("until"))
                                 for i in self._items if i.get("status") == "later")
                     if t is not None and t > now]
        return _iso(min(times)) if times else None

    # ---- filing ------------------------------------------------------------

    def file(self, raw: dict[str, Any], *, note_id: str, note_rel: str,
             note_mtime: float | None, asked_by: str) -> dict[str, Any]:
        """Add a card. `note_id`/`note_rel` are the note the caller resolved;
        the store refuses a card without one. Idempotent while open: the same
        session asking the same thing about the same note gets the same card.
        A question asked again with other options, or with `several` changed,
        replaces the waiting card, which is withdrawn (TASK-0861).
        """
        if not note_id or not note_rel:
            raise CardError("a card must name the note it is about (note: an ID such as REQ-0109)")
        # The kinds register when their modules are imported; a caller that
        # files before anything else asked for them must still see them.
        _load_kinds()
        kind = _text(raw.get("kind"), 20).lower() or "question"
        if kind not in KINDS and kind not in _HANDLERS:
            raise CardError(f"{kind!r} is not a card kind; one of {', '.join(KINDS)}")
        payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
        dialog = kind == "question" and payload.get("asked_with") == DIALOG_TOOL
        parts = self._parts(raw.get("parts"), dialog)
        several = _several(raw, "the card")
        words, had_words = _dialog_words(raw.get("title") or raw.get("question"), raw.get("options"),
                                         dialog)
        if parts:
            # The card's own title is no question: only the words go.
            words, _ = _dialog_words(raw.get("title") or raw.get("question"), ["1", "2"], dialog)
        title = _text(words, 500)
        if parts and several:
            raise CardError("this card has several questions: set several on each question in parts, "
                            "not on the card")
        if not parts:
            several = several or had_words
        if (several or any(p.get("several") for p in parts)) and kind != "question":
            raise CardError(f"only a question card can take several options; this is a {kind} card")
        if several:
            _check_several_count(raw.get("options"), f"the question {title!r}")
        wanted = raw.get("wanted")
        if wanted is not None and not isinstance(wanted, str):
            raise CardError("wanted must be text: what you wanted to ask and the card cannot hold")
        wanted = (wanted or "").strip()
        if len(wanted) > WANTED_LIMIT:
            raise CardError(f"wanted takes up to {WANTED_LIMIT} characters; this has {len(wanted)}")
        if not title and not parts:
            raise CardError("a card needs a title: the request in one line")
        if not title:
            title = f"{len(parts)} questions" if len(parts) > 1 else parts[0]["title"]
        session = _text(raw.get("session_id"), 200)
        options = _options(raw.get("options"))
        labels = _labels(raw.get("labels"), options) if several else None
        shape = [_question_shape({"options": options, "several": several}),
                 *(_question_shape(p) for p in parts)]
        with self._lock:
            #: The waiting cards that ask this question with other choices.
            replaced = []
            for item in self._items:
                if (item.get("status") in LIVE and item.get("session_id") == session
                        and item.get("note_id") == note_id and item.get("title") == title
                        and item.get("kind") == kind):
                    if kind == "question":
                        asked = item.get("parts") or []
                        # The title of a card with several questions only
                        # counts them, so their own words are compared.
                        if [p.get("title") for p in asked] != [p["title"] for p in parts]:
                            continue
                        if [_question_shape(item), *map(_question_shape, asked)] != shape:
                            # Without a session nobody can say it is the
                            # same asker, so the first card is left alone.
                            if session and not item.get("answer"):
                                replaced.append(item)
                            continue
                    # Asking again about a card put away with Later brings
                    # it back: the agent still needs the answer.
                    again = item.get("status") == "later"
                    if again:
                        item["status"] = "open"
                        item.pop("later", None)
                    if wanted and item.get("wanted") != wanted:
                        item["wanted"] = wanted
                        again = True
                    if again:
                        self._persist_locked()
                    return dict(item)
            if sum(1 for i in self._items if i.get("status") in LIVE) - len(replaced) >= MAX_OPEN:
                raise CardError(f"{MAX_OPEN} cards are already waiting in this project")
            card = {
                "card_id": uuid.uuid4().hex[:12],
                "kind": kind,
                "note_id": note_id,
                "note_rel": note_rel,
                "note_mtime": note_mtime,
                "passage": _passage(raw.get("passage")),
                "title": title,
                "body": _text(raw.get("body")),
                "options": options,
                "parts": parts,
                "assumption": _text(raw.get("assumption"), 1000),
                "reserved": bool(raw.get("reserved")),
                "destructive": bool(raw.get("destructive")),
                "payload": payload,
                "asked_by": asked_by,
                "session_id": session,
                "status": "open",
                "created": _iso(_now()),
            }
            # Absent means one option and nothing wanted, as on every card
            # stored before FEAT-0190.
            if several:
                card["several"] = True
            if labels:
                card["labels"] = labels
            if wanted:
                card["wanted"] = wanted
            for item in replaced:
                self._withdraw_locked(item, "asked again")
            self._items.append(card)
            self._persist_locked()
            return dict(card)

    @staticmethod
    def _parts(raw: Any, dialog: bool = False) -> list[dict[str, Any]]:
        """Several questions answered together (round 3, scenario 2)."""
        if not isinstance(raw, list):
            return []
        out = []
        for p in raw[:MAX_OPTIONS]:
            if not isinstance(p, dict) or not _text(p.get("title") or p.get("question"), 500):
                continue
            words, had_words = _dialog_words(p.get("title") or p.get("question"), p.get("options"), dialog)
            several = _several(p, f"question {len(out) + 1}") or had_words
            if several:
                _check_several_count(p.get("options"), f"question {len(out) + 1} ({words[:60]!r})")
            options = _options(p.get("options"))
            labels = _labels(p.get("labels"), options) if several else None
            out.append({
                "title": _text(words, 500),
                # The question's short name in the bar's list ("Horns"):
                # Claude Code's dialog calls it `header` (2026-11-20).
                "header": _text(p.get("header"), 40),
                "passage": _passage(p.get("passage")),
                "options": options,
                "assumption": _text(p.get("assumption"), 1000),
                **({"several": True} if several else {}),
                **({"labels": labels} if labels else {}),
            })
        return out

    # ---- reading -----------------------------------------------------------

    def get(self, card_id: str) -> dict[str, Any] | None:
        with self._lock:
            for item in self._items:
                if item.get("card_id") == card_id:
                    return dict(item)
        return None

    def showing(self, *, note_mtimes: dict[str, float | None] | None = None,
                last_pause: str | None = None, now: _dt.datetime | None = None) -> list[dict[str, Any]]:
        """The cards the bar shows, oldest first. A card put away with Later
        shows again when it is due. `note_mtimes` maps a note's rel path to its
        file's mtime now; a card whose note changed since it was asked says so.
        """
        now = now or _now()
        mt = note_mtimes or {}
        out = []
        if last_pause is None:
            last_pause = self._last_pause
        with self._lock:
            for item in self._items:
                status = item.get("status")
                if status == "later" and not self._due(item, mt, last_pause, now):
                    continue
                if status not in LIVE:
                    continue
                card = dict(item)
                current = mt.get(item.get("note_rel") or "")
                asked = item.get("note_mtime")
                card["changed_since_asked"] = bool(
                    current is not None and asked is not None and current > float(asked) + 0.5)
                out.append(card)
        return out

    @staticmethod
    def _due(item: dict[str, Any], mt: dict[str, float | None], last_pause: str | None,
             now: _dt.datetime) -> bool:
        later = item.get("later") or {}
        until = _parse(later.get("until"))
        if until is None or now >= until:
            return True
        current = mt.get(item.get("note_rel") or "")
        if current is not None and later.get("note_mtime") is not None \
                and current > float(later["note_mtime"]) + 0.5:
            return True
        put_away = _parse(later.get("at"))
        paused = _parse(last_pause)
        return bool(put_away and paused and paused > put_away)

    def all(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(i) for i in self._items]

    def deliveries(self, state: str) -> list[dict[str, Any]]:
        """Cards whose answer or lapse is in delivery `state`, the oldest
        first (FEAT-0173). `waiting` is one no session has been given yet;
        `sent` is one handed to a session as a delivery, whose `did` names it
        in the tracker. Besides answered cards this takes a card that lapsed
        (FEAT-0178) and an accepted edit still open while the agent applies it
        (FEAT-0174): both carry a message for the session that asked.
        A card Edwin opened from an overview row (`ROW_ASKER`) is never one:
        no session asked it (FEAT-0177)."""
        with self._lock:
            found = [dict(i) for i in self._items
                     if (i.get("answer") or i.get("lapse"))
                     and i.get("asked_by") != ROW_ASKER
                     and (i.get("delivery") or {}).get("state") == state]
        return sorted(found, key=lambda c: ((c.get("answer") or {}).get("at") or (c.get("lapse") or {}).get("at") or "",
                                            c.get("created") or ""))

    # ---- answering ---------------------------------------------------------

    def answer(self, card_id: str, *, verb: str, option: Any = None, text: str = "",
               options: Any = None, parts: Any = None, by: str, note_mtime: float | None = None,
               payload: Any = None) -> dict[str, Any]:
        """Record an answer on the card. Later puts it away; anything else
        finishes it. Writing the answer into the note is the caller's, so a
        refused note write leaves the card open (see `server`)."""
        verb = _text(verb, 20).lower()
        if verb not in VERBS:
            raise CardError(f"{verb!r} is not an answer; one of {', '.join(VERBS)}")
        with self._lock:
            item = next((i for i in self._items if i.get("card_id") == card_id), None)
            if item is None:
                raise CardError(f"no card {card_id!r}")
            overturning = (item.get("status") == "lapsed" and bool(item.get("lapse"))
                           and not item.get("answer"))
            if item.get("status") not in LIVE and not overturning:
                raise CardError(f"card {card_id} is already {item.get('status')}")
            if overturning and verb == "later":
                raise CardError("a lapsed card is overturned with an answer; Later does not apply")
            ticks: list[int] | None = None
            if item.get("several"):
                ticks = self._ticks(item, option, options, "this card")
                chosen = None
            else:
                if options is not None:
                    raise CardError("this card takes one option: send option, not options")
                chosen = self._option(item, option)
            # Later and Decline answer the card as a whole; neither needs an
            # answer to each of its questions (FEAT-0172 review).
            whole = verb in ("later", "decline") and not parts
            answers = [] if whole else self._part_answers(item, parts)
            now = _now()
            if verb == "later":
                item["status"] = "later"
                item["later"] = {
                    "at": _iso(now),
                    "until": _iso(now + _dt.timedelta(seconds=LATER_SECONDS)),
                    "note_mtime": note_mtime,
                }
            else:
                if verb in ("change", "reply") and not _text(text) and not answers:
                    raise CardError(f"{verb.capitalize()} needs words: what to change, or the reply")
                if verb == "accept" and ticks == [] and not _text(text):
                    raise CardError("tick at least one option or write a note: "
                                    f"{str(item.get('title') or '')[:120]!r}")
                if overturning:
                    item["lapse"] = lapse_told(item)
                item["status"] = "answered"
                item["answer"] = {
                    "verb": verb, "option": chosen, "text": _text(text),
                    "parts": answers, "by": by, "at": _iso(now),
                }
                if ticks is not None:
                    item["answer"]["options"] = ticks
                # Decided once, here, so the note write, the agent's message
                # and the bar's status line all say the same (TASK-0816).
                item["answer"]["into_note"] = goes_into_note(item)
                if isinstance(payload, dict) and payload:
                    # What a kind's own answer carries (a step's result, a
                    # chosen board); its handler reads it (TASK-0761).
                    item["answer"]["payload"] = payload
                item.pop("later", None)
            self._persist_locked()
            return dict(item)

    @staticmethod
    def _option(item: dict[str, Any], option: Any) -> int | None:
        if option is None or option == "":
            return None
        n = _number(option)
        if n is None:
            raise CardError(f"option {option!r} is not a number")
        if not 1 <= n <= len(item.get("options") or []):
            raise CardError(f"this card offers {len(item.get('options') or [])} options; {n} is not one")
        return n

    @staticmethod
    def _ticks(question: dict[str, Any], option: Any, options: Any, name: str) -> list[int]:
        """The ticked options of a question that takes several, in rising
        order with no number twice. A single `option`, which a window that was
        not restarted sends, counts as one tick."""
        offered = len(question.get("options") or [])
        single = option not in (None, "")
        if options is None:
            options = [option] if single else []
        elif single:
            raise CardError(f"{name}: send options or option, not both")
        if not isinstance(options, list):
            raise CardError(f"{name}: options must be a list of numbers")
        out = set()
        for o in options:
            n = _number(o)
            if n is None:
                raise CardError(f"{name}: option {o!r} is not a number")
            if not 1 <= n <= offered:
                raise CardError(f"{name} offers {offered} options; {n} is not one")
            out.add(n)
        return sorted(out)

    @staticmethod
    def _part_answers(item: dict[str, Any], parts: Any) -> list[dict[str, Any]]:
        """One answer per part, each an option number or words."""
        want = item.get("parts") or []
        if not want:
            return []
        if not isinstance(parts, list) or len(parts) != len(want):
            raise CardError(f"this card asks {len(want)} questions; answer each one")
        out = []
        for k, (p, a) in enumerate(zip(want, parts), start=1):
            a = a if isinstance(a, dict) else {}
            text = _text(a.get("text"), 2000)
            opt = a.get("option")
            if p.get("several"):
                ticks = CardStore._ticks(p, opt, a.get("options"), f"question {k}")
                if not ticks and not text:
                    raise CardError(f"question {k} has no answer")
                out.append({"option": None, "options": ticks, "text": text})
                continue
            if a.get("options") is not None:
                raise CardError(f"question {k} takes one option: send option, not options")
            if opt not in (None, ""):
                n = _number(opt)
                if n is None:
                    raise CardError(f"question {k}: option {opt!r} is not a number")
                opt = n
                if not 1 <= opt <= len(p.get("options") or []):
                    raise CardError(f"question {k} offers {len(p.get('options') or [])} options; {opt} is not one")
            else:
                opt = None
            if opt is None and not text:
                raise CardError(f"question {k} has no answer")
            out.append({"option": opt, "text": text})
        return out

    def finish(self, card_id: str, status: str) -> dict[str, Any] | None:
        """Withdraw or lapse a card (FEAT-0173, FEAT-0178)."""
        if status not in FINISHED:
            raise CardError(f"{status!r} is not a finished status")
        with self._lock:
            for item in self._items:
                if item.get("card_id") == card_id and item.get("status") in LIVE:
                    item["status"] = status
                    item["finished"] = _iso(_now())
                    self._persist_locked()
                    return dict(item)
        return None

    def withdraw(self, card_id: str, *, session_id: str, reason: str = "") -> dict[str, Any]:
        """The session that asked takes its card back, because the question no
        longer applies (ISS-0331, TASK-0816). The card leaves the bar and
        nothing is written into its note.

        Refused for a card the overview asked for (it is withdrawn by leaving
        its row, `card_rows.withdraw`), a card no session asked, a card
        another session asked, a card that no longer waits for an answer, and
        a card Edwin has answered that waits for the agent: an accepted edit
        stays open until the agent makes it, and withdrawing it would lose his
        answer unrecorded.
        """
        want = _text(card_id, 40)
        session = _text(session_id, 200)
        with self._lock:
            item = next((i for i in self._items if i.get("card_id") == want), None) if want else None
            if item is None:
                raise NoSuchCard(f"no card {want!r}")
            if item.get("asked_by") == ROW_ASKER:
                raise CardError(f"card {want} was asked by the overview; it is withdrawn by leaving its row")
            asker = str(item.get("session_id") or "")
            if not asker:
                raise CardError(f"card {want} names no session that asked it, so no session can withdraw it; "
                                "Edwin answers it in the bar")
            if not session:
                raise CardError("say which session is withdrawing the card: --session, or run the command "
                                "inside Claude Code, where $CLAUDE_CODE_SESSION_ID is set")
            if session != asker:
                raise CardError(f"card {want} was asked by another session; only the session that asked "
                                "can withdraw it")
            status = item.get("status")
            if status not in LIVE:
                where = (f"; the answer is in {item.get('note_id')}"
                         if status == "answered" and (item.get("answer") or {}).get("into_note", True) else "")
                raise CardError(f"card {want} is already {status}{where}")
            if item.get("answer"):
                raise CardError(f"card {want} is already answered and waits for you to act on it in "
                                f"{item.get('note_id')}; do what the answer says, or tell Edwin in the "
                                "terminal why you cannot")
            self._withdraw_locked(item, reason)
            self._persist_locked()
            return dict(item)

    @staticmethod
    def _withdraw_locked(item: dict[str, Any], reason: str) -> None:
        now = _iso(_now())
        item["status"] = "withdrawn"
        item["finished"] = now
        item["withdrawal"] = {"by": "the session that asked", "reason": _text(reason, 1000), "at": now}
        item.pop("later", None)

    def revert_lapse(self, card_id: str, status: str) -> bool:
        """Put a lapsed card back to `status`, only while it has no answer
        (TASK-0788). Edwin may have overturned the lapse while its note was
        being written; his answer is not undone. True when it was put back."""
        with self._lock:
            for item in self._items:
                if item.get("card_id") == card_id:
                    if item.get("status") != "lapsed" or item.get("answer"):
                        return False
                    item["status"] = status
                    item["lapse"] = None
                    item["finished"] = None
                    self._persist_locked()
                    return True
        return False

    def update(self, card_id: str, **fields: Any) -> dict[str, Any] | None:
        """Set bookkeeping fields (delivery, lapse) on a card."""
        with self._lock:
            for item in self._items:
                if item.get("card_id") == card_id:
                    item.update(fields)
                    self._persist_locked()
                    return dict(item)
        return None


#: An image the note shows: an Obsidian embed, ``![[plate.png]]``, or a
#: Markdown image, ``![alt](path)``.
_PICTURE = re.compile(r"!\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]|!\[[^\]]*\]\((?:<([^>]+)>|([^)\s]+))(?:\s+\"[^\"]*\")?\)")
#: How many of a note's pictures the bar shows beside its question: the last
#: ones, as a note adds its newest pictures at the end.
CARD_PICTURES = 4


#: What counts as a picture: an embed of another note (`![[REQ-0001]]`) is
#: not one (found by the independent review of FEAT-0184).
_PICTURE_SUFFIXES = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".avif", ".bmp")


def note_pictures(body: str, limit: int | None = CARD_PICTURES) -> list[str]:
    """The image targets a note's body shows, each once, in the order they
    appear; the last `limit` of them, or all with `limit=None`. The bar shows
    them as thumbnails beside a question about the note (2026-11-20)."""
    seen: list[str] = []
    for m in _PICTURE.finditer(body or ""):
        target = (m.group(1) or m.group(2) or m.group(3) or "").strip()
        if (target and not target.startswith(("http://", "https://", "data:"))
                and target.lower().endswith(_PICTURE_SUFFIXES) and target not in seen):
            seen.append(target)
    return seen if limit is None else seen[-limit:]


def note_was_guessed(card: dict[str, Any]) -> bool:
    """Whether the plugin chose the card's note: Claude Code's question dialog
    names none, so the plugin files it on the last focused note or the
    snapshot's focus item (TASK-0766) and says so in `note_inferred_from`."""
    payload = card.get("payload")
    return isinstance(payload, dict) and bool(payload.get("note_inferred_from"))


def goes_into_note(card: dict[str, Any]) -> bool:
    """Whether an answer is written into the card's note as a Decision record
    line. Every answer is, except a Decline on a note the plugin guessed: that
    line would record a question the note is not about (ISS-0331, TASK-0816).
    Accept, Change and Reply there are still written, as is a Decline on a
    note the agent named."""
    verb = (card.get("answer") or {}).get("verb")
    return not (verb == "decline" and note_was_guessed(card))


def answer_words(card: dict[str, Any]) -> str:
    """The answer in one line, for the note and for the session that asked."""
    ans = card.get("answer") or {}
    verb = ans.get("verb") or ""
    label = next((lab for v, lab, _k in ANSWERS if v == verb), verb.capitalize())
    pieces: list[str] = []
    parts = card.get("parts") or []
    if parts and ans.get("parts"):
        for k, (p, a) in enumerate(zip(parts, ans["parts"]), start=1):
            chosen = a.get("option")
            if p.get("several"):
                said = _named(p, a.get("options") or [])
            else:
                said = (p.get("options") or [])[chosen - 1] if chosen else ""
            words = " — ".join(x for x in (said, a.get("text") or "") if x)
            pieces.append(f"{k}. {p['title']} → {words}")
        # Words for the card as a whole, beside the answer to each question:
        # they were stored and never sent (found 2026-11-20).
        if ans.get("text"):
            pieces.append(f"On the whole card: {ans['text']}")
        head = label if verb != "reply" else "Answered"
        return head + ":\n" + "\n".join(pieces)
    chosen = ans.get("option")
    ticks = (ans.get("options") or []) if card.get("several") else []
    if ticks:
        pieces.append(f"option{'s' if len(ticks) > 1 else ''} {', '.join(map(str, ticks))}: "
                      f"{_named(card, ticks)}")
    elif chosen:
        pieces.append(f"option {chosen}: {(card.get('options') or [])[chosen - 1]}")
    if ans.get("text"):
        pieces.append(ans["text"])
    return f"{label}" + (f" — {'; '.join(pieces)}" if pieces else "")


def lapse_told(item: dict[str, Any]) -> dict[str, Any]:
    """The lapse of a card being overturned, with whether its message had
    reached a session, and which, before the answer replaces its delivery:
    the answer's message says so (TASK-0797). Sent, or read by the waiting
    `cockpit ask --wait`, counts as told. `CardStore.answer` and
    `preview_text` both use it, so the preview says what is sent."""
    sent = item.get("delivery") or {}
    told = sent.get("state") in ("sent", "not-sent")
    return {**(item.get("lapse") or {}), "told": told,
            "told_session": (str(sent.get("session") or item.get("session_id") or "") if told else "")}


def preview_text(card: dict[str, Any], *, verb: str, option: Any = None, text: str = "",
                 options: Any = None, parts: Any = None, by: str, to_session: str | None = None) -> str:
    """What the agent would be sent if Edwin answered `card` this way now, for
    the bar's "What the agent receives" box (FEAT-0184, TASK-0820). Built by
    `delivery_text` from a copy, so the box and the message cannot differ.
    Nothing is stored or checked: a question not answered yet reads "(not
    answered yet)" instead of refusing the whole preview.

    `to_session` is who would receive it, as `delivery_text` takes it: the
    caller passes another session's ID when the asking session has ended, so
    the preview opens as a later session's message does. A lapsed card being
    overturned gets the same lapse record the answer writes (both found by
    the independent review of FEAT-0184)."""
    verb = _text(verb, 20).lower() or "accept"
    if verb not in VERBS:
        raise CardError(f"{verb!r} is not an answer; one of {', '.join(VERBS)}")
    if verb == "later":
        return "Later sends nothing. The card comes back in the bar."

    def number(n: Any, offered: list[Any]) -> int | None:
        k = _number(n)
        return k if k is not None and 1 <= k <= len(offered) else None

    def ticked(question: dict[str, Any], one: Any, many: Any) -> list[int]:
        offered = question.get("options") or []
        given = many if isinstance(many, list) else [one]
        return sorted({k for k in (number(n, offered) for n in given) if k})

    answers: list[dict[str, Any]] = []
    want = card.get("parts") or []
    if want and verb != "decline":
        given = parts if isinstance(parts, list) else []
        for k, p in enumerate(want):
            a = given[k] if k < len(given) and isinstance(given[k], dict) else {}
            words = _text(a.get("text"), 2000)
            if p.get("several"):
                ticks = ticked(p, a.get("option"), a.get("options"))
                answers.append({"option": None, "options": ticks,
                                "text": words if (ticks or words) else "(not answered yet)"})
                continue
            opt = number(a.get("option"), p.get("options") or [])
            answers.append({"option": opt, "text": words if (opt or words) else "(not answered yet)"})
    said = _text(text)
    answer: dict[str, Any] = {"verb": verb, "option": number(option, card.get("options") or []),
                              "parts": answers, "by": by}
    if card.get("several"):
        answer["option"] = None
        answer["options"] = ticked(card, option, options)
        if verb == "accept" and not answer["options"] and not said:
            said = "(not answered yet)"
    draft = {**card, "answer": {**answer, "text": said}}
    if card.get("status") == "lapsed" and card.get("lapse") and not card.get("answer"):
        draft["lapse"] = lapse_told(card)
    draft["answer"]["into_note"] = goes_into_note(draft)
    return delivery_text(draft, to_session=to_session)


def _replaces_lapse(card: dict[str, Any], to_session: str | None, earlier: bool) -> str:
    """The sentence an answer that overturns a lapse ends with (fixed words
    only). It says whether the lapse was sent to this session, to another, or
    to none yet: `CardStore.answer` records which when Edwin overturns it
    (TASK-0797). A lapse overturned before that was recorded says neither."""
    lapse = card.get("lapse")
    if not lapse:
        return ""
    whose = "that card" if earlier else "your card"
    after = " Go by this answer, not that assumption."
    if "told" not in lapse:
        return f" It replaces the assumption {whose} lapsed into." + after
    if not lapse.get("told"):
        return (f" Before this answer, {whose} lapsed into the assumption it was filed with. "
                "No session had been sent that lapse, and none will be." + after)
    target = to_session or card.get("session_id") or ""
    if str(lapse.get("told_session") or "") == target:
        return f" It replaces the assumption {whose} lapsed into, which was sent to you." + after
    return (f" It replaces the assumption {whose} lapsed into, which was sent to another session "
            "in this project." + after)


def delivery_text(card: dict[str, Any], to_session: str | None = None) -> str:
    """What a session is told, typed in as its next prompt: the session that
    asked, or, when it has ended, the next one started in the project
    (FEAT-0173), which is told the card was an earlier session's."""
    asked = card.get("session_id") or ""
    earlier = bool(to_session and to_session != asked)
    lead = "An earlier session in this project filed this card. " if earlier else ""
    if card.get("lapse") and not card.get("answer"):
        return lead + str(card["lapse"].get("delivery_text") or "")
    replaces = _replaces_lapse(card, to_session, earlier)
    # A kind that asks the session to do something, such as apply an accepted
    # edit (FEAT-0174), writes its own prompt on the answer.
    written = (card.get("answer") or {}).get("prompt")
    if isinstance(written, str) and written.strip():
        return lead + written + replaces
    # Who answered is the record's word for it (FEAT-0170): an unsigned
    # answer is an agent's, whatever it claims, and is never called Edwin's.
    by = str((card.get("answer") or {}).get("by") or "")
    who = "Edwin" if by.startswith("user:") else (by or "an agent")
    whose = "a card an earlier session in this project filed" if earlier else "your card"
    if (card.get("answer") or {}).get("into_note", True):
        where = f"It is written into {card.get('note_id')} under \"Decision record\"."
    else:
        where = (f"It is not written into {card.get('note_id')}: the question dialog names no note, so the "
                 "cockpit guessed that one, and a Decline there would only record a question it is not about.")
    return (f"{who} answered {whose} in the cockpit about {card.get('note_id')} "
            f"(card {card.get('card_id')}): {card.get('title')}\n{answer_words(card)}\n"
            + where + replaces)


# ---- each kind in one place (TASK-0761) ------------------------------------
#
# A kind of card registers two handlers in its own module, `card_<kind>.py`:
# `check`, run when an agent files the card, and `answer`, run once Edwin has
# answered it (Later excepted). The routes in `server.py` call them and hold
# no code for any one kind, so FEAT-0174, FEAT-0175 and FEAT-0176 each add a
# file rather than a branch in the same function.


@dataclass
class FileContext:
    """What a kind's `check` may read: the note the card names."""
    index: Any
    docs_root: Path
    note_id: str
    note_rel: str


@dataclass
class AnswerContext:
    """What a kind's `answer` may use. `record` writes the answer into the
    note as a Decision record line; `deliver` sends it to the session that
    asked. The question kind does both, in that order, and a kind that
    wants the same calls them itself."""
    index: Any
    docs_root: Path
    who: str
    signed: bool
    record: Callable[[dict[str, Any]], None]
    deliver: Callable[[dict[str, Any]], dict[str, Any] | None]
    update: Callable[..., dict[str, Any] | None]
    extra: dict[str, Any] = field(default_factory=dict)


#: `check(raw, ctx)` returns the payload to keep on the card, or None to keep
#: the one sent; it raises `CardError` to refuse the card.
CheckFn = Callable[[dict[str, Any], FileContext], "dict[str, Any] | None"]
#: `answer(card, ctx)` acts on the answer and returns the card as it now is,
#: or None. Raising `CardError` (or `note_writes.WriteError`) puts the card
#: back to open and tells Edwin why.
AnswerFn = Callable[[dict[str, Any], AnswerContext], "dict[str, Any] | None"]
#: `changed(card, text, store)` runs when a live card's note file changes
#: (FEAT-0174: an accepted edit closes once the agent has applied it). `text`
#: is the note's text now, or None when the file is gone. It returns the card
#: when it changed it, or None.
ChangedFn = Callable[[dict[str, Any], "str | None", "CardStore"], "dict[str, Any] | None"]


@dataclass
class KindHandlers:
    check: CheckFn | None = None
    answer: AnswerFn | None = None
    changed: ChangedFn | None = None


_HANDLERS: dict[str, KindHandlers] = {}


def register_kind(kind: str, *, check: CheckFn | None = None, answer: AnswerFn | None = None,
                  changed: ChangedFn | None = None) -> None:
    """Called by a `card_<kind>.py` module when it is imported."""
    _HANDLERS[kind] = KindHandlers(check=check, answer=answer, changed=changed)


def note_changed(store: CardStore, docs_root: Path, note_rel: str,
                 on_missing: Callable[[], None] | None = None) -> list[dict[str, Any]]:
    """Tell each live card about `note_rel` that its note changed, if its kind
    wants to know. Returns the cards a kind changed, for the bar to redraw.

    With `on_missing`, a note that cannot be read is not reported as gone:
    `on_missing()` is called instead, for the caller to look again a moment
    later (TASK-0795). An editor that saves by deleting the file and writing
    it again leaves it missing for an instant."""
    _load_kinds()
    out: list[dict[str, Any]] = []
    text: str | None = None
    read = False
    # The watcher's paths fold case (macOS volumes), so the match does too.
    want = note_rel.lower()
    for card in store.all():
        if card.get("status") not in LIVE or str(card.get("note_rel") or "").lower() != want:
            continue
        fn = _HANDLERS.get(str(card.get("kind") or "")) or KindHandlers()
        if fn.changed is None:
            continue
        if not read:
            try:
                text = (docs_root / note_rel).read_text(encoding="utf-8")
            except OSError:
                text = None
            read = True
            if text is None and on_missing is not None:
                on_missing()
                return []
        now = fn.changed(card, text, store)
        if now:
            out.append(now)
    return out


def _answer_question(card: dict[str, Any], ctx: AnswerContext) -> dict[str, Any] | None:
    if (card.get("answer") or {}).get("into_note", True):
        ctx.record(card)
    return ctx.deliver(card)


register_kind("question", answer=_answer_question)

_loaded = False


def _load_kinds() -> None:
    """Import every `card_<kind>.py` in this package once, so each registers
    itself. Found by name, so adding a kind edits no list."""
    global _loaded
    if _loaded:
        return
    _loaded = True
    package = __name__.rsplit(".", 1)[0]
    here = Path(__file__).resolve().parent
    for mod in sorted(pkgutil.iter_modules([str(here)]), key=lambda m: m.name):
        if mod.name.startswith("card_"):
            importlib.import_module(f"{package}.{mod.name}")


def handlers(kind: str) -> KindHandlers:
    """A kind's handlers. A kind with no module is a question: its check is
    none and its answer is recorded and delivered."""
    _load_kinds()
    found = _HANDLERS.get(kind)
    question = _HANDLERS["question"]
    if found is None:
        return question
    return KindHandlers(check=found.check, answer=found.answer or question.answer,
                        changed=found.changed)
