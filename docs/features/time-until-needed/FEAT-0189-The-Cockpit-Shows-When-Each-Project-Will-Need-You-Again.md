---
type: "[[feature]]"
id: FEAT-0189
aliases: ["FEAT-0189"]
title: "The worker card and the project card show when each project's agent will need you again"
status: doing
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: two prompts, verbatim under As requested"]
goal: "Edwin sees on each project's cards when its agent will need him again, so he can plan his own time. The worker card and the project card show the same time by the same rules, and show nothing when he is needed now."
requirements: []
tasks: ["[[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate]]", "[[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again]]"]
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

Out of scope: a list of sessions sorted by return time, estimates per sub-agent, notifications, Codex, and learning from past estimates.

## When a time shows

| The session | What the cards show |
|---|---|
| working | the time |
| turn finished or idle, and the estimate is still open | the time: helpers are still working |
| waiting for a permission or an answer | nothing |
| not live | nothing |
| any state, and the estimate is finished | nothing |
| any case that shows a time, past `latest` | that it is later than expected |

The second row needs care. After a turn ends the sidecar's state is `waiting`, not `idle` (`agent_hooks.py`, the Stop event). A rule that hid every `waiting` session would therefore hide the time while helpers still work. The agent's side finishes the estimate at the end of the turn when nothing runs in the background, so an open one is enough to go by. The state `needs-input` always hides the time.

## Acceptance

- [ ] While an agent works with an open estimate, main's worker card shows a line such as "Back ~14:40 (14:25–15:10)". Hovering shows what might need Edwin sooner and when the time was last revised.
- [ ] The project's card shows "back ~14:40" beside the current activity, for the open project and for the others.
- [ ] Both cards follow the table above, from the same function.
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

No trigger applies in this repository: no new dependency, variable, path it writes, long-running step or credential. The sidecar reads one more small file from `.project-os/`, which it already reads for test runs. A wrong estimate can mislead, so the card shows the range and says when the time has passed.

## Open questions

None that block the work.

## Verification

Built and tested with automated tests on 2026-12-29 (TST-0126, TST-0127); the results are in [[CHG-20261229-Both-Cards-Show-When-You-Are-Needed-Again]]. The other acceptance boxes wait for Edwin's run of TST-0125 in a running window, and the independent review follows, so the feature stays `doing`.

## Links

- Tasks: [[TASK-0847-The-Sidecar-Serves-The-Sessions-Estimate|TASK-0847]], [[TASK-0848-The-Worker-Card-And-The-Project-Card-Show-When-You-Are-Needed-Again|TASK-0848]]
- Acceptance check: [[TST-0125-Both-Cards-Show-When-You-Are-Needed-Again|TST-0125]]
- Depends on: [[project-os-dev#FEAT-0045-An-Agent-Says-When-It-Will-Need-You-Again]]
