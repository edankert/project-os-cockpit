---
type: "[[plan]]"
title: "Delivery plan: a project with a live Claude session has a sidecar"
status: active
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
implements: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: a project with a live Claude session has a sidecar

One task. The shell already knows how to start a sidecar and how to find a project's tmux session; this joins the two.

## Delivery sequence

1. [[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session|TASK-0755]]: at start-up and when a Claude session starts, the shell starts that project's sidecar without opening it. Then TST-0107 is activated.

## Dependencies

- **Hard:** none. FEAT-0159's approval route is built.
- **Soft:** FEAT-0170 changes how writes are signed. The two do not touch the same code.

## Open questions

None.
