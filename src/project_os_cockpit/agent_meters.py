"""Each agent's context size, cache state and cost, for the Now band
(FEAT-0163 / TASK-0700).

The band gives every worker a row, and Edwin asked for each row to show
what the strip showed for the session before TASK-0692: the context size,
whether the cache is warm or cold, and the cost. The main session's figures
come from Claude Code's statusline reading and its transcript, as they
always have. An agent's come from its own transcript, which Claude Code
writes beside the session's as ``<session>/subagents/agent-<id>.jsonl``.

`share` splits the session's estimated cost between the main session and
every sub-agent it ran, by model, so the main worker card can say whether
the session hands work over or does it all itself.

Every figure here is read from disk and nothing is requested. The dollars
are estimates from `session_cache`'s price table, and the band shows them
with a ``~``.
"""

from __future__ import annotations

import logging
import os
import re
from pathlib import Path
from typing import Any

from . import session_cache

log = logging.getLogger("project_os_cockpit.agent_meters")

#: What an agent ID looks like; anything else never becomes a path.
_AGENT_ID = re.compile(r"^[A-Za-z0-9_-]{1,128}$")

#: Where the cost split keeps its place in each transcript it reads: the
#: session's and every sub-agent's. Its own store, because `spend()`'s holds
#: 64 files and one session has run 81 sub-agents; sharing it would evict
#: the place in each file and read every finished agent again on each poll.
_SHARE_STORE: dict[str, session_cache._SpendScan] = {}
_SHARE_STORE_MAX = 2048


def agent_transcript(session_transcript: Any, agent_id: Any) -> str | None:
    """The path of an agent's transcript, from the session's, or None."""
    if not isinstance(session_transcript, str) or not session_transcript.endswith(".jsonl"):
        return None
    if not isinstance(agent_id, str) or not _AGENT_ID.match(agent_id):
        return None
    base = Path(session_transcript)
    return str(base.with_suffix("") / "subagents" / f"agent-{agent_id}.jsonl")


def meters(path: str | None, session_model: Any = None, window: Any = None) -> dict[str, Any] | None:
    """`{context_tokens, context_pct?, cost_usd, model, cache}` for one
    transcript, or None when it is missing or has no turn yet.

    The context is a percentage only when the agent runs on the session's
    model, whose window Claude Code reported; another model's window is not
    known here, so the band shows that agent's context in tokens."""
    spent = session_cache.spend(path)
    if spent is None or spent.last is None:
        return None
    last = spent.last
    out: dict[str, Any] = {
        "context_tokens": last.context_tokens,
        "cost_usd": round(spent.cost_usd, 2),
        "model": last.model,
    }
    if (
        isinstance(window, (int, float)) and window > 0
        and isinstance(session_model, str) and last.model == session_model
    ):
        out["context_pct"] = round(100 * last.context_tokens / window)
    cache = session_cache.live_state(path)
    out["cache"] = cache.as_dict() if cache is not None else None
    return out


def _by_model(costs: dict[Any, float], agents: dict[Any, int] | None = None) -> list[dict[str, Any]]:
    """`[{model, cost_usd[, agents]}]`, the most expensive first."""
    rows = []
    for model, cost in sorted(costs.items(), key=lambda kv: -kv[1]):
        row: dict[str, Any] = {"model": model, "cost_usd": round(cost, 4)}
        if agents is not None:
            row["agents"] = agents.get(model, 0)
        rows.append(row)
    return rows


def share(session_transcript: Any) -> dict[str, Any] | None:
    """How a session's estimated cost splits between its main session and
    every sub-agent it ran, by model; None when the session's transcript
    cannot be read or there is nothing to split yet.

    `{"main": {cost_usd, by_model: [{model, cost_usd}]}, "agents": {count,
    cost_usd, by_model: [{model, cost_usd, agents}]}}`. Every
    `agent-*.jsonl` under the session's `subagents/` counts, not only the
    agents the cards list. An agent that ran on two models counts under
    both. A file that cannot be read is skipped; a missing directory is no
    sub-agents; a directory that cannot be listed leaves the split out,
    since its sub-agents are unknown rather than none. An unchanged file is
    not opened again (`spend()` compares size and mtime)."""
    if not isinstance(session_transcript, str) or not session_transcript.endswith(".jsonl"):
        return None
    main = session_cache.spend(session_transcript, _SHARE_STORE, _SHARE_STORE_MAX)
    if main is None:
        return None
    folder = Path(session_transcript).with_suffix("") / "subagents"
    names: list[str] = []
    try:
        with os.scandir(folder) as it:
            names = sorted(e.name for e in it
                           if e.name.startswith("agent-") and e.name.endswith(".jsonl"))
    except FileNotFoundError:
        names = []
    except OSError as exc:
        log.debug("agent_meters: cannot list %s: %s", folder, exc)
        return None
    count = 0
    agent_costs: dict[Any, float] = {}
    agent_counts: dict[Any, int] = {}
    for name in names:
        spent = session_cache.spend(str(folder / name), _SHARE_STORE, _SHARE_STORE_MAX)
        if spent is None:
            continue
        count += 1
        for model, cost in spent.by_model.items():
            agent_costs[model] = agent_costs.get(model, 0.0) + cost
            agent_counts[model] = agent_counts.get(model, 0) + 1
    if main.turns == 0 and count == 0:
        return None
    return {
        "main": {"cost_usd": round(main.cost_usd, 4), "by_model": _by_model(main.by_model)},
        "agents": {
            "count": count,
            "cost_usd": round(sum(agent_costs.values()), 4),
            "by_model": _by_model(agent_costs, agent_counts),
        },
    }


def enrich_agents(session: dict[str, Any] | None) -> None:
    """Add `meters` to each running and just-stopped agent, in place, and
    `share`, the session's cost split between main and its sub-agents, to
    the session. An agent whose transcript cannot be read gets no meters; a
    session whose split cannot be read gets no `share`."""
    if not isinstance(session, dict):
        return
    transcript = session.get("transcript_path")
    cost = session.get("cost") if isinstance(session.get("cost"), dict) else {}
    window = cost.get("context_window_size")
    for agent in [*(session.get("agents") or []), *(session.get("agents_done") or [])]:
        if not isinstance(agent, dict):
            continue
        path = agent_transcript(transcript, agent.get("id"))
        found = meters(path, session.get("model"), window) if path else None
        if found is not None:
            agent["meters"] = found
    try:
        split = share(transcript)
    except Exception:  # noqa: BLE001 - the meters stand without it
        log.exception("agent_meters: cost split failed")
        split = None
    if split is not None:
        session["share"] = split
    else:
        session.pop("share", None)
