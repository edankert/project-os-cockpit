// The other projects' needs-you count (FEAT-0162 / TASK-0683), served by
// the shell on the `needs:others` IPC channel.
//
// This test lived in project-row.test.mjs until TASK-0716 removed the test
// run and CI from the top bar, and with them the renderer's project row. The
// count is still the shell's. Runs the built needs-others.js as a module. It
// fails when one rule breaks: fresh counts only, `M+` for a missing or old
// one, nothing at zero, never this project's own count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { needsOthers, COUNT_FRESH_MS } = require(path.join(here, '..', 'dist', 'ipc', 'needs-others.js'));

test("the other projects' count adds fresh counts, marks a missing or old one, and leaves this project out", () => {
  const now = Date.parse('2026-10-24T12:00:00Z');
  const at = (ms) => new Date(now - ms).toISOString();
  const rows = [
    { id: 'self', count: { count: 9, asOf: at(0), source: 'live' } },
    { id: 'a', count: { count: 3, asOf: at(1000), source: 'live' } },
    { id: 'b', count: { count: 2, asOf: at(COUNT_FRESH_MS - 1000), source: 'cold' } },
  ];
  assert.deepEqual(needsOthers('self', rows, now), { count: 5, partial: false, text: '5 in other projects' });
  const stale = [...rows, { id: 'c', count: { count: 4, asOf: at(COUNT_FRESH_MS), source: 'cold' } }];
  assert.deepEqual(needsOthers('self', stale, now), { count: 5, partial: true, text: '5+ in other projects' });
  const unread = [...rows, { id: 'd', count: { count: null, asOf: null, source: 'unknown' } }];
  assert.equal(needsOthers('self', unread, now).text, '5+ in other projects');
  const none = [rows[0], { id: 'a', count: { count: 0, asOf: at(0), source: 'live' } }];
  assert.equal(needsOthers('self', none, now).text, '', 'zero is left out');
});
