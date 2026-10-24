---
type: "[[task]]"
id: TASK-0687
aliases: ["TASK-0687"]
title: "The strip names a Claude session that runs a model other than the one the repo pins"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]", "Edwin 2026-10-24: 'hide the whole line in cockpit terminals'"]
parent: "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0686-The-Project-Rows-Promises-Are-Proved-And-The-Register-Updated]]"]
related: ["[[project-os-dev#FEAT-0041-Project-Os-Mod]]"]
tests: ["[[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI]]"]
---

# The strip names a session on the wrong model

project-os's plugin warns, in a row above the prompt, when a Claude session runs a model other than the repo's pin (HC-011). Decision 1 keeps that row, and the strip repeats the warning, so it is seen beside the rest of the project's state. Can start now; it needs no answer from Edwin.

## Definition of Done
- [x] The cockpit plugin includes the session's model in what it posts to `/api/agent-hook` at session start and when the model changes. It reads the model the same way project-os's plugin does for its warning.
- [x] The sidecar keeps the model on the session record, and compares it with `model` in the repo's `.claude/settings.json`.
- [x] While a live Claude session runs another model, the strip's session row shows, in the theme's warning colour, "runs <model>; this repo pins <pin>". It goes when the session ends or switches. No pin, or an unreadable settings file, shows nothing.
- [x] Codex sessions show nothing: the pin is Claude's.
- [x] Tests: the plugin posts the model; the sidecar compares; the renderer draws and clears the warning.

## Steps
- [x] Read how project-os's plugin finds the model and the pin (`tools/adapters/claude-code/plugin/hooks/register.ts`, around lines 105 to 125) and reuse the same sources.
- [x] Add the field to the plugin's post and to `agent_hooks.py`.
- [x] Draw it in the session row.

## Notes
- The model name is not a secret; it stays on loopback routes like the rest of the session record.
- **Done 2026-10-24.** The plugin adds `model: {id}` to the `Statusline` post it sends on every `session.measure`, read with `$.session.model()` as project-os's warning reads it. A switch is therefore seen at the next measurement, not only at session start. A model the session cannot name leaves the field out, and the measurement is still posted.
- The sidecar keeps `model` on the session record (`agent_hooks.py`); a `Statusline` post carrying only the model is not ignored. `model_pin.py` holds project-os's `modelKey` and `honoursPin` in Python and reads the pin from `.claude/settings.json`, again only when the file changes. `/api/cockpit/state` adds `model_warning` to the live `session`; `last_session`, the ended one, never gets one.
- `tests/test_model_pin.py` reads project-os's own comparison cases (13) out of the synced plugin test file, so a change to the rules upstream fails here.
- The strip draws the warning after the undocumented chip, in the medium severity colour, with project-os's full sentence as its tooltip.

## Verification

- `pytest tests/test_model_pin.py tests/test_agent_hooks.py`: 36 passed. Removing the agent check in `model_pin.warning` fails 2. A guard on `live` in the state route was removed after a mutation showed it could not matter: the tracker's `session` slot only ever holds a live session.
- `claude plugin test .` in `desktop/plugin/claude-code`: 51 pass (one new).
- `node --test tests/*.test.mjs` after `npm run build`: 237 pass (two new in `model-warning.test.mjs`). Dropping the live check from `drawModelWarning` fails one.
- Not yet seen in the app: that needs the app restarted.

