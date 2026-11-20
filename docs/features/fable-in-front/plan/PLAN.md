---
type: "[[plan]]"
title: "Plan: Fable in front, with sub-agents doing the long runs"
status: active
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
implements: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
related: ["[[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]"]
---

# Plan: Fable in front, with sub-agents doing the long runs

## Delivery sequence

1. **[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents|TASK-0828]], upstream.** project-os generates the implementer, closer and scout sub-agents, and its per-prompt hint names them.
2. **[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model|TASK-0829]], upstream.** The hand-over reminder and the refusal of a model passed to a pinned agent, each with its hook contract and tests.
3. **[[TASK-0830-This-Repository-Runs-Fable-In-Front|TASK-0830]], here.** Sync the template, regenerate the adapters, pin `fable`, rewrite the "Model routing" section of `CLAUDE.md`.
4. **[[TASK-0831-Each-Worker-Card-Shows-How-The-Cost-Splits-Between-Main-And-Sub-Agents|TASK-0831]], here.** The sidecar splits a session's cost by model and by sub-agent; the worker card shows it. It does not depend on steps 1 to 3 and can be built at any point.
5. **[[TASK-0832-The-Other-Fleet-Repositories-Receive-The-Sub-Agents-The-Hooks-And-The-Fable-Pin|TASK-0832]], fleet.** The other 15 repositories receive the sync and one local commit each.
6. **[[TASK-0833-The-Two-Benchmark-Tasks-Run-Again-On-The-Built-Set-Up|TASK-0833]], measurement.** The two benchmark tasks run again on the built set-up. It runs last, because it measures steps 1 to 3, and ideally after step 4 so the worker card can be checked against the transcripts.

## Dependencies

- **Hard:** TASK-0830 needs TASK-0828 and TASK-0829 committed in project-os, since the sync copies from there. TASK-0832 needs the same. TASK-0833 needs TASK-0830.
- **Soft:** TASK-0831 before TASK-0833, so the re-run's sessions show the split on their cards.
- **Outside this repository:** project-os commits are local in `~/Dev/repos/project-os` and are not pushed, like every other commit here.

## Open questions

- None that block the work. See the feature's report for the points stated as assumptions.
