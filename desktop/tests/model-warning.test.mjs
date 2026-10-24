// The strip names a live Claude session on a model the repo does not pin
// (FEAT-0162 / TASK-0687).
//
// Runs the real `drawModelWarning`, extracted from the built renderer, against
// a stand-in for the strip's warning span. Each test fails when one promise
// breaks: the warning is shown with the sidecar's words while the session is
// live, and goes when the session ends, switches to the pin (no warning from
// the sidecar), or there is no session.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const builtRenderer = path.join(here, '..', 'dist', 'renderer', 'renderer.js');

/** `drawModelWarning` bound to a stand-in span, which the test reads back. */
async function drawer() {
  const src = await fs.readFile(builtRenderer, 'utf8');
  const start = src.indexOf('function drawModelWarning(');
  assert.notEqual(start, -1, 'drawModelWarning not found in the built renderer');
  let depth = 0;
  let i = src.indexOf('{', start);
  for (; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') { depth -= 1; if (depth === 0) break; }
  }
  const span = { hidden: true, textContent: '', title: '' };
  const draw = new Function('agentStripModel', `return (${src.slice(start, i + 1)});`)(span);
  return { draw, span };
}

const WARNING = { model: 'claude-sonnet-5-5', pin: 'opus', text: 'runs claude-sonnet-5-5; this repo pins opus' };

test('a live session off the pin shows the warning in the sidecar\'s words', async () => {
  const { draw, span } = await drawer();
  draw({ live: true, model_warning: WARNING });
  assert.equal(span.hidden, false);
  assert.equal(span.textContent, 'runs claude-sonnet-5-5; this repo pins opus');
  assert.match(span.title, /\.claude\/settings\.json/);
});

test('the warning goes when the session switches, ends, or there is none', async () => {
  const { draw, span } = await drawer();
  draw({ live: true, model_warning: WARNING });
  draw({ live: true, model_warning: null });
  assert.equal(span.hidden, true, 'switched to the pin');
  assert.equal(span.textContent, '');
  draw({ live: true, model_warning: WARNING });
  draw({ live: false, model_warning: WARNING });
  assert.equal(span.hidden, true, 'ended');
  draw({ live: true, model_warning: WARNING });
  draw(null);
  assert.equal(span.hidden, true, 'no session');
});
