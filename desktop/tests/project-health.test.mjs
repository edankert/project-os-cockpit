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
// - a card's record carries its workers with their colours, their total
//   cost, a one-line summary naming a held prompt, and the health line in
//   DES-0017's order;
// - the facts reach the renderer on the fleet-health payload, refreshed on
//   their own clock, and only a change is sent.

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
  ph = new Function(`${workers}\n${health}\nreturn { projectHealth };`)();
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
  assert.deepEqual(h.health.at(-1), { kind: 'restart', glyph: '↻', text: 'restart to update', bad: false });
  const fresh = ph.projectHealth({ facts: { ...f, sidecarStale: false } }, [], NOW);
  assert.ok(!fresh.health.some((p) => p.kind === 'restart'));
});

test('no sidecar, or one that does not answer, gives unknowns, never zeros', async () => {
  for (const f of [await pf.readProjectFacts(null, fetcher(ALL), NOW), await pf.readProjectFacts('http://x', fetcher({}), NOW)]) {
    assert.deepEqual(f, { live: false, ci: null, tests: null, sidecarStale: null, session: null, sessionKnown: false, readAt: NOW });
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
  assert.deepEqual(h, { workers: [], cost: '', summary: '', heldBy: '', health: [], ciFailed: false });
  assert.deepEqual(ph.projectHealth(undefined, [], NOW).health, []);
});

test('a record from fixtures: workers, cost, summary and the health line in order', async () => {
  const facts = await pf.readProjectFacts('http://x', fetcher(ALL), NOW);
  const h = ph.projectHealth({ dirty: 2, ahead: 25, remoteKind: 'backup', facts }, [], NOW);
  // Main and the running planner; the finished Explore has no dot.
  assert.deepEqual(h.workers, [{ name: 'main', colour: 'main' }, { name: 'planner', colour: 'planner' }]);
  // 44.10 + 3.10 + 0.05: the numbers the worker cards print.
  assert.equal(h.cost, '$47.25');
  assert.match(h.summary, /^2 workers · /);
  assert.deepEqual(h.health.map((p) => [p.kind, p.glyph, p.text, p.bad]), [
    ['ci', '✕', 'CI link-check · 6 h', true],
    ['tests', '✓', 'tests 5/5', false],
    ['dirty', '', '2 not committed', false],
    ['ahead', '', '25 commits not pushed', false],
  ]);
  assert.equal(h.health[0].url, ROW.health.ci.url);
  assert.equal(h.ciFailed, true);
  assert.equal(ph.projectHealth({ ahead: 3, remoteKind: 'deploy' }, [], NOW).health[0].text, '3 commits not deployed');
  // The git words are the card's own, publicationText's (TASK-0715): a remote
  // with no upstream says so, and a row with no git reading yet says nothing.
  assert.equal(ph.projectHealth({ ahead: null, remoteKind: 'backup' }, [], NOW).health[0].text, 'No upstream set — nothing can say what is unpublished');
  assert.deepEqual(ph.projectHealth({ remoteKind: 'backup' }, [], NOW).health, []);
  assert.deepEqual(ph.projectHealth({ ahead: null, remoteKind: 'none' }, [], NOW).health, []);
});

test('a held permission prompt names its worker in the summary', async () => {
  const facts = await pf.readProjectFacts('http://x', fetcher(ALL), NOW);
  const h = ph.projectHealth({ facts }, [{ session_id: 's1', agent_id: 'a1', tool: 'Bash' }], NOW);
  assert.equal(h.summary, '2 workers · planner waiting for your permission');
  assert.equal(h.heldBy, 'planner');
  const solo = { ...SESSION, agents: [], agents_done: [] };
  const one = ph.projectHealth({ facts: { ...facts, session: solo } }, [{ session_id: 's1', tool: 'Bash' }], NOW);
  assert.equal(one.summary, 'main · waiting for your permission');
  assert.equal(one.cost, '$44.10');
  const idle = ph.projectHealth({ facts: { ...facts, session: { ...solo, cost: null } } }, [], NOW);
  assert.equal(idle.cost, '', 'no cost reading was drawn as $0.00');
  assert.match(idle.summary, /^main/);
});

test('the facts ride the fleet-health payload on their own clock, sent only on a change', async () => {
  const src = await fs.readFile(path.join(here, '..', 'src', 'ipc', 'fleet-health.ts'), 'utf-8');
  assert.match(src, /const facts = projectFacts\.get\(row\.workspaceId\);\s+return \{ \.\.\.row, \.\.\.\(git \?\? \{\}\), \.\.\.\(facts \? \{ facts \} : \{\}\) \};/);
  assert.match(src, /factsTimer = setInterval\(\(\) => \{ void refreshProjectFacts\(\); \}, FACTS_INTERVAL_MS\);/);
  assert.match(src, /if \(changed\) notify\?\.\(\);/);
  const a = pf.unknownFacts(1);
  assert.equal(pf.factsDiffer(a, pf.unknownFacts(2)), false, 'a new read time alone redraws every card');
  assert.equal(pf.factsDiffer(a, { ...a, sidecarStale: true }), true);
  assert.equal(pf.factsDiffer(undefined, a), true);
});
