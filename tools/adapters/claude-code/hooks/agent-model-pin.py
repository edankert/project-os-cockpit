#!/usr/bin/env python3
"""HC-014: a hand-over leaves the model to the agent's file.

Claude Code lets the caller of the Agent tool (`Task` in older versions) pass
`model`, and a model passed on the call wins over the agent file's `model:`.
The pins in .claude/agents/*.md, written by tools/scripts/generate-adapters.py,
are a decision about cost (project-os-cockpit's model routing benchmark,
2026-11-20); a call that overrides one undoes it without anyone deciding to.

Denies the call when:
  - tool_input names a plain `subagent_type` and a `model`;
  - $CLAUDE_PROJECT_DIR/.claude/agents/<type>.md exists and its frontmatter
    pins a `model:`;
  - the requested model is not the pinned one, compared as HC-011 compares:
    lower case, no `claude-` prefix, no date or context suffix, and a bare
    family such as `opus` matches any model of that family.

Allows everything else, and fails open on anything unexpected.
"""

import json
import os
import re
import sys
from pathlib import Path

PLAIN_NAME = re.compile(r"^[A-Za-z0-9_-]+$")


def model_key(name):
    """One spelling for a model name, as register.ts modelKey() spells it."""
    k = name.strip().lower()
    k = re.sub(r"\s*\([^)]*\)$", "", k)
    k = re.sub(r"\[[^\]]*\]$", "", k)
    k = re.sub(r"^claude[- ]", "", k)
    k = re.sub(r"[ .]", "-", k)
    k = re.sub(r"-\d{8}$", "", k)
    return k


def same_model(requested, pin):
    r, p = model_key(requested), model_key(pin)
    if not r or not p or r == p:
        return True
    if re.match(r"^[a-z]+$", r):
        return p.split("-")[0] == r
    if re.match(r"^[a-z]+$", p):
        return r.split("-")[0] == p
    return False


def pinned_model(agent_file):
    try:
        text = agent_file.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None
    fm = re.match(r"^---\r?\n(.*?)\r?\n---", text, re.DOTALL)
    if not fm:
        return None
    m = re.search(r"^model:[ \t]*(.*?)[ \t]*$", fm.group(1), re.MULTILINE)
    if not m:
        return None
    value = re.sub(r"\s+#.*$", "", m.group(1)).strip().strip("\"'").strip()
    return value or None


def main():
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    if not isinstance(data, dict):
        return 0
    tool_input = data.get("tool_input")
    if not isinstance(tool_input, dict):
        return 0
    agent_type = tool_input.get("subagent_type")
    requested = tool_input.get("model")
    if not isinstance(agent_type, str) or not isinstance(requested, str):
        return 0
    if not requested.strip() or not PLAIN_NAME.match(agent_type):
        return 0
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or ".")
    agent_file = root / ".claude" / "agents" / ("%s.md" % agent_type)
    if not agent_file.is_file():
        return 0
    pin = pinned_model(agent_file)
    if not pin or same_model(requested, pin):
        return 0
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": (
            "The '%s' agent's model is pinned in .claude/agents/%s.md (%s). Make the call again "
            "without 'model'. The pin is changed in tools/scripts/generate-adapters.py, not on the call."
            % (agent_type, agent_type, pin)),
    }}, indent=2))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:  # fail open: a broken check must not block a hand-over
        sys.exit(0)
