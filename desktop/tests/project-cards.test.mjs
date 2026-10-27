// The projects panel (FEAT-0169 / TASK-0715, DES-0017 plate 1).
//
// Runs the built worker-cards.js and project-health.js the way the renderer
// loads them, and the built `paintAttention`, `buildAttentionRow`,
// `buildApprovalRow`, `cardRow` and `attentionFingerprint` against a DOM just
// big enough for them. Each test fails when one promise breaks:
//
// - permission prompts come first, each naming the worker, what it wants, how
//   long it has waited and its project, under a heading that is not
//   "Needs you", and "N finished today · sessions ›" stays under the cards;
// - a card's four lines: the name, a dot per worker in its colour and the
//   total cost; the workers' summary, or the agent state with no workers; the
//   since-line, which opens History; the health line;
// - a failed CI run gives the red left edge, the open project the blue
//   outline, and the open project's card reads the right pane's session;
// - a project earns a card for a worker at work or a failed CI run, and
//   for nothing else new;
// - a dismiss lasts until a worker starts or a health glyph changes, and not
//   when a test run's percentage moves.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

class FakeEl {
  constructor(tag) {
    this.tag = tag; this.children = []; this.className = ''; this.title = ''; this.textContent = '';
    this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {}; this.hidden = false; this.disabled = false;
    const el = this;
    this.classList = {
      add: (...cs) => { el.className = [...new Set([...el.className.split(/\s+/).filter(Boolean), ...cs])].join(' '); },
      contains: (c) => el.className.split(/\s+/).includes(c),
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  fire(kind) {
    let stopped = false;
    for (const fn of this.listeners[kind] ?? []) fn({ stopPropagation: () => { stopped = true; } });
    return stopped;
  }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  text() { return [this.textContent, ...this.children.map((c) => (c instanceof FakeEl ? c.text() : ''))].join(''); }
}

const tick = () => new Promise((r) => setTimeout(r, 0));
const SESSION = {
  session_id: 's1', live: true, agent: 'claude', state: 'busy',
  cost: { total_cost_usd: 44.1 },
  running: { tool: 'Edit', words: 'FEAT-0163.md', started: new Date().toISOString() },
  agents: [{ id: 'a1', type: 'planner', description: 'plan', started: new Date().toISOString(), meters: { context_tokens: 1, cost_usd: 3.15 } }],
  agents_done: [],
};
const facts = (over = {}) => ({
  live: true, sessionKnown: true, sidecarStale: false, session: null, readAt: 0,
  ci: { state: 'passed', glyph: '✓', text: 'CI', bad: false },
  tests: { state: 'passing', glyph: '✓', text: 'tests 2358/2358', bad: false },
  ...over,
});

let ctx;
before(async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const workers = await fs.readFile(path.join(dist, 'worker-cards.js'), 'utf-8');
  const health = await fs.readFile(path.join(dist, 'project-health.js'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.lastIndexOf('async ', start) === start - 6 ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: (rel) => { ctx.log.push(`nav ${rel}`); return Promise.resolve(); },
    openWorkspace: async (id) => { ctx.log.push(`open ${id}`); },
    showTerminal: () => { ctx.log.push('terminal'); },
    dismissAlert: (ws, key) => { ctx.log.push(`dismiss ${ws} ${key}`); },
    answerApproval: async () => {},
    isAlertAcked: () => false,
    cacheTemperature: () => 'warm',
    effectiveName: (w) => w.name,
    finishedTodayCount: () => ctx.finished,
    holdAttention: () => false,   // no press in progress (TASK-0733)
    agentLine: (ws) => `agent line ${ws}`,
    attentionIds: () => [],
    digestFor: () => undefined,
    sinceLine: () => '',
    alertKey: (ws, key) => `${ws}::${key}`,
    pruneDismissedAlerts: () => {},
    isAlertDismissed: () => false,
    digests: new Map(),
    lastAgentSnap: null,
    log: [], finished: 0,
  });
  vm.runInContext(`${workers}\n${health}\n`
    + 'var activeId = "ws1"; var stripSession = null; var stripActivity = null;\n'
    + 'var workspaces = [{ id: "ws1", name: "project-os-cockpit" }, { id: "ws2", name: "your-trainer" }];\n'
    + 'var agentStates = new Map(); var fleetHealth = new Map(); var approvalsByWs = new Map();\n'
    + 'var projectChanges = new Map(); var saved = 0; function saveProjectChanges() { saved += 1; }\n'
    + 'var attentionPanel = document.createElement("div");\n'
    + ['sessionForCards', 'cardRow', 'cardHealth', 'buildAttentionRow', 'approvalCardText', 'buildApprovalRow',
      'liveApprovalRows', 'paintAttention', 'attentionFingerprint', 'attentionEntries', 'noteProjectChanges'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildAttentionRow, buildApprovalRow, paintAttention, attentionFingerprint, cardRow, attentionEntries };', ctx);
});

function reset() {
  ctx.log.length = 0;
  ctx.finished = 0;
  vm.runInContext('activeId = "ws1"; stripSession = null; fleetHealth.clear(); approvalsByWs.clear(); agentStates.clear(); projectChanges.clear();', ctx);
}
const card = (over = {}) => ({ workspaceId: 'ws2', name: 'your-trainer', kind: 'project', message: 'Codex · turn finished — review · 6m', ts: '', ...over });

test('prompts come first with their worker, wait and project, under Projects, and finished today stays', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ session: SESSION }) });
  ctx.approvalsByWs.set('ws2', [{
    approval_id: 'p1', session_id: 's1', agent_id: 'a1', tool: 'Bash', status: 'open',
    prompt: 'python3 tools/scripts/sync-snapshot.py', ts: new Date(Date.now() - 40_000).toISOString(),
  }]);
  ctx.finished = 4;
  ctx.__t.paintAttention([card()]);
  const scroll = ctx.attentionPanel.children[0];
  const [head, prompt, row, foot] = scroll.children;
  assert.equal(head.textContent, 'Projects');
  assert.ok(prompt.className.includes('ws-approval-row'));
  assert.ok(row.className.includes('ws-attention-row'));
  assert.equal(foot.text(), '4 finished todaysessions ›');

  const headLine = prompt.find('ws-approval-head')[0];
  assert.equal(headLine.find('ws-approval-title')[0].textContent, 'planner wants to run');
  assert.match(headLine.find('ws-approval-waited')[0].textContent, /^(39|40|41) s$/);
  // The project on its own line under the worker, then the command whole.
  assert.equal(prompt.children[1].className, 'ws-approval-name');
  assert.equal(prompt.children[1].textContent, 'your-trainer');
  assert.equal(prompt.children[2].textContent, 'python3 tools/scripts/sync-snapshot.py');
  assert.equal(prompt.find('ws-approval-approve').length, 1);
  assert.equal(prompt.find('ws-approval-deny').length, 1);

  // main's own prompt names main; an agent the session has not listed yet is "a subagent".
  const main = ctx.__t.buildApprovalRow('ws2', { approval_id: 'p2', session_id: 's1', tool: 'Write', status: 'open', prompt: 'x' });
  assert.equal(main.find('ws-approval-title')[0].textContent, 'main wants to use Write');
  const unknown = ctx.__t.buildApprovalRow('ws2', { approval_id: 'p3', session_id: 's1', agent_id: 'zz', tool: 'Bash', status: 'open', prompt: 'x' });
  assert.equal(unknown.find('ws-approval-title')[0].textContent, 'a subagent wants to run');
});

test('a card has its four lines: name, dots and cost; summary; since-line; health', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', dirty: 2, ahead: 25, remoteKind: 'backup', facts: facts({ session: SESSION }) });
  const row = ctx.__t.buildAttentionRow(card({ since: 'since 2h ago · 3 transitions · 1 need you' }));
  const body = row.find('ws-attention-body')[0];
  const [top, msg, since, health] = body.children;
  assert.equal(top.find('ws-attention-name')[0].textContent, 'your-trainer');
  assert.deepEqual(top.find('ws-card-dot').map((d) => [d.dataset.colour, d.title]), [['main', 'main'], ['planner', 'planner']]);
  assert.equal(top.find('ws-card-cost')[0].textContent, '$47.25');
  assert.match(msg.textContent, /^2 workers · /);
  assert.equal(since.textContent, 'since 2h ago · 3 transitions · 1 need you');
  assert.deepEqual(health.children.map((c) => [c.className, c.textContent]), [
    ['ws-health-ci', '✓ CI'],
    ['ws-health-tests', '✓ tests 2358/2358'],
    ['ws-health-dirty', '2 not committed'],
    ['ws-health-ahead', '25 commits not pushed'],
  ]);
  // The dismiss is still the card's last child.
  assert.equal(row.children.at(-1).className, 'ws-attention-dismiss');

  // No workers: line 2 is the agent state, and no dots or cost are drawn.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts() });
  const quiet = ctx.__t.buildAttentionRow(card());
  assert.equal(quiet.find('ws-attention-msg')[0].textContent, 'Codex · turn finished — review · 6m');
  assert.equal(quiet.find('ws-card-dot').length, 0);
  assert.equal(quiet.find('ws-card-cost').length, 0);
  // No sidecar: nothing unknown is drawn.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: { live: false, ci: null, tests: null, sidecarStale: null, session: null, sessionKnown: false, readAt: 0 } });
  assert.equal(ctx.__t.buildAttentionRow(card()).find('ws-attention-health').length, 0);
});

test('the since-line opens that project\'s History, not the card\'s own place', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts() });
  const row = ctx.__t.buildAttentionRow(card({ since: 'since 2h ago · 1 need you' }));
  const stopped = row.find('ws-attention-since')[0].fire('click');
  await tick(); await tick();
  assert.equal(stopped, true, 'the click also reached the card');
  assert.deepEqual(ctx.log, ['open ws2', 'nav ~history']);
  ctx.log.length = 0;
  row.find('ws-attention-main')[0].fire('click');
  await tick(); await tick();
  assert.deepEqual(ctx.log, ['open ws2', 'nav ~overview']);
});

test('a failed CI run is the red ✕ on the health line, with no left edge; the open project the blue outline (TASK-0728)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ ci: { state: 'failed', glyph: '✕', text: 'CI link-check · 6 h', bad: true, url: 'https://github.com/x' } }) });
  const red = ctx.__t.buildAttentionRow(card());
  assert.ok(!/ci-failed|status-/.test(red.className), 'a coloured left edge is back');
  assert.equal(red.children[0].children[0].className, 'ws-attention-dot', 'the dot is not back');
  assert.ok(!red.classList.contains('is-open'));
  const ci = red.find('ws-health-ci')[0];
  assert.equal(ci.className, 'ws-health-ci is-bad');
  assert.equal(ci.title, 'https://github.com/x');

  ctx.fleetHealth.set('ws1', { workspaceId: 'ws1', facts: facts() });
  const open = ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1', name: 'project-os-cockpit' }));
  assert.ok(open.classList.contains('is-open'));

  // The open project's card reads the right pane's session, not the fleet's older one.
  vm.runInContext('stripSession = ' + JSON.stringify(SESSION), ctx);
  assert.equal(ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1' })).find('ws-card-dot').length, 2);
  assert.equal(ctx.__t.cardRow('ws2').facts.session, null, 'another project borrowed the open one\'s session');
});

test('a dismiss lasts until a worker starts or a glyph changes, not while a run counts up', async () => {
  reset();
  const fp = () => ctx.__t.attentionFingerprint(card(), undefined);
  const running = (pct) => facts({ tests: { state: 'running', glyph: '●', text: `tests running ${pct}%`, bad: false } });
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: running(41) });
  const before = fp();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: running(42) });
  assert.equal(fp(), before, 'a moving percentage brought a dismissed card back');
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ tests: { state: 'failing', glyph: '✕', text: 'tests 1 failing', bad: true } }) });
  assert.notEqual(fp(), before, 'a run failing left the card dismissed');
  const failed = fp();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ tests: { state: 'failing', glyph: '✕', text: 'tests 1 failing', bad: true }, session: SESSION }) });
  assert.notEqual(fp(), failed, 'a worker starting left the card dismissed');
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ tests: { state: 'failing', glyph: '✕', text: 'tests 1 failing', bad: true }, sidecarStale: true, session: SESSION }) });
  assert.match(fp(), /restart:↻/);
});

test('a worker at work or a failed CI run earns a project a card, and nothing else new does', async () => {
  reset();
  const ids = () => [...ctx.__t.attentionEntries()].map((e) => [e.workspaceId, e.kind]);
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 0, dirty: 0, remoteKind: 'backup', facts: facts() });
  assert.deepEqual(ids(), [], 'a quiet green project got a card');
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 0, dirty: 0, remoteKind: 'backup', facts: facts({ sidecarStale: true }) });
  assert.deepEqual(ids(), [], 'restart to update alone got a card');
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 0, dirty: 0, remoteKind: 'backup', facts: facts({ session: SESSION }) });
  assert.deepEqual(ids(), [['ws2', 'project']]);
  assert.equal(ctx.__t.attentionEntries()[0].message, 'agent line ws2');
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 0, dirty: 0, remoteKind: 'backup', facts: facts({ ci: { state: 'failed', glyph: '✕', text: 'CI x', bad: true } }) });
  assert.deepEqual(ids(), [['ws2', 'project']]);
  // A project that already has a card keeps one card.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 3, dirty: 0, remoteKind: 'backup', facts: facts({ session: SESSION }) });
  assert.deepEqual(ids(), [['ws2', 'publish']]);
});

test('the project that changed last comes first, and opening one does not move it (TASK-0735)', () => {
  reset();
  const saved = { workspaces: ctx.workspaces, attentionIds: ctx.attentionIds, attentionAgentCopy: ctx.attentionAgentCopy };
  // The sandbox has its own Date: its clock is set there, or the code reads
  // the real one and two stamps in one millisecond tie.
  let clock = Date.parse('2026-10-27T15:00:00Z');
  ctx.__clock = () => clock;
  vm.runInContext('var __realNow = Date.now; Date.now = () => __clock();', ctx);
  try {
    vm.runInContext('workspaces = ['
      + '{ id: "ws1", name: "project-os-cockpit" }, { id: "ws2", name: "your-trainer" }, { id: "ws3", name: "your-health" }];', ctx);
    ctx.attentionIds = () => ['ws2'];
    ctx.attentionAgentCopy = () => ({ message: 'waiting', pendingMessage: '' });
    ctx.fleetHealth.set('ws1', { workspaceId: 'ws1', ahead: 2, dirty: 0, remoteKind: 'backup', facts: facts() });
    ctx.fleetHealth.set('ws3', { workspaceId: 'ws3', ahead: 0, dirty: 0, remoteKind: 'backup', facts: facts({ session: SESSION }) });
    ctx.agentStates.set('ws2', { state: 'waiting', ts: '2026-10-27T11:00:00Z' });
    ctx.agentStates.set('ws3', { state: 'busy', ts: '2026-10-27T12:00:00Z' });
    const order = () => [...ctx.__t.attentionEntries()].map((e) => `${e.workspaceId} ${e.kind}`);
    // First sight: each project at its session's last action, ws1 has none.
    assert.deepEqual(order(), ['ws3 project', 'ws2 waiting', 'ws1 publish']);
    // Opening ws1 changes nothing it is ordered by.
    vm.runInContext('activeId = "ws2";', ctx);
    clock += 60_000;
    assert.deepEqual(order(), ['ws3 project', 'ws2 waiting', 'ws1 publish'], 'opening a project moved it');
    // A commit in ws1 moves it to the top.
    clock += 60_000;
    ctx.fleetHealth.set('ws1', { workspaceId: 'ws1', ahead: 3, dirty: 0, remoteKind: 'backup', facts: facts() });
    assert.deepEqual(order(), ['ws1 publish', 'ws3 project', 'ws2 waiting']);
    // More events from a busy session, same state: no move.
    clock += 60_000;
    ctx.agentStates.set('ws3', { state: 'busy', ts: '2026-10-27T15:03:00Z' });
    assert.deepEqual(order(), ['ws1 publish', 'ws3 project', 'ws2 waiting'], 'a hook event with no change moved it');
    // ws2's session starts working: a change.
    clock += 60_000;
    ctx.agentStates.set('ws2', { state: 'busy', ts: '2026-10-27T15:04:00Z' });
    ctx.attentionIds = () => [];
    ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 0, dirty: 1, remoteKind: 'backup', facts: facts({ session: SESSION }) });
    assert.equal(order()[0], 'ws2 publish');
    assert.ok(vm.runInContext('saved', ctx) > 0, 'the stamps were never saved');
  } finally {
    vm.runInContext('Date.now = __realNow;', ctx);
    ctx.workspaces = saved.workspaces; ctx.attentionIds = saved.attentionIds; ctx.attentionAgentCopy = saved.attentionAgentCopy;
    reset();
  }
});

test('opening a project leaves its place alone, and no rule draws a left edge (TASK-0735, TASK-0728)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const open = renderer.slice(renderer.indexOf('async function openWorkspace('), renderer.indexOf('\n}\n', renderer.indexOf('async function openWorkspace(')));
  assert.ok(!/lastOpened/.test(open), 'opening a project stamps it again');
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  assert.ok(!/\.ws-attention-row\.(ci-failed|status-)/.test(css), 'a left-edge rule is back');
  assert.ok(!/\.ws-attention-row[^{]*\{[^}]*inset 3px/.test(css), 'a card draws an inset edge');
});

test('opening a project redraws the Projects panel at once, and again when the open fails (TASK-0730)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('async function openWorkspace(');
  const open = renderer.slice(start, renderer.indexOf('\n}\n', start));
  const paint = 'paintAttention(attentionEntries());';
  const first = open.indexOf(paint);
  assert.ok(first > open.indexOf('activeId = id;'), 'the panel is not redrawn after the project is marked open');
  assert.ok(first < open.indexOf('await cockpitApi.workspaces.open(id)'), 'the redraw waits for the sidecar');
  const failed = open.slice(open.indexOf('activeId = null;'));
  assert.ok(failed.includes(paint), 'a project that failed to open keeps its outline');
});

// ---- A click is not lost to a redraw (TASK-0733) ------------------------

test('a redraw during a press is held and runs once, after the release', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('function pressGuard(');
  const src = renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  const listeners = (o) => (o.on = {}, o.addEventListener = (k, fn) => { (o.on[k] ??= []).push(fn); }, o);
  const el = listeners({}); const doc = listeners({});
  const timers = [];
  const box = vm.createContext({ document: doc, window: { setTimeout: (fn) => timers.push(fn) } });
  vm.runInContext(`${src}\nglobalThis.hold = pressGuard(el);`, Object.assign(box, { el }));
  const fire = (o, k) => { for (const fn of o.on[k] ?? []) fn({}); };
  const drawn = [];
  assert.equal(box.hold(() => drawn.push('a')), false, 'held with no press');
  fire(el, 'pointerdown');
  assert.equal(box.hold(() => drawn.push('b')), true);
  assert.equal(box.hold(() => drawn.push('c')), true);
  assert.deepEqual(drawn, [], 'drawn during the press');
  fire(doc, 'pointerup');
  assert.equal(timers.length, 1, 'the held redraw did not wait for the click');
  timers.shift()();
  assert.deepEqual(drawn, ['c'], 'not the last redraw, once');
  // A cancelled press also lets go.
  fire(el, 'pointerdown'); box.hold(() => drawn.push('d')); fire(doc, 'pointercancel'); timers.shift()();
  assert.deepEqual(drawn, ['c', 'd']);
  assert.equal(box.hold(() => drawn.push('e')), false, 'still held after the release');
  // Both redraws ask first.
  assert.match(renderer, /function drawWorkerCards\(\) \{\s*if \(holdWorkerCards\(drawWorkerCards\)\)\s*return;/);
  assert.match(renderer, /function paintAttention\(entries\) \{[^]*?if \(holdAttention\(\(\) => paintAttention\(attentionEntries\(\)\)\)\)\s*return;\s*const finished/);
});

test('the order\'s stamps survive storage that fails or holds rubbish (TASK-0735)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const body = (name) => { const s = renderer.indexOf(`function ${name}(`); return renderer.slice(s, renderer.indexOf('\n}\n', s) + 3); };
  const load = (storage) => {
    const box = vm.createContext({ localStorage: storage, PROJECT_CHANGES_KEY: 'k' });
    vm.runInContext(`${body('loadProjectChanges')}\n${body('saveProjectChanges')}\nglobalThis.__m = loadProjectChanges(); globalThis.__save = () => { projectChanges = __m; saveProjectChanges(); }; var projectChanges;`, box);
    return box;
  };
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const b = load(broken);
  assert.equal(b.__m.size, 0);
  b.__save();   // does not throw
  const kept = {};
  const store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  kept.k = JSON.stringify({ ws1: { key: { ahead: 2 }, at: 5 }, ws2: { at: 'x' }, ws3: null });
  const ok = load(store);
  assert.deepEqual([...ok.__m.keys()], ['ws1'], 'a damaged entry was loaded');
  kept.k = '{not json';
  assert.equal(load(store).__m.size, 0);
});
