---
type: "[[change]]"
id: CHG-20261029-E-What-Waits-On-Edwin-Is-Answered-In-A-Bar-Above-The-Terminal
title: "An agent files a card about a note, and Edwin answers it in a bar above the terminal; the answer is written into the note and sent to the session that asked"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0756-The-Sidecar-Keeps-The-Cards-And-Writes-Each-Answer-Into-Its-Note]]", "[[TASK-0757-The-Bar-Shows-A-Quiet-Line-A-Prompt-Or-The-Current-Card-And-Answers-By-Key]]", "[[TASK-0758-The-Bar-Is-One-Quiet-Line-And-A-Card-That-Grows-And-Fits-At-700px]]", "[[TASK-0759-The-Bars-Drawing-And-Keys-Are-Tested-In-Node]]", "[[TASK-0761-Each-Card-Kind-Plugs-Into-The-Bar-In-One-Place]]"]
commit: "1e379d9"
pr: ""
impacts: ["src/project_os_cockpit/cards.py", "src/project_os_cockpit/server.py", "src/project_os_cockpit/note_writes.py", "desktop/src/renderer/answer-bar.ts", "desktop/src/renderer/bar-edit.ts", "desktop/src/renderer/bar-checks.ts", "desktop/src/renderer/bar-widget.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "desktop/src/renderer/index.html", "tests/test_cards.py", "desktop/tests/answer-bar.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# An agent files a card about a note, and Edwin answers it in a bar above the terminal

**What Edwin sees.** A bar sits between the note and the terminal. With nothing waiting it is one line: "Nothing waits on you in <project>", a button per kind of waiting row with its count, and "Ask the agent…". A permission prompt in the open project comes first, with Approve and Deny. Otherwise the bar shows the oldest card: who asks, the note and passage it is about, the request, its options, and the five answers Accept, Change, Reply, Decline and Later. The card's passage is highlighted in the note above. ⌘J puts the keyboard in the bar; then `a c r d l` answer, digits pick an option, `j`/`k` move between cards and `o` opens the card's note.

**What an agent does.** `POST /api/cockpit/cards` with `note` (an ID the project knows), `title`, optional `passage {quote|heading}`, `options`, `parts` (several questions answered together), `assumption` and `session_id`. A card that names no note is refused with a 400 that says so.

**What an answer does.**

- Later puts the card away until the next session pause, an hour, or a change to its note, whichever is first. Nothing is written.
- Any other answer is written into the card's note as a Decision record line naming who answered and who asked. Change and Reply need words. If the note cannot be written, the card stays open and says why.
- A signed answer (from the cockpit window, which carries the shell's secret) is then typed into the asking session if it is live. An unsigned answer is recorded as an agent's and is never delivered: a delivery types into a Claude session, and `POST /api/cockpit/deliveries` needs the secret for that reason.

**Routes.** `GET /api/cockpit/cards` (the cards showing, each saying whether its note changed since it was asked), `POST /api/cockpit/cards`, `POST /api/cockpit/cards/answer`. All three are loopback-only. Cards are kept in `.cockpit/cards.json`.

**For the next features.** Each kind of card is one file on each side: `card_<kind>.py` registers its checks and its answer, and `bar-<kind>.ts` registers its drawing and keys (TASK-0761).

**Tests.** `tests/test_cards.py` (22) and `desktop/tests/answer-bar.test.mjs` (7). Removing the signed-only guard on delivery fails `test_an_unsigned_answer_is_recorded_but_not_typed_into_the_session`. The bar was drawn in a separate Electron instance against a copy of the notes, in both themes and at 900 px.

**Not yet.** The status row and review desk still use their old words (TASK-0760), and Edwin has not walked the bar (TASK-0762).
