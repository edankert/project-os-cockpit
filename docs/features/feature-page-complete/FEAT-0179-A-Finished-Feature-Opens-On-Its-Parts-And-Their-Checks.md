---
type: "[[feature]]"
id: FEAT-0179
aliases: ["FEAT-0179"]
title: "A finished feature opens on its parts and their checks — every screen it made, each check under the screen it proves, and the checks that are yours"
status: backlog
phase: "[[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]"
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
source:
  - "Edwin 2026-11-14: 'showing the feature completed with all its created screens and checks and possibly checks needed from me would I think work really nicely'"
  - "Mock-up, boards 3 and 6: https://claude.ai/artifact/ND7X9FmvidGyjbgk985NuD (private to Edwin; invented example)"
goal: "A feature at review opens on the screens it made, with each check under the screen it proves and a word for who proved it, so Edwin accepts the feature or starts the checks that are his without opening its note."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
related:
  - "[[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]]"
  - "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
  - "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
  - "[[FEAT-0147-Pictures-Beside-The-Note]]"
  - "[[FEAT-0066-Visual-Evidence]]"
  - "[[FEAT-0133-The-Ledger-Is-The-Only-Place-A-Verdict-Lives]]"
  - "[[FEAT-0154-Subject-Threads]]"
  - "[[ADR-0034-Three-Axes-Not-One-Word]]"
---

# A finished feature opens on its parts and their checks

**Not started and not accepted.** This is the Complete stage of [[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]], and the one recommended for trying first (decision D11). It is read-only and reads data the record already holds. A part here means one screen; a feature with no screen waits for [[FEAT-0180-An-Agent-Draws-A-Feature-As-Its-Parts-Before-Building-It]], which adds steps.

## Goal

A feature that reaches review opens on a row of its screens, each with its newest picture. Under each screen are the checks that cover it. Each check carries one of three words: proven by a test, proven by a delegate (an agent that judges a check in Edwin's place), or yours. Two counts sit at the top: screens built, and checks proven. The bar's accept card for the feature offers to start the checks that are his, and that button opens the existing checks card.

## Findings

- **The bar already judges a whole feature.** [[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]] accepts a feature at review, records the verdict and asks the agent to close out. Read in `src/project_os_cockpit/card_item.py`: the accept card takes its buttons from `note_writes.legal_actions`. This feature changes what is shown above that card, not the card.
- **The checks card exists.** [[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]] walks a list of checks one step at a time.
- **A check can already name what it covers.** [[ADR-0034-Three-Axes-Not-One-Word]] gives a test a `covers:` list at any size. Whether tests in the fleet name a screen there, or only a feature, was not counted. The page is empty under every screen if they name only the feature.
- **The tests of one feature are already gathered.** Read in `src/project_os_cockpit/cockpit.py`: `scope_tests_payload(index, note_id)` lists the tests linked to a note with a status and a last run. It reads those from the test note. Since [[ADR-0037-A-Verdict-Is-An-Event]] a hand-run result lives in the release ledger, so this function may show a stale state for a manual check. Only the function was read, not the page that draws it.
- **Pictures exist per screen.** A `[[surface]]` note (the cockpit's note for one screen) has a `gallery`, and [[FEAT-0147-Pictures-Beside-The-Note]] and [[FEAT-0066-Visual-Evidence]] show pictures beside a note and attach them to a result.
- **Which screens a feature made is written only in change notes.** The change note template has an Impact section with one line per screen, or "No screen changed" and a reason. Nothing lists the screens of a feature directly. This feature would read them from the feature's change notes until FEAT-0180 gives the feature its own list.
- **"Automated" is derived.** By ADR-0039 a check with a `command:` is automated. That gives "proven by a test" without a new field. "Proven by a delegate" has no field today ([[FEAT-0183-A-Check-Says-Whether-A-Test-A-Delegate-Or-You-Proved-It]]); until then the page shows two words, not three.

## Open questions

1. Do enough checks in a real fleet repository name a screen in `covers:` for the page to be worth looking at? Count this in your-trainer before any task is written.
2. Does the page replace the feature note as what a feature opens on, or sit above it? PHASE-048 decision D5 covers the overlap with [[FEAT-0154-Subject-Threads]].
3. Which result does a check show when the ledger holds one result per platform per release: the newest, the worst, or one row per platform?
4. What does the page show for a feature whose change notes say "No screen changed"? Recommended: the note, as today, with no empty picture row.
5. Is a screen with no picture drawn as an empty frame or left out? INTENT.md says absent beats zero, which argues for a named empty frame.
