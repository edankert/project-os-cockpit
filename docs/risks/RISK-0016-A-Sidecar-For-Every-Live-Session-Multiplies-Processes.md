---
type: "[[risk]]"
id: RISK-0016
aliases: ["RISK-0016"]
title: "A sidecar for every project with a live Claude session starts up to a dozen Python processes at start-up, each with its own port, watcher and memory"
status: open
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[DES-0018-One-Way-To-Answer-What-Waits-On-You]], D9"]
likelihood: medium
impact: low
mitigation: ["[[TASK-0755-The-Shell-Starts-A-Sidecar-For-Every-Live-Claude-Session]]"]
related: ["[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"]
---

# A sidecar for every live session multiplies processes at start-up

## Description

FEAT-0171 starts a sidecar for every project with a live Claude session, not only for the project Edwin opens. The cockpit sees 12 repositories under `~/Dev/repos/`. On a busy day most have a session, so start-up can launch a dozen Python processes at once. Each one watches its `docs/` folder, holds its notes in memory and takes a port.

What a person would notice: the first page takes longer to appear after a restart, the fan comes on, or a sidecar fails to start for want of a port.

## Mitigation

- Start the extra sidecars after the open project's own sidecar is ready, so the first page is not slowed (TASK-0755).
- Measure start-up time and memory with and without, three runs each, and record the numbers here.
- Sidecars already persist per workspace and are reused on open, so no project ever has two.

## Triggers

- The open project's page takes visibly longer to be ready after a restart than before TASK-0755.
- A sidecar fails to start with a port or file-watcher error.
