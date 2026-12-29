// The projects panel (FEAT-0169 / TASK-0715, DES-0017 plate 1).
//
// Runs the built worker-cards.js and project-health.js the way the renderer
// loads them, and the built `paintAttention`, `buildAttentionRow`,
// `buildApprovalRow`, `cardRow` and `attentionFingerprint` against a DOM just
// big enough for them. Each test fails when one promise breaks:
//
// - a permission prompt sits in its project's card in place of the line of
//   the worker that asks, naming the worker, what it wants and how long it
//   has waited (TASK-0739); one with no card keeps a row of its own first,
//   with its project; the heading is not "Needs you", and "N finished today ·
//   sessions ›" stays under the cards;
// - a card's lines (TASK-0737): the name and the total cost; each worker's
//   dot and a few words, or a live session's state with no workers; the
//   health line on one line, git at its right; the since-line, need you
//   first;
// - each part opens its own page: the cost the session's page, main the
//   terminal, an agent the overview with its card selected, CI and tests the
//   Tests page, the issues that wait on your check the overview (TASK-0810),
//   git and the since-line History;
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
  click() { this.fire('click'); }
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
  const temperature = await fs.readFile(path.join(dist, 'cache-temperature.js'), 'utf-8');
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
    drawWorkerCards: () => { ctx.log.push(`cards ${JSON.stringify(ctx.contextSelection)} ${JSON.stringify(ctx.workerPick)}`); },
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
  // The real `cardWarm` (TASK-0814), asking the stub `cacheTemperature` the
  // cases below set, so the warm pulse follows the temperature they choose.
  vm.runInContext(`${temperature}\ncacheTemperature = () => 'warm';\n`, ctx);
  vm.runInContext(`${workers}\n${health}\n`
    + 'var activeId = "ws1"; var stripSession = null; var stripActivity = null; var stripSessionWs = null;\n'
    + 'var workspaces = [{ id: "ws1", name: "project-os-cockpit" }, { id: "ws2", name: "your-trainer" }];\n'
    + 'var agentStates = new Map(); var fleetHealth = new Map(); var approvalsByWs = new Map();\n'
    + 'var projectChanges = new Map(); var saved = 0; function saveProjectChanges() { saved += 1; }\n'
    + 'var contextSelection = { worker: "main", note: null }; var workerPick = null;\n'
    + 'var attentionPanel = document.createElement("div");\n'
    // The free line has its own tests (free-line.test.mjs, TASK-0852).
    + 'function currentFreeLine() { return null; }\n'
    + ['sessionForCards', 'cardRow', 'cardHealth', 'cardPart', 'buildAttentionRow', 'approvalCardText', 'buildApprovalRow',
      'liveApprovalRows', 'paintAttention', 'attentionFingerprint', 'attentionEntries', 'noteProjectChanges'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildAttentionRow, buildApprovalRow, paintAttention, attentionFingerprint, cardRow, attentionEntries };', ctx);
});

function reset() {
  ctx.log.length = 0;
  ctx.finished = 0;
  vm.runInContext('activeId = "ws1"; stripSession = null; stripSessionWs = null; fleetHealth.clear(); approvalsByWs.clear(); agentStates.clear(); projectChanges.clear(); contextSelection = { worker: "main", note: null }; workerPick = null;', ctx);
}
const card = (over = {}) => ({ workspaceId: 'ws2', name: 'your-trainer', kind: 'project', message: 'Codex · turn finished — review · 6m', ts: '', ...over });

test('a prompt sits in its card in place of its worker, one with no card keeps its own row, and finished today stays (TASK-0739)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ session: SESSION }) });
  ctx.approvalsByWs.set('ws2', [
    { approval_id: 'p1', session_id: 's1', agent_id: 'a1', tool: 'Bash', status: 'open',
      prompt: 'python3 tools/scripts/sync-snapshot.py', ts: new Date(Date.now() - 40_000).toISOString() },
    // Another session in the same project: no worker on this card is it.
    { approval_id: 'p9', session_id: 's9', tool: 'Write', status: 'handed-to-terminal', prompt: 'lib/x.dart', ts: new Date().toISOString() },
  ]);
  // ws1 has no card.
  ctx.approvalsByWs.set('ws1', [{ approval_id: 'p5', session_id: 's5', tool: 'Bash', status: 'open', prompt: 'ls', ts: new Date().toISOString() }]);
  ctx.finished = 4;
  ctx.__t.paintAttention([card()]);
  const scroll = ctx.attentionPanel.children[0];
  const [head, alone, row, foot] = scroll.children;
  assert.equal(scroll.children.length, 4);
  assert.equal(head.textContent, 'Projects');
  assert.ok(row.className.includes('ws-attention-row'));
  assert.equal(foot.text(), '4 finished todaysessions ›');

  // The prompt with no card: a row of its own, first, naming its project.
  assert.ok(alone.className.includes('ws-approval-row'));
  assert.equal(alone.children[1].className, 'ws-approval-name');
  assert.equal(alone.children[1].textContent, 'project-os-cockpit');

  // In the card: main's line, then the planner's prompt where its line was,
  // then the prompt that matches no worker.
  const lines = row.find('ws-attention-workers')[0].children;
  assert.deepEqual(lines.map((c) => [c.className, c.dataset.approvalId ?? c.text()]), [
    ['ws-card-worker ws-card-link', 'main editing FEAT-0163.md'],
    ['ws-approval-row status-open', 'p1'],
    ['ws-approval-row status-handed-to-terminal', 'p9'],
  ]);
  const prompt = lines[1];
  const headLine = prompt.find('ws-approval-head')[0];
  assert.equal(headLine.children[0].className, 'ws-approval-dot', 'the prompt took the card\'s dot class');
  assert.equal(headLine.find('ws-approval-title')[0].textContent, 'planner wants to run');
  assert.match(headLine.find('ws-approval-waited')[0].textContent, /^(39|40|41) s$/);
  // No project name in its card, and no IDs: the head, the command whole, the answer.
  assert.deepEqual(prompt.children.map((c) => c.className), ['ws-approval-head', 'ws-approval-cmd', 'ws-approval-meta']);
  assert.equal(prompt.children[1].textContent, 'python3 tools/scripts/sync-snapshot.py');
  assert.doesNotMatch(row.text(), /session|subagent|\bs1\b|\ba1\b/);
  assert.equal(prompt.find('ws-approval-approve').length, 1);
  assert.equal(prompt.find('ws-approval-deny').length, 1);
  assert.equal(lines[2].find('ws-approval-note').length, 1);
  // A click in a prompt stays in it; on its own row it has nothing to stop.
  assert.equal(prompt.fire('click'), true, 'a click in a prompt also opened the card\'s page');
  assert.equal(alone.fire('click'), false);

  // The prompt for main takes main's line; an agent the session has not listed yet is "a subagent".
  ctx.approvalsByWs.set('ws2', [{ approval_id: 'p2', session_id: 's1', tool: 'Write', status: 'open', prompt: 'x' }]);
  const mainHeld = ctx.__t.buildAttentionRow(card(), ctx.approvalsByWs.get('ws2')).find('ws-attention-workers')[0].children;
  assert.deepEqual(mainHeld.map((c) => c.className.split(' ')[0]), ['ws-approval-row', 'ws-card-worker']);
  assert.equal(mainHeld[0].find('ws-approval-title')[0].textContent, 'main wants to use Write');
  const unknown = ctx.__t.buildApprovalRow('ws2', { approval_id: 'p3', session_id: 's1', agent_id: 'zz', tool: 'Bash', status: 'open', prompt: 'x' });
  assert.equal(unknown.find('ws-approval-title')[0].textContent, 'a subagent wants to run');

  // A card with no workers still carries its prompt.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts() });
  const bare = ctx.__t.buildAttentionRow(card(), ctx.approvalsByWs.get('ws2'));
  assert.equal(bare.find('ws-attention-workers')[0].children[0].dataset.approvalId, 'p2');
});

test('the card\'s main area is not a button, so a prompt\'s buttons can sit in it, and a key opens it (TASK-0739)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts() });
  const main = ctx.__t.buildAttentionRow(card()).find('ws-attention-main')[0];
  assert.equal(main.tag, 'div');
  assert.equal(main.attributes.role, 'button');
  assert.equal(main.tabIndex, 0);
  const key = (k, target = main) => { let stopped = false; for (const fn of main.listeners.keydown) fn({ key: k, target, preventDefault: () => { stopped = true; } }); return stopped; };
  for (const k of ['Enter', ' ']) {
    ctx.log.length = 0;
    assert.equal(key(k), true);
    await tick(); await tick();
    assert.deepEqual(ctx.log, ['open ws2', 'nav ~overview'], `${JSON.stringify(k)} did not open the card`);
  }
  // Another key, or Enter on a button inside the card, is left alone.
  ctx.log.length = 0;
  assert.equal(key('a'), false);
  assert.equal(key('Enter', {}), false);
  await tick();
  assert.deepEqual(ctx.log, []);
});

test('a card has its lines: name and cost; each worker; health on one line; since-line (TASK-0737)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', dirty: 2, ahead: 25, remoteKind: 'backup', facts: facts({ session: SESSION }) });
  const row = ctx.__t.buildAttentionRow(card({ since: '1 need you · 3 status changes · since 2h ago' }));
  const body = row.find('ws-attention-body')[0];
  const [top, workers, health, since] = body.children;
  assert.equal(top.find('ws-attention-name')[0].textContent, 'your-trainer');
  assert.equal(top.find('ws-card-cost')[0].textContent, '$47.25');
  assert.equal(top.find('ws-card-dot').length, 0, 'the worker dots are back on line 1');
  // Each worker: its dot in its colour, beside its own few words.
  assert.equal(workers.className, 'ws-attention-workers');
  assert.deepEqual(workers.children.map((w) => [w.children[0].dataset.colour, w.children[1].textContent]), [
    ['main', 'main editing FEAT-0163.md'], ['planner', 'planner thinking'],
  ]);
  // CI and tests at the left, git at the right, each a group of its own.
  assert.deepEqual(health.children.map((g) => [g.className, g.children.map((c) => [c.className, c.textContent])]), [
    ['ws-health-left', [['ws-health-ci ws-card-link', '✓ CI'], ['ws-health-tests ws-card-link', '✓ tests 2358/2358']]],
    ['ws-health-git', [['ws-health-dirty ws-card-link', '2 not committed'], ['ws-health-ahead ws-card-link', '25 not pushed']]],
  ]);
  assert.equal(since.textContent, '1 need you · 3 status changes · since 2h ago');
  // The dismiss is still the card's last child, shown on hover.
  assert.equal(row.children.at(-1).className, 'ws-attention-dismiss');

  // Git alone: no empty left group. A restart part stays at the left.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 3, remoteKind: 'backup', facts: facts({ ci: null, tests: null }) });
  assert.deepEqual(ctx.__t.buildAttentionRow(card()).find('ws-attention-health')[0].children.map((c) => c.className), ['ws-health-git']);
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', ahead: 3, remoteKind: 'backup', facts: facts({ ci: null, tests: null, sidecarStale: true }) });
  assert.deepEqual(ctx.__t.buildAttentionRow(card()).find('ws-attention-health')[0].children.map((g) => [g.className, g.children[0].className]), [
    ['ws-health-left', 'ws-health-restart'], ['ws-health-git', 'ws-health-ahead ws-card-link'],
  ]);

  // No workers and no live session: no line 2 at all, and an empty dot.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts() });
  const quiet = ctx.__t.buildAttentionRow(card());
  assert.equal(quiet.find('ws-attention-msg').length, 0, '"no agent yet" took a line');
  assert.equal(quiet.find('ws-attention-workers').length, 0);
  assert.equal(quiet.find('ws-card-cost').length, 0);
  assert.ok(!/agent-/.test(quiet.className));
  // A live session with no workers on record says its state.
  ctx.agentStates.set('ws2', { state: 'busy', ts: new Date().toISOString() });
  const busy = ctx.__t.buildAttentionRow(card());
  assert.ok(busy.classList.contains('agent-busy'));
  assert.equal(busy.find('ws-attention-msg')[0].textContent, 'Codex · turn finished — review · 6m');
  // A waiting card always says why it is there.
  ctx.agentStates.clear();
  assert.equal(ctx.__t.buildAttentionRow(card({ kind: 'waiting' })).find('ws-attention-msg').length, 1);
  // No sidecar: nothing unknown is drawn.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: { live: false, ci: null, tests: null, sidecarStale: null, session: null, sessionKnown: false, readAt: 0 } });
  assert.equal(ctx.__t.buildAttentionRow(card()).find('ws-attention-health').length, 0);
});

test('the dot follows the session however long it has waited; no seen line and no ring (TASK-0743, TASK-0741)', async () => {
  reset();
  const dotOf = (over = {}, kind) => {
    const row = ctx.__t.buildAttentionRow(card(kind ? { kind } : {}));
    const m = row.className.match(/agent-[a-z-]+/)?.[0];
    return !m || m === 'agent-idle' ? 'grey' : m;   // idle has no colour of its own
  };
  // No sidecar: the workers from the last reading, and no seen line.
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ live: false, readAt: Date.now() - 25 * 60_000, session: SESSION }) });
  const kept = ctx.__t.buildAttentionRow(card());
  assert.equal(kept.find('ws-card-seen').length, 0, 'the seen line is back');
  assert.doesNotMatch(kept.text(), /seen/);
  assert.ok(!kept.find('ws-attention-dot')[0].classList.contains('is-kept'), 'the ring is back');
  const saved = ctx.cacheTemperature;
  try {
    for (const temp of ['warm', 'cold']) {
      ctx.cacheTemperature = () => temp;
      for (const state of ['busy', 'waiting', 'needs-input']) {
        ctx.agentStates.set('ws2', { state, ts: new Date().toISOString() });
        assert.equal(dotOf(), `agent-${state}`, `${state} while ${temp}`);
        // Marked warm, so an amber dot pulses, exactly while the session is warm (TASK-0745).
        assert.equal(ctx.__t.buildAttentionRow(card()).classList.contains('agent-warm'), temp === 'warm', `${state} warm while ${temp}`);
      }
      for (const state of ['done', 'error']) {
        ctx.agentStates.set('ws2', { state, ts: new Date().toISOString() });
        assert.equal(dotOf(), temp === 'warm' ? `agent-${state}` : 'grey', `${state} while ${temp}`);
      }
      ctx.agentStates.set('ws2', { state: 'idle', ts: new Date().toISOString() });
      assert.equal(dotOf(), 'grey', `idle while ${temp}`);
    }
    // A busy state that decayed is idle: grey.
    ctx.agentStates.set('ws2', { state: 'idle', decayed_from: 'busy', ts: new Date().toISOString() });
    assert.equal(dotOf(), 'grey');
    ctx.cacheTemperature = () => 'warm';
    assert.ok(!ctx.__t.buildAttentionRow(card()).classList.contains('agent-warm'), 'a decayed state is warm');
    ctx.cacheTemperature = () => 'cold';
    // A running sidecar that says no session is live wins over an old state…
    ctx.agentStates.set('ws2', { state: 'waiting', ts: new Date().toISOString() });
    ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ session: null }) });
    assert.equal(dotOf(), 'grey', 'a dead session\'s state file coloured the dot');
    // …not over a warm one, newer than its last reading.
    ctx.cacheTemperature = () => 'warm';
    assert.equal(dotOf(), 'agent-waiting');
    ctx.cacheTemperature = () => 'cold';
    // …but not one that could not read the session.
    ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ session: null, sessionKnown: false }) });
    assert.equal(dotOf(), 'agent-waiting');
    ctx.agentStates.clear();
    assert.equal(dotOf(), 'grey');
  } finally {
    ctx.cacheTemperature = saved;
  }
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  assert.ok(!css.includes('.ws-card-seen'));
  assert.ok(!css.includes('is-kept'), 'the ring rule is back');
});

const clickOn = async (el) => { const stopped = el.fire('click'); await tick(); await tick(); return stopped; };

test('each part of a card opens its own page, in that card\'s project (TASK-0737)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', dirty: 2, ahead: 25, remoteKind: 'backup', facts: facts({ session: SESSION }) });
  const row = ctx.__t.buildAttentionRow(card({ since: '1 need you · since 2h ago' }));
  const go = async (el) => {
    ctx.log.length = 0;
    assert.equal(await clickOn(el), true, 'the click also reached the card');
    return [...ctx.log];
  };
  assert.deepEqual(await go(row.find('ws-card-cost')[0]), ['open ws2', 'nav ~session/s1']);
  assert.deepEqual(await go(row.find('ws-health-ci')[0]), ['open ws2', 'nav ~tests']);
  assert.deepEqual(await go(row.find('ws-health-tests')[0]), ['open ws2', 'nav ~tests']);
  assert.deepEqual(await go(row.find('ws-health-dirty')[0]), ['open ws2', 'nav ~history']);
  assert.deepEqual(await go(row.find('ws-health-ahead')[0]), ['open ws2', 'nav ~history']);
  assert.deepEqual(await go(row.find('ws-attention-since')[0]), ['open ws2', 'nav ~history']);
  // main: the terminal, with main selected.
  const [mainEl, planner] = row.find('ws-card-worker');
  assert.deepEqual(await go(mainEl), ['open ws2', 'cards {"worker":"main","note":null} null', 'terminal']);
  // An agent: the overview, its card picked for when its project's cards arrive.
  assert.deepEqual(await go(planner), ['open ws2', 'cards {"worker":"main","note":null} {"wsId":"ws2","key":"a1"}', 'nav ~overview']);
  // Each says where it goes on hover.
  assert.match(planner.title, /^planner: .*\nShows its note in the right pane\.$/);
  assert.match(mainEl.title, /Opens the terminal\.$/);
  assert.match(row.find('ws-card-cost')[0].title, /Opens the session's page\.$/);
  // The open project is not opened again.
  vm.runInContext('activeId = "ws2"', ctx);
  assert.deepEqual(await go(row.find('ws-health-ci')[0]), ['nav ~tests']);
  // The card itself still opens the overview.
  vm.runInContext('activeId = "ws1"', ctx);
  ctx.log.length = 0;
  row.find('ws-attention-main')[0].fire('click');
  await tick(); await tick();
  assert.deepEqual(ctx.log, ['open ws2', 'nav ~overview']);
});

test('restart, and a cost with no session, open nothing of their own', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ sidecarStale: true, session: { ...SESSION, session_id: undefined } }) });
  const row = ctx.__t.buildAttentionRow(card());
  const restart = row.find('ws-health-restart')[0];
  assert.ok(!restart.classList.contains('ws-card-link'));
  assert.match(restart.title, /Restart the cockpit/);
  const cost = row.find('ws-card-cost')[0];
  assert.ok(!cost.classList.contains('ws-card-link'));
  assert.equal(cost.fire('click'), false);
});

test('a failed CI run is the red ✕ on the health line, with no left edge; the open project the blue outline (TASK-0728)', async () => {
  reset();
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', facts: facts({ ci: { state: 'failed', glyph: '✕', text: 'CI link-check · 6 h', bad: true, url: 'https://github.com/x' } }) });
  const red = ctx.__t.buildAttentionRow(card());
  assert.ok(!/ci-failed|status-/.test(red.className), 'a coloured left edge is back');
  assert.equal(red.children[0].children[0].className, 'ws-attention-dot', 'the dot is not back');
  assert.ok(!red.classList.contains('is-open'));
  const ci = red.find('ws-health-ci')[0];
  assert.equal(ci.className, 'ws-health-ci is-bad ws-card-link');
  assert.equal(ci.textContent, '✕ CI · 6 h');
  assert.equal(ci.title, 'CI link-check · 6 h · https://github.com/x. Opens the Tests page.');

  ctx.fleetHealth.set('ws1', { workspaceId: 'ws1', facts: facts() });
  const open = ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1', name: 'project-os-cockpit' }));
  assert.ok(open.classList.contains('is-open'));

  // The open project's card reads the right pane's session, not the fleet's older one.
  vm.runInContext('stripSession = ' + JSON.stringify(SESSION) + '; stripSessionWs = "ws1";', ctx);
  assert.equal(ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1' })).find('ws-card-dot').length, 2);
  // Not while the right pane still holds another project's session, just
  // after this one was opened: the fleet's row, which has none (TASK-0742).
  vm.runInContext('stripSessionWs = "ws2";', ctx);
  assert.equal(ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1' })).find('ws-card-dot').length, 0, 'the open card showed the previous project\'s session');
  vm.runInContext('stripSessionWs = null;', ctx);
  assert.equal(ctx.__t.buildAttentionRow(card({ workspaceId: 'ws1' })).find('ws-card-dot').length, 0);
  vm.runInContext('stripSessionWs = "ws1";', ctx);
  assert.equal(ctx.__t.cardRow('ws2').facts.session, null, 'another project borrowed the open one\'s session');
});

test('a card with no active session has the rail icon\'s grey dot; a live one keeps its colour (TASK-0740)', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const rule = (sel) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*-]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`))?.[1] ?? '';
  const grey = rule('.ws-square .ws-dot').match(/background: ([^;]+);/)?.[1];
  assert.equal(grey, 'var(--text-faint)');
  assert.match(rule('.ws-attention-dot'), new RegExp(`background: ${grey.replace(/[()-]/g, (c) => `\\${c}`)};`));
  for (const [state, colour] of [['busy', '--accent-link'], ['waiting', '--severity-medium'], ['needs-input', '--severity-critical'], ['done', '--status-done']]) {
    assert.match(css, new RegExp(`\\.ws-attention-row\\.agent-${state} \\.ws-attention-dot \\{ background: var\\(${colour}\\); \\}`), state);
  }
});

test('a digest the sidecar reports as unavailable keeps the last since-line (TASK-0742)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('async function refreshDigests(');
  const src = renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  let answer;
  const box = vm.createContext({
    digests: new Map([['ws1', { transitions: 144, needsYou: 3, seenAt: 's', computedAt: 'c' }]]),
    sidecarUrls: new Map([['ws1', 'http://x']]),
    digestFetchAt: 0, DIGEST_MIN_INTERVAL_MS: 30_000, Date,
    fetch: async () => ({ ok: true, json: async () => answer }),
  });
  vm.runInContext(`${src}\nglobalThis.refresh = refreshDigests;`, box);
  answer = { available: false };
  await box.refresh(true);
  assert.deepEqual({ ...box.digests.get('ws1') }, { transitions: 144, needsYou: 3, seenAt: 's', computedAt: 'c' }, 'an unavailable digest wiped the counts');
  answer = { available: true, transition_count: 145, needs_you_count: 2, seen_at: 's', computed_at: 'd' };
  await box.refresh(true);
  assert.equal(box.digests.get('ws1').transitions, 145);
});

test('each card\'s last since-line counts survive a restart, and bad storage changes nothing (TASK-0744)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const fn = (name) => { const a = renderer.indexOf(`function ${name}(`); return renderer.slice(a, renderer.indexOf('\n}\n', a) + 3); };
  const store = {};
  const box = (stored, failing = false) => {
    if (stored !== undefined) store['cockpit.cardDigests'] = stored;
    const ctx2 = vm.createContext({
      localStorage: {
        getItem: (k) => { if (failing) throw new Error('no'); return store[k] ?? null; },
        setItem: (k, v) => { if (failing) throw new Error('no'); store[k] = v; },
      },
      digests: new Map(), fleetHealth: new Map(), JSON,
    });
    vm.runInContext(`${fn('digestFor')}${fn('loadSavedDigests')}${fn('rememberDigest')}`
      + "const SAVED_DIGESTS_KEY = 'cockpit.cardDigests'; const savedDigests = loadSavedDigests();"
      + 'globalThis.t = { digestFor, savedDigests };', ctx2);
    return ctx2;
  };
  const d = { transitions: 10, needsYou: 3, seenAt: 's', computedAt: 'c' };
  // A reading is remembered…
  const first = box('{}');
  first.fleetHealth.set('ws1', { digest: d });
  assert.deepEqual({ ...first.t.digestFor('ws1') }, d);
  // …and after a restart, with no reading yet, it is what the card shows.
  const second = box();
  assert.deepEqual({ ...second.t.digestFor('ws1') }, d, 'the line waited for the first reading');
  // A live reading wins, and is remembered in its turn.
  second.digests.set('ws1', { ...d, needsYou: 2 });
  assert.equal(second.t.digestFor('ws1').needsYou, 2);
  assert.equal(box().t.digestFor('ws1').needsYou, 2);
  // Rubbish, or storage that throws: nothing remembered, nothing breaks.
  assert.equal(box('not json').t.digestFor('ws1'), undefined);
  assert.equal(box('{"ws1": {"transitions": "x"}}').t.digestFor('ws1'), undefined);
  const failing = box(undefined, true);
  failing.fleetHealth.set('ws1', { digest: d });
  assert.deepEqual({ ...failing.t.digestFor('ws1') }, d);
  // A sidecar that says it is ready is asked for its counts at once.
  const ready = renderer.slice(renderer.indexOf("case 'ready': {"), renderer.indexOf("case 'ready': {") + 900);
  assert.match(ready, /sidecarUrls\.set\(p\.workspaceId, p\.url\);[\s\S]*void refreshDigests\(true\)\.then\(\(\) => paintAttention\(attentionEntries\(\)\)\);[\s\S]*if \(p\.workspaceId !== activeId\)/);
});

test('a session reading that lands after a switch is not shown as the new project\'s (TASK-0742)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('async function refreshAgentSnapshot(');
  const src = renderer.slice(start, renderer.indexOf('\n}\n', start));
  assert.match(src, /const ws = activeId;[\s\S]*const snap = await resp\.json\(\);\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*if \(activeId !== ws\)\s*return;\s*lastAgentSnap = snap;/);
  assert.match(renderer, /stripSession = session;\s*stripActivity = activity;\s*stripSessionWs = session \? activeId : null;/);
});

test('amber pulses in the first hour of waiting, red at any age, seen or not; blue is steady (TASK-0745)', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  // Every rule for the selector, joined: the colour and the pulse are separate rules.
  const rule = (sel) => Array.from(css.matchAll(new RegExp(`(?:^|\\n)${sel.replace(/[.*-]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join(' ');
  assert.match(rule('.ws-attention-row.agent-waiting.agent-warm .ws-attention-dot'), /animation: ws-waiting-pulse 1\.4s ease-in-out infinite;/);
  assert.doesNotMatch(rule('.ws-attention-row.agent-waiting .ws-attention-dot'), /animation/, 'amber pulses at any age');
  assert.match(rule('.ws-attention-row.agent-needs-input .ws-attention-dot'), /animation: ws-needs-input-pulse 0\.9s ease-in-out infinite;/);
  assert.doesNotMatch(css, /\.ws-attention-row\.agent-needs-input\.agent-warm/, 'red pulses only while warm');
  assert.doesNotMatch(css, /\.ws-attention-row\.agent-busy[^{]*\.ws-attention-dot \{[^}]*animation/, 'blue pulses');
  // Looking at the project's terminal no longer stops a card's pulse; the rail keeps its own rule.
  assert.ok(!/\.ws-attention-row\.acked \.ws-attention-dot/.test(css), 'a seen card stops pulsing');
  assert.match(css, /\.ws-square\.acked \.ws-dot \{ animation: none !important; \}/);
  // Reduce motion stops them all.
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.ws-attention-dot \{ animation: none !important; \}/);
});

test('the line above the Projects panel drags it taller and shorter, within limits, and remembers (TASK-0747)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const fn = (name) => { const a = renderer.indexOf(`function ${name}(`); return renderer.slice(a, renderer.indexOf('\n}\n', a) + 3); };
  const consts = renderer.slice(renderer.indexOf("const PROJECTS_HEIGHT_KEY"), renderer.indexOf('function clampProjectsHeight('));
  const start = renderer.slice(renderer.indexOf('{\n    const stored = loadStoredWidth(PROJECTS_HEIGHT_KEY'), renderer.indexOf("attachProjectsSplitter($('#splitter-projects'));"));
  assert.ok(consts.includes('TREE_HEIGHT_MIN') && start.includes('setProjectsHeight(stored)'), 'the start-up block moved');
  const boot = (stored, failing = false) => {
    const store = stored === undefined ? {} : { 'cockpit:projects-height': stored };
    const listeners = {}; const docListeners = {};
    const classes = new Set(); const props = {};
    const panel = {
      classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
      style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } },
      getBoundingClientRect: () => ({ height: 200 }),
      parentElement: { getBoundingClientRect: () => ({ height: 700 }) },
    };
    const el = { classList: { add() {}, remove() {} }, addEventListener: (k, f) => { listeners[k] = f; } };
    const ctx2 = vm.createContext({
      attentionPanel: panel, Math, String, parseInt, Number,
      localStorage: {
        getItem: (k) => { if (failing) throw new Error('no'); return store[k] ?? null; },
        setItem: (k, v) => { if (failing) throw new Error('no'); store[k] = v; },
        removeItem: (k) => { if (failing) throw new Error('no'); delete store[k]; },
      },
      document: { addEventListener: (k, f) => { docListeners[k] = f; }, removeEventListener: (k) => { delete docListeners[k]; } },
    });
    vm.runInContext(`${consts}${fn('clampProjectsHeight')}${fn('setProjectsHeight')}${fn('attachProjectsSplitter')}${fn('loadStoredWidth')}${start}attachProjectsSplitter(globalThis.el);`, Object.assign(ctx2, { el }));
    const drag = (dy) => {
      listeners.mousedown({ clientY: 500, preventDefault() {} });
      docListeners.mousemove({ clientY: 500 + dy });
      docListeners.mouseup();
      assert.equal(docListeners.mousemove, undefined, 'the drag outlived the release');
    };
    return { store, classes, props, drag, dblclick: () => listeners.dblclick() };
  };
  // Nothing stored: the panel follows its cards.
  const a = boot();
  assert.ok(!a.classes.has('has-height'));
  // Up 80 px from 200: 280, held and remembered.
  a.drag(-80);
  assert.equal(a.props['--projects-height'], '280px');
  assert.ok(a.classes.has('has-height'));
  assert.equal(a.store['cockpit:projects-height'], '280');
  // Down is shorter; never under 60, never leaving the tree under 96 of the pane's 700.
  a.drag(50); assert.equal(a.props['--projects-height'], '150px');
  a.drag(1000); assert.equal(a.props['--projects-height'], '60px');
  a.drag(-1000); assert.equal(a.props['--projects-height'], '604px');
  // A restart keeps it.
  const b = boot('604');
  assert.equal(b.props['--projects-height'], '604px');
  assert.ok(b.classes.has('has-height'));
  // A double-click forgets it, and the panel follows its cards again.
  b.dblclick();
  assert.ok(!b.classes.has('has-height'));
  assert.equal(b.props['--projects-height'], undefined);
  assert.equal(b.store['cockpit:projects-height'], undefined);
  // Rubbish, a height under the floor, or storage that throws: the panel follows its cards, and a drag still works.
  for (const bad of ['abc', '12']) assert.ok(!boot(bad).classes.has('has-height'), bad);
  const c = boot(undefined, true);
  c.drag(-20);
  assert.equal(c.props['--projects-height'], '220px');
});

test('the divider straddles the panel\'s top line, shows only with the panel, and the tree keeps 96 px (TASK-0747)', async () => {
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  const html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  assert.match(html, /<div id="splitter-projects" class="splitter-projects"[^>]*><\/div>\s*<div id="ws-attention"/, 'the divider is not just above the panel');
  const rule = (sel) => Array.from(css.matchAll(new RegExp(`(?:^|\\n)${sel.replace(/[.*+()-]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`, 'g')), (m) => m[1]).join(' ');
  assert.match(rule('.splitter-projects'), /cursor: row-resize;[\s\S]*/);
  assert.match(rule('.splitter-projects'), /margin: -3px 0;/);
  assert.match(css, /\.splitter-projects:has\(\+ \.ws-attention\[hidden\]\) \{ display: none; \}/);
  const held = rule('.ws-attention.has-height');
  assert.match(held, /height: var\(--projects-height\);/);
  assert.match(held, /min-height: 60px;/);
  assert.match(held, /max-height: calc\(100% - 96px\);/);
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

test('the since-line says what needs you first, so the end of the line is the part cut (TASK-0737)', async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('function sinceLine(');
  const box = vm.createContext({ relativeTime: () => '2h ago' });
  vm.runInContext(`${renderer.slice(start, renderer.indexOf('\n}\n', start) + 3)}\nglobalThis.__since = sinceLine;`, box);
  const d = (needsYou, transitions, seenAt = '2026-10-27T10:00:00Z') => box.__since({ needsYou, transitions, seenAt, computedAt: '' });
  assert.equal(d(2, 14), '2 need you · 14 status changes · since 2h ago');
  assert.equal(d(0, 1), '1 status change · since 2h ago');
  assert.equal(d(1, 0, '1970-01-01T00:00:00Z'), '1 need you · since first run');
  assert.equal(d(0, 0), '');
  assert.equal(box.__since(undefined), '');
});

test('each card has a line around it, 6 px from the next, and the open one a blue border (TASK-0738)', async () => {
  const css = (await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (sel) => {
    const m = new RegExp(`(?:^|\\})\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm').exec(css);
    assert.ok(m, `no rule for ${sel}`);
    return m[1];
  };
  // A permission prompt stays a plain row (TASK-0670); approval-card.test.mjs holds that.
  assert.match(rule('.ws-attention-row'), /border: 1px solid var\(--border\);/, 'a project card has no line');
  assert.match(rule('.ws-attention-row'), /border-radius: 8px;/);
  assert.match(rule('.ws-attention-scroll'), /gap: 6px;/);
  assert.match(css, /\.ws-attention-row\.is-open,\s*\.ws-attention-row\.is-open:hover \{ border-color: var\(--accent-link\); box-shadow: 0 0 0 1px var\(--accent-link\); \}/);
  assert.doesNotMatch(css, /\.ws-attention-row\.is-open \{ outline/, 'the old outline is back over the border');
});


test('the issues that wait on your check sit at the left after tests and open the overview (TASK-0810)', async () => {
  reset();
  const checks = { total: 2, ids: ['ISS-0364', 'ISS-0399'], text: '2 checks for you' };
  ctx.fleetHealth.set('ws2', { workspaceId: 'ws2', dirty: 2, remoteKind: 'backup', facts: facts({ checks }) });
  const row = ctx.__t.buildAttentionRow(card());
  const [left] = row.find('ws-attention-health')[0].children;
  assert.deepEqual(left.children.map((c) => [c.className, c.textContent]), [
    ['ws-health-ci ws-card-link', '✓ CI'], ['ws-health-tests ws-card-link', '✓ tests 2358/2358'],
    ['ws-health-checks ws-card-link', '2 checks for you'],
  ]);
  const part = row.find('ws-health-checks')[0];
  assert.match(part.title, /ISS-0364, ISS-0399 wait on your check by hand\. Opens the overview\./);
  ctx.log.length = 0;
  assert.equal(await clickOn(part), true);
  assert.deepEqual([...ctx.log], ['open ws2', 'nav ~overview']);
});

test('the 30-second tick repaints a card whose warm pulse no longer matches its session (TASK-0814)', async () => {
  // Going cold keeps a waiting session's card (TASK-0743), so the list of
  // cards is the same either side of the hour. The tick must compare each
  // card's pulse too, or a cold session's amber dot pulses on.
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('function tickTemperatures(');
  assert.ok(start >= 0, 'tickTemperatures is not in renderer.js');
  const body = renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  const temperature = await fs.readFile(path.join(dist, 'cache-temperature.js'), 'utf-8');
  const row = (ws, warm) => {
    const el = new FakeEl('div');
    el.className = `ws-attention-row agent-waiting${warm ? ' agent-warm' : ''}`;
    el.dataset.wsId = ws;
    return el;
  };
  const t = vm.createContext({ painted: 0 });
  vm.runInContext(`${temperature}\n${body}\n`
    + 'var CSS = { escape: (s) => s }; var agentStates = new Map(); var workspaces = []; var listEl = { querySelector: () => null };\n'
    + 'var rows = []; var attentionPanel = { querySelectorAll: () => rows };\n'
    + 'function attentionEntries() { return rows.map((r) => ({ workspaceId: r.dataset.wsId })); }\n'
    + 'function refreshAttention() { painted += 1; }\n'
    + 'function applyAgentStateToSquare() {}\n'
    + 'globalThis.__tick = tickTemperatures; globalThis.__set = (r, s) => { rows = r; agentStates = s; };', t);
  const ago = (ms) => new Date(Date.now() - ms).toISOString();
  // Waiting two hours, still marked warm: repainted.
  t.__set([row('ws2', true)], new Map([['ws2', { state: 'waiting', ts: ago(2 * 3600_000) }]]));
  t.__tick();
  assert.equal(t.painted, 1, 'a cold session kept its warm pulse');
  // Waiting two hours and steady, or ten minutes and pulsing: nothing to do.
  t.__set([row('ws2', false)], new Map([['ws2', { state: 'waiting', ts: ago(2 * 3600_000) }]]));
  t.__tick();
  t.__set([row('ws2', true)], new Map([['ws2', { state: 'waiting', ts: ago(10 * 60_000) }]]));
  t.__tick();
  assert.equal(t.painted, 1, 'the tick repainted a card that was right');
});

