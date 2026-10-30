// The start-up check of `.cockpit/url` deletes only the file it checked
// (TASK-0807, after ISS-0007 / TASK-0146).
//
// Runs against the BUILT module (`dist/ipc/stale-url.js`) with real HTTP
// servers standing in for sidecars. The defect it guards: on 2026-10-30
// the janitor checked a repo's old address, found another repo's sidecar
// on that port, and deleted the file after this repo's new sidecar had
// already rewritten it. Two live sidecars lost their address file, so
// `cockpit ask` could not find them.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as http from 'node:http';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = path.join(here, '..', 'dist', 'ipc', 'stale-url.js');

let mod;
let tmp;
const servers = [];

before(async () => {
  await fs.access(built); // fail loudly rather than silently skipping
  mod = await import(`file://${built}`);
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'stale-url-'));
});

after(async () => {
  for (const s of servers) await new Promise((r) => s.close(r));
  await fs.rm(tmp, { recursive: true, force: true });
});

/** A sidecar answering identity for `root`. `onRequest` runs before it
 *  answers, so a case can act while the check is in flight. */
async function fakeSidecar(root, onRequest = async () => {}) {
  const server = http.createServer(async (req, res) => {
    await onRequest();
    if (req.url === '/api/cockpit/identity') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ root }));
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}

/** A port nothing listens on: bind, note the port, close. */
async function deadUrl() {
  const server = http.createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  await new Promise((r) => server.close(r));
  return `http://127.0.0.1:${port}`;
}

async function workspace(name, url) {
  const root = path.join(tmp, name);
  await fs.mkdir(path.join(root, '.cockpit'), { recursive: true });
  const urlFile = path.join(root, '.cockpit', 'url');
  await fs.writeFile(urlFile, url + '\n');
  return { root: await fs.realpath(root), urlFile };
}

const fast = { probeTimeoutMs: 300, retryDelayMs: 50 };

test('an address that answers for this repo is kept', async () => {
  const root = path.join(tmp, 'live');
  await fs.mkdir(root, { recursive: true });
  const url = await fakeSidecar(await fs.realpath(root));
  const ws = await workspace('live', url);
  assert.equal(await mod.janitorUrlFile(ws.urlFile, ws.root, fast), 'kept');
  assert.equal((await fs.readFile(ws.urlFile, 'utf-8')).trim(), url);
});

test('an address nothing answers is deleted', async () => {
  const ws = await workspace('dead', await deadUrl());
  assert.equal(await mod.janitorUrlFile(ws.urlFile, ws.root, fast), 'removed');
  await assert.rejects(fs.access(ws.urlFile));
});

test('an address answering for another repo is deleted', async () => {
  const other = await fakeSidecar('/somewhere/else');
  const ws = await workspace('wrong', other);
  assert.equal(await mod.janitorUrlFile(ws.urlFile, ws.root, fast), 'removed');
  await assert.rejects(fs.access(ws.urlFile));
});

test("a file a starting sidecar rewrites during the check survives", async () => {
  // The 2026-10-30 case: the old address now belongs to another repo's
  // sidecar, and this repo's new sidecar writes its own address while
  // the janitor is asking the old one who it is.
  const fresh = 'http://127.0.0.1:8767';
  let ws;
  const other = await fakeSidecar('/another/repo', async () => {
    await fs.writeFile(ws.urlFile, fresh + '\n');
  });
  ws = await workspace('raced', other);
  assert.equal(await mod.janitorUrlFile(ws.urlFile, ws.root, fast), 'rewritten');
  assert.equal((await fs.readFile(ws.urlFile, 'utf-8')).trim(), fresh);
});

test('a file rewritten during the retry wait survives', async () => {
  const ws = await workspace('raced-dead', await deadUrl());
  const fresh = 'http://127.0.0.1:8770';
  const pending = mod.janitorUrlFile(ws.urlFile, ws.root, { probeTimeoutMs: 300, retryDelayMs: 200 });
  await new Promise((r) => setTimeout(r, 60));
  await fs.writeFile(ws.urlFile, fresh + '\n');
  assert.equal(await pending, 'rewritten');
  assert.equal((await fs.readFile(ws.urlFile, 'utf-8')).trim(), fresh);
});

test('no file and a non-local address are left alone', async () => {
  const root = path.join(tmp, 'none');
  await fs.mkdir(root, { recursive: true });
  assert.equal(await mod.janitorUrlFile(path.join(root, '.cockpit', 'url'), root, fast), 'none');
  const ws = await workspace('remote', 'http://192.0.2.5:8765');
  assert.equal(await mod.janitorUrlFile(ws.urlFile, ws.root, fast), 'not-local');
  assert.equal((await fs.readFile(ws.urlFile, 'utf-8')).trim(), 'http://192.0.2.5:8765');
});
