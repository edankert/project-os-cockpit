---
type: "[[task]]"
id: TASK-0832
aliases: ["TASK-0832"]
title: "The other fleet repositories receive the sub-agents, the hooks and the Fable pin"
status: doing
phase: "[[PHASE-046-A-Claude-Session-Talks-To-The-Cockpit-Through-A-Plugin]]"
owner: user:edwin
created: 2026-11-20
updated: 2026-11-20
source: ["[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"]
parent: "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
effort: ""
due: ""
depends: ["[[TASK-0828-Project-Os-Generates-The-Implementer-Closer-And-Scout-Sub-Agents]]", "[[TASK-0829-A-Long-Main-Session-Is-Reminded-To-Hand-Over-And-A-Pinned-Agent-Keeps-Its-Model]]"]
blocks: []
related: []
tests: []
---

# The other fleet repositories receive the sub-agents, the hooks and the Fable pin

## Definition of Done
- [ ] In each of the other repositories under `~/Dev/repos` that have a `SNAPSHOT.yaml`, `tools/scripts/sync-project-os.sh ../project-os` has run, followed by one local commit that names only the synced files. Nothing is pushed.
- [ ] `"model": "opus"` is `"fable"` in the three other repositories that pin a model: project-os, project-os-deck and project-os-bench. (Done in project-os and project-os-bench. project-os-deck still pins `opus`; see Outcome.)
- [x] A repository whose synced files were already dirty before the sync is skipped and listed with its dirty files. (None was; see Outcome for the seven skipped for other reasons.)
- [x] The report lists every repository with one of: committed (with the commit hash), skipped (with the reason).

## Steps
- [x] List the repositories again before starting; on 2026-11-20 there were 16 with a `SNAPSHOT.yaml`, this one included.
- [ ] For each: check the synced paths are clean, run the sync, commit with `close-out-commit.sh` naming the paths (never `git add -A`, never `--no-verify`).
- [ ] For the three pinned repositories, change the pin in the same commit.

## Outcome

State on 2026-11-20. There are fifteen other repositories with a `SNAPSHOT.yaml`. One is project-os, the source of the sync, which has the changes as its own commits. Seven have the sync, committed locally. Five refuse every commit for a reason of their own, and two are not in a state to take one. Nothing was pushed. This task stays open until the five can commit.

| Repository | Result |
|---|---|
| project-os | the source: `0c9f822` (the sub-agents and the hooks), `444acf0` (the pin is now `"model": "fable"`), `d815ee9` (the closer sentence), `8dc0bba` (the reminder counts a script once) |
| house | committed: `431606b` (template `444acf0`), `1edac5a` (template `d815ee9`), `ced1dd2` (template `8dc0bba`) |
| man-on-spacehopper | committed: `1811ffe`, `bde0587`, `ee51c68`. Its 32 uncommitted files were left alone |
| project-os-bench | committed: `588488c`, `8fe6cb4`, `fa5dd11`. The pin is now `"model": "fable"` |
| your-applications.com | committed: `b7ad99d`, `fe325ac`, `58fd284`, `8d37546`. Its uncommitted files were left alone |
| your-health | committed: `01d029d`, `fc01889`, `387160c`, `95270d2`. Its `.claude/settings.json` is gitignored, so the two hooks were registered in the local file with `generate-adapters.py --install-hooks` |
| your-trainer | committed: `84be5ea`, `668f1c2`, `0b95d42`, `0fb1004` |
| yourtrainer-mcp | committed: `a8b068b`, `0356ec4`, `10f68a6` |
| project-os-deck | skipped: its pre-commit hook refuses every commit. The validator reports 17 errors at its HEAD, among them `VERIFY-ACCEPTANCE` for tasks covered by TST-0109, TST-0110 and TST-0111 and `TEST-ENTRYPOINT` for TST-0093. **It still pins `"model": "opus"`** |
| project-os-dev | skipped, same cause: 5 errors, `VERIFY-ACCEPTANCE` for work covered by its TST-0021 and TST-0040. The template change is therefore not yet recorded there as a task |
| edankert.com | skipped, same cause: 7 errors, `VERIFY-ACCEPTANCE` for work covered by its TST-0001 |
| your-sudoku | skipped, same cause: 31 errors, mostly `VERIFY-ACCEPTANCE` |
| obsidian-supernote-sync | skipped, same cause: 1 error, `STATUS-TYPE`. Its `docs/PHASES.md` says `type: registry`; this repository's says `type: "[[reference]]"` |
| articles | skipped: checked out on the branch `internal-absorption-thesis`, not its default branch |
| ideas | skipped: the repository has no commit yet |

A `VERIFY-ACCEPTANCE` error means a task or issue is finished but the acceptance check that covers it has no mark yet. Those marks are Edwin's. Once a repository's `bash tools/scripts/validate-docs.sh` passes, the sync there is `bash tools/scripts/sync-project-os.sh ../project-os` and one commit of the files it changed; in project-os-deck also change the pin.

Each commit was made in a clean worktree of the repository and then fast-forwarded into the checkout, so no uncommitted file of anyone's was staged.

**A defect of this method, found and fixed the same day.** your-applications.com, your-health and your-trainer have `core.fileMode=false`, so git recorded the two new hook scripts without the executable bit, and the fast-forward wrote them that way. `.claude/settings.json` runs the hooks by path, so they could not start. The second commit in each of those three rows records the bit; `ls -l` shows it on disk; and the model-pin hook answered "deny" to a test call in each. The other four have `core.fileMode=true` and were right from the first commit.

The commit for template `d815ee9` in each row carries one sentence for the generated `closer`: it leaves a status alone when the verification gate would ask a person, because a sub-agent in the background cannot be answered. The last commit in each row is template `8dc0bba`: the reminder counts a Code Mode script as one call ([[TASK-0834-The-Hand-Over-Reminder-Counts-A-Script-As-One-Call|TASK-0834]]).

**More than one commit per repository.** The Definition of Done asks for one. Each repository got one commit per template change, because the template changed three times on the day, plus the commit that records the executable bit where it was lost. Each commit names only synced files.

## Notes
project-os is the source of the sync, so it has nothing to sync from; it only gets the pin change, which can go in the TASK-0828 or TASK-0829 commit there. The 12 repositories without a pin already run Fable through Edwin's own `~/.claude/settings.json` (`"model": "fable"`, read 2026-11-20), so they get no pin.

One fleet repository's only remote is a server path, and pushing it deploys a live website (CLAUDE.md, "Close-out commits its own work"). This task pushes nothing.
