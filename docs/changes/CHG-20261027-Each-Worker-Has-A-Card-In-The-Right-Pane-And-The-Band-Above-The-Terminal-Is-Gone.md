---
type: "[[change]]"
id: CHG-20261027-Each-Worker-Has-A-Card-In-The-Right-Pane-And-The-Band-Above-The-Terminal-Is-Gone
title: "Each worker has a card in the right pane, below the context, and the band above the terminal is gone"
status: merged
owner: user:edwin
created: 2026-10-27
updated: 2026-10-27
source: ["[[TASK-0703-Each-Worker-Gets-A-Card-Under-The-Context-And-The-Band-Above-The-Terminal-Goes]]", "[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]", "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"]
commit: "b818554"
pr: ""
impacts: ["desktop/src/renderer/worker-cards.ts", "desktop/src/renderer/now-band.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html", "desktop/src/renderer/context-pane.ts"]
platforms: []
issues: []
features: ["[[FEAT-0167-Each-Worker-Has-A-Card-In-The-Right-Pane]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[CHG-20261026-The-Right-Pane-Shows-One-Notes-Context-On-Every-Page]]", "[[CHG-20261025-The-Strip-Above-The-Terminal-Shows-What-Each-Worker-Is-Working-On]]"]
---

# Each worker has a card in the right pane, and the band above the terminal is gone

## Summary

Each worker of a live session now has a card in the right pane, below the context, on every page. A worker is the main session or an agent it started. The band above the terminal that FEAT-0163 built is removed, so the terminal sits directly under the centre. The band's trail became the context's first line in TASK-0702, and its worker rows are these cards. This is the second step of DES-0017's build.

## What you see

- **A "Workers" section** at the bottom of the right pane, under the context. Main's card comes first, then the running agents in the order they started, then any agent that stopped in the last minute, faded and saying "Done just now".
- **Line 1:** a ring in the worker's colour showing how full its context window is, then its name, its model ("Opus 5.5") and its cost. Main's cost is the statusline's figure. An agent's cost is an estimate, written "~$3.10". The cache gets a word only when it is cooling, cold or has just switched model, because warm is the normal case.
- **Line 2:** what the worker is doing and for how long, for example "Editing FEAT-0167 · 2 min" or "Running npm run build · 40 s". A file that is a note is named by its ID. Line 2 reads "Waiting for your permission · Bash" in red, and the card gets a red outline, while a permission prompt is held for that worker.
- **Line 3** is empty. The to-do list squares come with TASK-0705.
- **Line 4:** the three notes the worker touched last. Each row has an eye for a read, a pencil for an edit or a plus for a new note, then the ID in its type's colour, the title and how long ago. Clicking a row opens the note.
- **One colour per worker kind:** main blue, planner orange, Explore purple, the independent reviewer teal. Any other kind takes the next of four further colours in the order it started. The dot on the context's first line uses the same colour.
- **Clicking a card** on a page with no note open, such as the overview, shows that worker's newest note in the context above, with "planner's note" on its first line. The context then follows that worker. When the worker goes, the context goes back to main's note. On a page with a note open, the cards cannot be selected, because the context belongs to that note.
- **Under the cards** are the three things the band's main row carried: the `undocumented` chip, the queue chip for dispatched prompts, and "Session details ▾". The details panel still opens above the terminal, with the session's validator errors, the notes it worked on and the files it touched.
- **With no live session** the section says "No session is running in this project."

## What went

- The band's trail, its rows, its "+N more" row and the list of every worker in the details panel. Every worker has a card now.
- `desktop/src/renderer/now-band.ts` and its tests. What the cards reuse moved to `worker-cards.ts`: the ticket ordering and tooltips, the token counts, and the minute a stopped agent stays.
- The "in PHASE-016" note an agent's row showed when its tickets were off the trail. There is no trail any more.
- The context percentage as a number. The ring shows it, and its tooltip gives the percentage and the token count.

## Who notices

- **Edwin, on every page.** He sees what each worker does without the terminal open. The cockpit needs a restart to show this, because the window runs the renderer it was built with.
- **Deck** tracks this through the capability register: `shell.agents.worker-cards` is new, `shell.agents.strip` is retired and `shell.agents.project-row` has a dated line. No sidecar route changed.

## Verification

- `desktop/tests/worker-cards.test.mjs`, ten tests: the card order; line 1 from a fixture; line 2's wording, durations and the idle and done states; a held prompt turning line 2 red and outlining the card; line 3 left empty and line 4's three newest notes; IDs in their type's colour; one colour per kind and the context dot sharing it; a click switching the context, and falling back to main; a finished agent leaving after a minute; the band gone and the session flags under the cards.
- Mutation check: reversing the agent order, matching a held prompt to every worker, dropping the red outline, giving Explore the planner's colour, showing four notes, making every click select main, and making cards selectable on note pages each failed a test.
- Desktop suite: 255 passed. Python suite: 2355 passed, 16 skipped.
- Seen in a separate Electron instance against the live sidecar at 1600 px, with a fixture session of four agents and a held prompt: the overview, the overview with the planner's card selected, and the FEAT-0167 page.
