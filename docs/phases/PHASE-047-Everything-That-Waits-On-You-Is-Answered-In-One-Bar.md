---
type: "[[phase]]"
id: PHASE-047
aliases: ["PHASE-047"]
title: "Everything that waits on Edwin is answered in one bar above the terminal, with the note it is about as the context"
status: active
order: 47
owner: user:edwin
created: 2026-10-29
updated: 2026-12-29
goal: "Everything that waits on Edwin is answered in one bar above the terminal, with the note it is about open above it and the passage highlighted. The answer is written into the note and goes back to whoever asked, and nothing he answers needs a web browser."
features:
  - "[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"
  - "[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"
  - "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
  - "[[FEAT-0173-An-Agent-Asks-You-Through-The-Bar]]"
  - "[[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar]]"
  - "[[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar]]"
  - "[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"
  - "[[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It]]"
  - "[[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption]]"
  - "[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"
  - "[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options]]"
requirements: []
tasks: ["[[TASK-0753]]", "[[TASK-0754]]", "[[TASK-0755]]", "[[TASK-0756]]", "[[TASK-0757]]", "[[TASK-0758]]", "[[TASK-0759]]", "[[TASK-0760]]", "[[TASK-0761]]", "[[TASK-0762]]", "[[TASK-0763]]", "[[TASK-0764]]", "[[TASK-0765]]", "[[TASK-0766]]", "[[TASK-0767]]", "[[TASK-0768]]", "[[TASK-0769]]", "[[TASK-0770]]", "[[TASK-0771]]", "[[TASK-0772]]", "[[TASK-0773]]", "[[TASK-0774]]", "[[TASK-0775]]", "[[TASK-0776]]", "[[TASK-0777]]", "[[TASK-0778]]", "[[TASK-0779]]", "[[TASK-0780]]", "[[TASK-0781]]", "[[TASK-0782]]", "[[TASK-0783]]", "[[TASK-0784]]", "[[TASK-0790]]", "[[TASK-0788]]", "[[TASK-0792]]", "[[TASK-0793]]", "[[TASK-0787]]", "[[TASK-0789]]", "[[TASK-0791]]", "[[TASK-0785]]", "[[TASK-0786]]", "[[TASK-0794]]", "[[TASK-0795]]", "[[TASK-0796]]", "[[TASK-0797]]", "[[TASK-0802]]", "[[TASK-0803]]", "[[TASK-0804]]", "[[TASK-0798]]", "[[TASK-0799]]", "[[TASK-0805]]", "[[TASK-0807]]", "[[TASK-0816]]", "[[TASK-0817]]", "[[TASK-0818]]", "[[TASK-0819]]", "[[TASK-0820]]", "[[TASK-0821]]", "[[TASK-0822]]", "[[TASK-0823]]", "[[TASK-0845]]", "[[TASK-0853]]", "[[TASK-0856]]", "[[TASK-0857]]", "[[TASK-0858]]", "[[TASK-0859]]", "[[TASK-0860]]", "[[TASK-0861]]", "[[TASK-0862]]"]
issues: ["[[ISS-0301]]", "[[ISS-0331]]", "[[ISS-0332]]"]
design: ["[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
related:
  - "[[DES-0019-A-Form-An-Agent-Describes-In-A2UI-Drawn-In-The-Bar]]"
  - "[[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI]]"
  - "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"
  - "[[DES-0017-Every-Page-Shows-What-Each-Worker-Is-Doing]]"
  - "[[PHASE-045-The-Cockpit-In-Layers]]"
  - "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For]]"
  - "[[FEAT-0076-Escalation-With-Defaults]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[REQ-0028-Evidence-Names-Its-Witness]]"
  - "[[ADR-0042-What-May-Be-Framed]]"
  - "[[RISK-0016-A-Sidecar-For-Every-Live-Session-Multiplies-Processes]]"
tags: [bar, questions, answers, agents, design]
---

# Everything that waits on Edwin is answered in one bar

## Goal

Everything that waits on Edwin is answered in one bar above the terminal. The note the request is about is open above the bar, with the passage highlighted. The answer is written into the note and goes back to whoever asked. Nothing he answers needs a web browser.

The design is [[DES-0018-One-Way-To-Answer-What-Waits-On-You|DES-0018]], round 3, which Edwin accepted on 2026-10-29 ("I accept, please restart."). Today the cockpit has 25 different ways to answer something, with six vocabularies and different records (DES-0018, "Problem"). This phase replaces them with one place and five answers.

**Why a phase.** The goal is stated without listing its parts, and the exit criteria below describe behaviour Edwin can see, not tasks finished (CLAUDE.md, "When to open a phase"). It is not a standing phase: it closes when the exit criteria hold.

## Scope

Nine features, prerequisites first. Every feature has tasks: FEAT-0170 and FEAT-0171 are built; FEAT-0172 is `doing` (TASK-0756 to TASK-0762); FEAT-0173 to FEAT-0178 are broken into TASK-0763 to TASK-0783 at `backlog`. Each task lists the files it touches, and each feature's `plan/PLAN.md` says which can run in parallel.

1. [[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered|FEAT-0170]]: a page framed in the cockpit cannot change a note, and every answer says whether Edwin or an agent gave it. Fixes [[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints|ISS-0301]] and the design's "Who answered" rule. Prerequisite.
2. [[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar|FEAT-0171]]: a project with a live Claude session has a sidecar even before it is opened (D9). Prerequisite.
3. [[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer|FEAT-0172]]: the bar itself. A card that grows (D6 B), naming a note and a passage, with Accept, Change, Reply, Decline and Later (D1). A permission prompt sits in both the bar and its project card, from one approval record.
4. [[FEAT-0173-An-Agent-Asks-You-Through-The-Bar|FEAT-0173]]: an agent asks through the bar with `cockpit ask`. The answer becomes a dated "Decision record" line and a prompt to the session that asked. Claude Code's question dialog becomes a card after a live test (D4).
5. [[FEAT-0174-A-Proposed-Edit-A-Whole-Item-Or-A-Design-Round-Is-Judged-From-The-Bar|FEAT-0174]]: a proposed edit shown as a tracked change in the note, applied by the agent on Accept (D5); accepting or sending back a whole item; choosing a board in a design round.
6. [[FEAT-0175-A-List-Of-Checks-Is-Walked-In-The-Bar|FEAT-0175]]: a list of checks walked step by step in the bar.
7. [[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes|FEAT-0176]]: an agent's widget framed in the bar; a click in it only proposes, and the cockpit's Send sends (D8). Needs FEAT-0170.
8. [[FEAT-0177-The-Overview-Is-The-Queue-And-A-Sitting-Steps-Through-It|FEAT-0177]]: the overview's rows are the queue; answering returns you to the list (D10); a sitting steps through it with the side panes hidden.
9. [[FEAT-0178-An-Unanswered-Question-Lapses-Into-Its-Stated-Assumption|FEAT-0178]]: an unanswered question lapses after 24 hours into the agent's stated assumption (D2, a reading to confirm).

### Build order

- FEAT-0170 and FEAT-0171 first, in either order. Neither depends on the other.
- FEAT-0172 next. Every later feature puts a card in it.
- FEAT-0173 after FEAT-0172. FEAT-0174 and FEAT-0178 build on its card and its Decision record line.
- FEAT-0175 after FEAT-0172; it does not need FEAT-0173.
- FEAT-0176 after FEAT-0170 and FEAT-0172.
- FEAT-0177 last among the bar features, so the queue has every card kind to step through.

## Out of Scope

- **The views (D7).** Edwin, 2026-10-29: build this without changing the views for now. Round 2's four ways of working, three lenses on a note, and its retirements and merges wait.
- **The status row and the review desk (D3).** They stay, as other ways to answer the same items. Their verbs are renamed to the five answers under FEAT-0172 (D1), but neither is removed.
- **The release lifecycle's own page** stays as it is (DES-0018, "Out of scope").
- **The phone or tablet reader answering cards** waits for the login [[PHASE-029-One-Tool-Two-Front-Doors|PHASE-029]] plans (REQ-0034). That is a future-phase dependency, so the reader stays read-only here.
- **The three defects the survey found** (the design desk's "Request changes" is always refused; issues created in the cockpit carry no `reported_by:`; a review-desk answer goes to the session live now). Each is fixed on its own, not by this phase.
- **The rule for when an agent asks** is proposed to project-os for every project. This repository's own `tools/instructions/COCKPIT.md`, which the template does not ship, gets it in FEAT-0190.

## Exit Criteria

- [x] A request for Edwin's judgment in the open project (an agent's question, a permission prompt, accepting an item, a proposed edit, a list of checks, a design round) appears in the bar with the note it names open above it and the passage highlighted. A request that names no note is refused.
- [x] Each of those is answered with Accept, Change, Reply, Decline or Later, plus any options the card offers, and no step opens a web browser.
- [x] An answer is written into the note as a dated "Decision record" line and reaches the session that asked, or the next session in that project when the asking one has ended.
- [x] A permission prompt answered in the bar or in its project card clears from both. A project not opened since a restart can answer its prompt from its card.
- [x] A page framed in the cockpit, including an agent's widget, cannot change a note; a click in a widget only proposes until Edwin presses Send.
- [x] The record of every answer says whether Edwin or an agent gave it, and a transition only Edwin may make is refused without his signature.
- [x] An item opened from an overview row returns Edwin to that list once answered, with its row gone and the next row selected; Esc returns without answering.
- [x] An agent's question left unanswered for 24 hours proceeds on the assumption it stated, written where the answer would have gone. A permission prompt, a destructive action and a judgment reserved for Edwin never lapse.
- [ ] On a card with several questions, Edwin can write his own words under each question, and they reach the agent beside the option he chose. An option that asks for a note shows that it does ([[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]], added 2026-11-20).
- [x] A question that allows several options is answered by ticking them, and the note and the agent get exactly the ticked ones ([[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]], added 2026-12-29; TST-0130 passed and the review approved the same day).

All nine features are done (FEAT-0170 to FEAT-0178), and each criterion above is covered by their automated tests. Edwin's own walks of TST-0106 to TST-0114 are still owed: he closed FEAT-0172 without them on 2026-10-30 ("1 close"), and the checks stay `active`. ISS-0330, found on the day the phase closed, is at triage with no phase.

## Notes

- **[[FEAT-0190-A-Question-On-A-Card-Can-Take-Several-Options|FEAT-0190]] added 2026-12-29.** Edwin chose in [[ADR-0048-Tick-Several-Now-And-Wait-With-A2UI|ADR-0048]] that a question card can take several options now and that A2UI forms wait. The phase was still open for FEAT-0184, and the work serves the same goal. The phase closes when both are done.
- **Reopened 2026-11-20** as the bar's home for [[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box|FEAT-0184]]. Claude Code's question dialog has a notes field, but the bar that replaces it has no note box, so an option that says "say in the note field" cannot be answered from the bar. Edwin accepted a redesign of the question card and the quiet bar the same day ("Build it all, starting with the note box"). A new phase was not opened: the work serves this phase's goal, that everything waiting on Edwin is answered in the bar.
- **Reopened 2026-11-17** as the bar's standing home for [[ISS-0331]]: an agent could not take back a question that had gone out of date, and declining a question-dialog card wrote a line into the guessed note. [[TASK-0816]] under FEAT-0173 fixes both. The phase closes again when it is done. **Closed again 2026-11-17**: TASK-0816 is done ([[CHG-20261117-An-Agent-Takes-Back-An-Out-Of-Date-Question-And-Declining-A-Guessed-Note-Writes-Nothing]]).
- **Focus.** Since 2026-10-29 focus is on this phase: FEAT-0172 and its first task, TASK-0756. FEAT-0167 in [[PHASE-045-The-Cockpit-In-Layers|PHASE-045]] is still `doing`.
- **Space.** The bar sits in the space above the terminal that DES-0017 emptied when [[TASK-0703]] removed the band. Nothing else claims it.
- **Built on.** [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit|FEAT-0159]] (the approval record and the shell's secret), [[FEAT-0165-Needs-You-Says-Which-Phase-A-Decision-Is-For|FEAT-0165]] (the overview's rows under each phase), [[FEAT-0076-Escalation-With-Defaults|FEAT-0076]] (the 24-hour lapse), [[FEAT-0097-A-Decision-Offers-Its-Options|FEAT-0097]] (a decision's options). FEAT-0159 and FEAT-0165 are still `doing`, waiting for walks and reviews; this phase does not wait for them to close, but FEAT-0172 changes the project card FEAT-0159 drew.
- **Constraints checked** (impact analysis, 2026-10-29): [[REQ-0026-Only-Human-Owned-Transitions|REQ-0026]], [[REQ-0027-Every-Write-Guarded|REQ-0027]], [[REQ-0028-Evidence-Names-Its-Witness|REQ-0028]], [[ADR-0037-A-Verdict-Is-An-Event|ADR-0037]] and [[ADR-0042-What-May-Be-Framed|ADR-0042]]. No requirement is contradicted. Two need care: ADR-0042 makes any change to the frame's sandbox a security change, so FEAT-0176 needs its own ADR; and REQ-0028 is broken today where seven places write `user:edwin` whoever acted, which FEAT-0170 fixes.
