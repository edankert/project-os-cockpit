// A waiting row in the navigator's phase tree (FEAT-0165 / TASK-0698).
//
// On the features page the sidecar puts each waiting item at the top of its
// phase's group (`_waiting_under_phases`). This runs the built `buildNavRow`
// against a DOM just big enough for it. Each test fails when one promise
// breaks:
//
// - a waiting row leads with its verb, red when it counts and grey while its
//   phase has not started;
// - a counted row the registry can route makes its verb the button, and the
//   trailing verb is not drawn a second time;
// - the ID keeps its type's colour, never link blue;
// - the group's count is what it held before the waiting rows were added.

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
    this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {}; this.hidden = false;
    const el = this;
    this.classList = {
      add: (...cs) => { el.className = [...new Set([...el.className.split(/\s+/).filter(Boolean), ...cs])].join(' '); },
      contains: (c) => el.className.split(/\s+/).includes(c),
      toggle: () => {},
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  insertBefore(node) { this.children.unshift(node); return node; }
  setAttribute(k, v) { this.attributes[k] = v; }
  querySelector() { return null; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
  find(cls) { return this.all().filter((c) => c.className.split(/\s+/).includes(cls)); }
}

let ctx;
let renderer;
before(async () => {
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');   // fail loudly rather than skip
  const completed = await fs.readFile(path.join(dist, 'completed-work.js'), 'utf-8');
  const fn = (name) => {
    const start = renderer.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} is not in renderer.js`);
    return renderer.slice(start, renderer.indexOf('\n}\n', start) + 3);
  };
  ctx = vm.createContext({
    document: { createElement: (tag) => new FakeEl(tag) },
    navigateTo: (rel) => { ctx.navigated.push(rel); return Promise.resolve(); },
    navigated: [],
  });
  vm.runInContext(`${completed}\nvar sessionTouchedIds = new Set();\n`
    + ['buildNavRow', 'statusChip', 'navLineSpacer', 'appendIf', 'extractRel'].map(fn).join('\n')
    + '\nglobalThis.__t = { buildNavRow };', ctx);
});

const row = (extra) => ctx.__t.buildNavRow({
  id: 'REQ-0032', title: 'The two front doors', url: '/docs/requirements/REQ-0032.md',
  status: 'draft', type: 'requirement', owed_verb: 'Approve', waiting: true, ...extra,
});
const line = (li) => li.children[0].children[0];

test('a counted waiting row leads with its red verb, then its typed ID and title', () => {
  ctx.navigated.length = 0;
  const li = row({ owed: true });
  assert.ok(li.className.includes('nav-row-waiting'));
  assert.ok(!li.className.includes('is-resting'));
  const [verb, id, title] = line(li).children;
  assert.equal(verb.className, 'nav-wait-verb');
  assert.equal(verb.textContent, 'Approve');
  assert.equal(verb.tag, 'span', 'a row with no route made its verb a button');
  assert.ok(id.className.includes('ov-typed') && id.dataset.type === 'requirement', 'the ID lost its type colour');
  assert.equal(id.textContent, 'REQ-0032');
  assert.equal(title.textContent, 'The two front doors');
  assert.equal(li.find('nav-row-verb').length + li.find('nav-row-action').length, 0, 'the verb is drawn twice');
  assert.equal(li.all().filter((c) => /\b(nav-link|accent-link|wikilink)\b/.test(c.className)).length, 0);
});

test('a counted row the registry routes makes its verb the button', () => {
  ctx.navigated.length = 0;
  const verb = line(row({ owed: true, action: '~approve/REQ-0032' })).children[0];
  assert.equal(verb.tag, 'button');
  verb.listeners.click[0]({ preventDefault() {}, stopPropagation() {} });
  assert.deepEqual(ctx.navigated, ['~approve/REQ-0032']);
});

test('a row resting for a planned phase is grey and routes nowhere', () => {
  const li = row({ suppressed: true, action: '~approve/REQ-0032' });
  assert.ok(li.className.includes('is-resting'));
  const verb = line(li).children[0];
  assert.equal(verb.tag, 'span', 'a row that does not count offered its action');
  assert.match(verb.title, /Not counted/);
});

test('a row that is not waiting keeps its verb at the end, as before', () => {
  const li = ctx.__t.buildNavRow({ id: 'REQ-0041', title: 't', url: '/docs/r.md', type: 'requirement', status: 'draft', owed: true, owed_verb: 'Approve' });
  assert.equal(li.find('nav-wait-verb').length, 0);
  assert.equal(li.find('nav-row-verb')[0].textContent, 'Approve');
});

test('a group counts its members, not the waiting rows put at its top', async () => {
  const at = renderer.indexOf("const items = (group.items || []).filter((i) => !i.waiting);");
  assert.ok(at > 0, 'the group count includes the waiting rows');
  const css = await fs.readFile(path.join(dist, 'renderer.css'), 'utf-8');
  assert.match(css, /\.nav-wait-verb \{[^}]*color: var\(--status-blocked\)/);
  assert.match(css, /\.nav-row-waiting\.is-resting \.nav-wait-verb,\n\.nav-row-waiting\.is-resting \.nav-title \{ color: var\(--text-faint\); \}/);
});
