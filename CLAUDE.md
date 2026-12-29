# Project: project-os-cockpit

Read SNAPSHOT.yaml at session start to understand current project state and focus.
Read CONTEXT.md for the full project-os contract, edit policy, and invariants.

## What this repo is

`project-os-cockpit` is a small Python server that renders project-os Markdown notes as a three-pane cockpit UI — on the fly, no build step — plus an Electron shell (mode 3) that hosts one server per repo.

**Repos are consumed by discovery, not by a shim.** The shell finds every `SNAPSHOT.yaml`-bearing repo under `~/Dev/repos/` (12 at present) and spawns a sidecar per workspace; from a terminal, `python -m project_os_cockpit <repo>/docs` does the same for one repo. Nothing is installed into a downstream repo.

*(Corrected 2026-07-30, [[ISS-0078]]. This paragraph used to say the tool was consumed "via a thin shim under their own `tools/project-os-cockpit/`" and named `your-applications.com` as the pilot integration point. **That directory has never existed in any fleet repo.** The shim was [[PHASE-003]]'s plan, and workspace discovery ([[PHASE-005]]) replaced the need before it was built — so this file spent months pointing every session at something that was not there.)*

## project-os documentation system (core rules -- always active)

@tools/instructions/LIFECYCLE.md

## Reference instructions (read when relevant)

These files contain detailed rules. Read them when performing the related operation:
- Status values and transitions: tools/instructions/STATUSES.md
- Quality gates and close-out checks: tools/instructions/QUALITY.md
- Snapshot structure and update rules: tools/instructions/SNAPSHOT.md
- Allowed taxonomy values: tools/instructions/TAXONOMY.md
- Required link graphs: tools/instructions/TRACEABILITY.md
- ADR conventions: tools/instructions/DECISIONS.md
- Ownership rules: tools/instructions/OWNERSHIP.md
- Obsidian conventions: tools/instructions/OBSIDIAN.md
- Writing clearly (prose, commit messages, replies): tools/instructions/WRITING.md
- Handoff/recovery: tools/instructions/HANDOFF.md
- Importing from existing projects: tools/instructions/IMPORTING.md
- Syncing template updates: tools/instructions/SYNCING.md
- Hook contracts: tools/instructions/HOOKS.md
- Cockpit driving (LLM in any terminal): tools/instructions/COCKPIT.md
- Test runs and CI results you can watch: tools/instructions/TEST-RUNS.md
- When the person is needed again (estimates): tools/instructions/ESTIMATES.md

## Skill playbooks (read before performing these operations)

- Issue intake: tools/skills/issue-intake/SKILL.md
- Feature scaffold: tools/skills/feature-scaffold/SKILL.md
- Task breakdown: tools/skills/task-breakdown/SKILL.md
- Close-out: tools/skills/close-out/SKILL.md
- Change note: tools/skills/change-note/SKILL.md
- Status transition: tools/skills/status-transition/SKILL.md
- Snapshot sync: tools/skills/snapshot-sync/SKILL.md
- ADR authoring: tools/skills/adr-authoring/SKILL.md
- Risk scan: tools/skills/risk-scan/SKILL.md
- Independent review: tools/skills/independent-review/SKILL.md
- Docs audit: tools/skills/docs-audit/SKILL.md
- Ad-hoc intake: tools/skills/ad-hoc-intake/SKILL.md
- Backlog grooming: tools/skills/backlog-grooming/SKILL.md
- Risk mitigation: tools/skills/risk-mitigation-planning/SKILL.md
- Impact analysis: tools/skills/impact-analysis/SKILL.md
- Adapter sync: tools/skills/adapter-sync/SKILL.md
- Cockpit driving: tools/skills/cockpit-driving/SKILL.md

## Model routing (who does what)

The main session runs on Fable unless Edwin switches it to Opus. Fable is this repository's pin (`model` in `.claude/settings.json`). Edwin chose it on 2026-11-20 as the model he talks to in every cockpit terminal (FEAT-0186). Since 2026-11-21 one cockpit setting can start the Claude session of every cockpit terminal on Opus instead, and then no Fable is used at all (FEAT-0187). Whichever model it is, the main session talks to Edwin, scopes the work, writes or checks the note that describes it, and judges the result. **It does not carry out long runs itself.** A run you expect to take more than about ten tool calls goes to a sub-agent. The model a sub-agent runs on depends on the model of the main session:

| Work | Agent | Fable is the main session | Opus is the main session |
|---|---|---|---|
| Implementing a task that has a note: code, tests, the test run | `implementer` | Opus 5.5 | Sonnet 5.5 |
| Close-out: statuses, change note, register row, validator, commit | `closer` | Sonnet 5.5 | Sonnet 5.5 |
| Reading many notes or files to answer one question | `scout` | Sonnet 5.5 | Sonnet 5.5 |
| Preflight for a multi-item scaffold or an ambiguous ask | `planner` | Opus 5.5 | Opus 5.5 |
| Review of a feature reaching done | `independent-reviewer` | Opus 5.5 | Opus 5.5 |

**How to switch.** In the cockpit app, open the settings and set "Claude's model in cockpit terminals" to Fable, to Opus, or to "Each project's own setting". The last is the default and leaves this repository on its Fable pin. The next Claude session started in any cockpit terminal runs the chosen model, also in a terminal that was already open. A session that is running keeps its model, and so does a resumed one. The setting works by exporting `ANTHROPIC_MODEL` in the terminal's shell, which Claude Code ranks above a repository's pin. An `ANTHROPIC_MODEL` you set yourself is kept, and a terminal outside the cockpit is not affected.

**Nobody passes a model on a hand-over.** A hook reads which model the main session runs and gives each sub-agent the model in that column (the third bullet under "Three things hold the routing in place").

- **Hand the programming over, whichever model you are.** In the measurement of 2026-11-21, Opus as the main session handed the programming over by itself in one run of three, and wrote the fix itself in the other two. Told to hand it over, it did in all three.
- **Write the note first, then hand it over.** The brief is the note's path, one sentence on what the result enables, and what you have already ruled out.
- **Do it yourself when it is small.** A change of a few calls, a lookup whose target you know, or a step whose next move depends on what you just read stays in the main session. A hand-over costs a brief and a summary, so it only pays for a long run.
- **Split a bulk read.** When a question covers many items, give each `scout` a group of them and run the groups at the same time.
- **Check what comes back.** Before you tell Edwin it is done, read the diff and the test output yourself. A sub-agent's report is a claim. In the benchmark the main session had to correct the `closer`'s commit messages.
- **The `closer` follows this file too.** In this repository close-out includes the capability register row and `close-out-commit.sh` (both sections are below).

**Why.** The benchmark of 2026-11-20 ran four set-ups once each on two real tasks ([[REFERENCE-MODEL-ROUTING-BENCHMARK-20261120]]). All four produced correct work. Opus alone cost 1.00, Fable with these sub-agents 1.34, Opus with a Fable advisor 1.56, and Fable doing everything 2.19. In that run Fable handed over only the close-out and kept the programming, which is why the reminder below exists.

**Why the Opus column puts the implementer on Sonnet.** A second measurement on 2026-11-21 ran the larger task six times with Opus as the main session ([[REFERENCE-MODEL-ROUTING-OPUS-IN-FRONT-20261121]]). Told to hand the fix over, a run cost $2.49 with the implementer on Sonnet 5.5 and $2.93 with it on Opus 5.5, against $6.25 with Fable as the main session. The difference between the two implementers is smaller than the 31% margin of a single run. Three of the six Opus runs left one path unfixed, which none of the five earlier set-ups did. So with Opus as the main session, reading the diff that comes back matters more.

**Three things hold the routing in place.** Each is a template hook from project-os (`tools/instructions/HOOKS.md`):

- The per-prompt project-os line names the agents for a task in progress (`model-routing-hint.sh`, HC-008). Follow it unless the prompt clearly says otherwise.
- After 15 tool calls in one turn of the main session, a line is added to the context saying to hand the rest over, and again at 45 and 75 (`handover-reminder.sh`, HC-013). In Code Mode, which every cockpit terminal uses, a script counts as one call whatever it calls inside (TASK-0834). A sub-agent's own calls are not counted. `PROJECT_OS_HANDOVER_AFTER` in the settings `env` changes the number, and `0` switches it off. No hook can force a hand-over; this is a reminder.
- A hook gives each hand-over the model in the table above (`agent-model-pin.sh`, HC-014). It learns the main session's model from the end of the session's transcript, then from `ANTHROPIC_MODEL`, then from the `model` settings. When that model is Opus, it adds `model: sonnet` to a hand-over to the `implementer`. A hand-over that passes any other `model` for one of the five agents is refused, so leave `model` off the call. When the hook cannot tell which model the main session runs, each agent runs on the model its own file pins, which is the Fable column. An agent type with no file here, such as `general-purpose`, may still be given a model.

**Independence is clean context, not model family** ([[project-os-dev#ADR-0013]], QUALITY.md line 49). A session that starts from the notes and the diff alone — never the author's reasoning trace, never the session that authored the work — satisfies the review gate regardless of which model runs it. A human pass also satisfies it and remains the strongest option. There is **no cross-vendor requirement**; the rule that there was one was retired after an experiment refuted its premise.

Watch out on resume: a resumed session keeps the model its transcript was saved with, *regardless* of the `model` pin above. Resuming a session saved on Opus leaves you on Opus, and the project line then shows the wrong-model warning. That is a **routing** surprise, not a review problem. Check with `/model` after resuming, or start a fresh session to get the pinned default. The cockpit setting does not change a resumed session either. A session on the model the cockpit setting chose draws no wrong-model warning, in the project line or in the strip above the terminal. New agent files are also only seen by a session started after they were written.

Canonical ownership of these files is upstream in `~/Dev/repos/project-os/`: the hooks are hand-written adapter hooks under `tools/adapters/claude-code/hooks/`, and all five agent files are emitted by upstream's `tools/scripts/generate-adapters.py`, where the model constants live. The table of models per main session is `ROUTING` in the same script, which writes it to `.claude/project-os-routing.json` for the hook to read. Edit them upstream, not here. The copies here are regenerated, not copied by hand. After every template sync, `sync-project-os.sh` runs this repo's own copy of `tools/scripts/generate-adapters.py`, which rewrites `.claude/agents/` and `.claude/skills/` and adds any template hook that `.claude/settings.json` does not register yet. `python3 tools/scripts/generate-adapters.py --check` reports a generated file that has drifted.

## When to open a phase — and when not to (ISS-0077)

`LIFECYCLE.md` says when a phase note is **needed**. It never says when one is **too small**, and on 2026-07-30 that gap produced nine phases in a day against nine in the preceding twelve weeks, at a fifth of the size (median 4 items against 21).

The cause is structural, not careless: the document-first rule needs a focus item before code changes, and an open phase is the cheapest way to get one. So every new request minted a phase.

**Open a phase when both hold:**

1. You can state its goal **without listing its parts**. "Fleet surfaces — the cockpit reports on every repo it can see" passes. "Show the phase ID next to the title" does not; that is a sentence about one change.
2. Its exit criteria are something other than **"the tasks are done"**. A phase whose criteria restate its task list is a task list with a heading.

**Do not open one for** a single request, a single issue, or anything you will finish in the same session. Those get an `ISS-*` or a task inside a **standing phase** for the surface they touch.

**A standing phase is the mechanism that prevents this** — one *known* phase per durable surface (the overview, the fleet, the record itself) that small fixes join, so minting a phase is the exception rather than the only move.

**A standing phase is `done` when idle and reopened when work arrives.** It is *not* left permanently `active`. That was the first formulation, and it lasted about an hour: `PHASE-015` was converted to a standing phase, immediately rendered `unclosed: true` — every item resolved, phase not closed — and so displayed a permanent **"close out"** nag on the overview. A phase that never closes but whose work is finished will always look like a phase someone forgot.

Reopening is cheap and honest: set it back to `active`, add the issue, close it again. The status then means what it says at every moment, and the home is still known.

**A phase closing with ≤3 items is a signal**, not a small success: it should probably have joined something. Check before closing, not after.

### Merging, when it has already happened

Do not delete. `superseded` is a terminal phase status ([[ADR-0008]]) and expresses this exactly:

1. **Re-home the children first** — a superseded phase with unresolved children fires `PHASE-CHILDREN`.
2. Set the absorbed phases to `superseded` with `superseded_by:`, and keep their notes as the record of each leg.
3. Widen the surviving phase's goal, `features:`/`issues:`, and add `supersedes:`.
4. Update `docs/PHASES.md` and the `phase:` entries in `SNAPSHOT.yaml` — `sync-snapshot.py` propagates status but **not** `phase`.

Worked example: PHASE-016 absorbed PHASE-017/018/019 on 2026-07-30.

## Close-out commits its own work (FEAT-0055)

Git is not the user's job. After the validator is green, **commit**:

```
bash tools/scripts/close-out-commit.sh <paths…> [-m "extra context"]
```

- **Name the paths.** The script refuses with none, because that is `git add -A` wearing a different name. Measured 2026-07-30: `your-trainer` carried 44 uncommitted files and `your-health` 8, none of them the work in hand — automation that stages everything makes somebody else's afternoon part of your commit.
- **Dirty files outside those paths are reported and left alone**, and the commit still happens. They are usually legitimate parallel work, and a close-out that refuses to finish because an unrelated file is dirty is an automation people disable.
- The message is built from the project-os IDs among the staged notes.
- The pre-commit hook is the gate. **Never `--no-verify`.**

**It does not push, and nothing else does either.** A commit is local and reversible; a push is publishing, and once a forge has cached and indexed it, deleting does not unpublish. Pushing is a person clicking the action on the fleet roll-up, which refuses deploy remotes — one fleet repo's only remote is a server path, and pushing it deploys a live website.

## A verdict is answered, not flipped (ISS-0253)

`review_verdict` is **sticky and nothing refreshes it.** A reviewer writes `changes-requested`, the findings are acted on — often within the hour — the note reaches `done`/`merged`/`fixed`/`implemented`, and no mechanism writes a new verdict.

**The live count is the validator's, not a number written here.** `REVIEW-STALE` computes exactly this set on every run — a terminal note carrying an owed verdict with no `review_response:` — so `bash tools/scripts/validate-docs.sh 2>&1 | grep -c REVIEW-STALE` answers the question today and a figure in this file cannot. On **2026-09-20 it reported 61**, and the backlog goes back to 2026-08-02. For the wider set, including notes that have since answered:

```
python3 - <<'EOF'
import pathlib, re
TERM = {"done","fixed","merged","implemented","passing","released","closed"}
tot = term = 0
for f in pathlib.Path("docs").rglob("*.md"):
    t = f.read_text(errors="replace")
    if not t.startswith("---\n"): continue
    end = t.find("\n---", 3)
    if end == -1: continue
    fm = t[4:end]
    v = re.search(r"^review_verdict:\s*[\"']?([a-z-]+)", fm, re.M)
    if not v or v.group(1) != "changes-requested": continue
    tot += 1
    s = re.search(r"^status:\s*[\"']?([a-z-]+)", fm, re.M)
    if s and s.group(1) in TERM: term += 1
print(tot, term)
EOF
```

On 2026-09-20 that answered **78 notes carrying `changes-requested`, 71 of them at a terminal status** — against 49 and 43 when this paragraph was written on 2026-08-20 (ISS-0278, which is why the command is here and the number is dated).

**Count it in frontmatter, not with `grep -rl`.** A plain `grep -rl "review_verdict: changes-requested" docs` returned 81 on the same day, because it also matches notes that merely *discuss* the field — this section's own worked example is one of them. Three methods, three numbers, and only one of them answers the question asked.

**Do not flip somebody else's verdict.** That is what [[project-os-dev#ADR-0011]] exists to prevent: a verdict is the reviewer's, and self-clearing it turns an independent gate into a formality.

**Record what you did instead.** Two frontmatter fields, beside the verdict and never in place of it:

```yaml
reviewed_by: model:claude-opus-5
review_date: 2026-08-20
review_verdict: changes-requested
review_response: "All three findings applied: banners moved into each quarantined section's first line; the items column now shows 581 -> 584."
review_response_date: 2026-08-21
```

The validator reports a terminal note carrying an owed verdict with **no** `review_response:` (`REVIEW-STALE`, warning until 2026-11-18). It does **not** re-arm when the note is edited afterwards — `updated:` later than `review_date:` is the heuristic ISS-0007 removed, and stamping a verdict is itself an edit.

This lives here rather than in `tools/instructions/QUALITY.md` because that file is template-owned and a sync would report the edit as divergence. The field and the rule are proposed upstream; until then they are this project's.

## Close-out: fix what the validator reports, and file only what the filing bar admits (FEAT-0051, ADR-0047)

LIFECYCLE step 7 and the close-out skill both say to run `bash tools/scripts/validate-docs.sh` and **fix** what it reports. Neither says what to do when you cannot — and "cannot fix" is precisely the case that needs a human, so it is the one that must leave a record.

**At close-out, an error this work caused is fixed, never filed.** An error you cannot fix is filed only under the filing bar in `tools/instructions/QUALITY.md` ("The filing bar", ADR-0047). This section adds only how to file.

1. Run the validator. Fix what you can; most of what appears mid-session is your own half-finished work (`METRICS` is corrected automatically by `sync-snapshot.py` at pre-commit).
2. For an error the filing bar admits, **create an `ISS-*`** carrying the error's `[CODE]` and message verbatim, linking the note it names.
3. **Dedup on `(code, subject)`** — where subject is the error's note ID, or its repo-relative path, or the literal `SNAPSHOT.yaml` for snapshot-level errors. If an open issue already has that key, update it and note the recurrence; do not file a second.
4. Closing that issue is what fixing it looks like. There is no separate bookkeeping.

**Why this and not an automatic filer.** Issues appearing without anyone asking is a worse failure than one occasionally missed (Edwin, 2026-07-30), and close-out is where the check already runs. The dependency on the agent performing the step is the same one every other close-out obligation carries, with the same mitigation: the validator gates pre-commit and CI, so an unfixed error is loud whether or not anyone filed it. What filing adds is a place to record **why** it is still there.

This lives here rather than in `tools/instructions/LIFECYCLE.md` because that file is template-owned and a sync would report the edit as divergence. The rule is proposed upstream so every repo can carry it; until then it is this project's.

## Project-specific notes

Stack: Python 3.11+. Dependencies live in `pyproject.toml`. Source under `src/project_os_cockpit/`. Run with `python -m project_os_cockpit <path-to-docs-dir>` or the installed console script `project-os-cockpit <path-to-docs-dir>`. The render server binds to `0.0.0.0` (so a tablet on the same Wi-Fi can read), the optional terminal endpoint binds to `127.0.0.1` only (Mac-local).

Upstream relationship: this repo is downstream of `~/Dev/repos/project-os/` (the canonical project-os template). Run `tools/scripts/sync-project-os.sh ../project-os` to pull template-owned files (`tools/instructions/`, `tools/skills/`, `docs/__templates__/`, `docs/__bases__/`) when the upstream changes.

## A sibling application tracks this cockpit's capability (2026-09-06)

A second application, **Deck**, is being built in `~/Dev/repos/project-os-deck` beside this one. It shares this repository's sidecar. Its design collateral moved there on 2026-09-06 (DES-0013 and DES-0014 became `project-os-deck#DES-0001` and `#DES-0002`, FEAT-0144 became `#FEAT-0001` with TASK-0001 to 0005; the counters here were not reused). The options that led to it are `project-os-deck: docs/reference/cockpit-surface-architecture-options-2026-09-06.md`, and Deck's adoption table against the register below is `project-os-deck: docs/reference/cockpit-adoption.md`.

**Every change note that adds, changes or retires capability updates `docs/reference/cockpit-capability-register.md` in the same commit.** Capability means anything a person or an agent can do or see through the shell, the sidecar's own HTML, the sidecar API or the `cockpit` CLI. A fix that changes no behaviour does not touch the register. The register carries the detection command; a commit it lists without a row is drift.

**This cockpit stays the primary place for new functionality.** Edwin, 2026-09-06: it is too early to say that new cockpit functionality should land in Deck instead. The functionality the projects need is built here; Deck keeps an eye on it through the register and must be able to support it going forward. An earlier wording the same day said this cockpit was frozen except for fixes; that was reversed within the hour and is not the rule.
