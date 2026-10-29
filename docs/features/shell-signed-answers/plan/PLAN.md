---
type: "[[plan]]"
title: "Delivery plan: a framed page cannot change a note, and the record says who answered"
status: draft
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]", "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: a framed page cannot change a note, and the record says who answered

Two tasks. The first closes the hole a framed page uses; the second makes the shell's secret the sign of Edwin's answers.

## Delivery sequence

1. [[TASK-0753-A-Framed-Page-Cannot-Make-A-Write|TASK-0753]]: every write route refuses a request from a framed page. Small and independent; it closes ISS-0301's open half for writes that need no secret.
2. [[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered|TASK-0754]]: the renderer's writes go through the shell's main process, which adds the secret; the sidecar records the actor from the secret. ~~It refuses Edwin-only transitions without it.~~ Dropped by Edwin on 2026-10-29: "Record who, refuse nothing."

## Dependencies

- **Hard:** TASK-0754 reuses FEAT-0159's secret ([[TASK-0664-The-Sidecar-Requires-The-Shells-Secret-To-Answer-A-Prompt-Or-Deliver-One|TASK-0664]], done).
- **Soft:** project-os-deck posts through one `post()` (`desktop/src/shared/write-client.ts`). Check it before an Edwin-only route starts refusing writes without the secret, so Deck is not broken silently.

## Open questions

- Which write routes are Edwin-only, which are agent-allowed, and which accept either? TASK-0754 starts by listing the 43 loopback-guarded routes with a proposed class for each. That table is shown to Edwin before any route starts refusing, because it decides what an agent may do.
