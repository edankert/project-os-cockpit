// A widget in the bar is not reloaded by a repaint (FEAT-0176, TASK-0790).
//
// Runs the bar block of the built renderer.js, with bar-widget.js, against a
// small fake DOM that parses the bar's HTML. Each test fails when one promise
// breaks:
//
// - painting the bar again for the same widget card keeps the same frame
//   element (an iframe that is rebuilt reloads and loses its own state), and
//   everything around the frame is still repainted;
// - a different card, or the same card with another page, replaces the frame;
// - a widget's message is ignored while the draft belongs to another card
//   (`barOnMessage`'s `draftFor` check), and taken when it belongs to this one.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');
const BASE = 'http://127.0.0.1:8770';

// ---- a fake DOM: elements, text, innerHTML that parses, template, querySelector.
class FNode {
  constructor(tagName = '#text', text = '') {
    this.tagName = tagName; this.text = text; this.attributes = []; this.childNodes = []; this.parentNode = null;
  }
  getAttribute(n) { return this.attributes.find((a) => a.name === n)?.value ?? null; }
  hasAttribute(n) { return this.attributes.some((a) => a.name === n); }
  setAttribute(n, v) { const a = this.attributes.find((x) => x.name === n); if (a) a.value = v; else this.attributes.push({ name: n, value: v }); }
  removeAttribute(n) { this.attributes = this.attributes.filter((a) => a.name !== n); }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  insertBefore(c, ref) {
    c.parentNode?.removeChild(c);
    const at = ref ? this.childNodes.indexOf(ref) : this.childNodes.length;
    this.childNodes.splice(at, 0, c); c.parentNode = this; return c;
  }
  appendChild(c) { return this.insertBefore(c, null); }
  get content() { return this; }
  get dataset() { return { barWidget: this.getAttribute('data-bar-widget') }; }
  get textContent() { return this.tagName === '#text' ? this.text : this.childNodes.map((c) => c.textContent).join(''); }
  walk(fn) { for (const c of this.childNodes) { fn(c); c.walk?.(fn); } }
  querySelector(sel) {
    let found = null;
    this.walk((n) => {
      if (found) return;
      if (sel === 'iframe[data-bar-widget]' && n.tagName === 'IFRAME' && n.hasAttribute('data-bar-widget')) found = n;
      if (sel === '.bar-widget-go[disabled]' && (n.getAttribute?.('class') ?? '').includes('bar-widget-go') && n.hasAttribute?.('disabled')) found = n;
    });
    return found;
  }
  set innerHTML(html) {
    for (const c of [...this.childNodes]) this.removeChild(c);
    let cur = this;
    for (const m of html.matchAll(/<\/?[a-zA-Z][^>]*>|[^<]+/g)) {
      const t = m[0];
      if (!t.startsWith('<')) { cur.appendChild(new FNode('#text', t)); continue; }
      if (t.startsWith('</')) { cur = cur.parentNode ?? cur; continue; }
      const name = t.match(/^<([a-zA-Z0-9]+)/)[1].toUpperCase();
      const el = new FNode(name);
      for (const a of t.matchAll(/\s([\w-]+)(?:="([^"]*)")?/g)) el.attributes.push({ name: a[1], value: a[2] ?? '' });
      cur.appendChild(el);
      if (!['BR', 'INPUT', 'IMG', 'HR'].includes(name)) cur = el;
    }
  }
  get innerHTML() { return this.childNodes.map((c) => (c.tagName === '#text' ? c.text : `<${c.tagName}>`)).join(''); }
}
class FakeBar extends FNode {
  constructor() { super('DIV'); this.listeners = {}; this.hidden = false; this.className = ''; this.focused = false; }
  addEventListener(kind, fn) { (this.listeners[kind] ??= []).push(fn); }
  contains() { return this.focused; }
  focus() { this.focused = true; }
}

let barSrc; let queueSrc; let widgetSrc; let block; let onMessageSrc;
before(async () => {
  barSrc = await fs.readFile(path.join(dist, 'answer-bar.js'), 'utf-8');   // fail loudly rather than skip
  queueSrc = await fs.readFile(path.join(dist, 'overview-queue.js'), 'utf-8');
  widgetSrc = await fs.readFile(path.join(dist, 'bar-widget.js'), 'utf-8');
  const renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
  const start = renderer.indexOf('const barState = {');
  const jKey = renderer.indexOf("e.key === 'j'", start);
  assert.ok(start >= 0 && jKey > start, 'the bar block is not in renderer.js');
  block = renderer.slice(start, renderer.indexOf('\n});\n', jKey) + '\n});\n'.length);
  const from = renderer.indexOf('function barOnMessage(');
  assert.ok(from >= 0, 'barOnMessage is not in renderer.js');
  let depth = 0; let i = renderer.indexOf('{', from);
  for (;; i += 1) { depth += { '{': 1, '}': -1 }[renderer[i]] ?? 0; if (depth === 0) break; }
  onMessageSrc = renderer.slice(from, i + 1);
});

const widgetCard = (over = {}) => ({
  card_id: 'w1', kind: 'widget', note_id: 'REQ-0109', note_rel: 'requirements/REQ-0109.md', asked_by: 'main',
  title: 'Which wording?', payload: { widget: 'features/pro/w.html' }, ...over,
});

function load() {
  const bar = new FakeBar();
  const doc = { activeElement: null, addEventListener() {}, getElementById: (id) => (id === 'answer-bar' ? bar : null),
    createElement: () => new FNode('TEMPLATE') };
  const env = {
    document: doc, activeId: 'ws1', sidecarBaseUrl: BASE, workspaces: [{ id: 'ws1', name: 'p' }], phaseListItems: [], phaseSitCount: () => 0,
    queueAnswered: () => {}, queueDispatch: () => {}, queueFollowWorkspace: () => {}, queuePlaceBar: () => {},
    queueHoldsPage: () => false, queueFocusSelected: () => {}, queueCurrentRows: () => [],
    queueFetchRowCard: async () => null, queueOpenItem: async () => {}, queueOpenRow: () => {}, queueStartPass: async () => {},
    approvalsByWs: new Map(), cockpitApi: { approvals: { answer: async () => ({ ok: true }) } },
    sidecarPost: async () => ({ ok: true, json: async () => ({ ok: true }) }),
    showStatus: () => {}, scheduleHide: () => {}, navigateTo: async () => {}, stripFragment: (s) => s,
    currentRel: 'requirements/REQ-0109.md', docView: { querySelectorAll: () => [], prepend() {} }, terminalPane: { hidden: true }, term: null,
    NodeFilter: { SHOW_TEXT: 4 }, fetch: async () => ({ ok: true, json: async () => ({ cards: [], answers: [], lapsed: [] }) }),
    console: { warn() {} },
  };
  const names = Object.keys(env);
  const run = new Function(...names, `${barSrc}\n${queueSrc}\n${widgetSrc}\n${block}\n${onMessageSrc}\n`
    + 'return { barState, paintBar, barOnMessage };');
  return { bar, ...run(...names.map((n) => env[n])) };
}

const frameOf = (bar) => bar.querySelector('iframe[data-bar-widget]');

test('painting the bar again for the same widget card keeps the same frame, and repaints around it', () => {
  const { bar, barState, paintBar } = load();
  barState.cards = [widgetCard()]; barState.draftFor = 'w1';
  paintBar();
  const first = frameOf(bar);
  assert.ok(first, 'the widget is framed');
  // A proposal arrived, and the note above changed its title.
  barState.draft = { ...barState.draft, extra: { proposal: 'Option B', proposedAt: 1 } };
  barState.cards = [widgetCard({ title: 'Which wording, now?' })];
  paintBar();
  assert.equal(frameOf(bar), first, 'the frame was rebuilt, which reloads the widget');
  assert.ok(first.parentNode !== null, 'the frame is still in the bar');
  assert.ok(bar.textContent.includes('Option B'), 'the proposal beside Send is repainted');
  assert.ok(bar.textContent.includes('Which wording, now?'), 'the text around the frame is repainted');
  assert.equal(bar.textContent.split('Which wording').length, 2, 'nothing was drawn twice');
});

test('a different card, or the same card with another page, replaces the frame', () => {
  const { bar, barState, paintBar } = load();
  barState.cards = [widgetCard()]; barState.draftFor = 'w1';
  paintBar();
  const first = frameOf(bar);
  barState.cards = [widgetCard({ card_id: 'w2' })]; barState.draftFor = 'w2';
  paintBar();
  const second = frameOf(bar);
  assert.notEqual(second, first, 'another card kept the old frame');
  assert.equal(second.getAttribute('data-bar-widget'), 'w2');
  barState.cards = [widgetCard({ card_id: 'w2', payload: { widget: 'features/pro/other.html' } })];
  paintBar();
  const third = frameOf(bar);
  assert.notEqual(third, second, 'another page kept the old frame');
  assert.match(third.getAttribute('src'), /other\.html$/);
});

test('a widget message is ignored while the draft belongs to another card', () => {
  const { bar, barState, paintBar, barOnMessage } = load();
  barState.cards = [widgetCard()]; barState.draftFor = 'w1';
  paintBar();
  const win = { name: 'widget window' };
  frameOf(bar).contentWindow = win;
  const msg = { source: win, origin: 'null', data: { cockpitWidget: 1, propose: 'B' } };
  const had = barState.draft;
  barState.draftFor = 'w0';
  barOnMessage(msg);
  assert.equal(barState.draft, had, 'a proposal was put into the previous card\'s draft');
  barState.draftFor = 'w1';
  barOnMessage(msg);
  assert.equal(barState.draft.extra.proposal, 'B', 'the same message is taken when the draft is this card\'s');
});
