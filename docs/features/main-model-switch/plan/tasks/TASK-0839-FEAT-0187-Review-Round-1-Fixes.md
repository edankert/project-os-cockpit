---
type: "[[task]]"
id: TASK-0839
aliases: ["TASK-0839"]
title: "FEAT-0187 review round 1: what the two reviewers noticed is acted on"
status: done
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-21
updated: 2026-11-21
source: ["[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"]
parent: "[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"
effort: ""
due: ""
depends: []
blocks: []
related: ["[[TASK-0836-The-Sub-Agents-Models-Follow-The-Model-Of-The-Main-Session]]", "[[TASK-0837-A-Cockpit-Setting-Starts-Claude-Sessions-On-Fable-Or-On-Opus]]"]
tests: ["[[TST-0119-The-Pin-Hook-Gives-Each-Sub-Agent-The-Model-The-Routing-Table-Names]]", "[[TST-0121-The-Main-Model-Setting-Reaches-The-Shell-Of-Every-Cockpit-Terminal]]"]
---

# FEAT-0187 review round 1: what the two reviewers noticed is acted on

Both reviewers approved the feature on 2026-11-21 and refuted no claim. They left observations, and this task acts on the ones that are defects or gaps. The full record is in the feature note under "Review".

## Definition of Done

- [x] **An empty value the person set is kept.** A person who exports `ANTHROPIC_MODEL` as an empty value has set it, and the cockpit's shell function must not replace it. Today the function compares the value with the marker variable, and an unset marker reads as empty too, so the two look equal. The function checks that the marker is set before it compares (`desktop/src/ipc/agent-instrument.ts`, `mainModelBlock`). A test shows it, and fails when the check is removed.
- [x] **The two sub-agents with no case of their own get one.** `tools/scripts/test-handover.sh` asserts that a hand-over to `scout` and to `independent-reviewer` is not rewritten when Opus is the main session. This is in project-os and arrives here by sync.
- [x] **The hook's contract says what "allow" skips.** HC-014 in `tools/instructions/HOOKS.md` says that a rewritten hand-over is answered "allow", that this skips the permission question for that one hand-over, and that this is accepted. Also in project-os.
- [x] **Two limits are written down** in the change note and the register: a person who types the same model the cockpit chose cannot be told apart from the cockpit, so the next change of the setting replaces that value; and the strip stays quiet for a session on the chosen model even when that session was started outside a cockpit terminal.
- [x] **The feature note has its test runs** under "Verification", where the review packet looks for them.

## Notes

The seven fleet repositories do not get a third commit for the two test cases and the one sentence. Neither changes what the hook does, so they arrive with the next template sync.

## Outcome

Done on 2026-11-21.

- The shell function keeps an empty `ANTHROPIC_MODEL` the person set. The test "an ANTHROPIC_MODEL from the person's zshrc is kept, and so is one typed after the cockpit's" has the case; with the old comparison put back it fails (6 pass, 1 fail), and with the fix it passes (7 pass).
- project-os commit 26bcede adds the two cases and the sentence in HC-014, and is synced here. `test-handover.sh`: 98 assertions, 0 failures.
- The two limits are in the change note's "What you may notice" and on the register's `shell.terminal` and `api.read.state` rows.
- The feature note's "Verification" has the runs: 2783 passed and 17 skipped in the Python suite, 551 pass in the desktop suite, 40 pass in the plugin's tests.
