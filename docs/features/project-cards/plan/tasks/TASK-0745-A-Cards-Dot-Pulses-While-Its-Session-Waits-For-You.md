---
type: "[[task]]"
id: TASK-0745
aliases: ["TASK-0745"]
title: "A card's dot pulses while its session waits for you"
status: done
phase: "[[PHASE-045-The-Cockpit-In-Layers]]"
owner: user:edwin
created: 2026-10-28
updated: 2026-10-28
source:
  - "Edwin, 2026-10-28: \"The dot is not pulsing now, I thought that that was the way to identify an active session?\""
  - "Edwin, 2026-10-28: \"I am happy with amber pulsing meaning: waiting for you, but it doesn't work at the moment. I am also happy with the other options, not sure if we need blue pulsing since there would be no blue no pulse ... but yes, red pulsing is definitely something we need.\""
  - "Edwin, 2026-10-28, as the first version was being built: \"amber should not pulse at any age, just do this for the hour period.\""
parent: "[[FEAT-0169-Each-Project-Card-Carries-Its-Own-CI-And-Workers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0743-A-Project-Cards-Dot-Shows-A-Waiting-Session-However-Long-It-Has-Waited]]"]
tests: []
---

# A card's dot pulses while its session waits for you

On a project card, a pulsing dot now means a session is waiting for you. A red dot, a session that needs you, such as for a permission, pulses however long it has waited. An amber dot, a session waiting for your next prompt, pulses for the first hour and is then steady. A blue dot, a working session, is steady.

Before, both pulses came from the card's "waiting" or "needs you" kind, which a card has only while its session is warm (under about an hour since it last moved). So a red dot stopped pulsing after an hour, as amber did, and a card minted for another reason, such as a failed CI run, never pulsed at all. Both pulses also stopped once you had looked at the project's terminal for two seconds, a rule the rail icons use to mean "seen" (TASK-0157). Edwin saw his waiting sessions steady and read that as the pulse not working.

On the cards the pulse now follows the dot's colour and the session's age alone: the card gets an `agent-warm` class while its session is warm, and amber pulses only with it. Looking at the terminal no longer stops a card's pulse. The rail icons keep their own rules.

The first version pulsed amber at any age. Edwin corrected that while it was being built: "amber should not pulse at any age, just do this for the hour period".

Reduce motion in macOS settings still stops every pulse; the colour still says the state.

## Definition of Done

- [x] A card's red dot pulses at any age and its amber dot only while its session is warm, seen or not; blue does not pulse. *Evidence:* `.ws-attention-row.agent-needs-input .ws-attention-dot` carries `ws-needs-input-pulse`; `.ws-attention-row.agent-waiting.agent-warm .ws-attention-dot` carries `ws-waiting-pulse`; `buildAttentionRow` adds `agent-warm` exactly when the session is warm and not decayed; the cards' `.acked` rule is gone.
- [x] Reduce motion still stops them. *Evidence:* the `prefers-reduced-motion` block's `.ws-attention-dot { animation: none !important; }` is unchanged and asserted.
- [x] Tests hold the rules; a mutation fails a test. The register has a dated line, and a change note is written. *Evidence:* `project-cards.test.mjs` "amber pulses in the first hour of waiting, red at any age…" and the warm checks in "the dot follows the session however long it has waited…". 9 mutations each fail a test. Desktop 360 passed. Register: dated line on `shell.projects.panel`; [[CHG-20261028-A-Cards-Dot-Pulses-While-Its-Session-Waits-For-You]].
