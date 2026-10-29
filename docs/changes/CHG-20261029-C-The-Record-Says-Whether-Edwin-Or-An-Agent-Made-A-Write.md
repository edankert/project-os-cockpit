---
type: "[[change]]"
id: CHG-20261029-C-The-Record-Says-Whether-Edwin-Or-An-Agent-Made-A-Write
title: "A write from the cockpit window is recorded as Edwin's and any other write as an agent's, whatever name it claims"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0754-The-Record-Says-Whether-Edwin-Or-An-Agent-Answered]]"]
commit: "9e3af22"
pr: ""
impacts: ["src/project_os_cockpit/server.py", "desktop/src/ipc/sidecar-write.ts", "desktop/src/main.ts", "desktop/src/preload.ts", "desktop/src/renderer/renderer.ts", "tests/test_who_answered.py", "desktop/tests/sidecar-write.test.mjs"]
platforms: []
issues: []
features: ["[[FEAT-0170-A-Framed-Page-Cannot-Change-A-Note-And-The-Record-Says-Who-Answered]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[REQ-0028-Evidence-Names-Its-Witness]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]]"]
---

# The record says whether Edwin or an agent made a write

## Summary

A status change, verdict, tick, check mark or other write made from the cockpit window is now recorded under Edwin's name because it came from the window, not because the request says so. Any other write is recorded as an agent's. Nothing is refused.

## What changed

- **The window's writes carry the shell's secret.** The window hands each write to the app's main process, which adds the secret the shell made for that project's sidecar and sends it. The window never holds the secret, and a page in a frame cannot use the channel.
- **The sidecar names the writer from the secret.** With it, the write is Edwin's, under his OS username (`user:edwin`); a delegated principal holding the secret may still name itself. Without it, the write is an agent's: a request claiming `user:edwin` is recorded as `agent`, and an agent's own label such as `model:claude-opus-5` is kept.
- **The window sends no name.** The 14 places that wrote `user:edwin` into a request are gone.

## Why

Before this, any program on the Mac could send `"actor": "user:edwin"` and be recorded as Edwin. DES-0018's bar needs an answer that is provably his. Edwin chose, on 2026-10-29, to record who made each write and refuse nothing.

## Who notices

- **Deck.** Its verdicts carry the secret only when approving a permission prompt, so its other verdicts are now recorded as `agent`. Filed as project-os-deck ISS-0093.
- **Anyone posting to the sidecar with curl or a script** is recorded as `agent`, whatever name they send.

## Verification

`tests/test_who_answered.py` (6 tests) reads the name from a transition's Decision record line: signed, unsigned claiming Edwin, unsigned with no name, an agent's own label, a wrong secret, and a delegated principal. `desktop/tests/sidecar-write.test.mjs` (5 tests) runs the main-process channel against a real HTTP server and checks the built window and preload. Three mutations of the rule each fail a test.
