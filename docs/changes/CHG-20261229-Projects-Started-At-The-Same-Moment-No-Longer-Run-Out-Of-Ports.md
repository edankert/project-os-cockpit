---
type: "[[change]]"
id: CHG-20261229-Projects-Started-At-The-Same-Moment-No-Longer-Run-Out-Of-Ports
title: "Projects started at the same moment no longer run out of ports"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0853]]", "[[TASK-0854]]"]
commit: ""
pr: ""
impacts: ["desktop/src/ipc/sidecar.ts", "tools/scripts/close-out-commit.sh"]
platforms: []
issues: []
features: ["[[FEAT-0171-A-Project-With-A-Live-Claude-Session-Has-A-Sidecar]]", "[[FEAT-0055-Git-Assist]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0853]]", "[[TASK-0854]]"]
---

# Projects started at the same moment no longer run out of ports

## Summary

When the cockpit starts many projects at once, a project could report that its server did not start. Servers that lost the same port all tried the same next one and lost it to each other again. A retry now starts looking from a random port.

## What changed

- **Ports (TASK-0853).** Only a retry changed; the first try still takes the lowest free port.
- **The close-out commit script (TASK-0854).** Inside a git worktree it now reports the snapshot entries it commits, and it refuses to commit during a merge or a rebase. Before, both checks looked in the wrong place there.

## Impact

Neither adds, changes or retires anything the capability register lists.
