---
type: "[[change]]"
id: CHG-20261029-H-An-Acceptance-Test-Is-Checked-Step-By-Step-In-The-Bar
title: "An acceptance test is checked one step at a time in the bar, with the step highlighted in the note, and Send writes the ledger result the release test page writes"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0773-A-Test-Notes-Steps-Become-A-Checks-Card]]", "[[TASK-0774-The-Bar-Walks-The-Steps-One-At-A-Time]]", "[[TASK-0775-Send-Writes-The-Walk-Pages-Ledger-Events-And-A-Fail-Drafts-An-Issue]]"]
commit: "a3119dc"
pr: ""
impacts: ["src/project_os_cockpit/card_checks.py", "desktop/src/renderer/bar-checks.ts", "desktop/src/renderer/renderer.ts", "desktop/src/renderer/renderer.css", "tests/test_card_checks.py", "desktop/tests/bar-checks.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]", "[[CHG-20261029-E-What-Waits-On-Edwin-Is-Answered-In-A-Bar-Above-The-Terminal]]"]
---

# An acceptance test is checked one step at a time in the bar

**What Edwin sees.** A note for an acceptance test has a new button, "Check in the bar", on its Verify row. Pressing it puts a card in the bar for that test. The bar shows one step: its words, what to expect, and five results on the keys 1 to 5 (pass, partial, fail, blocked, not applicable). The test note above highlights the same step. A pass moves on to the next step. Any other result first asks for one line, which Enter records and Esc cancels. Steps with a result are marked in the note with it.

After the last step the card lists every step with its result, and says what Send will write: one result for the test, an issue at triage for each failed step, and a line under Decision record. Nothing is written until Send (key `a`). Clicking a step on that card reopens it, and `b` goes back one step. The answers on this card are Send, Decline and Later. Decline is a click only, so a stray key cannot throw a half-finished check away.

**What Send writes.** One ledger event for the test, through the function the release test page also uses (`note_writes.record_verdict`, behind `POST /api/notes/mark-check`). Its result is the most serious of the step results (fail over blocked over partial over pass; not applicable ranks below pass), and its reason joins each line as `step N: line`. Who answered comes from the shell's secret and never from the request: Edwin's name for a signed answer, `agent` for any other. Each failed step becomes an issue at `triage` that names the test and the step, quotes the line, and carries `reported_by` set to whoever answered. The answer is also written under Decision record in the test note and sent to the session that asked.

**What an agent does.** `POST /api/cockpit/cards` with `kind: "checks"`, `note` (a test with `level: acceptance` and steps) and optionally `platform`. The steps are read from the note, never from the request. A card with no platform to record on (none sent, no open release naming one, and not exactly one ledger) is refused when it is filed. The answer's `payload.results` must carry a result for every step, and a line for every result but a pass, or Send is refused and the card stays open.

**Decisions.** The bar calls `record_verdict` and not the route, because the route adds only parsing, the platform default and a re-index. A release does not have to be open, but a platform does. A test fails if the rank table here differs from the release test page's.

**Tests.** `tests/test_card_checks.py` (25 tests, five of them one test run with five result sets) and `desktop/tests/bar-checks.test.mjs` (19). The bar was also drawn in a hidden Electron window over a real sidecar and a copy of the notes: step highlighting, the line box, a stray `d` ignored, Send, and the ledger, issue and note read back from disk.

**Not yet.** Edwin has not walked [[TST-0110-A-Test-Is-Checked-Step-By-Step-In-The-Bar-And-Written-To-The-Ledger]]. A test is started only from its own note or by an agent. Starting one from a row of the overview belongs to FEAT-0177.
