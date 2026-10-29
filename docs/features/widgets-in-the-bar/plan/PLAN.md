---
type: "[[plan]]"
title: "Delivery plan: an agent's widget opens in the bar and only proposes"
status: draft
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0176-An-Agents-Widget-Opens-In-The-Bar-And-Only-Proposes]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: an agent's widget opens in the bar and only proposes

Three tasks. The ADR comes first and is Edwin's to accept.

## Delivery sequence
1. [[TASK-0776-An-ADR-Says-What-A-Framed-Widget-May-Send-To-The-Cockpit|TASK-0776]]: the ADR beside ADR-0042. Docs only; can be written now.
2. [[TASK-0777-A-Widget-Card-Frames-The-Agents-Page-In-The-Bar|TASK-0777]]: the widget card and its frame. Needs the ADR accepted, TASK-0761 and TASK-0763.
3. [[TASK-0778-A-Click-In-A-Widget-Only-Proposes-And-The-Cockpits-Send-Sends-It|TASK-0778]]: a click only proposes; the cockpit's Send sends.

## Dependencies
- **Hard:** FEAT-0170 (built), the ADR, FEAT-0172's TASK-0761, FEAT-0173's TASK-0763 (`--widget` extends `cockpit ask`).
