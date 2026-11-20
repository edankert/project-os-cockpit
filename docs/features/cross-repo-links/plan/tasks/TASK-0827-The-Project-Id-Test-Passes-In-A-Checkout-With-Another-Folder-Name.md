---
type: "[[task]]"
id: TASK-0827
aliases: ["TASK-0827"]
title: "The test that the project id defaults to the folder name passes in a checkout whose folder is not named project-os-cockpit"
status: done
phase: "[[PHASE-030]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["Full Python run for TASK-0825, 2026-11-20, in a worktree named wt-D-t1"]
parent: "[[FEAT-0093-A-Note-In-Another-Project-Is-One-Click-Away]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0825-Decide-And-Mark-Check-Refuse-An-Agent-That-Names-No-Charter]]", "[[TASK-0390]]"]
tests: []
---

# The project id test passes in a checkout with another folder name

**`test_the_project_id_is_the_directory_name_by_default` in `tests/test_cross_repo_links.py` failed in any checkout whose folder is not named `project-os-cockpit`**, such as a git worktree. Found in the full run for TASK-0825, in a worktree named `wt-D-t1`.

## The cause

The test asserted `project_id(REPO_DOCS) == "project-os-cockpit"`: it read this checkout's own folder name. `project_id` was right to answer `wt-D-t1` there, because the default is the folder name and this repo's `SNAPSHOT.yaml` sets no `project.id`. The test checked where it was run, not the rule.

## The change

The first assertion now builds a repo in a temporary folder named `project-os-cockpit`, with a `SNAPSHOT.yaml` whose `project:` block has a `name` and no `id`, and checks that the id is the folder name, not the display name. The check over the fleet's real repos is kept. No product code changes.

## Definition of Done

- [x] The test passes in this worktree and still checks that the default is the folder name. *Evidence:* it failed in this worktree before the change and passes after; with `project_id` changed to return the display name, it fails.
