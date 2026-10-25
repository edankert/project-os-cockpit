// The strip's project row (FEAT-0162 / TASK-0683).
//
// Since FEAT-0163 (TASK-0692) the row is the test run and CI on line 1 of the
// Now band; the focus item, the validator counts, the needs-you counts and the
// routing hint left it.
//
// Runs the built project-row.js the way the renderer loads it, a plain script
// defining globals, and the built needs-others.js as a module. Each test fails
// when one promise breaks: the parts kept and their order, a fact left out
// when missing or empty (never shown as 0), a tone, what a click opens, the
// other projects' rules (fresh counts only, `M+` for a missing one, nothing at
// zero, never this project's own count), and the faster tick while something
// runs.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const built = path.join(here, '..', 'dist', 'renderer', 'project-row.js');
const { needsOthers, COUNT_FRESH_MS } = require(path.join(here, '..', 'dist', 'ipc', 'needs-others.js'));

let parts;
let isLive;
before(async () => {
  const src = await fs.readFile(built, 'utf-8');   // fail loudly rather than skip
  const ctx = vm.createContext({});
  vm.runInContext(`${src}\n;globalThis.__p = projectRowParts; globalThis.__l = projectRowIsLive;`, ctx);
  parts = (...a) => JSON.parse(JSON.stringify(ctx.__p(...a)));
  isLive = ctx.__l;
});

const FULL = {
  focus: { id: 'TASK-0683', status: 'doing', phase: 'PHASE-046', rel: 'features/x/TASK-0683.md', text: 'TASK-0683 doing · PHASE-046' },
  validator: { errors: 1, review_stale: 12, text: '1 validator error · 12 review-stale' },
  needs_you: { total: 10, text: '10 need you' },
  tests: { state: 'running', live: true, text: 'tests 3/5 ✗1 ▶ TST-0004 12/60 8m' },
  ci: { state: 'failed', text: 'CI ✗ link-check 65c6de9', url: 'https://github.com/x' },
  route: 'implement here',
};

test('the row keeps only the test run and CI, in that order, each opening the Tests page', () => {
  const row = parts(FULL);
  assert.deepEqual(row.map((p) => p.key), ['tests', 'ci']);
  const by = Object.fromEntries(row.map((p) => [p.key, p]));
  assert.equal(by.tests.tone, 'running');
  assert.deepEqual(by.tests.open, { page: 'tests' });
  assert.equal(by.ci.tone, 'error');
  assert.deepEqual(by.ci.open, { page: 'tests' });
});

test('a missing or empty fact is left out, never shown as 0', () => {
  assert.deepEqual(parts({ ...FULL, tests: null, ci: { state: 'failed', text: '', url: '' } }), []);
  assert.deepEqual(parts(null), [], 'no answer from the sidecar draws no row');
});

test('a finished run is red when it failed and plain when it passed; running CI has the running mark', () => {
  const failed = parts({ ...FULL, tests: { state: 'failing', live: false, text: 'tests ✗1 TST-0022' } }, null);
  assert.equal(failed.find((p) => p.key === 'tests').tone, 'error');
  const passed = parts({ ...FULL, tests: { state: 'passing', live: false, text: 'tests passed 5/5' } }, null);
  assert.equal(passed.find((p) => p.key === 'tests').tone, 'ok');
  const ci = parts({ ...FULL, ci: { state: 'running', text: 'CI ▶ validate-docs aaaa111 3m', url: '' } }, null);
  assert.equal(ci.find((p) => p.key === 'ci').tone, 'running');
});

test('the row is read more often only while a run or a workflow runs', () => {
  assert.equal(isLive(FULL), true);
  assert.equal(isLive({ ...FULL, tests: null }), false, 'failed CI does not move on its own');
  assert.equal(isLive({ ...FULL, tests: null, ci: { state: 'running', text: 'CI ▶ x', url: '' } }), true);
  assert.equal(isLive(null), false);
});

test("the other projects' count adds fresh counts, marks a missing or old one, and leaves this project out", () => {
  const now = Date.parse('2026-10-24T12:00:00Z');
  const at = (ms) => new Date(now - ms).toISOString();
  const rows = [
    { id: 'self', count: { count: 9, asOf: at(0), source: 'live' } },
    { id: 'a', count: { count: 3, asOf: at(1000), source: 'live' } },
    { id: 'b', count: { count: 2, asOf: at(COUNT_FRESH_MS - 1000), source: 'cold' } },
  ];
  assert.deepEqual(needsOthers('self', rows, now), { count: 5, partial: false, text: '5 in other projects' });
  const stale = [...rows, { id: 'c', count: { count: 4, asOf: at(COUNT_FRESH_MS), source: 'cold' } }];
  assert.deepEqual(needsOthers('self', stale, now), { count: 5, partial: true, text: '5+ in other projects' });
  const unread = [...rows, { id: 'd', count: { count: null, asOf: null, source: 'unknown' } }];
  assert.equal(needsOthers('self', unread, now).text, '5+ in other projects');
  const none = [rows[0], { id: 'a', count: { count: 0, asOf: at(0), source: 'live' } }];
  assert.equal(needsOthers('self', none, now).text, '', 'zero is left out');
});
