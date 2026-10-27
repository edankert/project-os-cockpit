// The overview's centre ends with Since the last push (FEAT-0168 / TASK-0713).
//
// Runs the built since-push.js the way the renderer loads it, and the built
// `fillSinceLastPush`, `buildSinceLastPushRow`, `buildPushControl` and
// `runPush` against a DOM just big enough for them, with the sidecar and the
// push stubbed. Each test fails when one promise breaks:
//
// - the count and a Push button, then one row per feature, its ID in the
//   feature colour, its commit count and the latest subject, "no feature" last;
// - a deploy remote is never offered: the button is disabled and the section
//   says why; nothing pushes without the click, and a failed push says so on
//   the section;
// - nothing is drawn when nothing is unpushed, and a count nobody can take is
//   said in words, never as zero.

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
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
  text() { return [this.textContent, ...this.children.map((c) => (c instanceof FakeEl ? c.text() : ''))].join(''); }
}

let sp;
let ctx;
let renderer;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const since = await fs.readFile(path.join(dist, 'since-push.js'), 'utf-8');
  sp = new Function(`${since}\nreturn { sinceLastPushModel };`)();
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    const at = renderer.lastIndexOf('async ', start) === start - 6 ? start - 6 : start;
    return renderer.slice(at, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    fetch: async (url) => {
      ctx.fetched.push(url);
      if (ctx.answer === 'throw') throw new Error('down');
      return { ok: true, json: async () => ctx.answer };
    },
    cockpitApi: {
      git: { push: async (id) => { ctx.pushed.push(id); return ctx.pushResult; } },
      fleetHealth: { recheck: async () => {} },
    },
    showStatus: () => {},
    refreshPublicationSurfaces: async () => {},
    effectiveName: (w) => w.name,
    navigated: [], fetched: [], pushed: [], answer: null, pushResult: { ok: true },
  });
  vm.runInContext(`${completed}\n${since}\n`
    + 'var sidecarBaseUrl = "http://sidecar"; var activeId = "ws1"; var workspaces = [{ id: "ws1", name: "cockpit" }];\n'
    + ['buildSinceLastPush', 'fillSinceLastPush', 'buildSinceLastPushRow', 'buildPushControl', 'runPush'].map(fn).join('\n')
    + '\nglobalThis.__t = { fill: fillSinceLastPush, build: buildSinceLastPush };', ctx);
});

const PAYLOAD = {
  total: 7, kind: 'backup',
  groups: [
    { id: 'FEAT-0168', title: 'The overview shows the phases', rel: 'features/FEAT-0168.md', count: 3, subject: 'TASK-0712: the commits by feature', sha: 'abc1234', when: '2026-10-27' },
    { id: 'FEAT-0165', title: 'Needs you by phase', rel: 'features/FEAT-0165.md', count: 1, subject: 'FEAT-0165 is built', sha: 'def5678', when: '2026-10-27' },
    { id: '', title: '', rel: null, count: 3, subject: 'Records the commit in the change note.', sha: '0123abc', when: '2026-10-27' },
  ],
};

async function fill(answer, pushResult = { ok: true }) {
  ctx.answer = answer; ctx.pushResult = pushResult;
  ctx.navigated.length = 0; ctx.fetched.length = 0; ctx.pushed.length = 0;
  const wrap = new FakeEl('section');
  wrap.hidden = true;
  await ctx.__t.fill(wrap);
  return wrap;
}
const push = (wrap) => wrap.find('sp-push')[0];
const settle = () => new Promise((r) => setTimeout(r, 0));

test('the count and a Push button, then one row per feature, no feature last', async () => {
  const m = sp.sinceLastPushModel(PAYLOAD);
  assert.equal(m.line, '7 commits not pushed');
  assert.deepEqual(m.rows.map((r) => [r.id, r.title, r.count]), [
    ['FEAT-0168', 'The overview shows the phases', '3 commits'],
    ['FEAT-0165', 'Needs you by phase', '1 commit'],
    ['', 'no feature', '3 commits'],
  ]);

  const wrap = await fill(PAYLOAD);
  assert.deepEqual(ctx.fetched, ['http://sidecar/api/cockpit/unpushed']);
  assert.equal(wrap.hidden, false);
  const head = wrap.find('sp-heading')[0];
  assert.equal(head.children[0].textContent, 'Since the last push');
  assert.equal(wrap.find('sp-line')[0].textContent, '7 commits not pushed');
  assert.equal(push(wrap).textContent, 'Push 7');
  assert.equal(push(wrap).disabled, false);
  assert.ok(push(wrap).className.includes('ov-history-push'), 'the button is not styled as the History page\'s');
  const rows = wrap.find('sp-row');
  assert.equal(rows.length, 3);
  const id = rows[0].find('sp-id')[0];
  assert.equal(id.textContent, 'FEAT-0168');
  assert.equal(id.dataset.type, 'feature');
  assert.match(id.className, /\bov-typed\b/);
  assert.equal(rows[0].find('sp-count')[0].textContent, '3 commits');
  assert.equal(rows[0].find('sp-subject')[0].textContent, 'TASK-0712: the commits by feature');
  id.listeners.click[0]();
  assert.deepEqual(ctx.navigated, ['features/FEAT-0168.md']);
  assert.match(rows[2].className, /\bis-no-feature\b/);
  assert.equal(rows[2].find('sp-id')[0].textContent, 'no feature');
  assert.equal(rows[2].find('sp-id')[0].dataset.type, undefined, 'no feature is drawn in the feature colour');
  assert.deepEqual(ctx.pushed, [], 'drawing the section pushed');
});

test('a deploy remote is never offered, and the section says why', async () => {
  const wrap = await fill({ ...PAYLOAD, kind: 'deploy' });
  assert.equal(wrap.find('sp-line')[0].textContent, '7 commits not deployed');
  const btn = push(wrap);
  assert.equal(btn.disabled, true);
  assert.equal(btn.textContent, 'deploy remote');
  assert.equal(btn.listeners.click, undefined, 'a deploy remote has a click handler');
  const note = wrap.find('sp-refusal')[0];
  assert.equal(note.hidden, false);
  assert.match(note.textContent, /deployment target, not a backup/);
  assert.equal(wrap.find('sp-row').length, 3, 'the rows still say what is waiting');
  assert.deepEqual(ctx.pushed, []);
});

test('only the click pushes, and a refused or failed push says so on the section', async () => {
  let wrap = await fill(PAYLOAD, { ok: false, error: 'refused, the remote is a deployment target' });
  const note = () => wrap.find('sp-refusal')[0];
  assert.equal(note().hidden, true);
  assert.deepEqual(ctx.pushed, []);
  push(wrap).listeners.click[0]({ stopPropagation() {} });
  await settle(); await settle();
  assert.deepEqual(ctx.pushed, ['ws1']);
  assert.equal(note().hidden, false);
  assert.equal(note().textContent, 'Not pushed: refused, the remote is a deployment target');
  assert.equal(push(wrap).disabled, false, 'a failed push left the button dead');

  wrap = await fill(PAYLOAD, { ok: true });
  push(wrap).listeners.click[0]({ stopPropagation() {} });
  await settle(); await settle();
  assert.deepEqual(ctx.pushed, ['ws1']);
  assert.equal(note().hidden, true);
  assert.equal(push(wrap).textContent, 'Pushed');
});

test('nothing is drawn when nothing is unpushed, and an unknown count is said in words', async () => {
  for (const answer of [{ total: 0, kind: 'backup', groups: [] }, 'throw']) {
    const wrap = await fill(answer);
    assert.equal(wrap.hidden, true, `drawn for ${JSON.stringify(answer)}`);
    assert.equal(wrap.children.length, 0);
  }
  assert.equal(sp.sinceLastPushModel(null), null);

  let wrap = await fill({ total: null, kind: 'backup', groups: [] });
  assert.equal(wrap.hidden, false);
  assert.equal(wrap.find('sp-line')[0].textContent, 'No upstream set, so nothing can say what is not pushed');
  assert.equal(wrap.find('sp-push').length, 0, 'an unknown count offered a push');
  assert.ok(!/\b0 commits\b/.test(wrap.text()), 'an unknown count was drawn as zero');

  wrap = await fill({ total: null, kind: 'none', groups: [] });
  assert.equal(wrap.find('sp-line')[0].textContent, 'No remote, so nothing here is backed up');
  assert.equal(wrap.find('sp-push').length, 0);
});

test('the section ends the centre and starts hidden until the sidecar answers', () => {
  const body = renderer.slice(renderer.indexOf('function renderProjectOverview('));
  assert.match(body.slice(0, 2000), /docView\.replaceChildren\(buildVerificationOwed\(\), buildNowDetail\(\), buildWhereWorkers\(\), buildSinceLastPush\(\)\);/);
  ctx.answer = PAYLOAD;
  const wrap = ctx.__t.build();
  assert.equal(wrap.hidden, true);
  assert.match(wrap.className, /\bsp-section\b/);
});
