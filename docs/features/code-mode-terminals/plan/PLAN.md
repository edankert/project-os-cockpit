---
type: "[[plan]]"
title: "Delivery plan: Claude sessions in cockpit terminals start in Code Mode"
status: active
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
implements: ["[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"]
related: ["[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"]
---

<!-- Plans deliberately carry no `id:` / `aliases:`; see docs/__templates__/plan.md. -->
# Delivery plan: Claude sessions in cockpit terminals start in Code Mode

One task. [[TASK-0824-The-Terminal-Shell-Turns-On-Code-Mode-Unless-You-Turned-It-Off|TASK-0824]] adds one line to the generated `.zshrc`, inside the block that `COCKPIT_NO_INSTRUMENT` already switches off, and tests it in a real zsh the way the plugin folder is tested.

It takes effect in terminals the cockpit opens after the app is rebuilt and restarted. A shell already open in tmux keeps its environment, and a Claude session already running keeps its mode.
