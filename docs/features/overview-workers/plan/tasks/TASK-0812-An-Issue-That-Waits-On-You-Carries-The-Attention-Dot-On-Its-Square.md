---
type: "[[task]]"
id: TASK-0812
aliases: ["TASK-0812"]
title: "An issue that waits on your check or your decision carries the red attention dot on its square, on the phase strip, the worker cards and the context cards"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-11-11
updated: 2026-11-11
source:
  - "Edwin 2026-11-11: 'I would like to see the issues indicated in the overview or the worker with a red box to be identified differently if it requires me to verify/validate. (should they not be indicated by a red dot or is this used to indicate a different status?)'"
  - "Edwin 2026-11-11, asked whether issues with a `question:` should get the dot too: 'yes addd them to the cockpit change'"
parent: "[[FEAT-0168-The-Overview-Shows-The-Phases-On-The-Left-And-The-Workers-In-The-Centre]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[DES-0004-Attention-In-The-Squares]]", "[[TASK-0808-The-Overview-Lists-Each-Open-Issue-That-Waits-On-Your-Check]]", "[[TASK-0809-A-Worker-Card-Says-When-Its-Issue-Waits-On-Your-Check]]", "[[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests]]"]
tests: []
---

# An issue that waits on you carries the attention dot on its square

An open issue whose fix waits for Edwin to try it drew the same square as every other open issue: a hollow square in the issue colour. So did an issue whose question waits for his decision. After this task both squares also carry the red corner dot, which [[DES-0004-Attention-In-The-Squares|DES-0004]] already uses to mean "a specific action from you is outstanding". The dot appears wherever a square is drawn: the overview's phase strip, the squares on a worker card, and the squares on a context card.

The square's red is the issue type's colour, not a state. The dot is the state.

An issue waits on you when its status is not terminal and it has a non-empty `check:` (TASK-0808's rule) or a non-empty `question:`. Both rules live in `owner_check.py`.

## Definition of Done

- [x] `PhaseSquares.needs_human` returns True for an issue that waits on your check or your decision, by one predicate, `owner_check.waits_on_owner`. An open issue with neither field, or with an empty one, still gets no dot, and so does a fixed issue or a task carrying the field. *Evidence:* `test_needs_human_is_true_only_for_an_issue_that_waits_on_you` in `tests/test_waits_on_you_dot.py`.
- [x] A `question:` written as a YAML block or a list counts, as the validator's `has_value` counts it. *Evidence:* `test_the_question_text_is_read_as_the_validator_reads_it`.
- [x] `needs_human_for`, the status-only twin, is unchanged, and its docstring says the check and question need frontmatter, as `depends:` does. *Evidence:* its docstring; `test_surface_ownership.py`'s status sweep still passes.
- [x] DES-0004's table: the corner dot's members gain "an issue with `check:` or `question:`", with a dated paragraph quoting Edwin twice and a Revisions line. "A dot for `open`" stays excluded for an open issue with neither field. *Evidence:* the note's table, its "An issue with `check:` or `question:` carries the dot" paragraph and its Out of scope bullet.
- [x] Every reader of `attn` is checked. The phase strip and the context and worker squares draw the dot (`renderer.ts` `data-attn`, "needs you" on hover). The phase's `waiting` count, read by the phase answers as "N waiting on you", now includes these issues, which is right because they wait on you. The badge, and so the project cards a record earns, read the obligations and not `attn`: these issues add nothing to the badge, acceptance tests stay off it ([[REQ-0037-The-Badge-Never-Admits-Acceptance-Tests|REQ-0037]]), and checks alone still earn no project card (`projectEarnsCard` unchanged). *Evidence:* `test_the_phase_strip_draws_the_dot_and_the_header_counts_it`, `test_the_context_card_and_the_worker_card_draw_the_dot`, `test_the_badge_does_not_count_the_dot`.
- [x] Tests that fail with the change undone; the capability register and a change note. *Evidence:* with the `waits_on_owner` line removed from `needs_human`, 3 of the 5 tests fail; with the question half removed from `waits_on_owner`, the same 3 fail. The other two guard what must not change. Register: `api.read.nav`, `api.read.note` and `shell.agents.worker-cards` gain dated lines ([[CHG-20261111-An-Issue-That-Waits-On-You-Carries-The-Attention-Dot-On-Its-Square]]).
