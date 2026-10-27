// The Since you looked digest sits atop the History page (FEAT-0168 /
// TASK-0721; Edwin's answer to open question 1, 2026-10-27).
//
// Runs the built `mountDigestBand` and its helpers against a DOM just big
// enough for them, with the sidecar stubbed. Each test fails when one promise
// breaks:
//
// - the History page mounts the band under its heading, and a dated History
//   page does not;
// - the band carries its transitions and ends with Caught up, which posts the
//   digest's `computed_at` and removes the band;
// - the band is not drawn when nothing is behind the mark, or when the page
//   was left while the digest was fetched;
// - its "more" line points at the history below, not at History.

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
    this.dataset = {}; this.style = {}; this.listeners = {}; this.hidden = false; this.disabled = false; this.parent = null;
    const el = this;
    this.classes = new Set();
    this.classList = { contains: (c) => el.classes.has(c) || el.className.split(/\s+/).includes(c) };
  }
  append(...nodes) { for (const n of nodes) { n.parent = this; this.children.push(n); } }
  appendChild(node) { this.append(node); return node; }
  prepend(node) { node.parent = this; this.children.unshift(node); }
  after(node) { const p = this.parent; node.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, node); }
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  querySelector(sel) {
    if (sel === ':scope > .agents-head') return this.children.find((c) => c.className === 'agents-head') ?? null;
    if (sel === '.digest-band') return this.find('digest-band')[0] ?? null;
    throw new Error(`unexpected selector ${sel}`);
  }
}

let ctx;
let renderer;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.slice(start - 6, start) === 'async ' ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: async () => {},
    relativeTime: () => '4h ago',
    showStatus: () => {},
    refreshDigests: async () => {},
    refreshAttention: () => {},
    postJson: async (url, body) => { ctx.posted.push([url, body]); return {}; },
    fetch: async () => {
      if (ctx.onFetch) ctx.onFetch();
      return { ok: true, json: async () => ctx.answer };
    },
    posted: [], answer: null, onFetch: null,
  });
  vm.runInContext(`${completed}\n`
    + 'var sidecarBaseUrl = "http://sidecar"; var docView = null; var digestBandGeneration = 0; var DIGEST_ROW_LIMIT = 8;\n'
    + ['mountDigestBand', 'digestSubhead', 'digestMore', 'digestRow'].map(fn).join('\n')
    + '\nglobalThis.__t = { mount: mountDigestBand, set: (k, v) => { eval(k + " = v"); } };', ctx);
});

const DIGEST = (n) => ({
  available: true, seen_at: '2026-10-27T08:00:00Z', computed_at: '2026-10-27T12:00:00Z',
  transitions: Array.from({ length: n }, (_, i) => ({ id: `TASK-07${String(i).padStart(2, '0')}`, title: `t${i}`, rel: `t${i}.md`, from: 'doing', to: 'done' })),
  transition_count: n, needs_you: [], needs_you_count: 0,
});

function historyPage() {
  const view = new FakeEl('div');
  view.classes.add('history-page');
  const head = new FakeEl('header'); head.className = 'agents-head';
  const grid = new FakeEl('div'); grid.className = 'ov-grid-mount is-page';
  view.append(head, grid);
  ctx.__t.set('docView', view);
  return view;
}

test('the History page mounts the band under its heading, and a dated page does not', () => {
  const start = renderer.indexOf('async function renderHistoryPage(');
  const body = renderer.slice(start, renderer.indexOf('\n}\n', start));
  assert.match(body, /if \(!at\)\s+void mountDigestBand\(\);/);
  const overview = renderer.slice(renderer.indexOf('function renderProjectOverview('));
  assert.ok(!overview.slice(0, overview.indexOf('\n}\n')).includes('mountDigestBand'), 'the overview still draws the digest');
});

test('the band sits under the heading and ends with Caught up, which posts computed_at', async () => {
  const view = historyPage();
  ctx.answer = DIGEST(10); ctx.posted.length = 0;
  await ctx.__t.mount();
  assert.deepEqual(view.children.map((c) => c.className), ['agents-head', 'digest-band', 'ov-grid-mount is-page']);
  const band = view.children[1];
  assert.equal(band.find('digest-head')[0].textContent, 'Since you looked — 4h ago');
  assert.equal(band.find('digest-list')[0].children.length, 8);
  assert.equal(band.find('digest-more')[0].textContent, '+ 2 more in the history below');
  const btn = band.find('digest-caught-up')[0];
  assert.equal(band.children.at(-1).find('digest-caught-up')[0], btn, 'Caught up is not at the foot');
  btn.listeners.click[0]();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(ctx.posted.map(([u, b]) => [u, b.at]), [['/api/cockpit/caught-up', '2026-10-27T12:00:00Z']]);
  assert.equal(view.find('digest-band').length, 0, 'Caught up left the band in place');
});

test('nothing behind the mark draws no band, and neither does a page left mid-fetch', async () => {
  let view = historyPage();
  ctx.answer = DIGEST(0);
  await ctx.__t.mount();
  assert.equal(view.find('digest-band').length, 0);

  view = historyPage();
  ctx.answer = DIGEST(3);
  ctx.onFetch = () => { view.classes.delete('history-page'); };
  try {
    await ctx.__t.mount();
  } finally { ctx.onFetch = null; }
  assert.equal(view.find('digest-band').length, 0, 'the band landed on a page that is no longer History');
});
