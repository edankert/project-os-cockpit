"""Hook-fed agent session tracking (FEAT-0019 / TASK-0114).

Claude Code (and Codex, via an adapter forwarder) can POST structured
lifecycle events to ``/api/agent-hook`` — ``SessionStart``,
``UserPromptSubmit``, ``PreToolUse``, ``PostToolUse``,
``PermissionRequest``, ``Notification``, ``Stop``, ``SessionEnd``, plus
a cockpit-defined ``Statusline`` event carrying cost/context data. This
module owns the per-workspace accumulation of those events:

* the **headline state mapping** (``UserPromptSubmit`` → ``busy``,
  ``PermissionRequest`` → ``needs-input``, ``Stop`` → ``waiting``,
  ``SessionEnd`` → ``idle``) that feeds the existing ``CockpitState``
  agent-state machine,
* the **activity feed** (current prompt, tool, file) fanned out as
  ``cockpit:agent-activity`` SSE events,
* the **session index** (TASK-0123): a bounded, atomically-persisted
  record of past sessions under ``.cockpit/sessions.json``,
* the **undocumented-work rule** (TASK-0125): source files edited with
  no TASK/ISS/CHG note touched,
* **CHG provenance** (TASK-0126): correlating CHG notes created during
  a live session.

Trust model (RISK-0004): payloads arrive from localhost but are
*untrusted input* — any local process can POST here. Everything is
shape-validated, size-capped, and clipped before storage; nothing from
a payload is ever rendered as HTML by this layer. Unknown events are
logged and dropped rather than erroring, so hook-schema drift in the
CLIs cannot break ingestion.
"""

from __future__ import annotations

import collections
import datetime as _dt
import glob as _glob
import json
import logging
import os
import re
import shlex
import subprocess
import threading
import uuid
from pathlib import Path
from typing import Any, Callable

from . import estimates, helpers, test_runs
from . import session_cache
from .events import relative_to_ci

log = logging.getLogger("project_os_cockpit.agent_hooks")

# Hard cap on accepted request bodies. PostToolUse payloads for Write
# carry whole file contents in ``tool_input``, so this is deliberately
# generous; storage below clips to small fields regardless.
MAX_BODY_BYTES = 2 * 1024 * 1024

SESSIONS_MAX = 50      # persisted session records per workspace
DISPATCHES_MAX = 30    # pending dispatch records kept (FEAT-0025)
REQUESTS_MAX = 20      # CLI queue-requests awaiting desktop pickup
# A pending dispatch is stamped onto the next session that starts
# within this window; older ones are considered abandoned.
DISPATCH_STAMP_WINDOW_SECONDS = 900.0
PROMPTS_MAX = 50       # prompts kept per session
PROMPT_CLIP = 500      # chars kept per prompt
FILES_MAX = 200        # touched files kept per session
STATUS_TOUCHED_MAX = 60  # notes whose status changed, kept per session (TASK-0194)
MESSAGE_CLIP = 300     # chars kept for notification/stop messages
#: What a session is running (ISS-0327 / TASK-0689): tool calls not yet
#: answered, the agents it started, and the `Agent` calls whose agent has not
#: started yet, each kept to this many.
WORK_MAX = 20
#: The hook events the sidecar keeps for `/api/cockpit/hook-log`: enough to
#: see which event dropped a worker (ISS-0328 / TASK-0748).
HOOK_LOG_MAX = 200
#: An agent id as Claude Code writes it into a file name. Anything else is not
#: looked up on disk.
_AGENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
RUNNING_CLIP = 200     # chars kept of a running call's first words
#: The tickets each worker reads, writes and creates (FEAT-0163 / TASK-0690),
#: kept per worker. An agent that stopped is served, marked done, until the
#: next prompt (FEAT-0167 / TASK-0707).
TICKETS_MAX = FILES_MAX
#: The notes one glob in a shell command may count (TASK-0701).
SHELL_GLOB_MAX = 20
#: How long the list of this repository's git worktrees is trusted.
WORKTREES_TTL_SECONDS = 60.0
PERSIST_INTERVAL_SECONDS = 5.0
# A cockpit-terminal session with the opt-in external hook enabled fires
# BOTH capture paths, posting the same payload ~100ms apart. Identical
# (session, event, payload) within this window is that double-capture,
# not two real events — drop the second (TASK-0152).
DEDUP_WINDOW_SECONDS = 2.0
# The cockpit's Claude plugin (FEAT-0156) marks every post with this key.
# Once a session has sent a marked post, an unmarked Claude post for it is
# the opt-in external hook (FEAT-0027) capturing the same event a second
# time, and is dropped. The window above still catches a terminal opened
# before the plugin, whose shell runs the old generated hooks.
PLUGIN_MARK = "_cockpit_plugin"
# A delivery is one dispatched prompt on its way to one Claude session, which
# the cockpit's plugin submits once the session is idle (FEAT-0158). States:
#   held       nothing will submit it: no plugin claims the session yet, or
#              the session ended (``reason`` says which)
#   waiting    the plugin will submit it once the session is idle
#              (``waiting_for: "you"`` while the person has stopped the
#              session with Esc: it follows their next message, TASK-0659)
#   sending    the plugin called ``$.prompt.submit``; the turn has not started
#   cancelling unused: a prompt being submitted cannot be withdrawn, because a
#              plugin's own `prompt.submit` hook never sees its own
#              submission (TASK-0655's live run), so there is nothing to ask
#   started    the session's turn started with it: delivered
#   cancelled  withdrawn before the plugin claimed it (TASK-0657)
#   dropped    ``$.prompt.submit`` refused it; ``reason`` says why
DELIVERY_FINISHED = frozenset({"started", "cancelled"})
DELIVERIES_MAX_OPEN = 30       # unfinished deliveries kept per workspace
DELIVERIES_KEEP_FINISHED = 30  # finished ones kept, newest first, then pruned
DELIVERY_REASON_UNCLAIMED = "this Claude session has no cockpit plugin"
DELIVERY_REASON_ENDED = "the session ended"
# A prompt the plugin was submitting when its session ended, or its sidecar
# restarted: it may have started a turn that nobody reported (TASK-0662).
DELIVERY_REASON_UNCONFIRMED = "the session ended before Claude confirmed its turn, so it may have run"
# On their way into a session the plugin speaks for.
DELIVERY_PENDING = frozenset({"waiting", "sending"})


def _can_still_be_submitted(d: dict[str, Any]) -> bool:
    """Counts toward the cap: on its way, or held only until a plugin claims
    its session. A prompt whose session ended, or that was dropped, cannot
    block new dispatches (TASK-0662)."""
    return d.get("state") in DELIVERY_PENDING or (
        d.get("state") == "held" and d.get("reason") == DELIVERY_REASON_UNCLAIMED)

# Notification subtypes that mean "a human must act now" — the agent is
# blocked mid-work. idle_prompt is deliberately excluded (see below):
# a finished turn is `waiting` (review me), not blocked, and must not
# escalate to the red needs-input tier (TASK-0156, the never-ending
# red-blink report 2026-07-19).
_NEEDS_INPUT_NOTIFICATIONS = frozenset(
    {"permission_prompt", "elicitation_dialog"}
)
# Notification subtypes that mean "the agent finished and is idling,
# waiting for you" — the amber `waiting` tier, same as a Stop.
_WAITING_NOTIFICATIONS = frozenset({"idle_prompt"})
# Tool names whose tool_input.file_path counts as "touching a file".
_EDIT_TOOLS = frozenset(
    {"Edit", "Write", "MultiEdit", "NotebookEdit", "apply_patch"}
)
_PATCH_PATH = re.compile(r"^\*\*\* (?:Update File|Add File|Delete File|Move to): (.+)$", re.MULTILINE)


def _codex_patch_paths(command: str, cwd: str | None, root: Path) -> list[str]:
    """Read file paths from an apply_patch payload, never from a Bash command."""
    base = Path(cwd) if isinstance(cwd, str) and cwd else root
    paths: list[str] = []
    for match in _PATCH_PATH.finditer(command):
        candidate = Path(match.group(1).strip())
        absolute = candidate if candidate.is_absolute() else base / candidate
        absolute = absolute.resolve(strict=False)
        if relative_to_ci(absolute, root) is not None:
            value = str(absolute)
            if value not in paths:
                paths.append(value)
        if len(paths) >= FILES_MAX:
            break
    return paths
# Docs-note filename prefixes that satisfy the documentation contract
# for the undocumented-work rule (TASK-0125).
_DOC_NOTE_PREFIXES = ("TASK-", "ISS-", "CHG-")
# Broader set — every trackable note type — for the live-work views
# (FEAT-0036): "what items is this session touching", independent of the
# narrower undocumented-work contract above.
_WORK_NOTE_PREFIXES = (
    "TASK-", "ISS-", "FEAT-", "REQ-", "PHASE-", "RISK-", "CHG-", "ADR-", "TST-",
)

# ---- tickets a worker reads, writes and creates (FEAT-0163 / TASK-0690) ----
#
# A *worker* is the main session or one agent it started; a *ticket* is a
# note whose file name starts with one of the prefixes above. The ID comes
# from the file name, so a note an agent writes in a worktree is matched as
# well as one under this docs root. A change note's ID is its whole stem.
_TICKET_ID = re.compile(
    r"^((?:%s)-\d+)(?=[-_.]|$)"
    % "|".join(p.rstrip("-") for p in _WORK_NOTE_PREFIXES if p != "CHG-"),
    re.IGNORECASE,
)
_READ_TOOLS = frozenset({"Read", "NotebookRead"})
_PATCH_OP = re.compile(r"^\*\*\* (Update File|Add File|Move to): (.+)$", re.MULTILINE)
#: The worker key of the main session's own calls.
MAIN_WORKER = ""


#: Commands whose file arguments a worker reads (TASK-0701).
_SHELL_READERS = frozenset({
    "cat", "head", "tail", "less", "more", "bat", "nl", "sed", "awk", "grep",
    "egrep", "fgrep", "rg", "ag", "wc", "cut", "sort", "uniq", "diff", "cmp",
    "jq", "yq", "tee",
})
#: Words that run the command after them: `sudo cat x` reads x.
_SHELL_WRAPPERS = frozenset({"sudo", "command", "env", "nice", "time", "nohup"})
_SHELL_ASSIGNMENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
_SHELL_PUNCT = frozenset("();<>|&")
_HEREDOC = re.compile(r"(?<!<)<<(?!<)-?\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1")


def _strip_heredocs(command: str) -> str:
    """The command without its here-documents' bodies, which are a script's
    input and never a command's arguments."""
    lines = command.split("\n")
    kept: list[str] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        kept.append(line)
        i += 1
        for match in _HEREDOC.finditer(line):
            while i < len(lines) and lines[i].strip() != match.group(2):
                i += 1
            i += 1                      # the delimiter's own line
    return "\n".join(kept)


def _shell_touches(command: str) -> list[tuple[str, str, str | None]]:
    """`(how, path, cd)` for each file a shell command names to read or to
    write (TASK-0701). `how` is "read" or "write"; `cd` is where an earlier
    `cd` in the same command moved, or None.

    A read is a file argument of a command that reads files, or a file fed
    in with `<`. A write is the target of `>` or `>>`, an argument of `tee`,
    or an argument of `sed -i`. A path is returned as written, globs and
    all; the caller decides whether it is a note. A command the parser
    cannot split names nothing."""
    try:
        lex = shlex.shlex(
            _strip_heredocs(command).replace("\n", " ; "),
            posix=True, punctuation_chars=True,
        )
        lex.whitespace_split = True
        tokens = list(lex)
    except ValueError:
        return []
    found: list[tuple[str, str, str | None]] = []
    cd: str | None = None
    words: list[str] = []

    def flush() -> None:
        nonlocal cd
        rest = list(words)
        words.clear()
        while rest and (rest[0] in _SHELL_WRAPPERS or _SHELL_ASSIGNMENT.match(rest[0])):
            rest.pop(0)
        if not rest:
            return
        program, args = rest[0].rsplit("/", 1)[-1], rest[1:]
        if program == "cd":
            target = next((a for a in args if not a.startswith("-")), None)
            if target:
                target = os.path.expanduser(target)
                cd = target if cd is None or os.path.isabs(target) else os.path.join(cd, target)
            return
        if program not in _SHELL_READERS:
            return
        writes = program == "tee" or (
            program == "sed" and any(a == "-i" or (a.startswith("-i") and not a.startswith("--")) or a == "--in-place" or a.startswith("--in-place=") for a in args)
        )
        # Options and patterns are passed on too: none of them names a note,
        # and the caller keeps only the arguments that do.
        for arg in args:
            if arg:
                found.append(("write" if writes else "read", arg, cd))

    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok and set(tok) <= _SHELL_PUNCT:
            if "(" in tok or ")" in tok or tok in ("&", "&&") or tok[0] in "|;":
                flush()                              # | || && ; & ( )
            elif tok in (">", ">>", ">|", "&>", "&>>") and i + 1 < len(tokens):
                found.append(("write", tokens[i + 1], cd))
                i += 1
            elif tok == "<" and i + 1 < len(tokens):
                found.append(("read", tokens[i + 1], cd))
                i += 1
            else:                                    # >& <& << <<< and the like
                i += 1
            i += 1
            continue
        words.append(tok)
        i += 1
    flush()
    return found


def _ticket_id(name: str) -> str | None:
    """The ticket ID a note's file name carries, or None for any other file."""
    if not name.lower().endswith(".md"):
        return None
    stem = name[:-3]
    if stem.upper().startswith("CHG-"):
        return stem
    match = _TICKET_ID.match(stem)
    return match.group(1).upper() if match else None


def _utc_now_iso() -> str:
    return _dt.datetime.now(_dt.timezone.utc).isoformat(timespec="milliseconds")


def _parse_iso(ts: str) -> float:
    try:
        return _dt.datetime.fromisoformat(ts).timestamp()
    except (ValueError, TypeError):
        return 0.0


def _normalize_reset(value: Any) -> str | None:
    """Normalise a rate-limit ``resets_at`` to an ISO-8601 string so every
    UI surface parses it the same way (review finding F2). Accepts an ISO
    string as-is, or a Unix epoch in seconds or milliseconds."""
    if isinstance(value, str) and value:
        return value
    if isinstance(value, (int, float)):
        secs = value / 1000.0 if value > 1e11 else float(value)
        try:
            return _dt.datetime.fromtimestamp(
                secs, _dt.timezone.utc
            ).isoformat(timespec="seconds")
        except (ValueError, OverflowError, OSError):
            return None
    return None


def _call_words(tool: str, tool_input: dict[str, Any]) -> str:
    """The first words of what a tool call does: a `Bash` command, an
    `Agent` call's description, the file an edit touches, or a search's
    pattern. Empty when none of these is there."""
    for key in ("command", "description", "file_path", "path", "pattern", "url", "query"):
        value = tool_input.get(key)
        if isinstance(value, str) and value.strip():
            return _clip(" ".join(value.split()), RUNNING_CLIP)
    return ""


def _clip(value: Any, limit: int) -> str:
    text = str(value)
    return text if len(text) <= limit else text[: limit - 1] + "…"


class AgentSessionTracker:
    """Accumulates hook events into per-session records for one workspace.

    Thread-safe: the HTTP server is multi-threaded and the watcher
    thread calls :meth:`on_file_event` concurrently with ingestion.
    """

    def __init__(
        self, *, docs_root: Path, sessions_path: Path | None = None,
        running: Callable[[], frozenset[str]] | None = None,
    ) -> None:
        self._lock = threading.Lock()
        #: Whether a session filed a card at or after a time, set by the
        #: server, which holds the cards (TASK-0850).
        self.open_card: Callable[[str, float], bool] | None = None
        # The session ids whose Claude process is running (TASK-0732). A
        # session waiting for you sends no hooks; this says it is still there.
        # None, as in the tests, leaves only the ten-minute rule.
        self._running = running
        self._docs_root = docs_root.resolve()
        self._sessions_path = sessions_path
        self._sessions: dict[str, dict[str, Any]] = {}
        self._order: list[str] = []  # session ids, oldest first
        # Dispatch ledger (FEAT-0025 / TASK-0135): dispatches awaiting
        # a session to stamp, and CLI queue-requests awaiting the
        # desktop shell (TASK-0136).
        self._pending_dispatches: list[dict[str, Any]] = []
        self._dispatch_requests: list[dict[str, Any]] = []
        # Deliveries (FEAT-0158 / TASK-0654), oldest first.
        self._deliveries: list[dict[str, Any]] = []
        self._delivery_changes: list[dict[str, Any]] = []
        self._activity: dict[str, Any] | None = None
        self._last_persist = 0.0
        # Dedup window for the terminal+external double-capture
        # (TASK-0152): {(sid, event, digest): monotonic-ish ts}.
        self._recent_events: dict[tuple[str, str, int], float] = {}
        # The last hook events, oldest first (ISS-0328 / TASK-0748).
        self._hook_log: collections.deque[dict[str, Any]] = collections.deque(maxlen=HOOK_LOG_MAX)
        self._live_ttl = float(
            os.environ.get("COCKPIT_AGENT_SESSION_TTL_SECONDS", "600")
        )
        # This repository's other worktrees and when they were read
        # (TASK-0690).
        self._worktrees: tuple[float, list[Path]] = (0.0, [])
        if sessions_path is not None:
            self._seed(sessions_path)

    # ---- persistence ----

    def _seed(self, path: Path) -> None:
        """Best-effort load of past sessions. Sessions that were live
        when the previous process died are marked ended so they can't
        ghost as live forever."""
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError, TypeError):
            return
        if not isinstance(data, dict) or not isinstance(
            data.get("sessions"), list
        ):
            return
        running = self._running_now()
        for rec in data["sessions"]:
            if not isinstance(rec, dict):
                continue
            sid = rec.get("session_id")
            if not isinstance(sid, str) or not sid:
                continue
            # Unless its Claude process is still running (TASK-0732): a cockpit
            # restart must not end a session that is waiting for you.
            if rec.get("ended") is None and sid not in running:
                rec["ended"] = rec.get("last_event") or _utc_now_iso()
            self._sessions[sid] = rec
            self._order.append(sid)
        for rec in data.get("deliveries") or []:
            if isinstance(rec, dict) and isinstance(rec.get("did"), str):
                self._deliveries.append(rec)
        # Every session was just marked ended, bar the running ones, so
        # nothing addressed to one of the others can still be submitted.
        for sid in list(self._sessions):
            if self._sessions[sid].get("ended") is not None:
                self._hold_deliveries_locked(sid, DELIVERY_REASON_ENDED, _utc_now_iso())

    def _running_now(self) -> frozenset[str]:
        """The running Claude sessions, or none when nothing can say."""
        if self._running is None:
            return frozenset()
        try:
            return self._running()
        except Exception:   # a reader that fails says nothing, never "dead"
            return frozenset()

    def _is_live_locked(
        self, sess: dict[str, Any], now: float, running: frozenset[str],
    ) -> bool:
        """Not ended, and either heard from in the last ten minutes or its
        Claude process is running (TASK-0732)."""
        if sess.get("ended") is not None:
            return False
        return (now - _parse_iso(sess["last_event"]) <= self._live_ttl
                or sess.get("session_id") in running)

    def _persist_locked(self, *, force: bool = False) -> None:
        """Atomic (temp+rename) mirror of the session index. Called
        under the instance lock; failures are logged, never raised."""
        if self._sessions_path is None:
            return
        now = _dt.datetime.now().timestamp()
        if not force and now - self._last_persist < PERSIST_INTERVAL_SECONDS:
            return
        self._last_persist = now
        # Retention: keep the most recent SESSIONS_MAX records.
        while len(self._order) > SESSIONS_MAX:
            dropped = self._order.pop(0)
            self._sessions.pop(dropped, None)
        payload = {
            "sessions": [self._sessions[sid] for sid in self._order],
            "deliveries": self._deliveries,
        }
        try:
            self._sessions_path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self._sessions_path.with_name(
                self._sessions_path.name + ".tmp"
            )
            tmp.write_text(
                json.dumps(payload, ensure_ascii=False), encoding="utf-8"
            )
            os.replace(tmp, self._sessions_path)
        except OSError as exc:
            log.warning(
                "session index write failed for %s: %s",
                self._sessions_path, exc,
            )

    # ---- ingestion ----

    def _session_locked(self, sid: str, agent: str, ts: str) -> dict[str, Any]:
        sess = self._sessions.get(sid)
        if sess is None:
            sess = {
                "session_id": sid,
                "agent": agent,
                "started": ts,
                "ended": None,
                "last_event": ts,
                "cwd": None,
                "transcript_path": None,
                "prompts": [],
                "files": [],
                "docs_notes": [],
                "work_ts": {},
                "prompt_started": None,
                "status_touched": {},
                "cost": None,
                "chg_ids": [],
                "dispatches": [],
                "undocumented": False,
                "open_calls": {},
                "agents": {},
                "agent_requests": [],
            }
            self._sessions[sid] = sess
            self._order.append(sid)
            # Stamp fresh pending dispatches onto the session they most
            # plausibly started (TASK-0135) — same correlation pattern
            # as CHG notes.
            now = _dt.datetime.now(_dt.timezone.utc).timestamp()
            fresh = [
                d for d in self._pending_dispatches
                if now - _parse_iso(d["ts"]) <= DISPATCH_STAMP_WINDOW_SECONDS
            ]
            if fresh:
                sess["dispatches"] = [dict(d) for d in fresh]
                self._pending_dispatches = [
                    d for d in self._pending_dispatches if d not in fresh
                ]
        return sess

    def _record_file_locked(self, sess: dict[str, Any], file_path: str) -> str | None:
        """Record a touched file; returns the docs-relative path when
        the file lives under the docs root, else None."""
        rel = relative_to_ci(Path(file_path), self._docs_root)
        entry = rel if rel is not None else file_path
        files = sess["files"]
        if entry in files:
            files.remove(entry)  # move to end = most recent
        files.append(entry)
        del files[:-FILES_MAX]
        if rel is not None:
            name = rel.rsplit("/", 1)[-1]
            if name.upper().startswith(_DOC_NOTE_PREFIXES):
                if rel not in sess["docs_notes"]:
                    sess["docs_notes"].append(rel)
            if name.upper().startswith(_WORK_NOTE_PREFIXES):
                work = sess.setdefault("work_notes", [])
                if rel not in work:
                    work.append(rel)
                # Last edit-touch per work note (TASK-0191) — drives the
                # prompt-scoped in-flight set and the active-item pulse.
                sess.setdefault("work_ts", {})[rel] = (
                    sess.get("last_event") or _utc_now_iso()
                )
        self._refresh_undocumented_locked(sess)
        return rel

    # ---- tickets a worker reads, writes and creates (TASK-0690) ----

    def _repo_worktrees_locked(self) -> list[Path]:
        """This repository's other git worktrees, read with `git worktree
        list` at most once a minute. An agent started with `isolation:
        worktree` writes its notes there. An error reads as none."""
        read_at, roots = self._worktrees
        now = _dt.datetime.now().timestamp()
        if now - read_at < WORKTREES_TTL_SECONDS:
            return roots
        repo = self._docs_root.parent
        roots = []
        try:
            out = subprocess.run(
                ["git", "-C", str(repo), "worktree", "list", "--porcelain"],
                capture_output=True, text=True, timeout=2, check=False,
            ).stdout
            for line in out.splitlines():
                if line.startswith("worktree "):
                    root = Path(line[len("worktree "):]).resolve(strict=False)
                    if relative_to_ci(root, repo) != "":
                        roots.append(root)
        except (OSError, subprocess.SubprocessError):
            roots = []
        self._worktrees = (now, roots)
        return roots

    def _ticket_at_locked(
        self, file_path: str, cwd: Any,
    ) -> tuple[str, str | None, Path] | None:
        """(ID, docs-relative path or None, absolute path) when the file is a
        ticket of THIS project: under its docs root, or under the docs folder
        of one of its worktrees. A note of the same name in another repo
        is not this project's ticket."""
        nid = _ticket_id(file_path.replace("\\", "/").rsplit("/", 1)[-1])
        if nid is None:
            return None
        candidate = Path(file_path)
        if not candidate.is_absolute():
            base = Path(cwd) if isinstance(cwd, str) and cwd else self._docs_root.parent
            candidate = base / candidate
        absolute = candidate.resolve(strict=False)
        rel = relative_to_ci(absolute, self._docs_root)
        if rel is not None:
            return nid, rel, absolute
        for root in self._repo_worktrees_locked():
            if relative_to_ci(absolute, root / self._docs_root.name) is not None:
                return nid, None, absolute
        return None

    def _track_tickets_locked(
        self, sess: dict[str, Any], event: str, body: dict[str, Any],
        ts: str, agent: str,
    ) -> None:
        """Record which ticket a tool call reads, writes or creates, on the
        worker that made the call: the agent its `agent_id` names, or the
        main session when there is none.

        Recorded at PreToolUse, where the cockpit plugin says which loop the
        call runs in (TASK-0689); a PostToolUse adds nothing. A Write to a
        path that does not exist yet is a create. Codex's `apply_patch` is
        read at PostToolUse, as its file record is: `Add File` is a create,
        `Update File` and `Move to` are writes. A `Bash` call's command is
        read for the notes it reads and writes (TASK-0701): see
        `_shell_touches`.
        """
        tool = body.get("tool_name")
        tool_input = body.get("tool_input")
        if not isinstance(tool, str) or not isinstance(tool_input, dict):
            return
        raw_agent = body.get("agent_id")
        worker = raw_agent[:128] if isinstance(raw_agent, str) and raw_agent else MAIN_WORKER
        tuid = body.get("tool_use_id")
        tuid = tuid[:128] if isinstance(tuid, str) and tuid else None
        cwd = body.get("cwd")
        found: list[tuple[str, str, str | None]] = []   # (how, id, rel)

        if event == "PreToolUse" and (
            tool in _READ_TOOLS or (tool in _EDIT_TOOLS and tool != "apply_patch")
        ):
            file_path = (
                tool_input.get("file_path") or tool_input.get("notebook_path")
                or tool_input.get("path")
            )
            if not isinstance(file_path, str) or not file_path:
                return
            ticket = self._ticket_at_locked(file_path, cwd)
            if ticket is None:
                return
            nid, rel, absolute = ticket
            if tool in _READ_TOOLS:
                how = "read"
            elif tool == "Write" and not absolute.exists():
                how = "create"
            else:
                how = "write"
            found.append((how, nid, rel))
        elif (
            event == "PreToolUse" and tool == "Bash"
            and isinstance(tool_input.get("command"), str)
        ):
            base = Path(cwd) if isinstance(cwd, str) and cwd else self._docs_root.parent
            for how, path, cd in _shell_touches(tool_input["command"]):
                where = base / os.path.expanduser(cd) if cd else base
                path = os.path.expanduser(path)
                if any(c in path for c in "*?["):
                    pattern = path if os.path.isabs(path) else str(where / path)
                    paths = sorted(_glob.glob(pattern))[:SHELL_GLOB_MAX]
                else:
                    paths = [path if os.path.isabs(path) else str(where / path)]
                for one in paths:
                    ticket = self._ticket_at_locked(one, None)
                    if ticket is None:
                        continue
                    nid, rel, absolute = ticket
                    if how == "write" and not absolute.exists():
                        how_now = "create"
                    else:
                        how_now = how
                    found.append((how_now, nid, rel))
        elif (
            event == "PostToolUse" and agent == "codex" and tool == "apply_patch"
            and isinstance(tool_input.get("command"), str)
        ):
            for match in _PATCH_OP.finditer(tool_input["command"]):
                ticket = self._ticket_at_locked(match.group(2).strip(), cwd)
                if ticket is not None:
                    how = "create" if match.group(1) == "Add File" else "write"
                    found.append((how, ticket[0], ticket[1]))

        seen = sess.setdefault("ticket_calls", [])
        for how, nid, rel in found:
            # One call is recorded once, however many times it is posted.
            if tuid:
                key = f"{tuid}:{nid}"
                if key in seen:
                    continue
                seen.append(key)
                del seen[:-TICKETS_MAX]
            tickets = sess.setdefault("tickets", {}).setdefault(worker, {})
            entry = tickets.pop(nid, None) or {"id": nid, "rel": rel, "first": ts}
            if rel and not entry.get("rel"):
                entry["rel"] = rel
            mark = entry.get(how) or {"first": ts, "count": 0}
            mark["last"] = ts
            mark["count"] += 1
            entry[how] = mark
            entry["last"] = ts
            tickets[nid] = entry             # re-inserted: the newest is last
            while len(tickets) > TICKETS_MAX:
                del tickets[next(iter(tickets))]

    @staticmethod
    def _tickets_view(sess: dict[str, Any], worker: str) -> list[dict[str, Any]]:
        """One worker's tickets, the most recently touched first."""
        tickets = (sess.get("tickets") or {}).get(worker) or {}
        return [
            {k: (dict(v) if isinstance(v, dict) else v) for k, v in t.items()}
            for t in reversed(list(tickets.values()))
        ]

    def _refresh_undocumented_locked(self, sess: dict[str, Any]) -> None:
        """TASK-0125 rule: source files edited (outside docs/) while no
        TASK/ISS/CHG note has been touched this session.

        Files under the docs root are stored docs-relative by
        ``_record_file_locked``; everything else keeps its absolute
        path — so "absolute path present" ⇔ "source file touched".
        """
        has_src = any(
            f.startswith("/") or (len(f) > 1 and f[1] == ":")
            for f in sess["files"]
        )
        sess["undocumented"] = has_src and not (
            sess["docs_notes"] or sess["chg_ids"]
        )

    def ingest(self, body: dict[str, Any]) -> dict[str, Any]:
        """Fold one hook payload into the tracker.

        Returns an outcome dict: ``{"ok": bool, "state": str | None,
        "message": str | None, "activity": dict | None,
        "ignored": bool}``. ``state`` is the headline agent-state the
        caller should record + fan out (None = no state change).
        """
        event = body.get("hook_event_name")
        if not isinstance(event, str) or not event:
            return {"ok": False, "error": "missing 'hook_event_name'"}
        sid = body.get("session_id")
        if not isinstance(sid, str) or not sid:
            # Codex notify payloads carry `thread-id` instead.
            sid = body.get("thread-id")
        sid = sid if isinstance(sid, str) and sid else "unknown"
        agent = body.get("agent")
        agent = agent if isinstance(agent, str) and agent else "claude"
        ts = _utc_now_iso()

        state: str | None = None
        message: str | None = None
        ignored = False
        ended_with_helper = (
            event == "Stop" and helpers.helper_runs(body.get("background_tasks"))
        )

        with self._lock:
            raw_child = body.get("agent_id")
            raw_source = body.get("source")
            raw_kind = body.get("agent_type")
            raw_transcript = body.get("agent_transcript_path")
            self._hook_log.append({
                "ts": ts, "event": event[:64], "session_id": sid[:128],
                "agent_id": raw_child[:128] if isinstance(raw_child, str) and raw_child else None,
                "source": raw_source[:32] if isinstance(raw_source, str) and raw_source else None,
                # What tells a real agent from Claude Code's own (TASK-0750).
                "agent_type": raw_kind[:128] if isinstance(raw_kind, str) and raw_kind else None,
                "has_transcript": isinstance(raw_transcript, str) and bool(raw_transcript)
                and Path(raw_transcript).is_file(),
            })
            # Drop the terminal+external double-capture (TASK-0152):
            # identical payload for the same session/event within the
            # dedup window. Never persisted, no state/activity fan-out.
            # The plugin's mark is left out of the comparison, so its copy
            # and the external hook's match in either order (FEAT-0156
            # review, TASK-0653). A marked copy dropped here still claims
            # the session, so the external hook's later posts are dropped.
            now_ts = _parse_iso(ts)
            marked = body.get(PLUGIN_MARK) is True
            try:
                digest = hash(json.dumps(
                    {k: v for k, v in body.items() if k != PLUGIN_MARK},
                    sort_keys=True, default=str))
            except (TypeError, ValueError):
                digest = None
            dk = (sid, event, digest) if digest is not None else None
            if dk is not None:
                seen = self._recent_events.get(dk)
                if seen is not None and now_ts - seen <= DEDUP_WINDOW_SECONDS:
                    if marked and agent == "claude":
                        self._claim_for_plugin_locked(sid, agent, ts)
                    return {"ok": True, "state": None, "message": None,
                            "activity": None, "ignored": True,
                            "duplicate": True}
            if agent == "claude":
                claimed = self._sessions.get(sid, {}).get("plugin_claimed")
                if marked:
                    if not claimed:
                        self._claim_for_plugin_locked(sid, agent, ts)
                elif claimed:
                    return {"ok": True, "state": None, "message": None,
                            "activity": None, "ignored": True,
                            "duplicate": True}
            # Only a post that is kept is remembered: a copy dropped above
            # must not make the plugin's own copy of that event look like a
            # duplicate of it.
            if dk is not None:
                self._recent_events[dk] = now_ts
                if len(self._recent_events) > 256:
                    cutoff = now_ts - DEDUP_WINDOW_SECONDS
                    self._recent_events = {
                        k: v for k, v in self._recent_events.items()
                        if v > cutoff
                    }
            sess = self._session_locked(sid, agent, ts)
            if agent == "codex" and body.get("_cockpit_notify"):
                if sess.get("native_codex_hook_seen"):
                    return {"ok": True, "state": None, "message": None,
                            "activity": None, "ignored": True}
            elif agent == "codex":
                sess["native_codex_hook_seen"] = True
            sess["last_event"] = ts
            # A session receiving fresh activity is alive again — clear a
            # stale `ended` marker (ISS-0014). `_seed` stamps `ended` on
            # every persisted-live session at startup so a dead one can't
            # ghost as live; but the soft live-reload (TASK-0014) restarts
            # the sidecar under a still-running terminal, so its live
            # session would otherwise stay `ended` forever and never show
            # its cost/ctx. `SessionEnd` is the only event that ends a
            # session; a truly dead one gets no further events and still
            # ages out via `_live_ttl`. (A late event buffered after a
            # legitimate SessionEnd would briefly re-live the session, but
            # the CLI has already exited so no more arrive and it ages out
            # via the TTL — tolerated as purely cosmetic.)
            if event != "SessionEnd" and sess.get("ended") is not None:
                sess["ended"] = None
            for key in ("cwd", "transcript_path"):
                val = body.get(key)
                if isinstance(val, str) and val:
                    sess[key] = val

            activity: dict[str, Any] = {
                "event": event, "session_id": sid, "agent": agent, "ts": ts,
            }

            if event == "SessionStart":
                sess["ended"] = None
            elif event == "UserPromptSubmit":
                prompt = body.get("prompt")
                if isinstance(prompt, str) and prompt.strip():
                    clipped = _clip(prompt.strip(), PROMPT_CLIP)
                    sess["prompts"].append({"ts": ts, "text": clipped})
                    del sess["prompts"][:-PROMPTS_MAX]
                    activity["prompt"] = clipped
                # Prompt boundary (TASK-0191): work-note touches at/after
                # this stamp are "in flight for the current prompt".
                sess["prompt_started"] = ts
                sess.pop("interrupted", None)
                self._mark_waiting_for_person_locked(sid, False, ts)
                state = "busy"
            elif event in ("PreToolUse", "PostToolUse"):
                tool = body.get("tool_name")
                if isinstance(tool, str) and tool:
                    activity["tool"] = tool
                tool_input = body.get("tool_input")
                if (
                    isinstance(tool, str)
                    and tool in _EDIT_TOOLS
                    and isinstance(tool_input, dict)
                ):
                    file_path = tool_input.get("file_path") or tool_input.get(
                        "path"
                    )
                    if isinstance(file_path, str) and file_path:
                        rel = self._record_file_locked(sess, file_path)
                        activity["file"] = file_path
                        if rel is not None:
                            activity["rel"] = rel
                    elif (
                        agent == "codex" and tool == "apply_patch"
                        and event == "PostToolUse"
                        and isinstance(tool_input.get("command"), str)
                    ):
                        for patch_path in _codex_patch_paths(
                            tool_input["command"], body.get("cwd"),
                            self._docs_root.parent,
                        ):
                            rel = self._record_file_locked(sess, patch_path)
                            activity["file"] = patch_path
                            #: `file` and `rel` name the same file. A later
                            #: path outside docs/ used to leave an earlier
                            #: path's `rel` behind (FEAT-0019 review, 2026-09-25).
                            if rel is not None:
                                activity["rel"] = rel
                            else:
                                activity.pop("rel", None)
                # Which worker read, wrote or created which ticket (TASK-0690).
                self._track_tickets_locked(sess, event, body, ts, agent)
                # A tool event means the agent is actively working —
                # refresh busy so long tasks don't decay mid-flight.
                state = "busy"
            elif event == "PermissionRequest":
                tool = body.get("tool_name")
                message = (
                    f"wants to use {tool}" if isinstance(tool, str) and tool
                    else "needs permission"
                )
                state = "needs-input"
            elif event == "Interrupt":
                # Cancellation requires a new user decision. Using waiting
                # would immediately release queued prompts after the user
                # deliberately stopped the agent. Codex sends this itself;
                # for Claude the cockpit plugin sends it, because Claude Code
                # fires no Stop for a turn stopped with Esc (TASK-0659).
                state = "needs-input"
                sess["interrupted"] = True
                message = "interrupted — waiting for your input"
                self._mark_waiting_for_person_locked(sid, True, ts)
            elif event == "Notification":
                ntype = body.get("notification_type")
                raw_msg = body.get("message")
                if isinstance(raw_msg, str) and raw_msg.strip():
                    message = _clip(raw_msg.strip(), MESSAGE_CLIP)
                if isinstance(ntype, str) and ntype in _NEEDS_INPUT_NOTIFICATIONS:
                    state = "needs-input"
                    message = message or "needs your input"
                elif isinstance(ntype, str) and ntype in _WAITING_NOTIFICATIONS:
                    # Idle prompt = turn finished, agent waiting — amber,
                    # not the red blocked tier (TASK-0156).
                    state = "waiting"
                    message = message or "waiting for your input"
            elif event == "Stop":
                raw_msg = body.get("message")
                if isinstance(raw_msg, str) and raw_msg.strip():
                    message = _clip(raw_msg.strip(), MESSAGE_CLIP)
                state = "waiting"
            elif event == "SessionEnd":
                # One that names an agent is the agent's, not the session's
                # (ISS-0328): the session goes on.
                if not (isinstance(raw_child, str) and raw_child):
                    sess["ended"] = ts
                    state = "idle"
                    self._hold_deliveries_locked(sid, DELIVERY_REASON_ENDED, ts)
            elif event == "Statusline":
                cost = body.get("cost")
                ctx = body.get("context_window")
                snap: dict[str, Any] = {}
                if isinstance(cost, dict):
                    for k in (
                        "total_cost_usd", "total_lines_added",
                        "total_lines_removed", "total_duration_ms",
                    ):
                        if isinstance(cost.get(k), (int, float)):
                            snap[k] = cost[k]
                if isinstance(ctx, dict):
                    for k in ("used_percentage", "context_window_size"):
                        if isinstance(ctx.get(k), (int, float)):
                            snap[k] = ctx[k]
                rl = body.get("rate_limits")
                if isinstance(rl, dict):
                    slim_rl: dict[str, Any] = {}
                    for window in ("five_hour", "seven_day"):
                        w = rl.get(window)
                        if isinstance(w, dict) and isinstance(
                            w.get("used_percentage"), (int, float)
                        ):
                            slim_rl[window] = {
                                "used_percentage": w["used_percentage"],
                                "resets_at": _normalize_reset(
                                    w.get("resets_at")
                                ),
                            }
                    if slim_rl:
                        snap["rate_limits"] = slim_rl
                # The session's model, so the strip can name a session on
                # a model the repo does not pin (FEAT-0162 / TASK-0687).
                model = body.get("model")
                model_id = model.get("id") if isinstance(model, dict) else None
                has_model = isinstance(model_id, str) and bool(model_id.strip())
                if has_model:
                    sess["model"] = model_id.strip()[:128]
                if snap:
                    # When this reading was captured — lets the UI keep
                    # the freshest account-global usage across workspaces
                    # (TASK-0169).
                    snap["captured_at"] = ts
                    sess["cost"] = snap
                    activity["cost"] = snap
                elif not has_model:
                    ignored = True
            elif event == "PostToolUseFailure":
                # A failed call writes no file; it only ends the call
                # (`_track_work_locked`).
                tool = body.get("tool_name")
                if isinstance(tool, str) and tool:
                    activity["tool"] = tool
                state = "busy"
            elif event in ("SubagentStart", "SubagentStop"):
                agent_type = body.get("agent_type")
                if isinstance(agent_type, str) and agent_type:
                    activity["subagent"] = agent_type
                child_id = body.get("agent_id")
                if isinstance(child_id, str) and child_id:
                    #: Capped like `session_id` (FEAT-0019 review, 2026-09-25).
                    activity["subagent_id"] = child_id[:128]
            else:
                # Unknown / future event: log-and-drop (RISK-0004 —
                # schema drift must never break ingestion).
                log.debug("agent-hook: ignoring unknown event %r", event)
                ignored = True

            if not ignored:
                self._track_work_locked(sess, event, body, ts)
            # A helper that runs on after the turn (TASK-0850). The state
            # stays `waiting`, so the prompt queue still delivers; this flag
            # says that you are not needed.
            from_child = isinstance(raw_child, str) and bool(raw_child)
            if event == "Stop":
                # A stop hook can send the turn on to a second stop, whose last
                # words need not repeat what the first one asked of you.
                sess["stop_needs_you"] = self._needed_now_locked(sess, sid, body) or (
                    body.get("stop_hook_active") is True and bool(sess.get("stop_needs_you")))
                sess["helper_running"] = ended_with_helper and not sess["stop_needs_you"]
                sess["helper_seen"] = sess["last_stop"] = ts
            elif not from_child and (
                event in ("UserPromptSubmit", "Interrupt", "PreToolUse", "PostToolUse",
                          "PostToolUseFailure", "PermissionRequest", "SessionEnd")
            ):
                sess["helper_running"] = False
            if sess.get("helper_running"):
                if from_child:
                    sess["helper_seen"] = ts
                    # A helper's own calls are not main at work. This also
                    # takes the session out of `needs-input` once a helper's
                    # permission prompt is answered.
                    if state == "busy":
                        state = "waiting"
                if state == "waiting":
                    message = None
            # Background tools can finish after Escape. Hold the interruption
            # until a new prompt or session exit, including a late Stop event.
            if sess.get("interrupted") and event != "SessionEnd":
                state = "needs-input"
                message = "interrupted — waiting for your input"
            self._refresh_undocumented_locked(sess)
            activity["undocumented"] = sess["undocumented"]
            if state is not None:
                activity["state"] = state
                sess["state"] = state
            if not ignored:
                self._activity = activity
            self._persist_locked(
                force=event in ("SessionStart", "SessionEnd", "Interrupt")
            )

        return {
            "ok": True,
            "state": state,
            "message": message,
            "activity": None if ignored else activity,
            "ignored": ignored,
        }

    @staticmethod
    def _quiet(sess: dict[str, Any]) -> bool:
        """The turn ended while a helper works, nothing needs you, and the
        helper has been heard from lately (TASK-0850)."""
        if not sess.get("helper_running"):
            return False
        now = _dt.datetime.now(_dt.timezone.utc).timestamp()
        return now - _parse_iso(sess.get("helper_seen") or "") <= helpers.QUIET_SECONDS

    def helper_running(self, session_id: str) -> bool:
        with self._lock:
            return self._quiet(self._sessions.get(session_id) or {})

    def _needed_now_locked(
        self, sess: dict[str, Any], sid: str, body: dict[str, Any],
    ) -> bool:
        """Whether the turn that just ended needs you although a helper runs:
        it ends in a question, it filed a card, or its estimate was finished
        during the turn (`estimate.py --finish`, ESTIMATES.md)."""
        if helpers.ends_with_question(body.get("last_assistant_message")):
            return True
        # Whole seconds: the estimate file and the cards write no fraction.
        since = int(max(_parse_iso(sess.get("prompt_started") or ""),
                        _parse_iso(sess.get("last_stop") or "")))
        if self.open_card is not None and self.open_card(sid, since):
            return True
        estimate = estimates.read_estimate(self._docs_root.parent, sid)
        finished = test_runs._parse_time(estimate["finished"]) if estimate else None
        return finished is not None and finished.timestamp() >= since

    # ---- what a session is running (ISS-0327 / TASK-0689) ----

    @staticmethod
    def _track_work_locked(
        sess: dict[str, Any], event: str, body: dict[str, Any], ts: str,
    ) -> None:
        """Keep the tool calls a session has open and the agents it runs.

        A call opens at `PreToolUse` and closes at its `PostToolUse` or
        `PostToolUseFailure`, by `tool_use_id`. A call refused at the
        permission prompt gets neither, so the main loop's open calls also
        close at `Stop`, `Interrupt` and the next prompt. An agent's calls
        close with the agent. A turn ending does not end an agent: one
        started in the background outlives it.
        """
        calls = sess.setdefault("open_calls", {})
        agents = sess.setdefault("agents", {})
        requests = sess.setdefault("agent_requests", [])
        raw_agent = body.get("agent_id")
        agent_id = raw_agent[:128] if isinstance(raw_agent, str) and raw_agent else None
        tuid = body.get("tool_use_id")
        tuid = tuid[:128] if isinstance(tuid, str) and tuid else None

        if event in ("SessionStart", "SessionEnd"):
            # An agent compacting fires `SessionStart` with its parent's id,
            # and compacting stops nothing: both keep what the session runs
            # (ISS-0328). The agent is listed if it was missing.
            if agent_id is not None:
                if event == "SessionStart":
                    AgentSessionTracker._adopt_agent_locked(sess, agent_id, body, ts)
                return
            if event == "SessionStart" and body.get("source") == "compact":
                return
            # A resumed session reuses its id; what it ran before is over.
            calls.clear()
            agents.clear()
            requests.clear()
            sess.pop("agents_done", None)
            sess.pop("tickets", None)
            sess.pop("ticket_calls", None)
        elif event in ("Stop", "Interrupt", "UserPromptSubmit"):
            for key in [k for k, c in calls.items() if c.get("agent_id") is None]:
                del calls[key]
            # The agents that stopped are served until the next prompt, and
            # go with it, their tickets too (FEAT-0167 / TASK-0707).
            if event == "UserPromptSubmit" and sess.pop("agents_done", None):
                tickets = sess.get("tickets") or {}
                for worker in [w for w in tickets if w not in {MAIN_WORKER, *agents}]:
                    del tickets[worker]
        elif event == "PreToolUse" and tuid:
            tool = body.get("tool_name")
            if not isinstance(tool, str) or not tool:
                return
            tool_input = body.get("tool_input")
            tool_input = tool_input if isinstance(tool_input, dict) else {}
            calls[tuid] = {
                "tool": tool, "words": _call_words(tool, tool_input),
                "started": ts, "agent_id": agent_id,
            }
            while len(calls) > WORK_MAX:
                del calls[next(iter(calls))]
            # An agent at work that the sidecar does not list, because its
            # `SubagentStart` was lost or cleared, is listed again (ISS-0328).
            if agent_id is not None:
                AgentSessionTracker._adopt_agent_locked(sess, agent_id, body, ts)
            if tool in ("Agent", "Task"):
                kind = tool_input.get("subagent_type")
                described = tool_input.get("description")
                requests.append({
                    "type": kind if isinstance(kind, str) else "",
                    "description": _clip(described.strip(), RUNNING_CLIP)
                    if isinstance(described, str) else "",
                })
                del requests[:-WORK_MAX]
        elif event in ("PostToolUse", "PostToolUseFailure") and tuid:
            calls.pop(tuid, None)
        elif event == "SubagentStart" and agent_id:
            kind = body.get("agent_type")
            kind = kind if isinstance(kind, str) else ""
            known = agents.get(agent_id)
            if known is not None:
                # Its first call arrived first and listed it (ISS-0328).
                if not known.get("type"):
                    known["type"] = kind
                if not known.get("description"):
                    known["description"] = AgentSessionTracker._take_request(requests, kind)
                return
            agents[agent_id] = {
                "id": agent_id, "type": kind,
                "description": AgentSessionTracker._take_request(requests, kind),
                "started": ts,
            }
            while len(agents) > WORK_MAX:
                del agents[next(iter(agents))]
        elif event == "SubagentStop" and agent_id:
            stopped = agents.pop(agent_id, None)
            if stopped is None and agent_id not in AgentSessionTracker._done_ids(sess):
                # Never listed: its stop is recorded when something says what
                # it was (ISS-0328). Claude Code also stops agents nobody
                # started, with no kind and no transcript, about every 32 s
                # while a background agent works; those draw nothing
                # (TASK-0750).
                kind, description = AgentSessionTracker._agent_identity(sess, agent_id, body, requests)
                if kind or description:
                    stopped = {"id": agent_id, "type": kind, "description": description, "started": ts}
            for key in [k for k, c in calls.items() if c.get("agent_id") == agent_id]:
                del calls[key]
            # Served until the next prompt, marked done, with the tickets it
            # touched (TASK-0690, TASK-0707). Only the newest are kept, and
            # the tickets of an agent no longer kept are dropped with it.
            if stopped is not None:
                done = sess.setdefault("agents_done", [])
                done.append({**stopped, "ended": ts})
                del done[:-WORK_MAX]
                keep = {MAIN_WORKER, *agents, *(d["id"] for d in done)}
                tickets = sess.get("tickets") or {}
                for worker in [w for w in tickets if w not in keep]:
                    del tickets[worker]

    @staticmethod
    def _take_request(requests: list[dict[str, Any]], kind: str) -> str:
        """The description of the oldest `Agent` call for this kind of
        agent, which is the one that started it; the call is used up. Two of
        one kind started together may swap descriptions; both are still
        listed."""
        for i, req in enumerate(requests):
            if req.get("type") == kind:
                del requests[i]
                return req.get("description") or ""
        return ""

    @staticmethod
    def _done_ids(sess: dict[str, Any]) -> set[Any]:
        return {d.get("id") for d in sess.get("agents_done") or []}

    @staticmethod
    def _agent_meta(sess: dict[str, Any], agent_id: str) -> dict[str, Any]:
        """What Claude Code wrote about an agent when it started it:
        `<session>/subagents/agent-<id>.meta.json` beside the session's
        transcript, with `agentType` and `description`. Empty when there is
        no such file or it is not what was expected (RISK-0004: a changed
        layout costs the name, never the card)."""
        path = sess.get("transcript_path")
        if not isinstance(path, str) or not path or not _AGENT_ID_RE.match(agent_id):
            return {}
        transcript = Path(path)
        folder = (transcript.parent if transcript.parent.name == "subagents"
                  else transcript.with_suffix("") / "subagents")
        try:
            with (folder / f"agent-{agent_id}.meta.json").open("rb") as fh:
                data = json.loads(fh.read(8192))
        except (OSError, ValueError):
            return {}
        return data if isinstance(data, dict) else {}

    @staticmethod
    def _agent_identity(
        sess: dict[str, Any], agent_id: str, body: dict[str, Any],
        requests: list[dict[str, Any]],
    ) -> tuple[str, str]:
        """(kind, description) for an agent the sidecar did not see start:
        the kind from the event or the meta file, the description from a
        pending `Agent` call of that kind or the meta file."""
        meta: dict[str, Any] | None = None
        kind = body.get("agent_type")
        if not isinstance(kind, str) or not kind:
            meta = AgentSessionTracker._agent_meta(sess, agent_id)
            kind = meta.get("agentType")
        kind = kind[:128] if isinstance(kind, str) else ""
        description = AgentSessionTracker._take_request(requests, kind) if kind else ""
        if not description:
            if meta is None:
                meta = AgentSessionTracker._agent_meta(sess, agent_id)
            described = meta.get("description")
            description = (_clip(described.strip(), RUNNING_CLIP)
                           if isinstance(described, str) else "")
        return kind, description

    @staticmethod
    def _adopt_agent_locked(
        sess: dict[str, Any], agent_id: str, body: dict[str, Any], ts: str,
    ) -> None:
        """List an agent that is at work but not listed (ISS-0328). One
        that already stopped is not listed again: a late tool event can
        arrive after its `SubagentStop`."""
        agents = sess.setdefault("agents", {})
        if agent_id in agents or agent_id in AgentSessionTracker._done_ids(sess):
            return
        requests = sess.setdefault("agent_requests", [])
        kind, description = AgentSessionTracker._agent_identity(sess, agent_id, body, requests)
        agents[agent_id] = {"id": agent_id, "type": kind, "description": description, "started": ts}
        while len(agents) > WORK_MAX:
            del agents[next(iter(agents))]

    def hook_log(self) -> list[dict[str, Any]]:
        """The last hook events, oldest first: time, event, session,
        agent and `source` (ISS-0328 / TASK-0748)."""
        with self._lock:
            return [dict(e) for e in self._hook_log]

    @staticmethod
    def _work_view(sess: dict[str, Any], live: bool) -> tuple[list[dict[str, Any]], dict[str, Any] | None]:
        """(`agents`, `running`) as the session list serves them: each agent
        with its own oldest open call, and the main loop's oldest open call.
        Empty and None for a session that is not live."""
        if not live:
            return [], None
        calls = list((sess.get("open_calls") or {}).values())

        def oldest(owner: str | None) -> dict[str, Any] | None:
            for call in calls:   # insertion order is start order
                if call.get("agent_id") == owner:
                    return {k: call[k] for k in ("tool", "words", "started")}
            return None

        agents = [
            {
                **agent, "running": oldest(agent["id"]),
                "tickets": AgentSessionTracker._tickets_view(sess, agent["id"]),
            }
            for agent in (sess.get("agents") or {}).values()
        ]
        return agents, oldest(None)

    @staticmethod
    def _done_view(sess: dict[str, Any], live: bool) -> list[dict[str, Any]]:
        """The agents that stopped since the last prompt, newest first, each
        with the tickets it touched (TASK-0690). They go at the next prompt
        (TASK-0707); until 2026-10-27 they went after a minute. `agents`
        keeps listing only running agents, as ISS-0327 promised Deck."""
        if not live:
            return []
        return [
            {**done, "tickets": AgentSessionTracker._tickets_view(sess, done["id"])}
            for done in reversed(sess.get("agents_done") or [])
        ]

    # ---- dispatch ledger (FEAT-0025 / TASK-0135 + TASK-0136) ----

    def record_dispatch(
        self, note_id: str, verb: str | None = None,
        agent: str | None = None, *, enqueue: bool = False,
        delivered_by: str | None = None, rel: str | None = None,
    ) -> dict[str, Any]:
        """A dispatch ledger entry, or with ``enqueue`` a request for the
        desktop shell (`cockpit dispatch`). A request writes no ledger entry:
        the shell writes the real one when it delivers, so a request used to
        leave a second, agentless entry beside it (ISS-0320). ``rel`` is the
        note's docs-relative path, which the request carries."""
        rec: dict[str, Any] = {"id": note_id, "ts": _utc_now_iso()}
        if verb:
            rec["verb"] = str(verb)
        if agent:
            rec["agent"] = str(agent)
        # `typed`: the shell wrote it into the terminal, and `ts` is when.
        # A submitted prompt is stamped by `_stamp_delivered_locked` instead.
        if delivered_by in ("typed", "submit"):
            rec["delivered_by"] = delivered_by
        with self._lock:
            if enqueue:
                request = dict(rec)
                if rel:
                    request["rel"] = rel
                self._dispatch_requests.append(request)
                del self._dispatch_requests[:-REQUESTS_MAX]
                return request
            live = self._live_session_locked()
            if live is not None:
                # Agent already running: this dispatch belongs to the
                # live session (queued delivery lands there).
                live.setdefault("dispatches", []).append(dict(rec))
                del live["dispatches"][:-DISPATCHES_MAX]
                self._persist_locked(force=True)
            else:
                self._pending_dispatches.append(dict(rec))
                del self._pending_dispatches[:-DISPATCHES_MAX]
        return rec

    # ---- deliveries (FEAT-0158 / TASK-0654) ----

    def _claim_for_plugin_locked(self, sid: str, agent: str, ts: str) -> None:
        """Mark the session as the plugin's, and wake what was held for it."""
        self._session_locked(sid, agent, ts)["plugin_claimed"] = True
        for d in self._deliveries:
            if (d.get("session_id") == sid and d.get("state") == "held"
                    and d.get("reason") == DELIVERY_REASON_UNCLAIMED):
                d["state"] = "waiting"
                d.pop("reason", None)
                d["updated"] = ts
                self._delivery_changes.append(dict(d))

    def _hold_deliveries_locked(self, sid: str, reason: str, ts: str) -> None:
        """Hold what was on its way to a session that can no longer take it.

        A `waiting` prompt is held. A `sending` one is already in Claude's
        hands and may have started a turn, so it becomes `dropped` as
        unconfirmed: a late report of its turn still counts, and removing it
        is not recorded as a cancel (TASK-0662)."""
        for d in self._deliveries:
            if d.get("session_id") != sid or d.get("state") not in DELIVERY_PENDING:
                continue
            if d["state"] == "sending":
                d["state"], d["reason"] = "dropped", DELIVERY_REASON_UNCONFIRMED
            else:
                d["state"], d["reason"] = "held", reason
            d["updated"] = ts
            self._delivery_changes.append(dict(d))

    def _mark_waiting_for_person_locked(self, sid: str, on: bool, ts: str) -> None:
        """Mark, or unmark, the prompts waiting for a session the person
        stopped with Esc. Claude Code takes no plugin prompt until the person
        sends input, so the plugin holds them; the mark lets the queue list
        say so instead of "waiting for Claude" (TASK-0659)."""
        for d in self._deliveries:
            if d.get("session_id") != sid or d.get("state") != "waiting":
                continue
            if on == (d.get("waiting_for") == "you"):
                continue
            if on:
                d["waiting_for"] = "you"
            else:
                d.pop("waiting_for", None)
            d["updated"] = ts
            self._delivery_changes.append(dict(d))

    def _prune_deliveries_locked(self) -> None:
        finished = [d for d in self._deliveries if d.get("state") in DELIVERY_FINISHED]
        drop = {id(d) for d in finished[:-DELIVERIES_KEEP_FINISHED]} if len(finished) > DELIVERIES_KEEP_FINISHED else set()
        if drop:
            self._deliveries = [d for d in self._deliveries if id(d) not in drop]

    def take_delivery_changes(self) -> list[dict[str, Any]]:
        """Deliveries whose state changed as a side effect of a hook event
        (a session claimed or ended) since the last call, for the server to
        publish. Changes made by a delivery route are returned by that route."""
        with self._lock:
            out = self._delivery_changes
            self._delivery_changes = []
            return out

    def add_delivery(self, item: dict[str, Any], session_id: str) -> tuple[dict[str, Any] | None, str | None]:
        """Address a dispatched prompt to a Claude session. Returns the new
        delivery, or ``None`` and the reason it was refused."""
        prompt = item.get("prompt")
        note_id = item.get("id")
        if not isinstance(prompt, str) or not prompt.strip():
            return None, "missing 'prompt'"
        if not isinstance(note_id, str) or not note_id.strip():
            return None, "missing 'id'"
        if not isinstance(session_id, str) or not session_id:
            return None, "missing 'session_id'"
        ts = _utc_now_iso()
        with self._lock:
            open_count = sum(1 for d in self._deliveries if _can_still_be_submitted(d))
            if open_count >= DELIVERIES_MAX_OPEN:
                return None, f"{DELIVERIES_MAX_OPEN} prompts are already waiting in this workspace"
            sess = self._sessions.get(session_id)
            rec: dict[str, Any] = {
                "did": uuid.uuid4().hex[:12],
                "id": note_id.strip().upper(),
                "agent": "claude",
                "prompt": prompt,
                "session_id": session_id,
                "ts": item.get("ts") if isinstance(item.get("ts"), str) else ts,
                "created": ts,
                "updated": ts,
            }
            for key in ("rel", "verb"):
                if isinstance(item.get(key), str) and item[key]:
                    rec[key] = item[key]
            if sess is not None and sess.get("ended") is not None:
                rec["state"], rec["reason"] = "held", DELIVERY_REASON_ENDED
            elif sess is not None and sess.get("plugin_claimed"):
                rec["state"] = "waiting"
                if sess.get("interrupted"):
                    rec["waiting_for"] = "you"
            else:
                rec["state"], rec["reason"] = "held", DELIVERY_REASON_UNCLAIMED
            self._deliveries.append(rec)
            self._persist_locked(force=True)
            return dict(rec), None

    def list_deliveries(self, session_id: str | None = None) -> list[dict[str, Any]]:
        """Every delivery not yet finished, oldest first; one session's when
        ``session_id`` is given. Reading removes nothing."""
        with self._lock:
            return [
                dict(d) for d in self._deliveries
                if d.get("state") not in DELIVERY_FINISHED
                and (session_id is None or d.get("session_id") == session_id)
            ]

    def _find_delivery_locked(self, did: Any) -> dict[str, Any] | None:
        if not isinstance(did, str):
            return None
        return next((d for d in self._deliveries if d.get("did") == did), None)

    def move_delivery(
        self, did: Any, to: str, *, turn_id: str | None = None,
        started_at: str | None = None, reason: str | None = None,
    ) -> tuple[dict[str, Any] | None, str | None]:
        """One plugin step: ``claim`` (waiting to sending), ``started``
        (sending to started, stamping the ledger) or ``dropped`` (sending to
        dropped). Returns the delivery after the move, or ``None`` and why
        not. A refusal carries the delivery as it now stands, so a caller that
        lost a race learns what won."""
        allowed = {"sending": ("waiting",), "started": ("sending", "dropped"), "dropped": ("sending",)}
        if to not in allowed:
            return None, f"unknown step {to!r}"
        ts = _utc_now_iso()
        with self._lock:
            d = self._find_delivery_locked(did)
            if d is None:
                return None, "no such delivery"
            late = to == "started" and d.get("state") == "dropped"
            if d.get("state") not in allowed[to] or (late and d.get("reason") != DELIVERY_REASON_UNCONFIRMED):
                return dict(d), f"the delivery is {d.get('state')}, not {' or '.join(allowed[to])}"
            d["state"] = to
            d["updated"] = ts
            if to == "dropped":
                d["reason"] = reason or "the session refused it"
            if to == "started":
                # A turn confirmed after its session was given up on: the
                # report wins, because the prompt did run.
                d.pop("reason", None)
                d["started_at"] = started_at or ts
                if turn_id:
                    d["turn_id"] = turn_id
                self._stamp_delivered_locked(d)
            self._prune_deliveries_locked()
            self._persist_locked(force=True)
            return dict(d), None

    def cancel_delivery(self, did: Any) -> tuple[dict[str, Any] | None, str | None]:
        """Withdraw a delivery the plugin has not claimed (TASK-0657).

        ``held``, ``waiting`` and ``dropped`` become ``cancelled``, and the
        note's dispatch history records it: as cancelled for a prompt that
        never left, as removed, with the reason, for a dropped one. A ``sending`` delivery is already
        on its way into the session and cannot be withdrawn; a ``started`` one
        has its turn running. Both are refused, with the delivery as it stands,
        so the caller can say which. Under the lock, a cancel and a claim
        cannot both win."""
        ts = _utc_now_iso()
        with self._lock:
            d = self._find_delivery_locked(did)
            if d is None:
                return None, "no such delivery"
            state = d.get("state")
            if state == "cancelled":
                return dict(d), None
            if state == "sending":
                return dict(d), "too late: it is being submitted to Claude"
            if state == "started":
                return dict(d), "too late: its turn has started"
            # A dropped prompt reached Claude, or may have: removing it is
            # not a cancel "before it reached the session" (TASK-0662).
            removed = state == "dropped"
            d["state"] = "cancelled"
            d["cancelled_at"] = ts
            d["updated"] = ts
            sess = self._sessions.get(d.get("session_id"))
            if sess is not None:
                rec: dict[str, Any] = {
                    "id": d["id"], "ts": ts, "agent": "claude",
                    "delivery": d["did"],
                }
                if removed:
                    rec["removed"] = True
                    rec["reason"] = d.get("reason") or "not delivered"
                else:
                    rec["cancelled"] = True
                if d.get("verb"):
                    rec["verb"] = d["verb"]
                sess.setdefault("dispatches", []).append(rec)
                del sess["dispatches"][:-DISPATCHES_MAX]
            self._prune_deliveries_locked()
            self._persist_locked(force=True)
            return dict(d), None

    def _stamp_delivered_locked(self, d: dict[str, Any]) -> None:
        """The ledger entry for a delivered prompt: on its own session, at the
        time its turn started (FEAT-0025's ledger, ``delivered_by: submit``)."""
        sess = self._sessions.get(d["session_id"])
        if sess is None:
            sess = self._session_locked(d["session_id"], "claude", d["started_at"])
        rec: dict[str, Any] = {
            "id": d["id"], "ts": d["started_at"], "agent": "claude",
            "delivered_by": "submit", "delivery": d["did"],
        }
        if d.get("verb"):
            rec["verb"] = d["verb"]
        if d.get("turn_id"):
            rec["turn_id"] = d["turn_id"]
        sess.setdefault("dispatches", []).append(rec)
        del sess["dispatches"][:-DISPATCHES_MAX]

    def take_dispatch_requests(self) -> list[dict[str, Any]]:
        """Hand queued CLI requests to the desktop shell exactly once."""
        with self._lock:
            out = list(self._dispatch_requests)
            self._dispatch_requests = []
            return out

    def dispatch_history(self, note_id: str) -> list[dict[str, Any]]:
        """Newest-first dispatch records for one note, with the session
        each landed in (TASK-0135). Pending records carry no session."""
        out: list[dict[str, Any]] = []
        with self._lock:
            now = _dt.datetime.now(_dt.timezone.utc).timestamp()
            running = self._running_now()
            for d in reversed(self._pending_dispatches):
                if d["id"] == note_id:
                    out.append({**d, "session_id": None, "live": False,
                                "pending": True})
            for sid in reversed(self._order):
                sess = self._sessions[sid]
                is_live = self._is_live_locked(sess, now, running)
                for d in reversed(sess.get("dispatches") or []):
                    if d["id"] == note_id:
                        # A cancelled dispatch never reached the session, so
                        # it is not live work there (the re-dispatch guard).
                        entry = {**d, "session_id": sid,
                                 "live": is_live and not d.get("cancelled") and not d.get("removed")}
                        cost = sess.get("cost")
                        if isinstance(cost, dict) and isinstance(
                            cost.get("total_cost_usd"), (int, float)
                        ):
                            entry["total_cost_usd"] = cost["total_cost_usd"]
                        out.append(entry)
        return out

    # ---- file-event correlation (TASK-0126) ----

    def on_file_event(self, kind: str, rel_path: str) -> None:
        """Watcher callback: attach CHG notes created/modified during a
        live session to that session, and count them for the
        undocumented-work rule."""
        if kind not in ("created", "modified"):
            return
        name = rel_path.rsplit("/", 1)[-1]
        if not name.upper().startswith("CHG-") or not name.endswith(".md"):
            return
        chg_id = name[: -len(".md")]
        with self._lock:
            sess = self._live_session_locked()
            if sess is None:
                return
            if chg_id not in sess["chg_ids"]:
                sess["chg_ids"].append(chg_id)
            if rel_path not in sess["docs_notes"]:
                sess["docs_notes"].append(rel_path)
            self._refresh_undocumented_locked(sess)
            self._persist_locked(force=True)

    def record_status_change(self, payload: dict[str, Any]) -> None:
        """Stamp a note whose status changed onto the live session
        (TASK-0194). Fed from the watcher's ``cockpit:status-change`` events,
        so it captures shell-tool writes the PostToolUse touch-tracker misses,
        and — being persisted on the session — survives a sidecar restart.
        Bounded; created-but-unchanged notes emit no transition so the
        untouched backlog never lands here.
        """
        rel = payload.get("rel")
        nid = payload.get("id")
        if not isinstance(rel, str) or not rel:
            return
        with self._lock:
            sess = self._live_session_locked()
            if sess is None:
                return
            touched = sess.setdefault("status_touched", {})
            touched[rel] = {
                "id": nid if isinstance(nid, str) else None,
                "status": payload.get("to"),
                "ts": payload.get("ts") or sess.get("last_event") or _utc_now_iso(),
                "title": payload.get("title"),
            }
            # Bound to the most recent changes by timestamp.
            if len(touched) > STATUS_TOUCHED_MAX:
                for k in sorted(touched, key=lambda r: str(touched[r].get("ts") or ""))[
                    : len(touched) - STATUS_TOUCHED_MAX
                ]:
                    touched.pop(k, None)
            self._persist_locked()

    def chg_provenance(self, chg_id: str) -> dict[str, Any] | None:
        """Which session produced this CHG note (if known)?"""
        with self._lock:
            for sid in reversed(self._order):
                sess = self._sessions[sid]
                if chg_id in sess.get("chg_ids", ()):
                    prov: dict[str, Any] = {
                        "session_id": sid,
                        "agent": sess.get("agent"),
                        "started": sess.get("started"),
                    }
                    cost = sess.get("cost")
                    if isinstance(cost, dict) and isinstance(
                        cost.get("total_cost_usd"), (int, float)
                    ):
                        prov["total_cost_usd"] = cost["total_cost_usd"]
                    return prov
        return None

    # ---- read paths ----

    def _live_session_locked(
        self, now: float | None = None
    ) -> dict[str, Any] | None:
        if now is None:
            now = _dt.datetime.now(_dt.timezone.utc).timestamp()
        running = self._running_now()
        candidates = [
            self._sessions[sid] for sid in self._order
            if self._is_live_locked(self._sessions[sid], now, running)
        ]
        if not candidates:
            return None
        # A session whose helper works does not wait for you, so one that
        # does wait is the one shown (TASK-0850).
        priority = {"needs-input": 4, "busy": 3, "waiting": 2}
        return max(
            candidates,
            key=lambda sess: (
                1 if self._quiet(sess) else priority.get(sess.get("state"), 0),
                _parse_iso(sess["last_event"]),
            ),
        )

    def has_live_session(self, now: float | None = None) -> bool:
        with self._lock:
            return self._live_session_locked(now) is not None

    @staticmethod
    def _slim(sess: dict[str, Any], *, live: bool) -> dict[str, Any]:
        prompts = sess.get("prompts") or []
        agents, running = AgentSessionTracker._work_view(sess, live)
        return {
            "session_id": sess["session_id"],
            "agent": sess.get("agent"),
            "state": sess.get("state"),
            "started": sess.get("started"),
            "ended": sess.get("ended"),
            "live": live,
            "prompt_count": len(prompts),
            "last_prompt": prompts[-1]["text"] if prompts else None,
            "files": list(sess.get("files") or []),
            "docs_notes": list(sess.get("docs_notes") or []),
            "work_notes": list(sess.get("work_notes") or []),
            # Per-note last-touch timestamps + the current prompt boundary
            # (TASK-0191) — the server enriches these into work_items.
            "work_ts": dict(sess.get("work_ts") or {}),
            "prompt_started": sess.get("prompt_started"),
            # Notes whose status changed this session (TASK-0194).
            "status_touched": dict(sess.get("status_touched") or {}),
            "cost": sess.get("cost"),
            "model": sess.get("model"),
            # The agents it runs and the call it is running (TASK-0689).
            "agents": agents,
            "running": running,
            # The turn is over and a helper still works (TASK-0850).
            "helper_running": live and AgentSessionTracker._quiet(sess),
            # The tickets the main session itself read, wrote and created,
            # and the agents that stopped in the last minute (TASK-0690).
            # Each running agent carries its own in `agents`.
            "tickets": AgentSessionTracker._tickets_view(sess, MAIN_WORKER),
            "agents_done": AgentSessionTracker._done_view(sess, live),
            "chg_ids": list(sess.get("chg_ids") or []),
            "dispatches": [dict(d) for d in sess.get("dispatches") or []],
            "undocumented": bool(sess.get("undocumented")),
            "transcript_path": sess.get("transcript_path"),
            # The cockpit plugin speaks for this session (FEAT-0156), so a
            # dispatch to it is submitted rather than typed (FEAT-0158).
            "plugin_claimed": bool(sess.get("plugin_claimed")),
        }

    def _latest_rate_limits_locked(self) -> dict[str, Any] | None:
        """Freshest account-global rate-limit reading across every
        session, by ``captured_at`` (TASK-0171). Rate limits are
        account-global, so the most recently captured reading wins
        regardless of which session recorded it; readings without a
        ``captured_at`` (freshness unknown) are ignored."""
        best: tuple[float, dict[str, Any], str] | None = None
        for sess in self._sessions.values():
            cost = sess.get("cost") or {}
            rl = cost.get("rate_limits")
            cap = cost.get("captured_at")
            if not isinstance(rl, dict) or not isinstance(cap, str):
                continue
            ts = _parse_iso(cap)
            if ts <= 0:
                continue
            if best is None or ts > best[0]:
                best = (ts, rl, cap)
        if best is None:
            return None
        return {"rate_limits": best[1], "rate_limits_at": best[2]}

    def latest_rate_limits(self) -> dict[str, Any] | None:
        with self._lock:
            return self._latest_rate_limits_locked()

    def snapshot(self) -> dict[str, Any]:
        """Live-activity block merged into ``/api/cockpit/state``.

        ``last_session`` carries the most recent session when none is
        live, so the agent strip can keep showing what the agent last
        did here — including the files it touched — between runs
        instead of vanishing the moment a session ends.

        ``rate_limits`` / ``rate_limits_at`` carry the freshest
        account-global usage reading across ALL sessions (TASK-0171).

        ``cache`` carries prompt-cache standing for the session being
        shown — what its prefix weighs and whether that prefix is still
        warm (FEAT-0081 / TASK-0344). Read from the transcript by a
        bounded tail read, so this stays cheap enough for a block that
        re-renders on every snapshot.
        """
        with self._lock:
            live = self._live_session_locked()
            last = None
            if live is None and self._order:
                last = self._sessions[self._order[-1]]
            out: dict[str, Any] = {
                "activity": self._activity,
                "session": self._slim(live, live=True) if live else None,
                "last_session": (
                    self._slim(last, live=False) if last is not None else None
                ),
                # Prompts on their way to a Claude session here, for the
                # fleet view's queue depth (FEAT-0158).
                "deliveries_open": sum(
                    1 for d in self._deliveries
                    if d.get("state") not in DELIVERY_FINISHED
                ),
            }
            lrl = self._latest_rate_limits_locked()
            if lrl:
                out["rate_limits"] = lrl["rate_limits"]
                out["rate_limits_at"] = lrl["rate_limits_at"]
            shown = live if live is not None else last
            if shown is not None and shown.get("agent") == "claude":
                cache = session_cache.live_state(shown.get("transcript_path"))
                if cache is not None:
                    out["cache"] = cache.as_dict()
        # When the live session says you are needed again (TASK-0847), read
        # from its file each time, so a revision shows on the next read.
        if out["session"] is not None:
            out["session"]["estimate"] = estimates.read_estimate(
                self._docs_root.parent, out["session"]["session_id"])
        return out

    def cache_report(self) -> dict[str, Any]:
        """Retrospective prompt-cache accounting for this workspace
        (FEAT-0081 / TASK-0345).

        Aggregates :func:`session_cache.history` over every transcript
        the tracker knows about. Full scans, but memoised against mtime,
        so a repeat call after no agent activity is free.
        """
        with self._lock:
            paths: list[str] = []
            for sid in self._order:
                path = self._sessions[sid].get("transcript_path")
                if isinstance(path, str) and path and path not in paths:
                    paths.append(path)

        totals = {
            "transcripts": 0, "turns": 0,
            "read_tokens": 0, "write_tokens": 0,
            "read_cost_usd": 0.0, "write_cost_usd": 0.0,
        }
        buckets: dict[str, dict[str, Any]] = {}
        for path in paths:
            hist = session_cache.history(path)
            if hist is None:
                continue
            totals["transcripts"] += 1
            totals["turns"] += hist.turns
            totals["read_tokens"] += hist.read_tokens
            totals["write_tokens"] += hist.write_tokens
            totals["read_cost_usd"] += hist.read_cost_usd
            totals["write_cost_usd"] += hist.write_cost_usd
            for cause, agg in hist.buckets().items():
                dst = buckets.setdefault(
                    cause, {"count": 0, "tokens": 0, "cost_usd": 0.0}
                )
                dst["count"] += agg["count"]
                dst["tokens"] += agg["tokens"]
                dst["cost_usd"] += agg["cost_usd"]

        for agg in buckets.values():
            agg["cost_usd"] = round(agg["cost_usd"], 2)
        totals["read_cost_usd"] = round(totals["read_cost_usd"], 2)
        totals["write_cost_usd"] = round(totals["write_cost_usd"], 2)
        return {
            **totals,
            "rewrites": buckets,
            # Everything but the unavoidable first cold write of a
            # session. Rendered with a `~`: token counts are exact, the
            # dollars come from a price table that drifts.
            "avoidable_cost_usd": round(
                sum(
                    agg["cost_usd"]
                    for cause, agg in buckets.items()
                    if cause != session_cache.CAUSE_SESSION_START
                ),
                2,
            ),
        }

    def sessions_payload(self) -> list[dict[str, Any]]:
        """Newest-first slim session list for ``/api/cockpit/sessions``
        (TASK-0123). Prompts are included in full (clipped at ingest)."""
        with self._lock:
            now = _dt.datetime.now(_dt.timezone.utc).timestamp()
            running = self._running_now()
            out: list[dict[str, Any]] = []
            for sid in reversed(self._order):
                sess = self._sessions[sid]
                is_live = self._is_live_locked(sess, now, running)
                slim = self._slim(sess, live=is_live)
                slim["prompts"] = [dict(p) for p in sess.get("prompts") or []]
                out.append(slim)
            return out
