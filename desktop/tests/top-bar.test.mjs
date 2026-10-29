// The top bar holds the page icons and the search box (FEAT-0169 / TASK-0716).
//
// Reads the built page and renderer, and runs the built
// `refreshObligationBadges` against a top bar just big enough for it. Each
// test fails when one promise breaks:
//
// - the test run and CI are gone from the top bar, with their code: no
//   `#project-row`, no project-row.js, nothing in the renderer reads them;
// - each page badge is that page's count of waiting items as the sidecar
//   serves them, the badges add up to the waiting list's total, and nothing
//   the sidecar serves as not counting (commits not pushed, ADR-0045) adds a
//   badge.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

class FakeEl {
  constructor(tag, attrs = {}) {
    this.tag = tag; this.children = []; this.className = ''; this.textContent = ''; this.title = attrs.title ?? '';
    this.attrs = { ...attrs }; this.dataset = {};
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(n) { this.children.push(n); return n; }
  querySelector(sel) {
    const cls = sel.replace(/^\./, '');
    return this.children.find((c) => c.className.split(/\s+/).includes(cls))
      ? { remove: () => { this.children = this.children.filter((c) => !c.className.split(/\s+/).includes(cls)); } }
      : null;
  }
}

let renderer;
let html;
let ctx;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  html = await fs.readFile(path.join(here, '..', 'src', 'renderer', 'index.html'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.lastIndexOf('async ', start) === start - 6 ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  const modes = ['overview', 'intent', 'features', 'issues', 'tests', 'publication'];
  ctx = vm.createContext({
    buttons: modes.map((m) => new FakeEl('button', { 'data-mode': m, title: m })),
    document: {
      createElement: (tag) => new FakeEl(tag),
      querySelectorAll: () => ctx.buttons,
    },
    fetch: async () => ({ ok: true, json: async () => ctx.payload }),
    phaseItemsKey: () => '',
    renderOverviewScopePane: () => {},
    // The rows answered from the bar (FEAT-0177): none here.
    activeId: 'p1',
    phaseListQueue: { tick: 0 },
    phaseListSettle: () => false,
    payload: null,
  });
  vm.runInContext('var sidecarBaseUrl = "http://sidecar"; var phaseListItems = []; var phaseListTotal = 0; var phaseListItemsKey = ""; var scopePhaseList = null;\n'
    + fn('refreshObligationBadges') + '\nglobalThis.__t = { refreshObligationBadges };', ctx);
});

test('the test run and CI are gone from the top bar, with their code', () => {
  assert.doesNotMatch(html, /id="project-row"/);
  assert.doesNotMatch(html, /project-row\.js/);
  for (const name of ['refreshProjectRow', 'drawProjectRow', 'projectRowParts', 'scheduleProjectRow']) {
    assert.ok(!renderer.includes(name), `${name} is still in renderer.js`);
  }
  // The stage keeps two equal side cells, so the controls stay centred.
  const stage = html.slice(html.indexOf('<div class="top-bar-stage">'), html.indexOf('<div class="top-bar-right">'));
  assert.equal(stage.match(/<span class="top-bar-stage-side" aria-hidden="true"><\/span>/g)?.length, 2);
});

test('each badge is its page\'s waiting items, they add up to the total, and unpushed commits add none', async () => {
  ctx.payload = {
    views: { overview: 2, features: 3, tests: 0 },
    breakdown: { overview: { 'triage issue': 2 }, features: { 'feature to accept': 3 } },
    verbs: { 'triage issue': 'Triage', 'feature to accept': 'Accept' },
    nouns: {},
    // Served, never counted (ADR-0045): the overview's commits section reads these.
    not_counted: { overview: { 'unpushed commit': 25 } },
    items: [
      { view: 'overview', kind: 'unpushed commit', id: 'abc1234', counted: false },
    ],
    total: 5,
  };
  await ctx.__t.refreshObligationBadges();
  const drawn = Object.fromEntries(ctx.buttons
    .map((b) => [b.getAttribute('data-mode'), b.children.find((c) => c.className === 'mode-badge')?.textContent ?? null]));
  assert.deepEqual({ ...drawn }, { overview: '2', intent: null, features: '3', issues: null, tests: null, publication: null });
  const sum = Object.values(drawn).reduce((s, v) => s + Number(v ?? 0), 0);
  assert.equal(sum, ctx.payload.total, 'the badges do not add up to the waiting list');

  // A page whose count falls to zero loses its badge and its sentence.
  ctx.payload = { ...ctx.payload, views: { overview: 0, features: 3 }, total: 3 };
  await ctx.__t.refreshObligationBadges();
  const overview = ctx.buttons[0];
  assert.equal(overview.children.length, 0);
  assert.equal(overview.title, 'overview');
});
