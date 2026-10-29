// The cockpit window's writes reach the sidecar with the shell's secret, and
// the window never holds it (TASK-0754).
//
// Runs the built sidecar-write.js with stand-ins for Electron and the sidecar
// registry, against a real HTTP server that records what arrives. Then reads
// the built renderer and preload for how the window uses it: every write goes
// through `sidecarPost`, and no write names `user:edwin` any more.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');
const SECRET = 'k'.repeat(64);

let server;
let base;
const seen = [];
before(async () => {
  server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      seen.push({ url: req.url, headers: req.headers, body });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, echo: body ? JSON.parse(body) : null }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function load({ url = base, secret = SECRET } = {}) {
  const handlers = {};
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(dist, 'ipc', 'sidecar-write.js'), 'utf-8'), {
    module, exports: module.exports, Buffer, URL, setTimeout, clearTimeout,
    require: (name) => {
      if (name === 'electron') return { ipcMain: { handle: (ch, fn) => { handlers[ch] = fn; } } };
      if (name === './sidecar') return { sidecarUrlFor: () => url, sidecarSecretFor: () => secret };
      return require(name);
    },
  });
  module.exports.registerSidecarWriteIpc();
  return { mod: module.exports, write: handlers['sidecar:write'] };
}
const topFrame = { senderFrame: { parent: null } };

test('a write from the window carries the secret and no Origin', async () => {
  const { write } = load();
  seen.length = 0;
  const r = await write(topFrame, 'ws-1', '/api/notes/transition', { id: 'ISS-0001', to: 'open' });
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(r.json.echo)), { id: 'ISS-0001', to: 'open' });  // across the vm realm
  assert.equal(seen[0].url, '/api/notes/transition');
  assert.equal(seen[0].headers['x-cockpit-secret'], SECRET);
  assert.equal(seen[0].headers['content-type'], 'application/json');
  assert.equal(seen[0].headers.origin, undefined, 'the sidecar refuses a write with a foreign Origin');
});

test('with no secret known the write still goes, unsigned', async () => {
  const { write } = load({ secret: null });
  seen.length = 0;
  const r = await write(topFrame, 'ws-1', '/api/notes/tick', {});
  assert.equal(r.status, 200);
  assert.equal(seen[0].headers['x-cockpit-secret'], undefined);
});

test('a frame inside the window cannot write, and only /api/ routes are written', async () => {
  const { write, mod } = load();
  seen.length = 0;
  const framed = await write({ senderFrame: { parent: {} } }, 'ws-1', '/api/notes/tick', {});
  assert.equal(framed.status, 0);
  for (const bad of ['/docs/x.md', '/api/notes/tick?x=1', '/api/../healthz', 'http://evil/api/x', '', null]) {
    assert.equal(mod.isWritePath(bad), false, String(bad));
    assert.equal((await write(topFrame, 'ws-1', bad, {})).status, 0, String(bad));
  }
  assert.equal(seen.length, 0, 'nothing reached the sidecar');
});

test('no running sidecar is an error, not a hang', async () => {
  const { write } = load({ url: null });
  const r = await write(topFrame, 'ws-1', '/api/notes/tick', {});
  assert.equal(r.status, 0);
  assert.match(r.error, /not running/);
});

test('the window sends every write through sidecarPost and names nobody', () => {
  const renderer = fs.readFileSync(path.join(dist, 'renderer', 'renderer.js'), 'utf-8');
  const preload = fs.readFileSync(path.join(dist, 'preload.js'), 'utf-8');
  const main = fs.readFileSync(path.join(dist, 'main.js'), 'utf-8');
  assert.match(preload, /sidecarWrite: \(workspaceId, path, body\) => electron_1\.ipcRenderer\.invoke\('sidecar:write'/);
  assert.match(main, /registerSidecarWriteIpc\)\(\)/);
  assert.match(renderer, /const resp = await sidecarPost\(path, body\);/, 'postJson goes through sidecarPost');
  const posts = [...renderer.matchAll(/method: 'POST'/g)].length;
  assert.equal(posts, 2, 'only sidecarPost\'s fallback and the tab-state heartbeat post directly');
  assert.doesNotMatch(renderer, /(actor|reviewer|by|runner): 'user:edwin'/,
    'a write names nobody; the sidecar takes the name from the secret');
});
