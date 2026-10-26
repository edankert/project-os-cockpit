"""Each agent's context size, cache state and cost, for the Now band
(FEAT-0163 / TASK-0700).

The band gives every worker a row, and Edwin asked for each row to show
what the strip showed for the session before TASK-0692: the context size,
whether the cache is warm or cold, and the cost. The main session's figures
come from Claude Code's statusline reading and its transcript, as they
always have. An agent's come from its own transcript, which Claude Code
writes beside the session's as ``<session>/subagents/agent-<id>.jsonl``.

Every figure here is read from disk and nothing is requested. The dollars
are estimates from `session_cache`'s price table, and the band shows them
with a ``~``.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from . import session_cache

#: What an agent ID looks like; anything else never becomes a path.
_AGENT_ID = re.compile(r"^[A-Za-z0-9_-]{1,128}$")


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


def enrich_agents(session: dict[str, Any] | None) -> None:
    """Add `meters` to each running and just-stopped agent, in place. An
    agent whose transcript cannot be read gets none."""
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
