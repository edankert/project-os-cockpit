// The external agent-state hook finds the project that owns a worktree
// (TASK-0815).
//
// An agent's checkout under `.claude/worktrees/` carries its own
// SNAPSHOT.yaml, so the hook's walk stopped there and wrote the state file
// inside the worktree, where nothing reads it. This runs the script the
// cockpit really installs, built from `hookScript()`, with a payload whose
// `cwd` is inside a worktree, and looks where the state file landed.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = path.join(here, '..', 'dist', 'ipc', 'app-settings.js');

let script;
before(() => {
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(built, 'utf-8'), {
    module, exports: module.exports, process, console,
    require: (name) => {
      if (name === 'electron') return { app: { getPath: () => os.tmpdir() }, ipcMain: { handle: () => {} } };
      if (name === 'node:fs') return fs;
      if (name === 'node:os') return os;
      if (name === 'node:path') return path;
      if (name === './codex-external-hooks') return { configureCodexExternalHooks: () => ({ ok: true }) };
      if (name === './agent-instrument') return { MAIN_MODELS: ['project', 'fable', 'opus'], writeMainModel: () => ({ ok: true }) };
      throw new Error(`Unexpected import: ${name}`);
    },
  }, { filename: built });
  script = module.exports.hookScript();
  assert.match(script, /def find_root\(start\):/);
});

/** Run the hook once with a Stop event from `cwd`; return the state files written under `root`. */
function runFrom(root, cwd) {
  const hook = path.join(root, 'hook.py');
  fs.writeFileSync(hook, script);
  const payload = JSON.stringify({ hook_event_name: 'Stop', session_id: 's1', cwd });
  const env = { ...process.env };
  delete env.COCKPIT_NO_INSTRUMENT;
  const run = spawnSync('python3', [hook], { input: payload, env, encoding: 'utf-8' });
  assert.equal(run.status, 0, run.stderr);
  const found = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'agent-state.json') found.push(path.relative(root, p));
    }
  };
  walk(root);
  return found;
}

function project() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hook-root-')));
  const repo = path.join(root, 'repo');
  const tree = path.join(repo, '.claude', 'worktrees', 'agent-a1');
  fs.mkdirSync(path.join(tree, 'android', 'app'), { recursive: true });
  fs.mkdirSync(path.join(repo, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'SNAPSHOT.yaml'), 'project: {}\n');
  fs.writeFileSync(path.join(tree, 'SNAPSHOT.yaml'), 'project: {}\n');
  return { root, repo, tree };
}

test('an event from inside a worktree lands in the project that owns it', () => {
  const { root, tree } = project();
  try {
    assert.deepEqual(runFrom(root, path.join(tree, 'android', 'app')), ['repo/.cockpit/agent-state.json']);
    const state = JSON.parse(fs.readFileSync(path.join(root, 'repo', '.cockpit', 'agent-state.json'), 'utf-8'));
    assert.equal(state.state, 'waiting');
    assert.equal(state.session_id, 's1');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the worktree folder itself counts too', () => {
  const { root, tree } = project();
  try {
    assert.deepEqual(runFrom(root, tree), ['repo/.cockpit/agent-state.json']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('an event from the project folder is unchanged', () => {
  const { root, repo } = project();
  try {
    assert.deepEqual(runFrom(root, path.join(repo, 'docs')), ['repo/.cockpit/agent-state.json']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a folder that is not in a project writes nothing', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hook-none-')));
  try {
    fs.mkdirSync(path.join(root, 'elsewhere'));
    assert.deepEqual(runFrom(root, path.join(root, 'elsewhere')), []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
