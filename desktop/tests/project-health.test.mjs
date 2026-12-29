// Each project's health line, workers and cost (FEAT-0169 / TASK-0714).
//
// Runs the built ipc/project-facts.js as a module with a stand-in fetcher,
// and the built worker-cards.js and project-health.js the way the renderer
// loads them. Each test fails when one promise breaks:
//
// - a project's sidecar facts are read from its project row, runtime and
//   state routes, and nothing else;
// - a sidecar older than its code says "restart to update";
// - an unreachable sidecar, or a project with none, gives unknowns that the
//   card leaves out, never zeros; a state route that fails is told apart
//   from a session that is not running;
// - a card's record carries its workers with their colours, a few words
//   each and what a click selects, their total cost and session, and the
//   health line in DES-0017's order, in short words with the long form on
//   hover (TASK-0737);
// - the facts reach the renderer on the fleet-health payload, refreshed on
//   their own clock, and only a change is sent;
// - the open issues that wait on your check are read from the project row,
//   kept and saved with the other facts, and say "N checks for you" after CI
//   and tests, the IDs on hover; a new one brings a dismissed card back, and
//   they do not earn a card alone (TASK-0810).

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const pf = require(path.join(here, '..', 'dist', 'ipc', 'project-facts.js'));

let ph;
before(async () => {
  const dist = path.join(here, '..', 'dist', 'renderer');
  const workers = await fs.readFile(path.join(dist, 'worker-cards.js'), 'utf-8');
  const health = await fs.readFile(path.join(dist, 'project-health.js'), 'utf-8');
  ph = new Function(`${workers}\n${health}\nreturn { projectHealth, projectChangeKey, stampProjectChange, projectHealthKey, projectEarnsCard };`)();
});

const NOW = Date.parse('2026-10-27T12:00:00Z');
const SESSION = {
  session_id: 's1', live: true, agent: 'claude', state: 'busy', model: 'claude-opus-5-5',
  cost: { total_cost_usd: 44.1, used_percentage: 41 },
  running: { tool: 'Edit', words: 'docs/features/x/FEAT-0163.md', started: '2026-10-27T11:58:00Z' },
  agents: [
    { id: 'a1', type: 'planner', description: 'plan', started: '2026-10-27T11:50:00Z', meters: { context_tokens: 1000, cost_usd: 3.1 } },
  ],
  agents_done: [
    { id: 'a2', type: 'Explore', description: 'look', started: '2026-10-27T11:40:00Z', ended: '2026-10-27T11:45:00Z', meters: { context_tokens: 10, cost_usd: 0.05 } },
  ],
};
const ROW = {
  schema_version: 1,
  health: {
    ci: { state: 'failed', glyph: '✕', text: 'CI link-check · 6 h', bad: true, url: 'https://github.com/x/y/actions/runs/1' },
    tests: { state: 'passing', glyph: '✓', text: 'tests 5/5', bad: false },
  },
};
const fetcher = (answers) => async (url) => {
  const route = url.slice(url.indexOf('/api/cockpit/'));
  fetcher.asked.push(route);
  return route in answers ? answers[route] : null;
};
fetcher.asked = [];
const ALL = { '/api/cockpit/project-row': ROW, '/api/cockpit/runtime': { sidecar_stale: false }, '/api/cockpit/state': { session: SESSION } };

test('a sidecar\'s facts come from its project row, runtime and state, and nothing else', async () => {
  fetcher.asked.length = 0;
  const f = await pf.readProjectFacts('http://127.0.0.1:8770', fetcher(ALL), NOW);
  assert.deepEqual(fetcher.asked.sort(), ['/api/cockpit/project-row', '/api/cockpit/runtime', '/api/cockpit/state']);
  assert.equal(f.live, true);
  assert.deepEqual(f.ci, ROW.health.ci);
  assert.deepEqual(f.tests, ROW.health.tests);
  assert.equal(f.sidecarStale, false);
  assert.equal(f.session, SESSION);
  assert.equal(f.sessionKnown, true);
  assert.equal(f.readAt, NOW);
});

test('a sidecar older than its code says restart to update', async () => {
  const f = await pf.readProjectFacts('http://x', fetcher({ ...ALL, '/api/cockpit/runtime': { sidecar_stale: true } }), NOW);
  assert.equal(f.sidecarStale, true);
  const h = ph.projectHealth({ facts: f }, [], NOW);
  const restart = h.health.at(-1);
  assert.deepEqual([restart.kind, restart.glyph, restart.text, restart.bad], ['restart', '↻', 'restart', false]);
  assert.match(restart.title, /Restart the cockpit/);
  const fresh = ph.projectHealth({ facts: { ...f, sidecarStale: false } }, [], NOW);
  assert.ok(!fresh.health.some((p) => p.kind === 'restart'));
});

test('no sidecar, or one that does not answer, gives unknowns, never zeros', async () => {
  for (const f of [await pf.readProjectFacts(null, fetcher(ALL), NOW), await pf.readProjectFacts('http://x', fetcher({}), NOW)]) {
    assert.deepEqual(f, { live: false, ci: null, tests: null, sidecarStale: null, checks: null, session: null, sessionKnown: false, readAt: NOW });
  }
  // The state route failing is not a session that stopped.
  const noState = await pf.readProjectFacts('http://x', fetcher({ ...ALL, '/api/cockpit/state': null }), NOW);
  assert.equal(noState.live, true);
  assert.equal(noState.session, null);
  assert.equal(noState.sessionKnown, false);
  const stopped = await pf.readProjectFacts('http://x', fetcher({ ...ALL, '/api/cockpit/state': { session: null } }), NOW);
  assert.equal(stopped.sessionKnown, true);
  // A runtime answer without the field is unknown, not fresh.
  assert.equal((await pf.readProjectFacts('http://x', fetcher({ ...ALL, '/api/cockpit/runtime': {} }), NOW)).sidecarStale, null);

  // The card says only what git said; nothing unknown is drawn as 0.
  const h = ph.projectHealth({ dirty: 0, ahead: 0, remoteKind: 'backup', facts: pf.unknownFacts(NOW) }, [], NOW);
  assert.deepEqual(h, { workers: [], cost: '', sessionId: '', back: null, atWork: false, seen: '', heldBy: '', health: [], ciFailed: false });
  assert.deepEqual(ph.projectHealth(undefined, [], NOW).health, []);
});

test('a record from fixtures: workers, cost, session and the health line in order', async () => {
  const facts = await pf.readProjectFacts('http://x', fetcher(ALL), NOW);
  const h = ph.projectHealth({ dirty: 2, ahead: 25, remoteKind: 'backup', facts }, [], NOW);
  // Main and the running planner; the finished Explore has no dot.
  assert.deepEqual(h.workers.map((w) => [w.key, w.name, w.colour, w.main, w.brief]), [
    ['main', 'main', 'main', true, 'editing FEAT-0163'],
    ['a1', 'planner', 'planner', false, 'thinking'],
  ]);
  assert.match(h.workers[0].title, /^main: Edit: docs\/features\/x\/FEAT-0163\.md$/);
  // 44.10 + 3.10 + 0.05: the numbers the worker cards print.
  assert.equal(h.cost, '$47.25');
  assert.equal(h.sessionId, 's1');
  assert.deepEqual(h.health.map((p) => [p.kind, p.glyph, p.text, p.bad]), [
    ['ci', '✕', 'CI · 6 h', true],
    ['tests', '✓', 'tests 5/5', false],
    ['dirty', '', '2 not committed', false],
    ['ahead', '', '25 not pushed', false],
  ]);
  // The long form is on hover: the workflows CI names, and History's sentence.
  assert.match(h.health[0].title, /^CI link-check · 6 h · https:\/\/github\.com\/x\/y\/actions\/runs\/1\. Opens the Tests page\.$/);
  assert.equal(h.health[3].title, '25 commits not pushed. Opens History.');
  assert.equal(h.health[0].url, ROW.health.ci.url);
  assert.equal(h.ciFailed, true);
  // The verb is still the remote kind's.
  assert.equal(ph.projectHealth({ ahead: 3, remoteKind: 'deploy' }, [], NOW).health[0].text, '3 not deployed');
  assert.equal(ph.projectHealth({ ahead: 1, remoteKind: 'backup' }, [], NOW).health[0].text, '1 not pushed');
  // The git words are the card's own, publicationText's (TASK-0715): a remote
  // with no upstream says so, and a row with no git reading yet says nothing.
  const none = ph.projectHealth({ ahead: null, remoteKind: 'backup' }, [], NOW).health[0];
  assert.equal(none.text, 'no upstream');
  assert.equal(none.title, 'No upstream set — nothing can say what is unpublished. Opens History.');
  assert.deepEqual(ph.projectHealth({ remoteKind: 'backup' }, [], NOW).health, []);
  assert.deepEqual(ph.projectHealth({ ahead: null, remoteKind: 'none' }, [], NOW).health, []);
});

test('a held permission prompt is the held worker\'s words', async () => {
  const facts = await pf.readProjectFacts('http://x', fetcher(ALL), NOW);
  const h = ph.projectHealth({ facts }, [{ session_id: 's1', agent_id: 'a1', tool: 'Bash' }], NOW);
  assert.deepEqual(h.workers.map((w) => w.brief), ['editing FEAT-0163', 'waiting for your permission']);
  assert.equal(h.heldBy, 'planner');
  const solo = { ...SESSION, agents: [], agents_done: [] };
  const one = ph.projectHealth({ facts: { ...facts, session: solo } }, [{ session_id: 's1', tool: 'Bash' }], NOW);
  assert.equal(one.workers[0].brief, 'waiting for your permission');
  assert.equal(one.cost, '$44.10');
  const idle = ph.projectHealth({ facts: { ...facts, session: { ...solo, cost: null } } }, [], NOW);
  assert.equal(idle.cost, '', 'no cost reading was drawn as $0.00');
  assert.equal(idle.workers[0].name, 'main');
});

test('a worker\'s words are short: a command is "running a command", a turn over is "ready for a prompt"', async () => {
  const facts = await pf.readProjectFacts('http://x', fetcher(ALL), NOW);
  const main = (session) => ph.projectHealth({ facts: { ...facts, session: { ...SESSION, agents: [], agents_done: [], ...session } } }, [], NOW).workers[0];
  const bash = main({ running: { tool: 'Bash', words: 'grep -n "^let workspaces" desktop/src/renderer/renderer.ts', started: '2026-10-27T11:59:00Z' } });
  assert.equal(bash.brief, 'running a command');
  assert.match(bash.title, /grep -n/, 'the command is not on hover');
  assert.equal(main({ running: { tool: 'Read', words: 'docs/x/FEAT-0169.md', started: '2026-10-27T11:59:00Z' } }).brief, 'reading FEAT-0169');
  assert.equal(main({ running: null, state: 'idle' }).brief, 'ready for a prompt');
  assert.equal(main({ running: null, state: 'waiting' }).brief, 'waiting for you');
  assert.equal(main({ running: null, state: 'busy' }).brief, 'thinking');
});

test('CI on a card: the age of a failed run, "running", or just CI', () => {
  const ci = (over) => ph.projectHealth({ facts: { ...live(), session: null, ci: { ...CI_RED, ...over } } }, [], NOW).health[0].text;
  assert.equal(ci({ text: 'CI Android Tests, link-check · 2 d' }), 'CI · 2 d');
  assert.equal(ci({ text: 'CI link-check' }), 'CI', 'a failed run with no age');
  assert.equal(ci({ state: 'running', glyph: '▶', text: 'CI Android Tests', bad: false }), 'CI running');
  assert.equal(ci({ state: 'passed', glyph: '✓', text: 'CI', bad: false }), 'CI');
});

test('the facts ride the fleet-health payload on their own clock, sent only on a change', async () => {
  const src = await fs.readFile(path.join(here, '..', 'src', 'ipc', 'fleet-health.ts'), 'utf-8');
  assert.match(src, /const facts = projectFacts\.get\(row\.workspaceId\);\s+return \{ \.\.\.row, \.\.\.\(git \?\? \{\}\), \.\.\.\(facts \? \{ facts \} : \{\}\) \};/);
  assert.match(src, /factsTimer = setInterval\(\(\) => \{ void refreshProjectFacts\(\); \}, FACTS_INTERVAL_MS\);/);
  // Sent only on a change, and saved then too (TASK-0729).
  assert.match(src, /if \(changed\) \{\s*notify\?\.\(\);\s*void saveFacts\(\);/);
  const a = pf.unknownFacts(1);
  assert.equal(pf.factsDiffer(a, pf.unknownFacts(2)), false, 'a new read time alone redraws every card');
  assert.equal(pf.factsDiffer(a, { ...a, sidecarStale: true }), true);
  assert.equal(pf.factsDiffer(undefined, a), true);
});

// ---- The last facts, kept (TASK-0729) ----------------------------------

const CI_RED = { state: 'failed', glyph: '✕', text: 'CI link-check · 2 d', bad: true };
const TESTS_OK = { state: 'passing', glyph: '✓', text: 'tests 2/2', bad: false };
const live = (over = {}) => ({ live: true, ci: CI_RED, tests: TESTS_OK, sidecarStale: false, session: SESSION, sessionKnown: true, readAt: NOW, ...over });

test('a project with no sidecar keeps its last facts, not live, and a live read wins', () => {
  const kept = pf.carryFacts(live(), pf.unknownFacts(NOW + 60_000), undefined, NOW + 60_000);
  assert.equal(kept.live, false);
  assert.equal(kept.session, SESSION);
  assert.equal(kept.readAt, NOW, 'the kept facts took the new read time');
  assert.equal(kept.sidecarStale, null, 'restart to update said of a sidecar that is not there');
  assert.deepEqual([kept.ci, kept.tests], [CI_RED, TESTS_OK]);
  const fresh = live({ readAt: NOW + 60_000, session: null });
  assert.equal(pf.carryFacts(kept, fresh, undefined, NOW + 60_000), fresh);
  // Nothing kept and nothing read stays unknown.
  assert.equal(pf.carryFacts(undefined, pf.unknownFacts(NOW), undefined, NOW).live, false);
});

test('a running sidecar\'s facts stay live after one missed read, and go after the second (TASK-0741)', async () => {
  assert.equal(pf.MISSES_BEFORE_NOT_LIVE, 2);
  assert.equal(pf.holdsLive(live(), true, 1), true, 'one miss changed the card');
  assert.equal(pf.holdsLive(live(), true, 2), false, 'two misses kept it live');
  assert.equal(pf.holdsLive(live(), false, 1), false, 'a project with no sidecar was held');
  assert.equal(pf.holdsLive(live({ live: false }), true, 1), false, 'a kept reading was held as live');
  assert.equal(pf.holdsLive(live(), true, 0), false);
  assert.equal(pf.holdsLive(undefined, true, 1), false);
  // The refresh counts the misses per project and skips the held ones.
  const src = await fs.readFile(path.join(here, '..', 'src', 'ipc', 'fleet-health.ts'), 'utf-8');
  assert.match(src, /const missed = hasSidecar && !readNow\.live \? \(missedReads\.get\(id\) \?\? 0\) \+ 1 : 0;\s+if \(missed\) missedReads\.set\(id, missed\); else missedReads\.delete\(id\);\s+if \(holdsLive\(projectFacts\.get\(id\), hasSidecar, missed\)\) continue;/);
  assert.match(src, /return \[ws\.id, !!url, await read\(url\)\] as const;/);
});

test('the cold pass replaces the kept CI and tests, never a live reading', () => {
  const cold = { ci: { state: 'passed', glyph: '✓', text: 'CI', bad: false }, tests: null };
  const kept = pf.carryFacts(live(), pf.unknownFacts(NOW), cold, NOW);
  assert.deepEqual([kept.ci, kept.tests, kept.session], [cold.ci, null, SESSION]);
  assert.equal(pf.carryFacts(undefined, live(), cold, NOW).ci, CI_RED, 'the cold pass overrode a live sidecar');
  // A project never read live still gets the cold pass's CI.
  assert.deepEqual(pf.carryFacts(undefined, pf.unknownFacts(NOW), cold, NOW).ci, cold.ci);
});

test('a kept session older than 12 hours is dropped', () => {
  const later = NOW + pf.SAVED_SESSION_MAX_MS + 1;
  const kept = pf.carryFacts(live(), pf.unknownFacts(later), undefined, later);
  assert.equal(kept.session, null);
  assert.equal(kept.ci, CI_RED, 'the CI went with the session');
});

test('the facts are saved and loaded back as not live', () => {
  const text = pf.savedFactsJson(new Map([['ws1', live()], ['ws2', live({ session: null })]]));
  const back = pf.loadSavedFacts(text, NOW + 60_000);
  assert.deepEqual([...back.keys()], ['ws1', 'ws2']);
  const one = back.get('ws1');
  assert.deepEqual([one.live, one.sidecarStale, one.readAt, one.ci], [false, null, NOW, CI_RED]);
  assert.deepEqual(one.session, SESSION);
  assert.equal(pf.loadSavedFacts(text, NOW + pf.SAVED_SESSION_MAX_MS + 1).get('ws1').session, null);
  for (const bad of ['', 'nope', text.replace('"version":1', '"version":2'), '{"version":1,"facts":{"x":{"ci":null}}}']) {
    assert.equal(pf.loadSavedFacts(bad, NOW).size, 0, bad);
  }
});

test('a kept session says when it was last seen; a live one does not', () => {
  const kept = { ...live(), live: false };
  assert.equal(ph.projectHealth({ facts: kept }, [], NOW + 25 * 60_000).seen, 'seen 25 min ago');
  assert.equal(ph.projectHealth({ facts: kept }, [], NOW + 3 * 3600_000).seen, 'seen 3 h ago');
  assert.equal(ph.projectHealth({ facts: kept }, [], NOW + 10_000).seen, 'seen just now');
  assert.equal(ph.projectHealth({ facts: live() }, [], NOW + 25 * 60_000).seen, '');
  assert.equal(ph.projectHealth({ facts: { ...kept, session: null } }, [], NOW + 25 * 60_000).seen, '', 'no workers, nothing seen');
});

test('the cold pass carries CI and tests to the shell, and the saved facts load at start-up', async () => {
  const src = await fs.readFile(path.join(here, '..', 'src', 'ipc', 'fleet-health.ts'), 'utf-8');
  assert.match(src, /if \(line\.health\) coldHealth\.set\(ws\.id, \{ ci: healthFact\(line\.health\.ci\), tests: healthFact\(line\.health\.tests\) \}\);/);
  assert.match(src, /const facts = carryFacts\(projectFacts\.get\(id\), readNow, coldHealth\.get\(id\), now\);/);
  const start = src.slice(src.indexOf('export function registerFleetHealthIpc('));
  assert.ok(start.indexOf('void loadFacts();') >= 0 && start.indexOf('void loadFacts();') < start.indexOf('setTimeout(() => {'),
    'the saved facts are not loaded before the first pass');
  assert.ok(!/spawnSidecar|sidecar:start/.test(src), 'fleet health starts sidecars');
});

// ---- What moves a project in the Projects panel (TASK-0735) -------------

test('only a change in the project itself is a change, never a fact arriving or a clock moving', () => {
  const row = (over = {}) => ({ dirty: 0, ahead: 2, facts: { ...live(), ...over } });
  const key = (r, state = 'busy') => ph.projectChangeKey(r, state);
  const first = ph.stampProjectChange(undefined, key(row()), NOW, 123);
  assert.equal(first.at, 123, 'first sight is when its session last did something');
  const same = (r, state) => ph.stampProjectChange(first, key(r, state), NOW + 60_000, 0).at;
  assert.equal(same(row()), 123);
  // Texts that move on their own are not changes.
  assert.equal(same(row({ ci: { ...CI_RED, text: 'CI link-check · 3 d' } })), 123, "the CI run's age moved it");
  assert.equal(same(row({ tests: { ...TESTS_OK, text: 'tests 3/3' } })), 123);
  // Each change is one.
  for (const [what, r, state] of [
    ['the state', row(), 'waiting'],
    ['a commit', { ...row(), ahead: 3 }, 'busy'],
    ['an edit', { ...row(), dirty: 1 }, 'busy'],
    ['a new CI run', row({ ci: { ...CI_RED, url: 'https://ci/2' } }), 'busy'],
    ['a CI result', row({ ci: { ...CI_RED, state: 'passed', glyph: '✓' } }), 'busy'],
    ['a test result', row({ tests: { ...TESTS_OK, state: 'failing', glyph: '✕' } }), 'busy'],
  ]) assert.equal(same(r, state), NOW + 60_000, what);
  // A fact arriving for the first time is not a change, and it is kept.
  const bare = ph.stampProjectChange(undefined, ph.projectChangeKey(undefined, undefined), NOW, 0);
  const filled = ph.stampProjectChange(bare, key(row()), NOW + 1, 0);
  assert.deepEqual([filled.at, filled.key.ahead, filled.key.state], [0, 2, 'busy']);
  // A fact that goes unknown again is not a change either.
  const gone = ph.stampProjectChange(filled, ph.projectChangeKey(undefined, undefined), NOW + 2, 0);
  assert.equal(gone.at, 0);
  // ...and when it comes back different, that is a change: what was known is kept.
  assert.equal(ph.stampProjectChange(gone, key({ ...row(), ahead: 5 }), NOW + 3, 0).at, NOW + 3);
});

test('a session state arriving after the other facts places the project by its session (TASK-0736)', () => {
  const row = { dirty: 0, ahead: 2, facts: live() };
  const early = ph.stampProjectChange(undefined, ph.projectChangeKey(row, undefined), NOW, 0);
  assert.equal(early.at, 0);
  const placed = ph.stampProjectChange(early, ph.projectChangeKey(row, 'busy'), NOW + 5, NOW - 60_000);
  assert.equal(placed.at, NOW - 60_000, 'a working project stayed at the bottom');
  // An older session time never moves a project down.
  const later = ph.stampProjectChange({ ...early, at: NOW }, ph.projectChangeKey(row, 'busy'), NOW + 5, NOW - 60_000);
  assert.equal(later.at, NOW);
  // Once known, the same state moves nothing, whatever its time.
  assert.equal(ph.stampProjectChange(placed, ph.projectChangeKey(row, 'busy'), NOW + 9, NOW + 8).at, NOW - 60_000);
});

// ---- The issues that wait on your check (TASK-0810) ----------------------

const CHECKS = { total: 2, ids: ['ISS-0364', 'ISS-0399'], text: '2 checks for you' };

test('the issues that wait on your check are read from the project row, and unknown is not 0', async () => {
  const f = await pf.readProjectFacts('http://x', fetcher({ ...ALL, '/api/cockpit/project-row': { ...ROW, checks: CHECKS } }), NOW);
  assert.deepEqual(f.checks, CHECKS);
  // A sidecar older than the field, or a misshapen one: unknown.
  assert.equal((await pf.readProjectFacts('http://x', fetcher(ALL), NOW)).checks, null);
  for (const bad of [null, 3, { total: 1 }, { total: '1', ids: [], text: '' }, { total: 1, ids: 'ISS-1', text: 'x' }]) {
    assert.equal(pf.checksFact(bad), null, JSON.stringify(bad));
  }
  assert.deepEqual(pf.checksFact({ total: 1, ids: ['ISS-1', 7], text: '1 check for you' }).ids, ['ISS-1']);
  // Kept across a missed read, and saved and loaded with the rest.
  const kept = pf.carryFacts(live({ checks: CHECKS }), pf.unknownFacts(NOW), undefined, NOW);
  assert.deepEqual(kept.checks, CHECKS);
  const back = pf.loadSavedFacts(pf.savedFactsJson(new Map([['ws1', live({ checks: CHECKS })]])), NOW);
  assert.deepEqual(back.get('ws1').checks, CHECKS);
});

test('a card says "N checks for you" after CI and tests, with the IDs on hover', () => {
  const h = ph.projectHealth({ dirty: 2, ahead: 0, remoteKind: 'backup', facts: live({ session: null, checks: CHECKS }) }, [], NOW);
  assert.deepEqual(h.health.map((p) => p.kind), ['ci', 'tests', 'checks', 'dirty']);
  const part = h.health[2];
  assert.deepEqual([part.glyph, part.text, part.bad], ['', '2 checks for you', false]);
  assert.equal(part.title, 'ISS-0364, ISS-0399 wait on your check by hand. Opens the overview.');
  const one = ph.projectHealth({ facts: live({ checks: { total: 1, ids: ['ISS-0364'], text: '1 check for you' } }) }, [], NOW);
  assert.equal(one.health.find((p) => p.kind === 'checks').title, 'ISS-0364 waits on your check by hand. Opens the overview.');
  // None, or unknown: nothing on the line.
  for (const checks of [{ total: 0, ids: [], text: '' }, null, undefined]) {
    assert.ok(!ph.projectHealth({ facts: live({ checks }) }, [], NOW).health.some((p) => p.kind === 'checks'), JSON.stringify(checks));
  }
});

test('a new issue waiting on your check brings a dismissed card back, and alone earns no card', () => {
  const at = (checks) => ph.projectHealth({ facts: live({ session: null, ci: null, checks }) }, [], NOW);
  const two = at(CHECKS);
  const three = at({ total: 3, ids: ['ISS-0364', 'ISS-0399', 'ISS-0401'], text: '3 checks for you' });
  assert.notEqual(ph.projectHealthKey(two), ph.projectHealthKey(three));
  assert.equal(ph.projectHealthKey(two), ph.projectHealthKey(at(CHECKS)));
  assert.equal(ph.projectEarnsCard(two), false, 'a check alone gave the project a card');
});
