// The strip says which agents a live session runs and what its main loop runs
// now (ISS-0327 / TASK-0689).
//
// Runs the real `runningText` and `drawSessionAgents`, extracted from the
// built renderer, against a stand-in for the strip's agents span. Each test
// fails when one promise breaks: a running call reads as its tool and first
// words; the agents read as a count per kind, with what each was asked and
// runs in the tooltip; and nothing shows once the session is not live.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const builtRenderer = path.join(here, '..', 'dist', 'renderer', 'renderer.js');

/** The source of one function in the built renderer. */
function extract(src, name) {
  const start = src.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} not found in the built renderer`);
  let depth = 0;
  let i = src.indexOf('{', start);
  for (; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') { depth -= 1; if (depth === 0) break; }
  }
  return src.slice(start, i + 1);
}

async function load() {
  const src = await fs.readFile(builtRenderer, 'utf8');
  const span = { hidden: true, textContent: '', title: '' };
  const fns = new Function('agentStripAgents', `
    ${extract(src, 'runningText')}
    ${extract(src, 'drawSessionAgents')}
    return { runningText, drawSessionAgents };
  `)(span);
  return { ...fns, span };
}

const T = '2026-10-24T10:00:00Z';
const reviewer = (id, description, running = null) =>
  ({ id, type: 'independent-reviewer', description, started: T, running });

test('a running call reads as its tool and first words, or the tool alone', async () => {
  const { runningText } = await load();
  assert.equal(runningText({ tool: 'Bash', words: 'pytest -q', started: T }), 'Bash: pytest -q');
  assert.equal(runningText({ tool: 'TodoWrite', words: '', started: T }), 'TodoWrite');
  assert.equal(runningText(null), '');
});

test('the agents read as a count per kind, and the tooltip says what each does', async () => {
  const { drawSessionAgents, span } = await load();
  drawSessionAgents({
    live: true,
    agents: [
      reviewer('a1', 'Review FEAT-0162', { tool: 'Bash', words: 'git diff', started: T }),
      { id: 'e1', type: 'Explore', description: '', started: T, running: null },
      reviewer('a2', 'Second reviewer'),
    ],
  });
  assert.equal(span.hidden, false);
  assert.equal(span.textContent, '2 independent-reviewer · 1 Explore');
  assert.equal(span.title, [
    'independent-reviewer — Review FEAT-0162 — running Bash: git diff',
    'Explore',
    'independent-reviewer — Second reviewer',
  ].join('\n'));
});

test('nothing shows when no agent runs, the session is not live, or there is none', async () => {
  const { drawSessionAgents, span } = await load();
  drawSessionAgents({ live: true, agents: [reviewer('a1', 'x')] });
  assert.equal(span.hidden, false);
  for (const session of [{ live: true, agents: [] }, { live: false, agents: [reviewer('a1', 'x')] }, null]) {
    drawSessionAgents(session);
    assert.equal(span.hidden, true, JSON.stringify(session));
    assert.equal(span.textContent, '');
  }
});
