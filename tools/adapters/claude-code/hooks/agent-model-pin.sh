#!/bin/bash
# HC-014: A hand-over leaves the model to the agent's file
# Claude Code PreToolUse hook, matcher Agent|Task (project-os-cockpit, 2026-11-20).
#
# A hand-over that names a model other than the one pinned in
# .claude/agents/<type>.md is denied, so the pins generate-adapters.py writes
# are the ones that run. The check itself is in agent-model-pin.py; this
# wrapper only finds Python. It runs on hand-overs only, so starting Python is
# affordable. Fails open: a missing runtime must never block a hand-over.

command -v python3 >/dev/null 2>&1 || { cat >/dev/null; exit 0; }
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[ -f "$SCRIPT_DIR/agent-model-pin.py" ] || { cat >/dev/null; exit 0; }
exec python3 "$SCRIPT_DIR/agent-model-pin.py"
