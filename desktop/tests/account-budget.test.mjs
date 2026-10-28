// Account usage in the footer (FEAT-0035, moved by FEAT-0169 / TASK-0717).
//
// Runs the built footer-usage.js and the renderer's usage section, from
// `let latestRateLimits` to the attention panel's repaint, against a footer
// cell just big enough for it. Each test fails when one promise breaks:
//
// - the footer's left holds the sidecar's state and the route, its right the
//   three usage bars, and the left pane's Usage block is gone;
// - an unknown reading is an empty bar reading "–", never 0%, and each
//   provider draws without the other;
// - each provider keeps its own reading and freshness, and the colour
//   thresholds are the Usage block's;
// - a failed Codex refresh keeps the last reading; a successful one without a
//   weekly quota clears it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../dist/renderer/renderer.js', import.meta.url), 'utf8');
const usage = await readFile(new URL('../dist/renderer/footer-usage.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../src/renderer/index.html', import.meta.url), 'utf8');
const start = source.indexOf('let latestRateLimits');
const end = source.indexOf('/** Repaint the attention panel', start);
assert.ok(start > 0 && end > start);

class Element {
  children = []; style = {}; attributes = {}; className = ''; textContent = ''; title = '';
  classList = { add: (name) => { this.className += ` ${name}`; } };
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.append(node); }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(key, value) { this.attributes[key] = value; }
}
function harness() {
  const cell = new Element();
  const ctx = vm.createContext({
    document: { createElement: () => new Element() },
    $: () => cell,
    localStorage: { getItem: () => null, setItem: () => {} },
    window: { setInterval: () => {}, setTimeout: () => {} },
    refreshAttention: () => {},
    cockpitApi: { agents: {} },
  });
  vm.runInContext(`${usage}\n${source.slice(start, end)}`, ctx);
  return { ctx, cell, run: (code) => vm.runInContext(code, ctx) };
}
const all = (el) => (el ? [el, ...el.children.flatMap(all)] : []);
const text = (el) => all(el).map((n) => n.textContent).filter(Boolean).join(' ');
const bars = (el) => all(el).filter((n) => n.className.startsWith('sf-usage-bar'));
const groups = (el) => all(el).filter((n) => n.className.startsWith('sf-usage-group'));

test('the footer has the usage on the left and the sidecar and theme on the right, and the Usage block is gone (TASK-0746)', () => {
  const footer = html.slice(html.indexOf('<footer id="status-footer"'), html.indexOf('</footer>'));
  const order = ['id="sf-usage"', 'class="sf-spacer"', 'id="sf-sidecar"', 'class="sf-cell sf-theme"'].map((s) => footer.indexOf(s));
  assert.ok(order.every((i) => i >= 0), 'a footer part is missing');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the footer parts are out of order');
  const tag = html.indexOf('<script src="./footer-usage.js">');
  assert.ok(tag > 0 && tag < html.indexOf('<script src="./renderer.js">'), 'footer-usage.js is not loaded before the renderer');
  assert.ok(!source.includes('function buildBudgetBlock('), 'the Usage block is still built');
  assert.ok(!source.includes('ws-budget'));
});

test('the footer drops the page address and shows the sidecar only while it is not ready (TASK-0746)', async () => {
  const footer = html.slice(html.indexOf('<footer id="status-footer"'), html.indexOf('</footer>'));
  assert.ok(!footer.includes('sf-path') && !footer.includes('sf-sep'), 'the page address is back');
  assert.ok(!source.includes('sfPath') && !source.includes('refreshFooterPath'), 'the address is still filled');
  const css = await readFile(new URL('../dist/renderer/renderer.css', import.meta.url), 'utf8');
  const hidden = css.match(/((?:\.sf-sidecar\[data-state="[a-z]+"\],?\s*)+)\{ display: none; \}/)?.[1] ?? '';
  assert.deepEqual([...hidden.matchAll(/data-state="([a-z]+)"/g)].map((m) => m[1]).sort(), ['idle', 'ready']);
  assert.ok(!/\.sf-sidecar[^{]*\{[^}]*display: none/.test(css.replace(hidden, '')), 'another state is hidden');
  // What it says while it is not ready.
  assert.match(source, /setSidecarStatus\('spawning', 'starting the project…'\);/);
  assert.match(source, /setSidecarStatus\('failed', `sidecar failed \(\$\{p\.reason\}\)`\);/);
  assert.match(source, /setSidecarStatus\('exited', `sidecar exited \(\$\{detail\}\)`\);/);
});

test('no reading is drawn as unknown, and Codex draws without Claude, at the old thresholds', () => {
  const h = harness();
  h.run('paintFooterUsage()');
  assert.equal(bars(h.cell).length, 3);
  assert.deepEqual(bars(h.cell).map((b) => b.children[2].textContent), ['–', '–', '–']);
  assert.ok(bars(h.cell).every((b) => b.className.includes('unknown') && !('aria-valuenow' in b.children[1].attributes)));
  assert.match(bars(h.cell)[0].title, /^Claude, 5 hours: no reading yet$/);
  for (const [pct, tier] of [[42, ''], [60, ' warn'], [85, ' crit']]) {
    h.run(`openAIWeekly = { used_percentage: ${pct}, resets_at: '2026-09-23T12:00:00Z' }; openAIUsageAsOf = Date.now(); paintFooterUsage()`);
    const codex = bars(h.cell)[2];
    assert.equal(codex.children[2].textContent, `${pct}%`);
    const fill = all(codex).find((n) => n.className === `sf-usage-fill${tier}`);
    assert.equal(fill.style.width, `${pct}%`);
    assert.equal(codex.children[1].attributes['aria-valuenow'], String(pct));
    assert.match(codex.title, /^Codex, 7 days: \d+% of the allowance used · resets .+ · read just now$/);
    assert.equal(bars(h.cell)[0].children[2].textContent, '–', 'Claude borrowed a reading');
  }
});

test('both providers keep their own readings and freshness', () => {
  const h = harness();
  h.run(`latestRateLimits = { five_hour: { used_percentage: 12 }, seven_day: { used_percentage: 65 } }; rateLimitsAsOf = Date.now(); openAIWeekly = { used_percentage: 42 }; openAIUsageAsOf = Date.now() - 20*60000; paintFooterUsage()`);
  assert.equal(text(h.cell), 'Claude 5h 12% 7d 65% Codex 7d 42%');
  assert.deepEqual(groups(h.cell).map((g) => g.className), ['sf-usage-group', 'sf-usage-group stale']);
  assert.match(bars(h.cell)[2].title, /read 20 min ago$/);
  assert.ok(bars(h.cell)[1].children[1].children[0].className.endsWith(' warn'));
});

test('a failed refresh keeps the reading; a successful one without a weekly quota clears it', async () => {
  const h = harness();
  h.ctx.cockpitApi.agents.codexUsage = async () => ({ weekly: { used_percentage: 42 }, capturedAt: 1000 });
  await h.run('pollOpenAIUsage()');
  h.ctx.cockpitApi.agents.codexUsage = async () => null;
  await h.run('pollOpenAIUsage()');
  assert.equal(h.run('openAIUsageAsOf'), 1000);
  assert.equal(bars(h.cell)[2].children[2].textContent, '42%');
  h.ctx.cockpitApi.agents.codexUsage = async () => ({ weekly: null, capturedAt: 2000 });
  await h.run('pollOpenAIUsage()');
  assert.equal(bars(h.cell)[2].children[2].textContent, '–');
});
