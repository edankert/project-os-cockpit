---
type: "[[task]]"
id: TASK-0688
aliases: ["TASK-0688"]
title: "The hosted-ask test checks the plugin's rule directly, because Claude Code 2.1.310 drops decider from a hook's verdict"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-10-24
updated: 2026-10-24
source: ["Found running `claude plugin test` for TASK-0684, 2026-10-24"]
parent: "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
effort: "XS"
due: ""
depends: []
blocks: []
related: ["[[TASK-0665]]", "[[TASK-0684]]"]
tests: []
---

# The hosted-ask test checks the plugin's rule directly

One cockpit plugin test, "an ask a hosted program answers", failed on Claude Code 2.1.310. The plugin itself is unchanged and still right; the test could no longer stage the case.

## What happened

The plugin does not offer an ask to the cockpit when the verdict says `decider: 'host'`, meaning a hosted session's own program answers it (`offerable()` in `desktop/plugin/claude-code/hooks/register.ts`). The test staged that verdict with its own `tool.check` hook standing in for Claude Code. On 2.1.310 the engine drops `decider` from a hook's answer, as it already dropped `ceiling`: the type says the field comes "from core, on its own ask". The plugin therefore received `{"decision":"ask"}`, offered the ask, and the test's sidecar granted it.

This was confirmed by having a scratch copy of the plugin post the verdict it received. It also fails on the committed code (64 pass, 1 fail), so TASK-0684's change did not cause it.

## Definition of Done

- [x] The hosted case is removed from the end-to-end table, with a comment saying why it cannot be staged there.
- [x] A test calls `offerable()` directly: an ask with `decider: 'host'` is not offered, and the same ask without it is, so the test fails if the rule is removed.
- [x] `claude plugin test .` in `desktop/plugin/claude-code` passes.

## Verification

- Removing `if (asked.decider === 'host') return false` from `offerable()` fails the new test; restoring it passes.
- `claude plugin test .`: see TASK-0684's verification, run with this change in place.
