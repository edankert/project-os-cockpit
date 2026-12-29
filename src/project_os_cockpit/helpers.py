"""Whether a turn that ended still needs you while a helper works (TASK-0850).

A *helper* is a sub-agent, or a workflow of sub-agents, that runs on after the
main session's turn has ended. It wakes main when it is done, so you are not
needed. A background shell command is no helper: a development server never
ends, and counting it would silence the notification for good.
"""

from __future__ import annotations

import os
import re
from typing import Any

#: The `background_tasks` types that are helpers, and the statuses that say a
#: task is over. The close-out check of project-os has the same rule.
HELPER_TYPES = frozenset({"subagent", "workflow"})
ENDED_STATUSES = frozenset({"completed", "failed", "killed", "stopped", "cancelled"})

#: How long a helper may be silent before you are called after all. A helper
#: can die without waking main, and no event says so. The same ten minutes, and
#: the same override, as a `busy` state has before it decays.
QUIET_SECONDS = float(os.environ.get("COCKPIT_AGENT_STATE_DECAY_SECONDS") or 600)


def helper_runs(tasks: Any) -> bool:
    """Whether a Stop event's `background_tasks` lists a helper still running."""
    if not isinstance(tasks, list):
        return False
    return any(
        isinstance(task, dict)
        and task.get("type") in HELPER_TYPES
        and task.get("status") not in ENDED_STATUSES
        for task in tasks
    )


# The cockpit plugin's check for a turn that ends in a question
# (`endsWithQuestion` in desktop/plugin/claude-code/hooks/register.ts), here
# because the installed command hook posts no such answer. A test runs both
# over the same messages.
_ASKS = re.compile(
    r"\b(tell me (which|whether|if)|let me know|say (go|yes|which)|reply with"
    r"|which (one|option)? ?do you (want|prefer)"
    r"|once you('ve)? (answer|choose|confirm|decide|settle|agree|pick)\w*"
    r"|when you (agree|settle|decide)\w*)\b",
    re.IGNORECASE,
)
_QUESTION_MARK = re.compile(r"""\?(?=[\s*_`"'”’)\]]|$)""")
_FENCE = re.compile(r"^\s*(```|~~~)")
_ASKING_LINES = 3


def ends_with_question(text: Any) -> bool:
    """Whether the last message to the person ends by asking them something."""
    if not isinstance(text, str):
        return False
    in_fence = False
    prose: list[str] = []
    for line in text.split("\n"):
        if _FENCE.match(line):
            in_fence = not in_fence
            continue
        if not in_fence and line.strip():
            prose.append(line)
    tail = "\n".join(prose[-_ASKING_LINES:])
    return bool(_QUESTION_MARK.search(tail) or _ASKS.search(tail))
