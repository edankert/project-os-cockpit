// The Now band above the terminal (FEAT-0163 / TASK-0692).
//
// Runs the built now-band.js the way the renderer loads it, a plain script
// defining globals, and reads the built index.html and renderer.js for what
// the band no longer carries. Each test fails when one promise breaks: the
// trail's steps and its focus tag; each worker's tickets on its own row and
// never on another; the main row naming no call; at most four rows, the last
// turning into `+N more`; a done row leaving after a minute; the dropped
// items gone; and the meters in the ▾ panel.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

let nb;
let html;
let renderer;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'now-band.js'), 'utf-8');   // fail loudly rather than skip
  const ctx = vm.createContext({});
  vm.runInContext(`${src}\n;globalThis.__nb = { nowTrailParts, workerRows, nextDoneExpiry, runningText, ticketTitle, trailTitleWidths, nowBandSidecarTooOld };`, ctx);
  const plain = (fn) => (...a) => JSON.parse(JSON.stringify(fn(...a)) ?? 'null');
  nb = Object.fromEntries(Object.entries(ctx.__nb).map(([k, fn]) => [k, plain(fn)]));
  html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
});

const NOW_MS = Date.parse('2026-10-25T10:10:00Z');
const at = (sAgo) => new Date(NOW_MS - sAgo * 1000).toISOString();
const item = (id, title = id) => ({ id, title, status: 'doing', type: 'task', rel: `x/${id}.md` });
const ticket = (id, how = 'write', sAgo = 10) => ({
  id, rel: `x/${id}.md`, first: at(sAgo), last: at(sAgo), [how]: { first: at(sAgo), last: at(sAgo), count: 1 },
});
const agent = (id, tickets = [], extra = {}) => ({
  id, type: 'independent-reviewer', description: `review ${id}`, started: at(100), running: null, tickets, ...extra,
});
const session = (extra = {}) => ({ live: true, agent: 'claude', tickets: [], agents: [], agents_done: [], ...extra });
const rows = (s, now = null, max) => nb.workerRows(s, now, max, NOW_MS);
const ids = (row) => row.groups.flatMap((g) => g.tickets.map((t) => t.id));

test('the trail is phase, parent and item in that order, and names the focus item only off focus', () => {
  const now = {
    source: 'prompt', item: item('TASK-0692'), parent: item('FEAT-0163'), phase: item('PHASE-046'),
    is_focus: true, focus: null, agents: {},
  };
  assert.deepEqual(nb.nowTrailParts(now).crumbs.map((c) => c.id), ['PHASE-046', 'FEAT-0163', 'TASK-0692']);
  assert.equal(nb.nowTrailParts(now).focus, null);
  assert.equal(nb.nowTrailParts({ ...now, focus: item('FEAT-0163') }).focus, null, 'no tag while on the focus item');
  const off = { ...now, item: item('ISS-0001'), parent: null, phase: null, is_focus: false, focus: item('FEAT-0163') };
  const parts = nb.nowTrailParts(off);
  assert.deepEqual(parts.crumbs.map((c) => c.id), ['ISS-0001'], 'a missing step is left out');
  assert.equal(parts.focus.id, 'FEAT-0163');
  assert.deepEqual(nb.nowTrailParts(null), { crumbs: [], focus: null });
});

test("the trail's titles share the room, the item's counting twice, and a too-short one gets none", () => {
  const w = (room, wants) => nb.trailTitleWidths(room, wants, [1, 1, 2]);
  assert.deepEqual(w(800, [700, 900, 500]), [200, 200, 400]);
  assert.deepEqual(w(800, [100, 900, 500]), [100, 233, 466], 'what one title leaves goes to the others');
  assert.deepEqual(w(196, [700, 900, 500]), [0, 65, 130], 'the outermost title gives way first');
  assert.deepEqual(w(100, [700, 900, 500]), [0, 0, 100]);
  assert.deepEqual(w(0, [700, 900, 500]), [0, 0, 0]);
  assert.deepEqual(w(800, [0, 900, 500]), [0, 300, 500], 'a chip without a title takes no share');
});

test('a sidecar that predates the band is named as too old, and one with nothing to name is not', () => {
  assert.equal(nb.nowBandSidecarTooOld({ session: null }), true, 'no `now` field at all');
  assert.equal(nb.nowBandSidecarTooOld({ now: null }), false, 'a current sidecar with nothing to name');
  assert.equal(nb.nowBandSidecarTooOld(null), false, 'no answer yet');
});

test("each worker's tickets are on its own row, newest first, grouped by what it did", () => {
  const s = session({
    tickets: [ticket('TASK-0691', 'read', 50), ticket('TASK-0692', 'write', 5), ticket('TASK-0700', 'create', 1)],
    agents: [agent('a1', [ticket('FEAT-0163', 'read', 3), ticket('ADR-0044', 'read', 4)])],
  });
  const { rows: r } = rows(s);
  assert.deepEqual(r.map((x) => x.key), ['main', 'a1']);
  assert.deepEqual(ids(r[0]), ['TASK-0700', 'TASK-0692', 'TASK-0691']);
  assert.deepEqual(r[0].groups.map((g) => g.how), ['created', 'wrote', 'read']);
  assert.deepEqual(ids(r[1]), ['FEAT-0163', 'ADR-0044']);
  assert.deepEqual(r[1].groups.map((g) => g.how), ['read']);
  assert.ok(!ids(r[0]).includes('FEAT-0163'), "an agent's ticket is never on the main row");
});

test('the main row names no call; an agent row names the call it runs now, or done', () => {
  const s = session({
    agents: [agent('a1', [], { running: { tool: 'Bash', words: 'git diff', started: at(2) } })],
    agents_done: [agent('a2', [ticket('TASK-0001')], { ended: at(20), running: { tool: 'Read', words: 'x', started: at(30) } })],
  });
  const [main, a1, a2] = rows(s).rows;
  assert.equal(main.call, '');
  assert.equal(a1.call, 'Bash: git diff');
  assert.equal(a1.done, false);
  assert.equal(a2.done, true);
  assert.equal(a2.call, '', 'a done row names no call');
  assert.equal(nb.runningText({ tool: 'TodoWrite', words: '', started: at(0) }), 'TodoWrite');
  assert.equal(nb.runningText(null), '');
  assert.equal(nb.runningText({ tool: 'Read', words: '/Users/x/docs/features/f/FEAT-0163-The-Strip.md', started: at(0) }),
    'Read: FEAT-0163-The-Strip.md', 'a path reads as its file name');
});

test('an agent working in another phase says so; one on the trail does not', () => {
  const now = {
    source: 'prompt', item: item('TASK-0692'), parent: null, phase: null, is_focus: true, focus: null,
    agents: { a1: { phases: [item('PHASE-016')], features: [item('FEAT-0164')] }, a3: { phases: [], features: [item('FEAT-0002')] } },
  };
  const s = session({ agents: [agent('a1'), agent('a2'), agent('a3')] });
  const by = Object.fromEntries(rows(s, now).rows.map((r) => [r.key, r]));
  assert.equal(by.a1.elsewhere, 'in PHASE-016');
  assert.equal(by.a2.elsewhere, '');
  assert.equal(by.a3.elsewhere, 'in FEAT-0002', 'only the feature differs');
});

test('at most four rows: a fifth worker turns the last into +N more, and the panel lists all', () => {
  const four = session({ agents: [agent('a1'), agent('a2'), agent('a3')] });
  assert.deepEqual(rows(four).rows.map((r) => r.key), ['main', 'a1', 'a2', 'a3']);
  assert.equal(rows(four).hidden, 0);
  const five = session({ agents: [agent('a1'), agent('a2'), agent('a3'), agent('a4')] });
  assert.deepEqual(rows(five).rows.map((r) => r.key), ['main', 'a1', 'a2'], 'a fifth worker takes the last row');
  assert.equal(rows(five).hidden, 2);
  const six = session({ agents: [agent('a1'), agent('a2'), agent('a3'), agent('a4'), agent('a5')] });
  const r = rows(six);
  assert.deepEqual(r.rows.map((x) => x.key), ['main', 'a1', 'a2']);
  assert.equal(r.hidden, 3, '+3 more stands for a3, a4 and a5');
  assert.equal(r.all.length, 6);
});

test('a stopped agent stays a minute marked done, then goes, and the band knows when', () => {
  const s = session({ agents_done: [agent('old', [], { ended: at(61) }), agent('new', [], { ended: at(15) }), agent('mid', [], { ended: at(40) })] });
  assert.deepEqual(rows(s).rows.map((r) => r.key), ['main', 'new', 'mid']);
  assert.equal(nb.nextDoneExpiry(s, NOW_MS), 20_000, 'mid has 20 s left');
  assert.equal(nb.nextDoneExpiry(session(), NOW_MS), null);
  assert.equal(nb.nextDoneExpiry({ ...s, live: false }, NOW_MS), null);
});

test('a session that is not live has no worker rows', () => {
  assert.deepEqual(rows({ ...session({ agents: [agent('a1')] }), live: false }), { rows: [], hidden: 0, all: [] });
  assert.deepEqual(rows(null), { rows: [], hidden: 0, all: [] });
});

test("a ticket's tooltip names its title and every read, write and create", () => {
  const t = { ...ticket('TASK-0692', 'write'), title: 'The strip', status: 'doing', read: { first: at(9), last: at(9), count: 3 } };
  assert.equal(nb.ticketTitle(t), 'TASK-0692 The strip (doing) — written 1×, read 3×');
  assert.equal(nb.ticketTitle(ticket('TASK-0700', 'create')), 'TASK-0700 — created');
});

test('the dropped items are gone from the band', () => {
  for (const id of ['agent-strip-text', 'agent-strip-model', 'agent-strip-agents', 'agent-strip-inflight']) {
    assert.ok(!html.includes(`id="${id}"`), `${id} is still in the page`);
  }
  for (const fn of ['drawModelWarning', 'drawSessionAgents', 'renderInflightBoxes']) {
    assert.ok(!renderer.includes(`function ${fn}(`), `${fn} is still in the renderer`);
  }
  // The project row keeps only the test run and CI.
  assert.ok(!renderer.includes('needs?.others'), 'the other projects’ count is still read');
});

test('the meters are in the ▾ panel, not on the band', () => {
  const band = html.slice(html.indexOf('id="now-band"'), html.indexOf('id="agent-strip-detail"'));
  const panel = html.slice(html.indexOf('id="agent-strip-detail"'), html.indexOf('id="agent-strip-detail-body"'));
  for (const id of ['agent-strip-ctx', 'agent-strip-weight', 'agent-strip-cache', 'agent-strip-cost']) {
    assert.ok(!band.includes(`id="${id}"`), `${id} is on the band`);
    assert.ok(panel.includes(`id="${id}"`), `${id} is not in the panel`);
  }
});
