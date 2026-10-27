// Acceptance debt on the Tests page (FEAT-0166 / TASK-0718).
//
// Runs the built acceptance-debt.js the way the renderer loads it, and the
// built `renderViewLanding`, `buildAcceptanceDebt`, `fillAcceptanceDebt` and
// `buildLandingRow` against a page just big enough for them, with the sidecar
// stubbed. Each test fails when one promise breaks:
//
// - the section is on the Tests page, after the test run and CI and before
//   the waiting rows, and on no other page;
// - three groups from a fixture, each with its count and reason, its rows'
//   IDs in the requirement colour, and a click opening the note;
// - an empty group is not drawn, and a total of zero or a failed read draws
//   nothing;
// - every row is reachable: the folded rest opens in place;
// - nothing here touches a badge.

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
}

const row = (n) => ({ id: `REQ-${String(n).padStart(4, '0')}`, title: `Requirement ${n}`, rel: `requirements/REQ-${n}.md`, status: 'accepted' });
const PAYLOAD = {
  unverified: [1, 2, 3, 4, 5, 6].map(row),
  unresolved: [],
  evidence_free: [row(7)],
  total: 7,
};

let ctx;
before(async () => {
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const debt = await fs.readFile(path.join(dist, 'acceptance-debt.js'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.lastIndexOf('async ', start) === start - 6 ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  const el = (cls) => { const e = new FakeEl('div'); e.className = cls; return e; };
  ctx = vm.createContext({
    document: {
      createElement: (tag) => new FakeEl(tag),
      getElementById: (id) => [ctx.docView, ...ctx.docView.all()].find((e) => e.id === id) ?? null,
      querySelectorAll: () => { ctx.badgesTouched = true; return []; },
    },
    fetch: async (url) => {
      ctx.fetched.push(url);
      if (url.includes('/api/cockpit/acceptance-debt')) {
        if (ctx.debt === 'fail') return { ok: false, json: async () => ({}) };
        return { ok: true, json: async () => ctx.debt };
      }
      throw new Error(`unexpected ${url}`);
    },
    fetchLandingPayload: async (view) => ({ known: true, view, total: 1, groups: [] }),
    buildLandingHead: () => el('view-landing-head'),
    buildLandingLead: () => [el('view-landing-lead')],
    buildLandingObligations: () => [el('view-landing-group waiting')],
    buildTestRunPanel: () => el('test-run-panel'),
    refreshTestRunPanel: async () => {},
    shortNoteId: (id) => id,
    statusChip: () => null,
    appendIf: (parent, child) => { if (child) parent.appendChild(child); },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    navigated: [], fetched: [], debt: PAYLOAD, badgesTouched: false,
  });
  vm.runInContext(`${debt}\n`
    + 'var ACCEPTANCE_DEBT_ID = "acceptance-debt"; var sidecarBaseUrl = "http://sidecar"; var docView = document.createElement("div"); var placeholder = document.createElement("div");\n'
    + ['renderViewLanding', 'buildAcceptanceDebt', 'fillAcceptanceDebt', 'buildAcceptanceDebtRow', 'buildLandingRow', 'buildLandingList'].map(fn).join('\n')
    + '\nglobalThis.__t = { renderViewLanding, fillAcceptanceDebt };', ctx);
});

const tick = () => new Promise((r) => setTimeout(r, 0));
async function open(view) {
  ctx.fetched.length = 0; ctx.navigated.length = 0;
  await ctx.__t.renderViewLanding(view);
  for (let i = 0; i < 4; i++) await tick();
  return ctx.docView.children[0];
}

test('the section is on the Tests page between the test run and the waiting rows, and nowhere else', async () => {
  ctx.debt = PAYLOAD;
  const page = await open('tests');
  assert.deepEqual(page.children.map((c) => c.className.split(' ')[0]),
    ['view-landing-head', 'test-run-panel', 'acceptance-debt', 'view-landing-lead', 'view-landing-group']);
  assert.ok(ctx.fetched.some((u) => u.endsWith('/api/cockpit/acceptance-debt')));
  for (const view of ['features', 'issues', 'overview']) {
    const other = await open(view);
    assert.equal(other.find('acceptance-debt').length, 0, `${view} drew acceptance debt`);
    assert.ok(!ctx.fetched.some((u) => u.includes('acceptance-debt')), `${view} read acceptance debt`);
  }
});

test('the groups say their count and reason, in the requirement colour, and a row opens its note', async () => {
  ctx.debt = PAYLOAD;
  const section = (await open('tests')).find('acceptance-debt')[0];
  assert.equal(section.hidden, false);
  const head = section.children[0];
  assert.equal(head.textContent, 'Acceptance debt');
  assert.equal(head.children[0].textContent, '7');
  const groups = section.find('acceptance-debt-group');
  // The empty unresolved group is not drawn.
  assert.deepEqual(groups.map((g) => [g.dataset.key, g.children[0].textContent]), [
    ['unverified', '6 unverified · no test covers them'],
    ['evidence-free', '1 evidence-free · ticked with nothing behind it'],
  ]);
  const id = groups[0].find('view-landing-id')[0];
  assert.equal(id.className, 'view-landing-id mono ov-typed');
  assert.equal(id.dataset.type, 'requirement');
  groups[1].find('view-landing-row')[0].click();
  assert.deepEqual(ctx.navigated, ['requirements/REQ-7.md']);
});

test('every row is reachable: the rest opens in place', async () => {
  ctx.debt = PAYLOAD;
  const group = (await open('tests')).find('acceptance-debt-group')[0];
  assert.equal(group.find('view-landing-row').length, 4);
  const more = group.find('acceptance-debt-more')[0];
  assert.equal(more.textContent, '…and 2 more');
  more.click();
  assert.deepEqual(group.find('view-landing-id').map((e) => e.textContent), ['REQ-0001', 'REQ-0002', 'REQ-0003', 'REQ-0004', 'REQ-0005', 'REQ-0006']);
  assert.equal(more.hidden, true);
  assert.equal(ctx.badgesTouched, false, 'the debt touched a badge');
});

test('a total of zero, a failed read, or only empty groups draws nothing', async () => {
  for (const debt of [{ unverified: [], unresolved: [], evidence_free: [], total: 0 }, 'fail', { total: 3 }]) {
    ctx.debt = debt;
    const section = (await open('tests')).find('acceptance-debt')[0];
    assert.equal(section.hidden, true, `drawn for ${JSON.stringify(debt)}`);
    assert.equal(section.children.length, 0);
  }
});

test('a total of zero draws nothing even with rows, and a later failed read clears what was drawn', async () => {
  ctx.debt = { unverified: [row(1)], total: 0 };
  assert.equal((await open('tests')).find('acceptance-debt')[0].hidden, true);
  ctx.debt = PAYLOAD;
  const section = (await open('tests')).find('acceptance-debt')[0];
  assert.equal(section.hidden, false);
  ctx.debt = 'fail';
  await ctx.__t.fillAcceptanceDebt();
  assert.equal(section.hidden, true, 'a failed read left the old debt on screen');
  assert.equal(section.children.length, 0);
});
