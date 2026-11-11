// Waiting on you to verify, on the overview (FEAT-0168 / TASK-0727).
//
// Runs the built `fillVerificationOwed` and its row builders against a page
// just big enough for them, with the sidecar stubbed. Each test fails when
// one promise breaks:
//
// - one row per feature, grouped under its phase, the IDs in their types'
//   colours; a walk opens its test, the feature's ID the feature, the
//   phase's ID the phase's page;
// - "review" shows only while the review is owed;
// - with nothing owed, or a failed read, nothing is drawn, and a later empty
//   read clears what was drawn;
// - the section leads the centre and is filled after the page is placed;
// - each issue that waits on your check follows the features under "Issues",
//   its ID in the issue colour, its title, and the check text, each opening
//   the issue; a section with only issues is drawn (TASK-0808).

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
    this.dataset = {}; this.listeners = {}; this.hidden = false; this.id = '';
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  click() { for (const fn of this.listeners.click ?? []) fn({}); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  text() { return [this.textContent, ...this.children.map((c) => (c instanceof FakeEl ? c.text() : ''))].join(''); }
}

const note = (id, rel) => ({ id, title: `${id} title`, rel });
const PAYLOAD = {
  features: [
    { ...note('FEAT-0165', 'features/a/FEAT-0165.md'), phase: 'PHASE-045', phase_title: 'The cockpit in layers', tests: [note('TST-0101', 'tests/TST-0101.md')], review: true },
    { ...note('FEAT-0157', 'features/b/FEAT-0157.md'), phase: 'PHASE-045', phase_title: 'The cockpit in layers', tests: [note('TST-0097', 'tests/TST-0097.md')], review: false },
    { ...note('FEAT-0161', 'features/c/FEAT-0161.md'), phase: 'PHASE-046', phase_title: 'A plugin', tests: [], review: true },
  ],
  total: 4,
};

let ctx;
let renderer;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.lastIndexOf('async ', start) === start - 6 ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: {
      createElement: (tag) => new FakeEl(tag),
      getElementById: (id) => ctx.page.all().find((e) => e.id === id) ?? null,
    },
    fetch: async (url) => {
      assert.ok(url.endsWith('/api/cockpit/verification-owed'), url);
      if (ctx.owed === 'fail') return { ok: false, json: async () => ({}) };
      return { ok: true, json: async () => ctx.owed };
    },
    shortNoteId: (id) => id,
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    navigated: [], owed: PAYLOAD,
  });
  vm.runInContext('var VERIFICATION_OWED_ID = "verification-owed"; var sidecarBaseUrl = "http://sidecar";\n'
    + ['buildVerificationOwed', 'fillVerificationOwed', 'buildVoId', 'buildVerificationOwedRow', 'buildVerificationOwedIssue'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildVerificationOwed, fillVerificationOwed };', ctx);
});

async function draw(owed) {
  ctx.owed = owed; ctx.navigated.length = 0;
  ctx.page = new FakeEl('div');
  const section = ctx.__t.buildVerificationOwed();
  ctx.page.appendChild(section);
  await ctx.__t.fillVerificationOwed();
  return section;
}

test('one row per feature under its phase, with its walks and review', async () => {
  const s = await draw(PAYLOAD);
  assert.equal(s.hidden, false);
  assert.equal(s.children[0].text(), 'Waiting on you to verify4');
  // Phase heads and rows, in order.
  assert.deepEqual(s.children.slice(1).map((c) => [c.className, c.children[0].textContent]), [
    ['vo-phase', 'PHASE-045'], ['vo-row', 'FEAT-0165'], ['vo-row', 'FEAT-0157'],
    ['vo-phase', 'PHASE-046'], ['vo-row', 'FEAT-0161'],
  ]);
  const rows = s.find('vo-row');
  assert.deepEqual(rows.map((r) => r.find('vo-owed')[0].text()), ['test TST-0101review', 'test TST-0097', 'review']);
  assert.deepEqual(s.find('vo-id').map((e) => e.dataset.type), ['phase', 'feature', 'feature', 'phase', 'feature']);
  assert.equal(rows[0].find('vo-test')[0].children[0].dataset.type, 'test');
});

test('a walk opens its test, a feature its note, a phase its page', async () => {
  const s = await draw(PAYLOAD);
  s.find('vo-test')[0].click();
  s.find('vo-row')[1].children[0].click();
  s.find('vo-phase')[1].children[0].click();
  assert.deepEqual(ctx.navigated, ['tests/TST-0101.md', 'features/b/FEAT-0157.md', '~overview/PHASE-046']);
});

test('nothing owed or a failed read draws nothing, and an empty read clears the section', async () => {
  for (const owed of [{ features: [], total: 0 }, 'fail', {}]) {
    const s = await draw(owed);
    assert.equal(s.hidden, true, JSON.stringify(owed));
    assert.equal(s.children.length, 0);
  }
  const s = await draw(PAYLOAD);
  ctx.owed = { features: [], total: 0 };
  await ctx.__t.fillVerificationOwed();
  assert.equal(s.hidden, true);
  assert.equal(s.children.length, 0);
});

test('the section leads the centre and is filled after the page is placed', () => {
  const start = renderer.indexOf('function renderProjectOverview(');
  const body = renderer.slice(start, renderer.indexOf('\n}\n', start));
  const placed = body.indexOf('docView.replaceChildren(buildVerificationOwed(), buildNowDetail()');
  assert.ok(placed > 0);
  assert.ok(body.indexOf('void fillVerificationOwed()') > placed);
});

const ISSUES = [
  { ...note('ISS-0364', 'issues/ISS-0364.md'), status: 'open', check: 'On an iPad, relaunch: the trainer is still set up.' },
  { ...note('ISS-0399', 'issues/ISS-0399.md'), status: 'open', check: 'Tap Add Rider: a second rider is made.' },
];

test('each issue that waits on your check follows the features, with its check', async () => {
  const s = await draw({ ...PAYLOAD, issues: ISSUES, total: 6 });
  assert.equal(s.children[0].text(), 'Waiting on you to verify6');
  assert.deepEqual(s.children.slice(-3).map((c) => c.className), ['vo-issues-head', 'vo-issue', 'vo-issue']);
  assert.equal(s.find('vo-issues-head')[0].textContent, 'Issues');
  const rows = s.find('vo-issue');
  assert.deepEqual(rows.map((r) => r.find('vo-id')[0].textContent), ['ISS-0364', 'ISS-0399']);
  assert.deepEqual(rows.map((r) => r.find('vo-id')[0].dataset.type), ['issue', 'issue']);
  assert.deepEqual(rows.map((r) => r.find('vo-issue-title')[0].textContent), ['ISS-0364 title', 'ISS-0399 title']);
  assert.deepEqual(rows.map((r) => r.find('vo-check')[0].textContent), ISSUES.map((i) => i.check));
  rows[0].find('vo-id')[0].click();
  rows[0].find('vo-issue-title')[0].click();
  rows[1].find('vo-check')[0].click();
  assert.deepEqual(ctx.navigated, ['issues/ISS-0364.md', 'issues/ISS-0364.md', 'issues/ISS-0399.md']);
});

test('a section with only issues is drawn, and has no phase heads', async () => {
  const s = await draw({ features: [], issues: ISSUES.slice(0, 1), total: 1 });
  assert.equal(s.hidden, false);
  assert.deepEqual(s.children.slice(1).map((c) => c.className), ['vo-issues-head', 'vo-issue']);
});
