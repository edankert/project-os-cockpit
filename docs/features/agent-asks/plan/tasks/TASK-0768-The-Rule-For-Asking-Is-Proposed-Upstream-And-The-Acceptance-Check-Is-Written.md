---
type: "[[task]]"
id: TASK-0768
aliases: ["TASK-0768"]
title: "The rule for when an agent asks is proposed to project-os, and FEAT-0173's acceptance check is written"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], 'The rule goes upstream'"]
parent: "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
effort: "S"
due: ""
depends: ["[[TASK-0763-Cockpit-Ask-Files-A-Card-From-Any-Terminal]]"]
blocks: []
related: []
tests: ["[[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]]"]
---

# The rule for when an agent asks is proposed to project-os, and FEAT-0173's acceptance check is written

When an agent should ask Edwin, and how, belongs in `tools/instructions/COCKPIT.md`. That file is owned by the project-os template, so the rule is proposed there rather than edited here.

## Definition of Done
- [x] A proposal for `tools/instructions/COCKPIT.md` is filed in `~/Dev/repos/project-os`, the way that repo takes proposals. It says: ask when the judgment is Edwin's under REQ-0026, or when two readings lead to different work; ask with `cockpit ask`, naming the note and quoting the passage; end the turn after asking unless `--wait` is used. The text is under "Proposal for project-os" below; the main session carries it upstream. **Filed 2026-10-29 as project-os-dev ISS-0112** ("Nothing tells an agent in a cockpit terminal to ask the owner through the bar"), at triage, committed as 326e19c on that repo's branch `cockpit-ask-proposal`. It is not on its `main` yet: another session had uncommitted changes there, including `SNAPSHOT.yaml`, so the commit was made in a clean worktree and left on the branch for a fast-forward once that work is committed. The template has no `COCKPIT.md`, so the issue asks where the section should live.
- [x] A TST note under `docs/tests/acceptance/` walks FEAT-0173's six acceptance lines: [[TST-0108-An-Agent-Asks-Through-The-Bar-And-Gets-The-Answer-As-Its-Next-Prompt]].

## Proposal for project-os

For `tools/instructions/COCKPIT.md`, as a new section after the cockpit commands. Written for the template, so it names the person as "the owner". REQ-0026 ("Only human-owned transitions") is project-os-cockpit's requirement; upstream should name its own equivalent or state the rule in words, as below.

> ## Asking the owner a question
>
> In a cockpit terminal, an agent asks the owner through the bar above the terminal, never at the end of its turn in the terminal. A question left in the terminal has no note beside it, and the owner may not be looking at that terminal.
>
> **When to ask.** Ask when the judgment is the owner's: a status change only a person may make, a change of scope, or a decision record. Ask too when two readings of the request lead to different work. Otherwise take the reading the request most directly supports, state the assumption, and carry on (`LIFECYCLE.md`, "Scope of a change").
>
> **How to ask.** File a card with `cockpit ask`. It must name the note the question is about, and should quote the passage:
>
> ```
> cockpit ask --note REQ-0109 --quote "the sentence in question" >   --option "Keep it" --option "*Reword it" "Should criterion 7 be reworded?"
> ```
>
> A leading `*` marks your proposal. `--assume` says what you will do if no answer comes; `--reserved` or `--destructive` marks a question that must wait for an answer whatever happens. Several questions go as one card with `--json <file>` and a `parts` list. A card that names no note is refused.
>
> **After asking, end your turn.** The answer is written into the note under "Decision record" and arrives as your next prompt, or the next session's if yours has ended. Do not repeat the question in the terminal. Use `--wait` only when the rest of the turn cannot go on without the answer; it keeps you in the turn until the owner answers.
>
> Claude Code's own question dialog also becomes a card in a cockpit terminal, about the note last focused. Prefer `cockpit ask`, which names the note you mean.

## Files it touches
- In this repo: `docs/tests/acceptance/TST-####-*.md` (new) only. No code.
- Upstream: whatever `~/Dev/repos/project-os` uses for a proposal. That repo's own process applies.
