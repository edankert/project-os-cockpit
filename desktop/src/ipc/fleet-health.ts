// Fleet health — validator state for every discovered workspace
// (FEAT-0028 / TASK-0248).
//
// FEAT-0018 made verification drift visible for the repo you are
// browsing. This module fans that signal in across the fleet: one row
// per discovered workspace, so drift anywhere is visible without
// opening each project.
//
// LIVE workspaces only, here. Each running sidecar already exposes
// `GET /api/cockpit/validation` and publishes `cockpit:validation` on
// its SSE channel when the observable state changes, so this costs one
// fetch at subscribe time and nothing afterwards — no polling. Cold
// workspaces (discovered, no sidecar) are TASK-0249's problem and show
// as `unknown` until it lands.
//
// A sidecar is "live" if EITHER this app spawned it (the sidecars map)
// OR the workspace carries a `.cockpit/url` that answers identity with
// a matching root — a standalone `project-os-cockpit` in a terminal is
// just as live, and the ~agents screen already treats it that way.
//
// The identity check is not optional. `.cockpit/url` files survive an
// unclean exit pointing at a port another workspace's sidecar may claim
// next launch (ISS-0007) — main.ts's janitor exists for exactly that.
// Trusting the file would attribute one repo's drift to another, and a
// badge on the wrong repo is worse than no badge.

import { app, ipcMain, BrowserWindow } from 'electron';
import * as fsp from 'node:fs/promises';
import { execFile } from 'node:child_process';
import * as http from 'node:http';
import * as path from 'node:path';

import { getAllWorkspaces } from './workspaces';
import {
  readProjectFacts, factsDiffer, carryFacts, holdsLive, healthFact, savedFactsJson, loadSavedFacts,
  type ColdHealth, type ProjectFacts,
} from './project-facts';
import { sidecarUrlFor, pythonExecutable } from './sidecar';
import type { Workspace } from '../types';

type WorkspacesGetter = () => Workspace[];

// Injected, following startAgentStatePoller's shape — the poller takes
// its workspace list the same way. Defaulted so nothing breaks if the
// module is used before registration.
let getWorkspaces: WorkspacesGetter = () => getAllWorkspaces();

/** Validator state for one workspace.
 *
 *  `unknown` is a first-class value, not a placeholder: a repo nobody
 *  has checked must never be presentable as a repo that passed.
 */
export type HealthState = 'ok' | 'failing' | 'unavailable' | 'unknown';

export interface HealthRow {
  workspaceId: string;
  name: string;
  root: string;
  state: HealthState;
  errors: number;
  warnings: number;
  /** ISO timestamp from the SIDECAR's report, never stamped on receipt —
   *  re-stamping would make a cached report look freshly checked. */
  checkedAt: string | null;
  /** How the state was obtained. null when `unknown`. */
  source: 'live' | 'cold' | null;
  /** The validator's own explanation when `unavailable`. */
  detail?: string;
  /** A cold reading older than the schedule that produced it. Live
   *  rows are never stale — their sidecar pushes on change. */
  stale?: boolean;
  /** Which validator produced a COLD reading: the repo's own, or the
   *  bundled fallback. Live rows omit it — a repo's own sidecar is by
   *  construction running that repo's own copy, so there is nothing to
   *  disclose. */
  validator?: 'repo' | 'bundled';
  /** Commits not on the remote. `null` when there is no upstream to be
   *  ahead OF — which is not the same as up to date (FEAT-0055). */
  ahead?: number | null;
  /** `backup` may be pushed to. `deploy` never automatically: one fleet
   *  repo's only remote is a server path, and pushing it deploys a live
   *  website. Derived from the URL, never configured. */
  remoteKind?: 'backup' | 'deploy' | 'none';
  /** Record files whose working tree differs from HEAD — `docs/` and
   *  `SNAPSHOT.yaml`, the same scope History's uncommitted band counts. */
  dirty?: number;
  /** Since-you-looked numbers for a repo with no sidecar (TASK-0419).
   *
   *  The attention panel's cards read the digest from each project's own
   *  sidecar, which exists only for a workspace someone has opened — so an
   *  unopened project got half a card. The cold pass answers for the rest of
   *  the fleet. A live sidecar still wins: it is fresher, and it updates
   *  between cold passes. */
  digest?: {
    seenAt: string;
    transitions: number;
    needsYou: number;
    computedAt: string;
  };
  /** What the project's own sidecar knows for its card: CI, the latest test
   *  run, whether the sidecar is behind its code, and the live session
   *  (FEAT-0169 / TASK-0714). Kept in its own map and composed in, like git. */
  facts?: ProjectFacts;
}

export interface FleetHealthPayload {
  rows: HealthRow[];
  generatedAt: number;
}

interface Subscription {
  url: string;
  request: http.ClientRequest;
}

/** workspaceId → last known validator state. */
const health = new Map<string, HealthRow>();
/** workspaceId → live SSE subscription. */
const subs = new Map<string, Subscription>();

/** workspaceId → git state, kept **outside** the validator row (ISS-0156).
 *
 *  It used to live on the row, assigned only by the cold pass — which
 *  skips any workspace with a live sidecar, so the repo you had open,
 *  the one accumulating commits, was the one with no count. Worse than
 *  unrefreshed: the live path replaces the row wholesale, so a count
 *  learned while a workspace was cold was *erased* the moment its
 *  sidecar reported.
 *
 *  Separating the maps is the fix rather than a fix: git state and
 *  validator state answer to different clocks and different sources, so
 *  no validator code path can clobber a git field by construction. They
 *  are composed in `fleetHealth()`, which is the only place that needs
 *  them to look like one row.
 */
const gitState = new Map<string, {
  ahead: number | null;
  remote: string | null;
  remoteKind: 'backup' | 'deploy' | 'none';
  dirty: number;
}>();

/** workspaceId → the project card's sidecar facts (TASK-0714). Its own map,
 *  for ISS-0156's reason: a validator write must not be able to drop it. */
const projectFacts = new Map<string, ProjectFacts>();

let notify: (() => void) | null = null;

function emptyRow(ws: { id: string; name: string; root: string }): HealthRow {
  return {
    workspaceId: ws.id,
    name: ws.name,
    root: ws.root,
    state: 'unknown',
    errors: 0,
    warnings: 0,
    checkedAt: null,
    source: null,
  };
}

/** Fold a sidecar's `/api/cockpit/validation` payload into a row. */
/** A row the sidecar's validation replaces keeps the background pass's
 *  since-line counts (TASK-0742's sequel, TASK-0744): the validation has none,
 *  and the card went without its line until the renderer asked the sidecar. */
export function keepDigest(prev: HealthRow | undefined, next: HealthRow): HealthRow {
  return prev?.digest && !next.digest ? { ...next, digest: prev.digest } : next;
}

export function rowFromReport(
  ws: { id: string; name: string; root: string },
  report: Record<string, unknown>,
  source: 'live' | 'cold',
): HealthRow {
  const raw = String(report.state ?? '');
  const state: HealthState =
    raw === 'ok' || raw === 'failing' || raw === 'unavailable' ? raw : 'unknown';
  const errors = Array.isArray(report.errors) ? report.errors.length : 0;
  const warnings = Array.isArray(report.warnings) ? report.warnings.length : 0;
  const row: HealthRow = {
    workspaceId: ws.id,
    name: ws.name,
    root: ws.root,
    state,
    errors,
    warnings,
    checkedAt: typeof report.checked_at === 'string' ? report.checked_at : null,
    source: state === 'unknown' ? null : source,
  };
  if (typeof report.detail === 'string') row.detail = report.detail;
  return row;
}

/** The live sidecar URL for a workspace, or null.
 *
 *  In-app sidecars are authoritative (we spawned them, we know the
 *  root). An external `.cockpit/url` is trusted only after it answers
 *  `/api/cockpit/identity` with a root matching the workspace — the
 *  same check main.ts's janitor makes before unlinking one.
 */
export async function liveSidecarUrl(ws: { id: string; root: string }): Promise<string | null> {
  const own = sidecarUrlFor(ws.id);
  if (own) return own;

  let url: string;
  try {
    url = (await fsp.readFile(path.join(ws.root, '.cockpit', 'url'), 'utf-8')).trim();
  } catch {
    return null;
  }
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) return null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 800);
    const resp = await fetch(`${url}/api/cockpit/identity`, { signal: ctl.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const identity = (await resp.json()) as { root?: string };
    let wsRoot = ws.root;
    try { wsRoot = await fsp.realpath(ws.root); } catch { /* keep raw */ }
    // Wrong root means this url belongs to a DIFFERENT workspace's
    // sidecar. Reporting its drift here would blame the wrong repo.
    if ((identity.root ?? '').toLowerCase() !== wsRoot.toLowerCase()) return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchValidation(url: string): Promise<Record<string, unknown> | null> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    const resp = await fetch(`${url}/api/cockpit/validation`, { signal: ctl.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    return (await resp.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Drop a workspace's LIVE state back to `unknown`, tearing down its
 *  subscription.
 *
 *  Deliberately NOT "keep the last value": a dead sidecar's last report
 *  is a claim about a repo nobody is watching any more, and it would
 *  age silently into a lie. Grey is the honest answer.
 *
 *  A `cold` row is left alone — TASK-0249 owns those, and they have
 *  their own staleness marking.
 */
function degrade(workspaceId: string): void {
  const sub = subs.get(workspaceId);
  if (sub) {
    subs.delete(workspaceId);
    try { sub.request.destroy(); } catch { /* already gone */ }
  }
  const existing = health.get(workspaceId);
  if (existing && existing.source === 'live') {
    health.set(workspaceId, {
      ...existing, state: 'unknown', source: null, errors: 0, warnings: 0, checkedAt: null,
    });
    notify?.();
  }
}

/** Subscribe to one sidecar's `cockpit:validation` stream.
 *
 *  Same SSE line protocol as agent-focus.ts. Kept separate rather than
 *  shared because that module's subscription is keyed by WINDOW and
 *  tied to window lifecycle; this one is keyed by workspace and
 *  outlives any window.
 */
function subscribe(ws: { id: string; name: string; root: string }, url: string): void {
  if (subs.get(ws.id)?.url === url) return;
  degrade(ws.id);

  const parsed = new URL(url);
  const req = http.get({
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 80,
    path: '/_events',
    headers: { Accept: 'text/event-stream' },
  }, (res) => {
    if (res.statusCode !== 200) { res.resume(); degrade(ws.id); return; }
    res.setEncoding('utf-8');
    let buffer = '';
    let currentEvent = '';
    let currentData = '';

    const handleEvent = (): void => {
      if (currentEvent === 'cockpit:validation') {
        try {
          const report = JSON.parse(currentData) as Record<string, unknown>;
          health.set(ws.id, keepDigest(health.get(ws.id), rowFromReport(ws, report, 'live')));
          notify?.();
        } catch { /* malformed frame — keep the last good row */ }
      }
      currentEvent = '';
      currentData = '';
    };

    res.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 1);
        if (line === '') { handleEvent(); continue; }
        if (line.startsWith(':')) continue; // heartbeat
        if (line.startsWith('event: ')) {
          currentEvent = line.slice('event: '.length).trim();
        } else if (line.startsWith('data: ')) {
          currentData = currentData
            ? `${currentData}\n${line.slice('data: '.length)}`
            : line.slice('data: '.length);
        }
      }
    });

    res.on('end', () => degrade(ws.id));
    res.on('error', () => degrade(ws.id));
  });
  req.on('error', () => degrade(ws.id));

  subs.set(ws.id, { url, request: req });
}

/** Reconcile subscriptions with the current workspace list.
 *
 *  Called on a slow interval and on demand. The SSE stream carries the
 *  updates; this only notices sidecars that appeared or vanished.
 */
export async function refreshLiveWorkspaces(): Promise<void> {
  const workspaces = getWorkspaces();
  const seen = new Set<string>();
  await Promise.all(workspaces.map(async (ws) => {
    seen.add(ws.id);
    if (!health.has(ws.id)) health.set(ws.id, emptyRow(ws));
    const url = await liveSidecarUrl(ws);
    if (!url) { degrade(ws.id); return; }
    const fresh = subs.get(ws.id)?.url !== url;
    subscribe(ws, url);
    // One fetch at subscribe time: the SSE event only fires on CHANGE,
    // so a repo that has been quietly failing since before we connected
    // would otherwise sit at `unknown` indefinitely.
    if (fresh) {
      const report = await fetchValidation(url);
      if (report) { health.set(ws.id, keepDigest(health.get(ws.id), rowFromReport(ws, report, 'live'))); notify?.(); }
    }
  }));
  // A workspace removed from the list should not linger.
  for (const id of Array.from(health.keys())) {
    if (!seen.has(id)) { degrade(id); health.delete(id); }
  }
}

// ---- cold workspaces (TASK-0249) ----------------------------------
//
// A discovered repo with no sidecar still has a validator state, and
// leaving it `unknown` forever would make the fleet surface answer
// "I don't know" for most of the fleet most of the time.
//
// The cost is real and the bounds are deliberate:
//   * ONE subprocess for the whole batch, serial inside Python — ten
//     validators at once is a visible stall on the machine the user is
//     working on, and nobody is waiting on a repo nobody has open.
//   * A slow interval, because a repo nobody is editing does not drift.
//   * Skipped entirely for workspaces with a live sidecar; they have a
//     better answer already.
//
// This runs a script in repositories this app does not own, so
// read-only is asserted by a test rather than promised in a comment.
// The validator's single write path (`fix_metrics`) is behind
// `--fix-metrics`, which is why COLD_ARGV must never grow it.

export const COLD_INTERVAL_MS = 10 * 60_000;
/** A cold reading older than this is presented as stale, not current. */
export const COLD_STALE_AFTER_MS = 2 * COLD_INTERVAL_MS;
const COLD_TIMEOUT_MS = 120_000;

/** The exact argv for the cold pass. Exported so a guard can assert
 *  what this spawns in other people's repositories. */
export function coldArgv(roots: string[]): string[] {
  return ['-m', 'project_os_cockpit.fleet_validate', ...roots];
}

interface ColdLine {
  root: string;
  validator?: string | null;
  ahead?: number | null;
  remote_kind?: string | null;
  state?: string;
  errors?: number;
  warnings?: number;
  checked_at?: string | null;
  detail?: string;
  /** CI and tests from the project's files (TASK-0729). */
  health?: { ci?: unknown; tests?: unknown } | null;
  digest?: {
    seen_at?: string;
    transitions?: number;
    needs_you?: number;
    computed_at?: string;
  } | null;
}

function runColdValidator(roots: string[]): Promise<ColdLine[]> {
  return new Promise((resolve) => {
    execFile(
      pythonExecutable(),
      coldArgv(roots),
      { timeout: COLD_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
      (_err, stdout) => {
        const out: ColdLine[] = [];
        for (const line of (stdout || '').split('\n')) {
          if (!line.trim()) continue;
          try { out.push(JSON.parse(line) as ColdLine); } catch { /* skip */ }
        }
        resolve(out);
      },
    );
  });
}

/** Validate every discovered workspace that has no live sidecar. */
export async function refreshColdWorkspaces(): Promise<void> {
  const cold = getWorkspaces().filter((ws) => !subs.has(ws.id));
  if (!cold.length) return;
  const byRoot = new Map(cold.map((ws) => [ws.root, ws]));
  const lines = await runColdValidator(cold.map((ws) => ws.root));
  for (const line of lines) {
    const ws = byRoot.get(line.root);
    if (!ws) continue;
    // A workspace whose sidecar came up while the batch ran has a
    // better answer now; do not overwrite it with the older one.
    if (subs.has(ws.id)) continue;
    const row = rowFromReport(ws, {
      state: line.state,
      errors: new Array(line.errors ?? 0),
      warnings: new Array(line.warnings ?? 0),
      checked_at: line.checked_at ?? undefined,
      detail: line.detail,
    }, 'cold');
    if (line.validator === 'repo' || line.validator === 'bundled') {
      row.validator = line.validator;
    }
    const d = line.digest;
    if (d && typeof d.transitions === 'number' && typeof d.needs_you === 'number') {
      row.digest = {
        seenAt: d.seen_at ?? '',
        transitions: d.transitions,
        needsYou: d.needs_you,
        computedAt: d.computed_at ?? '',
      };
    }
    // `line.ahead` / `line.remote_kind` are deliberately NOT read here
    // (ISS-0156). The cold pass answered the git question for cold
    // workspaces only, which is what made the open one invisible.
    // `refreshGitState()` now answers it for every workspace on one
    // clock; taking it here as well would restore the split that caused
    // the defect, with the two disagreeing whenever a repo changed hands
    // between passes. `fleet_validate.py` still emits the fields for
    // anyone running it standalone.
    health.set(ws.id, row);
    // CI and tests from the files, for a card with no sidecar (TASK-0729).
    if (line.health) coldHealth.set(ws.id, { ci: healthFact(line.health.ci), tests: healthFact(line.health.tests) });
  }
  notify?.();
  void refreshProjectFacts();
}

/** Age a cold row past its schedule into `stale`.
 *
 *  Presenting a two-hour-old reading as current is the failure this
 *  exists to avoid — the row keeps its state and count, but says how
 *  old it is.
 */
export function markStale(rows: HealthRow[], now: number): HealthRow[] {
  return rows.map((row) => {
    if (row.source !== 'cold' || !row.checkedAt) return row;
    const age = now - Date.parse(row.checkedAt);
    return Number.isFinite(age) && age > COLD_STALE_AFTER_MS
      ? { ...row, stale: true }
      : row;
  });
}

/** One batch for the whole fleet, so the budget is the fleet's rather than
 *  one repo's. Comfortably inside `GIT_INTERVAL_MS` below: a pass that
 *  overran its own clock would queue behind itself. */
const GIT_TIMEOUT_MS = 45_000;

/** The exact argv for the git pass. Exported so a guard can assert what
 *  this spawns in other people's repositories, the same way `coldArgv`
 *  is — `fleet_git` runs only read-only git subcommands. */
export function gitArgv(roots: string[]): string[] {
  return ['-m', 'project_os_cockpit.fleet_git', ...roots];
}

interface GitLine {
  root: string;
  ahead?: number | null;
  remote?: string | null;
  remote_kind?: string | null;
  dirty?: number | null;
}

function runFleetGit(roots: string[]): Promise<GitLine[]> {
  return new Promise((resolve) => {
    execFile(
      pythonExecutable(),
      gitArgv(roots),
      // 5s per repo was the old per-invocation timeout; this is one process
      // for the whole fleet, so the budget is the fleet's.
      { timeout: GIT_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
      (_err, stdout) => {
        const out: GitLine[] = [];
        for (const line of (stdout || '').split('\n')) {
          if (!line.trim()) continue;
          try { out.push(JSON.parse(line) as GitLine); } catch { /* skip */ }
        }
        resolve(out);
      },
    );
  });
}

/** Publication state for **every** workspace, live or cold (TASK-0415,
 *  one implementation since TASK-0422).
 *
 *  One clock for the whole fleet. The live/cold split belongs to the
 *  validator — a repo with its own sidecar genuinely has a better
 *  answer about its notes — and does not belong to git, where the
 *  sidecar knows nothing the shell cannot ask `git` directly. Applying
 *  it to both is what ISS-0156 was.
 *
 *  **The walk itself is Python's** (`project_os_cockpit.fleet_git`), because
 *  the badge and History already read `git_state.py` and a second
 *  implementation here made *one walk, so two surfaces cannot disagree* a
 *  claim rather than a property (ISS-0165). Reading each workspace's own
 *  sidecar — the issue's proposed fix — would answer for the one repo
 *  somebody opened and leave the rest blank, which is ISS-0156 inverted; the
 *  batch keeps the clock and gains the single implementation.
 */
export async function refreshGitState(): Promise<void> {
  const all = getWorkspaces();
  const byRoot = new Map(all.map((ws) => [ws.root, ws]));
  const lines = await runFleetGit(all.map((ws) => ws.root));
  for (const line of lines) {
    const ws = byRoot.get(line.root);
    if (!ws) continue;
    const kind = line.remote_kind === 'backup' || line.remote_kind === 'deploy'
      ? line.remote_kind : 'none';
    gitState.set(ws.id, {
      // `null` when the count could not be taken, and it stays null all the
      // way to the renderer: "I cannot tell" and "nothing to publish" are
      // different answers and only one of them is reassuring.
      ahead: typeof line.ahead === 'number' ? line.ahead : null,
      remote: line.remote ?? null,
      remoteKind: kind,
      dirty: typeof line.dirty === 'number' ? line.dirty : 0,
    });
  }
  // A repo missing from the output keeps its last answer rather than
  // claiming a clean one. Absence renders as "no claim", never as "pushed".
  const live = new Set(all.map((ws) => ws.id));
  for (const id of Array.from(gitState.keys())) {
    if (!live.has(id)) gitState.delete(id);
  }
  notify?.();
}

/** Each project card's sidecar facts, for every workspace (TASK-0714). A
 *  workspace without a sidecar gets unknowns, never a reassuring zero. The
 *  renderer is told only when a card would draw differently. */
export async function refreshProjectFacts(
  read: (url: string | null) => Promise<ProjectFacts> = (url) => readProjectFacts(url),
): Promise<void> {
  const all = getWorkspaces();
  const read_ = await Promise.all(all.map(async (ws) => {
    const url = sidecarUrlFor(ws.id);
    return [ws.id, !!url, await read(url)] as const;
  }));
  const now = Date.now();
  let changed = false;
  for (const [id, hasSidecar, readNow] of read_) {
    // One missed read of a running sidecar changes nothing (TASK-0741).
    const missed = hasSidecar && !readNow.live ? (missedReads.get(id) ?? 0) + 1 : 0;
    if (missed) missedReads.set(id, missed); else missedReads.delete(id);
    if (holdsLive(projectFacts.get(id), hasSidecar, missed)) continue;
    // A project with no sidecar keeps its last facts (TASK-0729).
    const facts = carryFacts(projectFacts.get(id), readNow, coldHealth.get(id), now);
    if (factsDiffer(projectFacts.get(id), facts)) changed = true;
    projectFacts.set(id, facts);
  }
  const live = new Set(all.map((ws) => ws.id));
  for (const id of Array.from(projectFacts.keys())) {
    if (!live.has(id)) { projectFacts.delete(id); coldHealth.delete(id); missedReads.delete(id); changed = true; }
  }
  if (changed) {
    notify?.();
    void saveFacts();
  }
}

/** Each running sidecar's missed reads in a row (TASK-0741). */
const missedReads = new Map<string, number>();

// ---- The last facts, saved (TASK-0729) ----------------------------------

/** Each cold project's CI and tests from the cold pass. */
const coldHealth = new Map<string, ColdHealth>();

function factsFile(): string {
  return path.join(app.getPath('userData'), 'project-facts.json');
}

async function saveFacts(): Promise<void> {
  try { await fsp.writeFile(factsFile(), savedFactsJson(projectFacts), 'utf-8'); } catch { /* next change retries */ }
}

/** Load the facts saved last run, so every card has something before any
 *  project is opened. A live read replaces them as it comes. */
async function loadFacts(): Promise<void> {
  let text = '';
  try { text = await fsp.readFile(factsFile(), 'utf-8'); } catch { return; }
  for (const [id, facts] of loadSavedFacts(text, Date.now())) {
    if (!projectFacts.has(id)) projectFacts.set(id, facts);
  }
  notify?.();
}

/** Current fleet health, one row per discovered workspace. */
export function fleetHealth(): FleetHealthPayload {
  const now = Date.now();
  const rows = markStale(
    getWorkspaces().map((ws) => health.get(ws.id) ?? emptyRow(ws)), now);
  // Git is composed in at read time from its own map, so that no
  // validator write path can drop it (ISS-0156).
  const composed = rows.map((row) => {
    const git = gitState.get(row.workspaceId);
    const facts = projectFacts.get(row.workspaceId);
    return { ...row, ...(git ?? {}), ...(facts ? { facts } : {}) };
  });
  return { rows: composed, generatedAt: now };
}

/** Record a row obtained some other way (TASK-0249's cold path). */
export function setHealthRow(row: HealthRow): void {
  health.set(row.workspaceId, row);
  notify?.();
}

/** Whether a workspace currently has a live subscription. */
export function hasLiveSubscription(workspaceId: string): boolean {
  return subs.has(workspaceId);
}

/** Test seam — inject the workspace list and a change callback, and
 *  reset module state between cases. Registration goes through
 *  `registerFleetHealthIpc`; this exists so the behaviour above can be
 *  exercised without an Electron main process. */
export function __configureFleetHealth(
  workspaces: WorkspacesGetter,
  onChange?: () => void,
): void {
  getWorkspaces = workspaces;
  notify = onChange ?? null;
}

/** Test seam — reset module state between cases. */
export function __resetFleetHealth(): void {
  for (const id of Array.from(subs.keys())) {
    const sub = subs.get(id);
    subs.delete(id);
    try { sub?.request.destroy(); } catch { /* ignore */ }
  }
  health.clear();
  gitState.clear();
  projectFacts.clear();
}

const RECONCILE_MS = 30_000;
/** Git is cheap — a few `git` invocations per repo — but it runs for the
 *  whole fleet, so it gets its own slower clock rather than riding the
 *  30s subscription reconcile. */
export const GIT_INTERVAL_MS = 60_000;
/** The project cards' sidecar facts: three loopback reads per live sidecar.
 *  Faster than git, because a worker's state is what changes. */
export const FACTS_INTERVAL_MS = 15_000;
let reconcileTimer: NodeJS.Timeout | null = null;
let factsTimer: NodeJS.Timeout | null = null;
let coldTimer: NodeJS.Timeout | null = null;
let gitTimer: NodeJS.Timeout | null = null;

interface FleetHealthDeps {
  getAllWindows: () => BrowserWindow[];
  getWorkspaces?: WorkspacesGetter;
}

export function registerFleetHealthIpc(deps: FleetHealthDeps): void {
  if (deps.getWorkspaces) getWorkspaces = deps.getWorkspaces;
  notify = () => {
    const payload = fleetHealth();
    for (const win of deps.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('fleet:health', payload);
    }
  };

  ipcMain.handle('fleet:health', async (): Promise<FleetHealthPayload> => {
    // Live only: cheap, and the cold pass is on its own schedule. A
    // surface opening must not trigger ten subprocesses.
    await refreshLiveWorkspaces();
    return fleetHealth();
  });

  // Explicit re-check, for a surface that offers one. Still bounded by
  // the same single-subprocess batch.
  ipcMain.handle('fleet:health-recheck', async (): Promise<FleetHealthPayload> => {
    await refreshLiveWorkspaces();
    await refreshGitState();
    await refreshColdWorkspaces();
    await refreshProjectFacts();
    return fleetHealth();
  });

  if (reconcileTimer) clearInterval(reconcileTimer);
  reconcileTimer = setInterval(() => { void refreshLiveWorkspaces(); }, RECONCILE_MS);
  reconcileTimer.unref?.();

  if (coldTimer) clearInterval(coldTimer);
  coldTimer = setInterval(() => { void refreshColdWorkspaces(); }, COLD_INTERVAL_MS);
  coldTimer.unref?.();

  if (gitTimer) clearInterval(gitTimer);
  gitTimer = setInterval(() => { void refreshGitState(); }, GIT_INTERVAL_MS);
  gitTimer.unref?.();

  if (factsTimer) clearInterval(factsTimer);
  factsTimer = setInterval(() => { void refreshProjectFacts(); }, FACTS_INTERVAL_MS);
  factsTimer.unref?.();

  // Delayed, for the reason main.ts's janitor is delayed: at
  // `app.whenReady` the renderer has not asked for the workspace list
  // yet, so discovery is empty and a pass here validates nothing —
  // leaving every repo `unknown` until the 10-minute timer. Measured:
  // without this, the first cold pass returned zero rows and the rail
  // stayed blank until a manual re-check.
  //
  // Live first, then cold — the live pass populates subscriptions and
  // the cold pass skips whatever it claimed. The other order would
  // validate repos that were about to answer for themselves.
  // The saved facts first, at once: the cards have something to say before
  // the first pass (TASK-0729).
  void loadFacts();
  setTimeout(() => {
    // Git first of the three: it is the fastest and the only one whose
    // absence reads as good news (ISS-0156 — no badge looks exactly
    // like nothing to publish), so it should be the first thing true.
    void refreshGitState();
    void refreshProjectFacts();
    void refreshLiveWorkspaces().then(() => refreshColdWorkspaces());
  }, 4000);
}

export function stopFleetHealth(): void {
  if (reconcileTimer) { clearInterval(reconcileTimer); reconcileTimer = null; }
  if (coldTimer) { clearInterval(coldTimer); coldTimer = null; }
  if (gitTimer) { clearInterval(gitTimer); gitTimer = null; }
  if (factsTimer) { clearInterval(factsTimer); factsTimer = null; }
  for (const id of Array.from(subs.keys())) degrade(id);
}
