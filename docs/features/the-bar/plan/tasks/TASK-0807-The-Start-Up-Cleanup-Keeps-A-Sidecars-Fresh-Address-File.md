---
type: "[[task]]"
id: TASK-0807
aliases: ["TASK-0807"]
title: "The start-up cleanup keeps a sidecar's fresh address file"
status: done
phase: "[[PHASE-047-Everything-That-Waits-On-You-Is-Answered-In-One-Bar]]"
owner: user:edwin
created: 2026-10-30
updated: 2026-10-30
source: ["Found restarting the cockpit for Edwin, 2026-10-30 (card 151ced95f608): the log said `[janitor] removed stale .cockpit/url` for four repos while their new sidecars were running"]
parent: "[[FEAT-0172-The-Bar-Above-The-Terminal-Is-Where-You-Answer]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0146-Sidecar-Identity-Guard]]", "[[ISS-0007]]"]
tests: []
---

# The start-up cleanup keeps a sidecar's fresh address file

After the cockpit restarted on 2026-10-30, two repos had no `.cockpit/url` file although their sidecars were running: this repo (port 8767) and your-health (port 8770). Without that file, `cockpit ask` cannot find the sidecar, so an agent in that repo cannot file a card in the bar. Edwin would see nothing waiting while an agent waited on him.

The cause is in `janitorStaleUrls` in `desktop/src/main.ts`, added by TASK-0146 for ISS-0007. Three seconds after start-up it reads each repo's address file and asks the address who it is. If the answer is the wrong repo, or nothing answers twice, it deletes the file. It deletes whatever file is there at that moment, not the one it checked. The old file named port 8772, which your-trainer's new sidecar now holds, so the check said "wrong repo". Meanwhile this repo's new sidecar had written its own address, 8767, into the same file, and the cleanup deleted that. The one-and-a-half-second retry for an address that does not answer makes the window wider.

The two missing address files were rewritten by hand the same day, each after its sidecar answered with the right repo. The log also named project-os-dev and your-trainer, but their files were back by the time anyone looked; their new sidecars had written them after the cleanup ran.

## Definition of Done
- [x] The cleanup deletes an address file only when it still holds the address it checked. A file a sidecar rewrote meanwhile is kept.
- [x] The per-file check moves out of `main.ts` into a module with no Electron import, so a Node test can drive it.
- [x] A test with real HTTP servers covers three cases: a dead address is deleted; an address answering for another repo is deleted; a file rewritten during the check survives.
- [x] Desktop suite passes: 509 of 509.

## Known limit

Reading the file again and deleting it are still two steps, so a sidecar that writes in the microseconds between them still loses its file. That window is now the length of one `unlink` call rather than the length of a network check.
