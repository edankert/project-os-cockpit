---
type: "[[change]]"
id: CHG-20261030-The-Start-Up-Cleanup-Keeps-A-Sidecars-Fresh-Address-File
aliases: ["CHG-20261030-The-Start-Up-Cleanup-Keeps-A-Sidecars-Fresh-Address-File"]
title: "The start-up cleanup keeps a sidecar's fresh address file"
status: merged
owner: user:edwin
created: 2026-10-30
updated: 2026-10-30
source: ["[[TASK-0807-The-Start-Up-Cleanup-Keeps-A-Sidecars-Fresh-Address-File]]"]
commit: "5d8c4bd"
impacts: ["desktop/src/main.ts", "desktop/src/ipc/stale-url.ts"]
---

# The start-up cleanup keeps a sidecar's fresh address file

When the cockpit starts, it no longer deletes the `.cockpit/url` file that a repo's new sidecar has just written. Before, an agent in that repo could not reach the sidecar after a restart: `cockpit ask` found no address, so its card never reached the bar.

The restart on 2026-10-30 showed it. Three seconds after start-up, the cleanup checks each repo's address file, the one left by the last run. This repo's old file named port 8772, which your-trainer's new sidecar now held, so the check said "another repo" and the file was deleted. By then this repo's sidecar had already written its new address, 8767, into that file, and that is what went. your-health lost its file the same way. Both files were rewritten by hand after their sidecars answered with the right repo.

## What changed
- The cleanup reads the file again just before deleting it, and keeps it if the address changed during the check. The log then says "kept .cockpit/url for <repo>: a sidecar rewrote it during the check".
- The check for one file moved from `main.ts` into `desktop/src/ipc/stale-url.ts` (`janitorUrlFile`), which has no Electron import, so a Node test can drive it. What counts as stale did not change.

Reading again and deleting are still two steps, so a sidecar writing in the instant between them still loses its file. That window is one `unlink` call, where before it was a network check plus up to a second and a half of waiting.

## Verification
- `desktop/tests/stale-url.test.mjs` uses real HTTP servers. It covers six cases: a live address is kept; a dead one is deleted; one answering for another repo is deleted; a file rewritten while the old address is being asked survives; one rewritten during the retry wait survives; a missing file and a non-local address are left alone. With the re-read removed from the built module, the two rewrite cases fail.
- Desktop suite: 509 passed.
