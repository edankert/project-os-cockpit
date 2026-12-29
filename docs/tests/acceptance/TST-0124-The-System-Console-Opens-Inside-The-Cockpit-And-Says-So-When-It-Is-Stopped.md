---
type: "[[test]]"
id: TST-0124
aliases: ["TST-0124"]
title: "The system console opens inside the cockpit's centre pane, works there, and the cockpit says so when the console is stopped"
status: active
owner: user:edwin
created: 2026-12-08
updated: 2026-12-08
source: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
phase: "[[PHASE-005-Desktop-Shell]]"
scope: feature
level: acceptance
entrypoint: ""
command: ""
last_verified: ""
covers: ["[[FEAT-0188-The-Cockpit-Shows-A-Projects-Own-Local-Tool-Page-In-Its-Centre-Pane]]"]
issues: []
tasks: ["[[TASK-0840-A-Project-Declares-Its-Local-Tool-Page-And-The-Sidecar-Reads-It]]", "[[TASK-0841-The-Centre-Pane-Frames-A-Declared-Local-Tool-Page-And-Nothing-Else]]", "[[TASK-0842-The-Centre-Pane-Says-So-When-A-Local-Tool-Page-Does-Not-Answer]]", "[[TASK-0843-A-Link-Or-A-Navigator-Entry-Opens-The-Local-Tool-Page-In-The-Centre-Pane]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[ADR-0047-How-The-Cockpit-Frames-A-Projects-Own-Local-Tool-Page]]", "[[system-console#FEAT-0003-A-Console-Shows-The-State-And-Starts-Jobs]]"]
area: ""
after: []
---

# The system console opens inside the cockpit and says so when it is stopped

## Purpose

This check proves the feature as Edwin uses it: the system console shows in the cockpit's centre pane instead of the browser, works there, and the cockpit says plainly when the console is not running.

## Setup

- The cockpit app runs a build that includes TASK-0840 to TASK-0843. Rebuild it and restart it once, because the built files change while it runs. The restart is Edwin's.
- system-console's `SNAPSHOT.yaml` declares the console under `project.local_pages` with the URL `http://127.0.0.1:8790/`.
- The console runs: macOS starts it at login (LaunchAgent `local.system-console`), or `bin/system console` in the system-console repository.
- A note in system-console holds a link to `http://127.0.0.1:8790/`, for example FEAT-0003.

## Steps

1. Open the system-console workspace in the cockpit.
2. In the navigator, choose **System console**.
3. Wait for the page's state to load. Start a job that asks for confirmation before a real install, and press Cancel in the dialog.
4. Change a choice the console saves, close the view, and open it again from the navigator.
5. Open the note with the link to `http://127.0.0.1:8790/` and click the link.
6. Click a link in any note to a local address no project declares, for example `http://127.0.0.1:9999/`.
7. Stop the console: `launchctl bootout gui/$(id -u)/local.system-console`, or stop the `bin/system console` you started.
8. Open **System console** from the navigator again.
9. Start the console again (`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.system-console.plist`, or `bin/system console`) and press **Retry**.

## Expect

- After step 2, the console shows in the centre pane and no browser window opens.
- After step 3, the console shows its state, and the confirmation appears as a dialog. Cancel starts nothing.
- After step 4, the changed choice is still set.
- After step 5, the console opens in the centre pane, not the browser.
- After step 6, the browser opens; the cockpit does not frame that address.
- After step 8, the centre pane says "System console does not answer at http://127.0.0.1:8790/", shows how the project starts it, and offers Retry and Open in browser.
- After step 9, the console shows in the centre pane.

## Not this check

- The frame's exact sandbox flags, the origin lock and the absent preload are automated tests in TASK-0841; this walk does not try to break out of the frame.
- Checking a bad declaration is an automated test in TASK-0840.
- Whether the console's own jobs do the right thing is system-console's own checks.
