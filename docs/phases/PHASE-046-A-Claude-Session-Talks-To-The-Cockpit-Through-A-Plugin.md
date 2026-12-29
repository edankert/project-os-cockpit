---
type: "[[phase]]"
id: PHASE-046
aliases: ["PHASE-046"]
title: "A Claude session talks to the cockpit through a plugin — no generated shell files, no hijacked status line, no typed keystrokes"
status: active
order: 46
owner: user:edwin
created: 2026-10-08
updated: 2026-10-25
goal: "A Claude Code session started from the cockpit is connected to it through Claude Code's mod interface, so everything the cockpit learns from the session, shows in it or sends to it travels over a supported channel, while Codex sessions keep working exactly as they do today."
features:
  - "[[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]"
  - "[[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]"
  - "[[FEAT-0158-A-Dispatched-Prompt-Is-Submitted-Not-Typed]]"
  - "[[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]"
  - "[[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]"
  - "[[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On]]"
  - "[[FEAT-0185-Claude-Sessions-In-Cockpit-Terminals-Start-In-Code-Mode]]"
  - "[[FEAT-0186-Edwin-Talks-To-Fable-And-Sub-Agents-Do-The-Long-Runs]]"
  - "[[FEAT-0187-One-Cockpit-Setting-Chooses-Whether-Fable-Or-Opus-Is-The-Model-Edwin-Talks-To]]"
requirements: []
tasks: ["[[TASK-0649]]", "[[TASK-0650]]", "[[TASK-0651]]", "[[TASK-0652]]", "[[TASK-0653]]", "[[TASK-0654]]", "[[TASK-0655]]", "[[TASK-0656]]", "[[TASK-0657]]", "[[TASK-0658]]", "[[TASK-0659]]", "[[TASK-0660]]", "[[TASK-0661]]", "[[TASK-0662]]", "[[TASK-0664]]", "[[TASK-0665]]", "[[TASK-0666]]", "[[TASK-0667]]", "[[TASK-0670]]", "[[TASK-0671]]", "[[TASK-0672]]", "[[TASK-0673]]", "[[TASK-0674]]", "[[TASK-0675]]", "[[TASK-0676]]", "[[TASK-0677]]", "[[TASK-0679]]", "[[TASK-0680]]", "[[TASK-0682]]", "[[TASK-0683]]", "[[TASK-0684]]", "[[TASK-0685]]", "[[TASK-0686]]", "[[TASK-0687]]", "[[TASK-0688]]", "[[TASK-0689]]", "[[TASK-0690]]", "[[TASK-0691]]", "[[TASK-0692]]", "[[TASK-0693]]", "[[TASK-0700]]", "[[TASK-0701]]", "[[TASK-0752]]", "[[TASK-0824]]", "[[TASK-0828]]", "[[TASK-0829]]", "[[TASK-0830]]", "[[TASK-0831]]", "[[TASK-0832]]", "[[TASK-0833]]", "[[TASK-0834]]", "[[TASK-0835]]", "[[TASK-0836]]", "[[TASK-0837]]", "[[TASK-0838]]", "[[TASK-0839]]", "[[TASK-0863]]"]
issues: ["[[ISS-0319]]"]
related:
  - "[[REFERENCE-FUNCTION-HOOKS-REVIEW]]"
  - "[[PHASE-007-Agent-Instrumentation]]"
  - "[[PHASE-040-The-Agent-Session-Is-Not-A-Terminal]]"
  - "[[PHASE-031-The-Supervised-Week]]"
  - "[[PHASE-033-The-Workspace-Is-Not-Always-Local]]"
  - "[[PHASE-045-The-Cockpit-In-Layers]]"
  - "[[FEAT-0019-Agent-Hook-Ingestion]]"
  - "[[FEAT-0027]]"
  - "[[FEAT-0029-Cockpit-MCP-Server]]"
  - "[[FEAT-0079-Supervision-From-A-Phone]]"
  - "[[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]"
  - "[[ISS-0277-Nothing-Detects-A-Stale-Or-Broken-Vendored-Cockpit]]"
  - "[[RISK-0004-Hook-Injection-Surface]]"
  - "[[RISK-0006-The-Unattended-Worker]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
  - "[[REQ-0027-Every-Write-Guarded]]"
  - "[[ADR-0009-The-Principal-Is-A-Role]]"
  - "[[RISK-0012-A-Local-Request-Can-Put-A-Prompt-Into-A-Claude-Session]]"
  - "[[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]"
  - "[[project-os-dev#FEAT-0041-Project-Os-Mod]]"
  - "[[project-os-dev#REFERENCE-PROJECT-LINE-CONTRACT]]"
tags: [phase, agents, claude-code, plugin, instrumentation]
---

# A Claude session talks to the cockpit through a plugin

## Goal

When this phase is done, a Claude Code session started in a cockpit terminal is connected to the cockpit by a plugin that Claude Code itself loads. Today the connection is three improvised channels: shell files the shell generates for every workspace, a status-line script used to smuggle cost and context out, and a robot that types prompts into the terminal. Every piece of information that crosses between the two moves to Claude Code's supported plugin interface instead. Codex sessions keep the current mechanism and must not notice the change.

The interface is Claude Code **mods**, which shipped in v2.1.287; the installed version on 2026-10-08 is 2.1.292. A mod is a plugin whose `hooks/hooks.json` names a TypeScript module. That module runs inside Claude Code's own process with the user's permissions, sees session events, can draw above the prompt, and can submit a prompt or answer a permission check. The documentation is at https://code.claude.com/docs/en/plugins/mods/overview.

**Why this is a phase and not an issue.** The goal is one sentence that does not list its parts: the session reaches the cockpit over a supported channel. The exit criteria below are about what the person sees and what the machine refuses, not about tasks being done (CLAUDE.md, "When to open a phase"). It holds four features, and it can close on a refusal: if the mods interface proves too unstable to pin, the phase closes `deferred` and the shell-script path stays.

**Why now.** [[REFERENCE-FUNCTION-HOOKS-REVIEW]], written on 2026-09-04 against the pre-release proposal, said to revisit when it shipped and to turn its follow-ups into issues or a feature at that point. It has shipped, and both things that note asked Anthropic for now exist: a permission event a hook can resolve (`tool.check`), and cost and context as events (`session.measure` and `$.session.usage`).

## Scope

Four features, in delivery order. Each is filed at `backlog` with its feature note only, because this phase is `planned` (feature-scaffold, "A feature filed for later"). Each note's Findings section carries the candidate task list; tasks, requirements, a plan and the acceptance check are written when that feature starts.

1. [[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]. **First, and everything else depends on it.** The shell puts a plugin shipped with the cockpit on `CLAUDE_CODE_PLUGIN_DIRS`. The plugin posts the same payloads the shell scripts post today to `/api/agent-hook`, and reads cost, context and rate limits from Claude Code directly instead of through `statusline.sh`. The Claude half of the generated instrument directory is retired.
2. [[FEAT-0157-The-Project-State-Sits-Above-The-Claude-Prompt]]. The cockpit's facts join the project line above the Claude Code prompt: what needs the person here and in the other projects, with an "Open in cockpit" button. A few prefixed commands answer from the sidecar in a pane without starting a turn. Since 2026-10-14 the line itself, its project facts and the wrong-model warning belong to project-os ([[project-os-dev#FEAT-0041-Project-Os-Mod]]), because they can be read from the repo and should appear outside cockpit terminals too. **Started 2026-10-14**, after Edwin chose to build FEAT-0041 upstream first; the cockpit adds its segment to project-os's line through Claude Code's drawing chain ([[project-os-dev#REFERENCE-PROJECT-LINE-CONTRACT]]).
3. [[FEAT-0158-A-Dispatched-Prompt-Is-Submitted-Not-Typed]]. A prompt dispatched from the cockpit reaches a Claude session through `$.prompt.submit` and is confirmed when its turn starts. Codex keeps the keystroke path.
4. [[FEAT-0159-A-Permission-Prompt-Is-Answered-From-The-Cockpit]]. **Last.** It was blocked on [[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]'s secret until 2026-10-14, when it started and took on building that secret for two routes. The cockpit's approve and deny buttons become the actual answer to a Claude permission prompt, within a bounded wait, after which the terminal prompt appears as it does today.

5. [[FEAT-0162-The-Strip-Above-The-Terminal-Says-Where-The-Project-Stands]]. **Added 2026-10-24.** Edwin does not want the project's facts on the line above the Claude prompt; he wants them in the agent strip above the cockpit's terminal, and decided to "hide the whole line in cockpit terminals". This feature narrows feature 2: the cockpit's segment and button leave the line, project-os's line is turned off in cockpit terminals by a switch project-os adds upstream, and the strip grows a project row with the focus item, needs-you counts, a test run as it runs and CI. It joins this phase rather than opening one because it rewrites this phase's own exit criterion about the line.

Features 2 and 3 can be built in either order once feature 1 is done.

**Feature 2 needs work in project-os-dev, by Edwin's decision of 2026-10-14.** [[project-os-dev#FEAT-0041-Project-Os-Mod]] draws the line, and this phase cannot finish until it exists. See "What changed on 2026-10-14" under Out of Scope.

## Out of Scope

- **Porting the project-os gates to a mod (the suggested leg 5).** A mod would let the close-out hook see files edited through Bash by running `git status --porcelain` at `turn.complete`, hold HC-006's session marker in memory, and count HC-010's review budget from `agent.spawn` and `tool.call`. All of these hooks are owned upstream in `~/Dev/repos/project-os` (`tools/adapters/claude-code/hooks/`, HOOKS.md, CLAUDE.md "Model routing"), and they run in every session in all twelve fleet repos, not only in cockpit terminals. Building them here would fork a template-owned file. **Filed in project-os-dev on 2026-10-14 as [[project-os-dev#FEAT-0041-Project-Os-Mod]]**, together with leg 6, because leg 6 is how such a mod would reach the fleet. HC-001 and HC-003 should stay shell scripts in any case: they work today and they keep Codex parity. The session-marker and review-budget ports stay out of this phase and in FEAT-0041's "Later".
- **project-os as a plugin marketplace (the suggested leg 6).** It would ship this mod, the skill wrappers and the agent files together, and give them a version. It also renames every skill to `plugin:skill`. The reason first given, that `sync-project-os.sh` never refreshes `.claude/`, was stale: the template sync has regenerated `.claude/agents/` and `.claude/skills/` since 2026-07-18. This is project-os's decision, not this repository's. **Filed in project-os-dev on 2026-10-14 as [[project-os-dev#ISS-0106-Project-Os-As-A-Plugin]].** This phase ships the cockpit's plugin inside the cockpit app and loads it by environment variable, which needs no marketplace. FEAT-0041 settles the project-os side with option (a): the template sync places and registers project-os's plugin in each repo.
- **What changed on 2026-10-14.** Until then, all of project-os's mod was outside this phase, and FEAT-0157 waited at `backlog` for it. On 2026-10-14 Edwin asked to finish the phase's features before testing ("Can we first implement the rest of the features in this phase and then test!") and, offered three ways to do it, chose "Build FEAT-0041 too": build project-os's mod and its line upstream first, then FEAT-0157, then test. He rejected building only the cockpit's parts now, and the cockpit drawing a temporary line of its own. So FEAT-0041's first version (the line, the shell-edit check, the wrong-model warning, and loading in every repo) is now a **dependency of this phase**, built and tracked in project-os-dev, with its code in the template. It is not absorbed: its notes, tasks and acceptance check ([[project-os-dev#TST-0047-A-Claude-Session-Shows-The-Project-Line-And-Names-A-Wrong-Model-And-A-Shell-Edit]]) stay there.
- **The cockpit MCP server, [[FEAT-0029-Cockpit-MCP-Server]].** It stays an MCP server so Codex and other MCP hosts can use it. A mod's `$.mcp.connect` could consume it later; nothing here absorbs it.
- **Codex, Cursor and generic adapters.** Codex keeps `-c hooks.*`, `codex-external-hooks.ts`, the zdotdir wrapper and the keystroke dispatch, unchanged.
- **Sessions outside a cockpit terminal.** The cockpit's plugin loads only where the shell sets the environment variable. A Claude session in another terminal keeps [[FEAT-0027]]'s opt-in user hook and gets no cockpit facts. Since 2026-10-14 it does get project-os's line, from FEAT-0041.
- **Remote workspaces, [[PHASE-033-The-Workspace-Is-Not-Always-Local]].** This phase does not help them: the mod runs on whichever machine runs `claude`, and the loopback sidecar is on this Mac.

## Exit Criteria

- [ ] A Claude session started in a cockpit terminal lights the same rail dots, agent rows, cost, context and rate-limit figures as before, with no `claude-settings.json`, Claude `hook-forward.sh` or `statusline.sh` generated, and the user's own status line drawn unchanged.
- [ ] `~/.claude` is byte-identical before and after a spawn, a session and a teardown in a cockpit terminal ([[RISK-0004-Hook-Injection-Surface]]'s test, run against the plugin path).
- [ ] With `COCKPIT_NO_INSTRUMENT=1`, a Claude session in a cockpit terminal loads no cockpit plugin and posts nothing.
- [ ] Every Codex row of the TST-0011 live walk passes unchanged.
- [ ] No code path writes a prompt or an answer into a Claude session's terminal. A prompt dispatched to a Claude session is recorded as delivered only after its turn started.
- [ ] A permission prompt answered in the cockpit is answered in the session; a request without the shell's secret is refused, and a test shows that a `deny` from the user's own PreToolUse hook survives every cockpit answer.
- [ ] In a cockpit terminal, `/cockpit-needs` and `/cockpit-release` answer in a pane without a Claude turn, and neither exists outside one ([[TST-0097-The-Cockpits-Counts-And-Open-Button-Sit-On-The-Project-Line]]). **Rewritten 2026-10-24 by FEAT-0162:** this criterion used to promise the cockpit's counts and an Open in cockpit button at the end of the project line; those moved to the strip (the criterion below) and the button went.
- [ ] In a cockpit terminal there is no project line above the Claude prompt. Above the terminal, the Now band's line 1 shows the trail of the item the session works on, a test run as it runs and CI while it runs or after it fails, each left out rather than shown as 0 when it cannot be read; below it, the main session and each running agent get a row naming the tickets it reads, writes and creates. Outside the cockpit, project-os's line is unchanged ([[TST-0098-The-Strip-Above-The-Terminal-Shows-The-Project-A-Test-Run-And-CI|TST-0098]], [[TST-0099-The-Strip-Shows-The-Now-Trail-And-What-Each-Worker-Touches|TST-0099]]). Added 2026-10-24. **Rewritten 2026-10-25 by [[FEAT-0163-The-Strip-Shows-What-The-Session-And-Each-Agent-Is-Working-On|FEAT-0163]]** (Edwin): it used to promise the focus item and the needs-you counts in the strip.
- [ ] `claude plugin validate` and `claude plugin test` run in CI and fail the build, against a pinned Claude Code version that the plugin declares.
- [ ] Each change note that adds or changes capability updates `docs/reference/cockpit-capability-register.md` in the same commit (CLAUDE.md, "A sibling application tracks this cockpit's capability"). This applies when the work lands, not now.
- [ ] Or, if the mods interface changes faster than it can be pinned: the phase closes `deferred`, the shell-script path is still the one that runs, and the reason is written here.

## Risks found by the scan

The risk scan (LIFECYCLE, "Risk scan triggers") applies on four counts. Per feature-scaffold's short path, the `RISK-*` notes are written when the first feature starts, not now. Each is listed here so it is not lost.

1. **A new external dependency with a version constraint.** The mods interface is weeks old and may change between Claude Code releases. A change can silently stop events arriving, which shows the person a green dot that is wrong. Mitigation: the plugin declares the version it was tested on, CI runs `claude plugin test`, and the sidecar flags a session that started but never reported. This extends [[RISK-0004-Hook-Injection-Surface]]'s schema-drift mitigation, so it may be a section there rather than a new note.
2. **Unsandboxed code running with the user's permissions.** A mod runs inside Claude Code's process with no sandbox. A defect in it runs in every cockpit Claude session, and a mod can approve calls that the user's own PreToolUse hooks would block. Mitigation: the plugin never turns a `deny` into an `allow`, its code is small enough to review whole, and it holds no secret it does not need.
3. **Approving through the cockpit becomes a way to run commands.** Today the answer route trusts any request from this machine and a self-declared `actor` field (`approvals.py` `answer`, `server.py:2404`). Once an answer actually approves a Bash call, any loopback POST that claims to be a person is a command-execution hole: a framed page ([[ISS-0301-A-Framed-Page-Can-Post-To-The-Loopback-Write-Endpoints]]), or the agent itself through any tool it is already allowed that can reach localhost. Mitigation: a secret the shell holds and the agent cannot read, required on the answer route. **Filed on 2026-10-14 as [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]**, a new note rather than a section of RISK-0012: RISK-0012 is about putting words into a session, this one about removing the permission prompt. They share the mitigation, and RISK-0012 points to it.
4. **A Claude-only adapter widens the gap to Codex, Cursor and generic.** After this phase the Claude path can draw, submit and answer, and the others cannot. Mitigation: the sidecar contract stays agent-neutral (the same `/api/agent-hook` payloads, the same approvals store), so a later Codex mechanism plugs into the same endpoints.

## Impact analysis

Run on 2026-10-08 against the features, requirements and ADRs that share these areas. No requirement is contradicted. Four constraints and one tension carry into the features:

- [[REQ-0019-Agent-Fleet-Visibility]] (cost, context and rate limits on one screen) is a constraint on [[FEAT-0156-Claude-Sessions-Report-Through-The-Cockpit-Plugin]]: the new source must fill every field the statusline filled.
- [[REQ-0027-Every-Write-Guarded]] (writes are loopback-only and guarded) holds. The approval answer is runtime state under `.cockpit/`, not a note write, and the secret in FEAT-0159 is added on top of the loopback check, not in place of it.
- [[REQ-0026-Only-Human-Owned-Transitions]] and [[ADR-0009-The-Principal-Is-A-Role]] constrain FEAT-0159. `approvals.py` already refuses an `agent:` actor other than `agent:principal`. **Tension:** ADR-0009 lets a delegation policy hand the principal role to an agent, and `agent:principal` may answer today. Whether a delegated principal may approve a command that a cockpit answer will actually run was a decision for Edwin. **Resolved 2026-10-14:** it may, and `approvals.answer` keeps accepting `agent:principal`. The answer route also requires the shell's secret, which only the shell's main process holds and which always answers as the person, so a delegated principal can answer only through a path that holds the secret, and FEAT-0159 builds none (FEAT-0159, Decisions).
- [[FEAT-0025]]'s dispatch ledger and [[FEAT-0027]]'s external hook are changed by FEAT-0158 and FEAT-0156; both open questions are in those notes.
- **Phase relationships.** [[PHASE-040-The-Agent-Session-Is-Not-A-Terminal]] (deferred) would hand session ownership to T3 Code. It is not blocked: a mod runs inside `claude` whoever owns the process. Its structured session stream is now partly available from `session.append`, which could feed that phase if it is reopened. [[PHASE-031-The-Supervised-Week]] and [[RISK-0006-The-Unattended-Worker]] gain from FEAT-0159: a permission wait becomes a queue entry the stall alarm can see. [[FEAT-0079-Supervision-From-A-Phone]] would inherit the answer route and its secret.

## Notes

- **FEAT-0157 built on 2026-10-14**, after project-os-dev FEAT-0041 (Edwin: "Can we first implement the rest of the features in this phase and then test!"). All six tasks are done ([[CHG-20261014-The-Cockpits-Facts-Join-The-Project-Line]]). Every feature in the phase is now built. What is left is testing, in this order: TST-0096 step 9, project-os-dev TST-0047, then [[TST-0097-The-Cockpits-Counts-And-Open-Button-Sit-On-The-Project-Line]]; then the independent reviews of FEAT-0159, FEAT-0157 and project-os-dev FEAT-0041. The app needs a rebuild and a restart before the walks.
- **FEAT-0157 started on 2026-10-14**, late (Edwin: "Can we first implement the rest of the features in this phase and then test!"; earlier, "Build FEAT-0041 too"). Its plan and six tasks are written: [[TASK-0671]] (the shell's `needs-elsewhere.json` in each instrument folder), [[TASK-0672]] (`GET /api/cockpit/line`), [[TASK-0673]] (the cockpit's segment at the end of project-os's line), [[TASK-0674]] (Open in cockpit through `cockpit://`), [[TASK-0675]] (`/cockpit-needs` and `/cockpit-release` in a pane), [[TASK-0676]] (guarantees, register, change note). Acceptance [[TST-0097-The-Cockpits-Counts-And-Open-Button-Sit-On-The-Project-Line]]. Its three open questions are settled: the commands live in the cockpit's plugin; the button uses a `cockpit://` link; the other projects' count shows only when above zero (Edwin). Build order across both repositories: project-os-dev TASK-0198 (a live check of how two plugins share the band) first; TASK-0671, TASK-0672 and TASK-0675 here at any time; then FEAT-0041's mod and line and its sync into this repository; then TASK-0673, TASK-0674, TASK-0676; then Edwin walks TST-0096 step 9, TST-0047 and TST-0097. FEAT-0159 stays `doing`.
- **FEAT-0159 built on 2026-10-14**: all four tasks done, with two found defects fixed under their own tasks ([[TASK-0668-A-Refused-Write-Closes-Its-Connection]], [[TASK-0669-Open-Unattached-Tasks-Sort-With-The-Work-In-Flight]]). It waits on Edwin's TST-0096 walk and then the independent review. Live runs in Claude Code 2.1.300 settled three exit criteria's facts: a cockpit answer suppresses the terminal dialog, a real PreToolUse deny is never offered to the cockpit, and a request without the shell's secret gets 403.
- **FEAT-0159 started on 2026-10-14**, after FEAT-0158 was done (Edwin: "Continue PHASE-046"). Its plan and four tasks are written: [[TASK-0664]] (the shell's secret, on standard input at spawn, required on `POST /api/cockpit/approve` and `POST /api/cockpit/deliveries`), [[TASK-0665]] (the plugin's `tool.check` hook and the sidecar's ask and hand-back routes), [[TASK-0666]] (the Needs you card's buttons, through the main process) and [[TASK-0667]] (the guarantee tests, register, change note). Edwin's answers to its three questions: the secret on those two routes only; `agent:principal` may answer; a 5 s wait, per workspace. Acceptance [[TST-0096-A-Permission-Prompt-Is-Answered-From-The-Needs-You-Card]]; risk [[RISK-0013-Approving-In-The-Cockpit-Runs-A-Command]]. FEAT-0157 stays at `backlog`, waiting on [[project-os-dev#FEAT-0041-Project-Os-Mod]].
- **Order and dependencies.** FEAT-0156 first. FEAT-0157 and FEAT-0158 after it, in either order. FEAT-0159 last; it builds the secret ISS-0301's open half asks for, for two routes.
- **FEAT-0158 started on 2026-10-14**, after FEAT-0156 was done. Its plan and four tasks are written ([[TASK-0654]] to [[TASK-0657]]), with cancelling a dispatch before its turn starts now in scope by Edwin's decision. Its risk scan filed [[RISK-0012-A-Local-Request-Can-Put-A-Prompt-Into-A-Claude-Session]]: the new route takes prompt text, which is the same shape of hazard as FEAT-0159's answer route, so the shell's secret planned there should guard both. FEAT-0157 and FEAT-0159 stay at `backlog`.
- **Active since 2026-10-14**, when FEAT-0156 started (the goal set for that session: deliver FEAT-0156 up to its acceptance check). Its plan and tasks are written; FEAT-0157 to FEAT-0159 stay at `backlog`. Each feature's tasks are minted when that feature starts.
- **Follow-ups for project-os (upstream), filed in project-os-dev on 2026-10-14:** the project-os mod, which takes over the session-marker and review-budget hooks, the shell-edit check, the wrong-model warning and the project half of the line above the prompt (leg 5, [[project-os-dev#FEAT-0041-Project-Os-Mod]]); and how that mod reaches each repo (leg 6, [[project-os-dev#ISS-0106-Project-Os-As-A-Plugin]]).
- **[[ISS-0277-Nothing-Detects-A-Stale-Or-Broken-Vendored-Cockpit]]** could surface in FEAT-0157's band as a start-of-session warning. It is linked, not absorbed: ISS-0277 asks for a check that reads the files, and a warning is only where its answer would be shown.
