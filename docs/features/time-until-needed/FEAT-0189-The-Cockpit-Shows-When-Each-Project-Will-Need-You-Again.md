---
type: "[[feature]]"
id: FEAT-0189
aliases: ["FEAT-0189"]
title: "The worker card and the project card show when each project's agent will need you again"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: "2026-12-29"
source: ["Edwin, 2026-12-29: two prompts, verbatim under As requested"]
goal: "Edwin sees on each project's cards when its agent will need him again, so he can plan his own time. The worker card and the project card show the same time by the same rules, and show nothing when he is needed now."
requirements: []
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]", "[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]", "[[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed]]", "[[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed]]", "[[TASK-0852-One-Line-Above-The-Projects-Says-How-Long-You-Are-Free]]", "[[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End]]"]
release: ""
acceptance_exception: ""
acceptance: "[[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again]]"
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
---

# The cockpit shows when each project will need you again

## Goal

Two cards tell Edwin when a project's agent will need him again: main's card in the workers section, and the project's card in the projects section. When he is needed now, neither shows a time.

The agent makes the estimate and saves it in a file. That part is [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]], which this feature depends on.

## As requested

> [!quote] Edwin, 2026-12-29, first prompt
> I am wondering if we can ask the agents to estimate how long a job/prompt is going to take before I am needed again? This estimate can be quite rough at first and change over time when more information is available or certain tasks have been completed. This would help me understand how much time I can work on other things before having to come back and work on that thing again?

> [!quote] Edwin, 2026-12-29, second prompt
> file it and build the first version but I want to see this in the workers section and the projects section (where the current LLM activity is shown) of the cockpit. (should this then be built in the cockpit or in both the project-os and cockpit. While doing this I would like to change the mechanism on how the agents work, I would like for a project one main agent that is available to talk to always and which delegates the work to other agents, can you also review this and suggest how to add support for this?

The one-main-agent mechanism in the second prompt is not filed here: it is being reviewed separately and Edwin has not decided.

## The file it reads

`.project-os/estimates/<session id>.json`. The format is defined once, upstream: [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]], "The file contract", until `tools/instructions/ESTIMATES.md` arrives with the template sync. The cockpit never writes the file.

## Scope

1. [[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate|TASK-0847]]: the sidecar adds `estimate` to the session object on `/api/cockpit/state`. That object already feeds both cards.
2. [[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again|TASK-0848]]: both cards show the time, from one shared function.

**Second round, after the review of 2026-12-29.** Edwin: "build the three fixes, new wording and the free-for line".

3. [[TASK-0850-A-Running-Helper-Does-Not-Make-The-Cockpit-Say-You-Are-Needed|TASK-0850]]: a turn that ends while a helper works no longer turns the project amber or notifies Edwin.
4. [[TASK-0851-The-Cards-Lead-With-The-Time-Left-And-Never-Show-A-Time-That-Has-Passed|TASK-0851]]: the cards lead with the time left, and never show a time that has passed.
5. [[TASK-0852-One-Line-Above-The-Projects-Says-How-Long-You-Are-Free|TASK-0852]]: one line above the projects says how long Edwin is free and which project is next.

The third fix, a history that can be learned from, is in the template: [[project-os-dev#TASK-0244-The-Estimate-History-Leaves-Out-Waiting-And-Marks-A-Stopped-Job]].

**Third round.** Edwin, 2026-12-29: "build the time bar with a soft end and the reminder".

6. [[TASK-0855-Both-Cards-Draw-The-Estimate-As-A-Time-Bar-With-A-Soft-End|TASK-0855]]: both cards also draw the estimate as a bar. The reminder is in the template: [[project-os-dev#TASK-0245-The-Agent-Is-Reminded-To-Revise-Its-Estimate-When-A-Task-Finishes]].

Out of scope in the first round: a list of sessions sorted by return time, estimates per sub-agent, notifications, Codex, and learning from past estimates. The second round changes notifications (TASK-0850) and shows the time worked for Codex too (TASK-0851).

## When a time shows

| The session | What the cards show | The time bar |
|---|---|---|
| working | the time | yes |
| turn finished or idle, and the estimate is still open, or a helper still works | the time: helpers are still working | yes |
| waiting for a permission or an answer | nothing | none |
| not live | nothing | none |
| any state, and the estimate is finished | nothing | none |
| any case that shows a time, past the expected time and not past `latest` | that you are needed any moment, by `latest` | yes, the time gone runs into the soft end |
| any case that shows a time, past `latest` | how far over the expected time it is | yes, with an amber part past the soft end |
| busy, or a helper works, for 5 minutes or more with no open estimate | how long it has worked, and that no time was given | none |

A time from an estimate has a bar only when the file has a usable start time (`started`, not later than the earliest time). Without one, and with a sidecar older than TASK-0855, the words show alone.

While a helper works after the turn has ended, the project also does not turn amber and no notification is sent (TASK-0850).

The second row needs care. After a turn ends the sidecar's state is `waiting`, not `idle` (`agent_hooks.py`, the Stop event). A rule that hid every `waiting` session would therefore hide the time while helpers still work. The agent's side finishes the estimate at the end of the turn when nothing runs in the background, so an open one is enough to go by. The state `needs-input` always hides the time.

## Acceptance

- [ ] While an agent works with an open estimate, main's worker card shows a line such as "Needs you in ~25 min · 14:40 (14:25–15:10)". Hovering shows what might need Edwin sooner and when the time was last revised.
- [ ] The project's card shows "~25 min" beside the current activity, for the open project and for the others.
- [ ] A turn that ends while a helper works neither turns the project amber nor notifies Edwin; a question, a permission prompt and a finished job still do.
- [ ] One line above the projects says how long Edwin is free and which project is next, and never says "Free" while something waits.
- [ ] Both cards follow the table above, from the same function.
- [ ] Both cards draw the estimate as a bar with a soft end, which moves while the job runs without rebuilding a card. At a panel width of 239 px the project card keeps one line per worker.
- [ ] A revised estimate redraws both cards without a click.
- [ ] A new or revised estimate does not change the order of the projects and does not bring back a dismissed card.
- [x] The capability register has a row for it, in the same commit as the change note. Evidence: `shell.agents.return-time`; [[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]].

## Impact analysis

Checked: FEAT-0167 and FEAT-0169 (the two cards), DES-0017 (their layout), TASK-0735 (the order of the projects), TASK-0742 (a card keeps its size when its project is opened), and REQ-0018 (what needs Edwin is found in the app).

- **Small tension with DES-0017.** The accepted design gives the worker card four lines and names no time. Edwin asked for the time on both cards, so TASK-0848 adds it and amends DES-0017 to match.
- **No conflict with TASK-0735**, as long as `projectChangeKey` in `project-health.ts` does not read the estimate. A test holds that.
- **No conflict with REQ-0018.** A session that needs Edwin still says so; the time is hidden then.
- **Phase:** PHASE-045 is active and holds both cards' features. Nothing here needs a later phase.

No requirement is written: the criteria above are this feature's own.

## Risk scan

No new risk note is needed: no new dependency, variable, path it writes, long-running step or credential. The sidecar now reads `background_tasks` from Claude Code's Stop event; without the field it behaves as before. The existing `COCKPIT_AGENT_STATE_DECAY_SECONDS` now also sets how long a silent helper counts. The sidecar reads one more small file from `.project-os/`, which it already reads for test runs. A wrong estimate can mislead, so the card shows the range and says when the time has passed.

## Open questions

None that block the work.

## Verification

Built and tested with automated tests on 2026-12-29 (TST-0126, TST-0127, TST-0129); the results are in [[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]] and, for the second round, [[CHG-20261229-A-Running-Helper-No-Longer-Calls-You-And-The-Cards-Say-How-Long-You-Are-Free]]. Nobody has looked at it in a running window. The other acceptance boxes wait for Edwin's run of TST-0125 in a running window, and the independent review follows, so the feature stays `doing`. The time bar (TASK-0855) was tested the same day and rendered in a headless browser with the built code; see [[CHG-20261229-Both-Cards-Draw-The-Estimate-As-A-Time-Bar]].

## Links

- Tasks: [[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate|TASK-0847]], [[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again|TASK-0848]], TASK-0850 to TASK-0852
- Acceptance check: [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]]
- Depends on: [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> Should I commit the synced project-os files in the other 24 projects?
> → Accept — option 1: Commit only the synced files in each project, and push nothing (proposed)

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> May the sync commits also include the list of known documentation problems?
> → Accept — option 1: Yes, in the seven projects with no unfinished notes; the other ten wait until your work there is committed (proposed)
