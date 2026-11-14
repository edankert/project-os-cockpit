---
type: "[[feature]]"
id: FEAT-0182
aliases: ["FEAT-0182"]
title: "A change the design did not name shows on the feature's page — as a screen or a step in amber, with a costly screen's checks reopened for it"
status: backlog
phase: "[[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]"
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
source:
  - "Edwin 2026-11-14: 'make it imediately clear to me what it is going to do and what it impacts'"
  - "Edwin 2026-11-14: 'I am a little concerned that by introducing this we would end up with more work for me (i.e. moving the abstraction layer down further instead of moving it up)'"
  - "Mock-up, boards 3 and 6: https://claude.ai/artifact/ND7X9FmvidGyjbgk985NuD (private to Edwin; invented example)"
goal: "When a feature changes a screen or adds a step that its accepted drawing did not name, the page draws that part in amber and says so in one sentence, and the checks of a screen Edwin marked costly are reopened without his asking."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
related:
  - "[[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]]"
  - "[[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]"
  - "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
  - "[[FEAT-0133-The-Ledger-Is-The-Only-Place-A-Verdict-Lives]]"
  - "[[ADR-0037-A-Verdict-Is-An-Event]]"
---

# A change the design did not name shows on the feature's page

**Not started and not accepted.** This is the exception on the Complete stage of [[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]. It needs the list of parts and the "What it touches" lists that [[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]] adds.

## Goal

The cockpit compares two things: what the accepted drawing named, and what the work changed. A screen that changed and was not named is drawn beside the designed ones with an amber border and the words "Not in the design". A step that was added is drawn the same way. The same fact appears in amber under "What it touches". If the screen is one Edwin marked costly, its checks are run again, and any that only he can run are added to his list. He is shown a screen and a sentence. He is never shown a file.

## Findings

- **The link from a change to a screen is the agent's own claim today.** A change note's Impact section names the screens it changed, and the agent writes it. Nothing compares that claim with the commits.
- **The cockpit already knows which files a note's commits touched.** Read in `src/project_os_cockpit/cockpit.py`: `change_shape_payload(project_root, note_id, limit=200)` reads the commits that name a note and groups their files by kind (tests, notes, tools, source, assets). It counts files and does not relate a file to a screen.
- **No map from a file to a screen exists.** The `[[surface]]` note template has `kind`, `platforms`, `parent` and `gallery`, and no list of files. Building that map is the real cost of this feature. A machine reads the map and Edwin never sees it, which is what keeps this feature inside the phase's rule.
- **Reopening a check is an existing write that needs a reason.** Read in `src/project_os_cockpit/note_writes.py`: the write that marks a check as needing a re-run requires the id of the change that caused it, and appends to the ledger with `invalidated_by`. `tools/instructions/TESTING.md` says this is best done at close-out as one sweep over the areas touched. This feature would make that sweep automatic for costly screens.
- **No field says a screen is costly.** The only ranking in the record is an issue's `severity`. A mark on the screen's note is one optional field, set once by Edwin (PHASE-048 decision D8).
- **A question can already be barred from lapsing.** Read in `src/project_os_cockpit/cards.py` and `card_lapse.py`: a card carries `reserved` and `destructive`, and neither kind lapses after 24 hours ([[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]). A question about a costly screen could join them.
- **A flow has nothing to compare against.** For a process feature there is no screen and no gallery. An added step would have to be found from the agent's own account, or from a delegate reading the change against the drawing. That is weaker than the screen case and should be said on the page.

## Open questions

1. Who maintains the map from files to screens, and what happens when it is wrong? A wrong map hides a real change, which is worse than no map.
2. Is the comparison made at close-out, or every time the page is opened?
3. Does an amber part block accepting the feature? INTENT.md says a gate on a judgment that cannot be automated warns and never blocks.
4. Is "costly" a field on the surface note upstream in project-os-dev, or a list the cockpit keeps?
5. What is said for a process feature, where the comparison rests on the agent's account?
