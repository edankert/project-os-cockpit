// The cockpit's main-model setting reaches the shell of every cockpit terminal
// (FEAT-0187 / TASK-0837, TST-0121).
//
// Runs the built app-settings.js and agent-instrument.js against a stand-in
// Electron `app` whose state folder is temporary, drives the setting through
// its real `settings:set` handler, and starts the generated zsh files in a
// real zsh with a stand-in HOME. A shell that is "already open" is a real
// interactive zsh reading its commands from a pipe: the setting changes
// between two of its commands.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'ipc');
const appPath = path.join(here, '..');
const hasZsh = fs.existsSync('/bin/zsh');

let savedKillSwitch;
before(() => { savedKillSwitch = process.env.COCKPIT_NO_INSTRUMENT; delete process.env.COCKPIT_NO_INSTRUMENT; });
after(() => { if (savedKillSwitch !== undefined) process.env.COCKPIT_NO_INSTRUMENT = savedKillSwitch; });

function run(file, requireFn) {
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(dist, file), 'utf-8'), {
    module, exports: module.exports, process, require: requireFn,
    console: { ...console, error: () => {} },
  }, { filename: path.join(dist, file) });
  return module.exports;
}

/** The app as it starts: the instrument module, and the settings with their IPC handlers registered. */
function start(state) {
  const handlers = new Map();
  const electron = {
    app: { getPath: () => state, getAppPath: () => appPath },
    ipcMain: { handle: (channel, fn) => handlers.set(channel, fn) },
  };
  const base = (name) => name === 'electron' ? electron
    : name === 'node:fs' ? fs : name === 'node:path' ? path : name === 'node:os' ? os
      : assert.fail(`unexpected import ${name}`);
  const instrument = run('agent-instrument.js', base);
  const settings = run('app-settings.js', (name) => name === './agent-instrument' ? instrument
    : name === './codex-external-hooks' ? { configureCodexExternalHooks: () => ({ ok: true }) } : base(name));
  settings.registerSettingsIpc();
  return {
    instrument,
    get: () => handlers.get('settings:get')(),
    set: (patch) => handlers.get('settings:set')(null, patch),
    modelFile: instrument.mainModelFile(),
  };
}

function sandbox(userZshrc = '') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cockpit-main-model-'));
  const home = path.join(root, 'home');
  const state = path.join(root, 'state');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(state, { recursive: true });
  fs.writeFileSync(path.join(home, '.zshrc'), userZshrc);
  return { root, home, state, done: () => fs.rmSync(root, { recursive: true, force: true }) };
}

function shellEnv(instrument, home, extra = {}) {
  return { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: home, ...instrument.env, ...extra };
}

/** Runs `script` in an interactive zsh started from the generated files; returns stdout and stderr. */
function zsh(instrument, home, script, extra = {}) {
  const result = spawnSync('/bin/zsh', ['-i', '-c', script], {
    env: shellEnv(instrument, home, extra), encoding: 'utf-8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.stderr);
  return { out: result.stdout, err: result.stderr };
}

const SHOW = 'print -r -- "model=${ANTHROPIC_MODEL-unset} marker=${COCKPIT_ANTHROPIC_MODEL-unset} type=${(t)ANTHROPIC_MODEL}"';

/** A zsh that stays open; `send` types one command and waits for its output. */
function openShell(instrument, home, extra = {}) {
  const child = spawn('/bin/zsh', ['-i'], { env: shellEnv(instrument, home, extra), stdio: ['pipe', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d.toString('utf-8'); });
  child.stderr.on('data', () => {});
  let n = 0;
  return {
    async send(command) {
      const mark = `__done_${++n}__`;
      const from = out.length;
      child.stdin.write(`${command}; print -r -- ${mark}\n`);
      const end = Date.now() + 5000;
      while (!out.includes(mark, from)) {
        if (Date.now() > end) throw new Error(`no answer to ${command}: ${out}`);
        await new Promise((r) => setTimeout(r, 10));
      }
      return out.slice(from, out.indexOf(mark, from));
    },
    /** Ends the shell and waits until it is gone, so the folder it writes to can be removed. */
    close() {
      return new Promise((resolve) => {
        if (child.exitCode !== null || child.signalCode !== null) return resolve();
        const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
        child.once('exit', () => { clearTimeout(timer); resolve(); });
        child.stdin.end('exit\n');
      });
    },
  };
}

test('the setting is each project\'s own by default, stores Fable and Opus, and reads an unknown value as the default', () => {
  const box = sandbox();
  try {
    let app = start(box.state);
    assert.equal(app.get().mainModel, 'project');
    assert.equal(fs.existsSync(app.modelFile), false, 'the default writes no file');
    assert.equal(path.basename(app.modelFile), 'main-model');
    assert.equal(path.dirname(app.modelFile), path.join(box.state, 'instrument'));

    for (const model of ['fable', 'opus']) {
      const res = app.set({ mainModel: model });
      assert.equal(res.ok, true, res.error);
      assert.equal(res.settings.mainModel, model);
      assert.equal(fs.readFileSync(app.modelFile, 'utf-8'), `${model}\n`);
      app = start(box.state);
      assert.equal(app.get().mainModel, model, 'stored and read back at the next launch');
    }

    const wrong = app.set({ mainModel: 'sonnet' });
    assert.equal(wrong.ok, false);
    assert.equal(wrong.settings.mainModel, 'opus', 'an unknown choice changes nothing');
    assert.equal(fs.readFileSync(app.modelFile, 'utf-8'), 'opus\n');

    assert.equal(app.set({ mainModel: 'project' }).ok, true);
    assert.equal(fs.readFileSync(app.modelFile, 'utf-8'), '', 'back to each project\'s own: an empty file');

    const stored = path.join(box.state, 'app-settings.json');
    for (const value of ['sonnet', 5, null, 'Opus']) {
      fs.writeFileSync(app.modelFile, 'opus\n');
      fs.writeFileSync(stored, JSON.stringify({ externalHook: false, mainModel: value }));
      app = start(box.state);
      assert.equal(app.get().mainModel, 'project', `stored ${JSON.stringify(value)} reads as the default`);
      assert.equal(fs.readFileSync(app.modelFile, 'utf-8'), '', 'and the file agrees with it at launch');
    }
    fs.writeFileSync(stored, JSON.stringify({ externalHook: false, externalCodexHook: false }));
    assert.equal(start(box.state).get().mainModel, 'project', 'a settings file from before this setting');
  } finally {
    box.done();
  }
});

test('with Fable or Opus chosen the shell exports it with its marker, also in a nested shell; with the default it exports nothing', { skip: !hasZsh }, () => {
  const box = sandbox('alias claude="claude --mine"\n');
  try {
    const app = start(box.state);
    const instrument = app.instrument.ensureInstrumentation('ws');
    assert.equal(instrument.env.ANTHROPIC_MODEL, undefined, 'set in the shell, never in the spawn environment');
    for (const [model, want] of [['fable', 'model=fable marker=fable type=scalar-export'],
      ['opus', 'model=opus marker=opus type=scalar-export'], ['project', 'model=unset marker=unset type=']]) {
      assert.equal(app.set({ mainModel: model }).ok, true);
      const { out } = zsh(instrument, box.home, `${SHOW}; zsh -i -c '${SHOW.replace(/'/g, "'\\''")}'; print -r -- "claude=$(whence -w claude)"`);
      const lines = out.trim().split('\n');
      assert.equal(lines[0], want, model);
      assert.equal(lines[1], want, `nested shell, ${model}`);
      assert.equal(lines[2], 'claude=claude: alias', 'the person\'s claude alias is left alone');
    }
  } finally {
    box.done();
  }
});

test('an ANTHROPIC_MODEL from the person\'s zshrc is kept, and so is one typed after the cockpit\'s', { skip: !hasZsh }, async () => {
  let box = sandbox('export ANTHROPIC_MODEL=claude-sonnet-5-5\n');
  try {
    const app = start(box.state);
    app.set({ mainModel: 'opus' });
    const instrument = app.instrument.ensureInstrumentation('ws');
    assert.match(zsh(instrument, box.home, SHOW).out, /^model=claude-sonnet-5-5 marker=unset /m);
    const shell = openShell(instrument, box.home);
    try {
      assert.match(await shell.send(SHOW), /^model=claude-sonnet-5-5 marker=unset /m);
      app.set({ mainModel: 'fable' });
      assert.match(await shell.send(SHOW), /^model=claude-sonnet-5-5 marker=unset /m, 'a change of the setting does not touch it');
    } finally { await shell.close(); }
  } finally {
    box.done();
  }
  box = sandbox();
  try {
    const app = start(box.state);
    app.set({ mainModel: 'opus' });
    const shell = openShell(app.instrument.ensureInstrumentation('ws'), box.home);
    try {
      assert.match(await shell.send(SHOW), /^model=opus marker=opus /m);
      await shell.send('export ANTHROPIC_MODEL=haiku');
      assert.match(await shell.send(SHOW), /^model=haiku marker=unset /m, 'a model typed by hand is the person\'s');
      app.set({ mainModel: 'fable' });
      assert.match(await shell.send(SHOW), /^model=haiku marker=unset /m);
    } finally { await shell.close(); }
  } finally {
    box.done();
  }
  // An empty value is still a value the person set: with no marker beside it, it is kept.
  box = sandbox('export ANTHROPIC_MODEL=\n');
  try {
    const app = start(box.state);
    app.set({ mainModel: 'opus' });
    const instrument = app.instrument.ensureInstrumentation('ws');
    assert.match(zsh(instrument, box.home, SHOW).out, /^model= marker=unset type=scalar-export$/m, 'an empty value the person exported is kept');
  } finally {
    box.done();
  }
});

test('a shell that is already open follows a change of the setting at its next command', { skip: !hasZsh }, async () => {
  const box = sandbox();
  try {
    const app = start(box.state);
    const shell = openShell(app.instrument.ensureInstrumentation('ws'), box.home);
    try {
      assert.match(await shell.send(SHOW), /^model=unset marker=unset /m);
      for (const [model, want] of [['opus', /^model=opus marker=opus type=scalar-export$/m],
        ['fable', /^model=fable marker=fable type=scalar-export$/m], ['project', /^model=unset marker=unset /m]]) {
        assert.equal(app.set({ mainModel: model }).ok, true);
        assert.match(await shell.send(SHOW), want, `after choosing ${model}`);
      }
      // What Claude itself would see: the variable reaches a child process.
      app.set({ mainModel: 'opus' });
      assert.match(await shell.send('/usr/bin/env | /usr/bin/grep "^ANTHROPIC_MODEL="'), /^ANTHROPIC_MODEL=opus$/m);
    } finally { await shell.close(); }
  } finally {
    box.done();
  }
});

test('the hook is registered once, runs no other program, and survives a missing, empty or unreadable file', { skip: !hasZsh }, async () => {
  const box = sandbox();
  try {
    const app = start(box.state);
    const instrument = app.instrument.ensureInstrumentation('ws');
    const zshrc = path.join(instrument.zdotdir, '.zshrc');
    const lists = 'print -r -- "pre=${(j:,:)preexec_functions} cmd=${(j:,:)precmd_functions}"';
    const twice = zsh(instrument, box.home, `source ${zshrc}; source ${zshrc}; ${lists}`).out;
    for (const list of ['pre', 'cmd']) {
      const names = (twice.match(new RegExp(`${list}=(\\S*)`)) ?? [])[1]?.split(',') ?? [];
      assert.equal(names.filter((f) => f === '_cockpit_main_model').length, 1, `${list}: ${twice}`);
    }

    // With no PATH no other program can start, and the hook still reads the file.
    app.set({ mainModel: 'opus' });
    const shell = openShell(instrument, box.home);
    try {
      await shell.send('path=()');
      assert.match(await shell.send(SHOW), /^model=opus marker=opus /m);
    } finally { await shell.close(); }

    const states = {
      missing: () => fs.rmSync(app.modelFile, { force: true }),
      empty: () => fs.writeFileSync(app.modelFile, ''),
      'no newline': () => fs.writeFileSync(app.modelFile, 'opus'),
      unreadable: () => { fs.writeFileSync(app.modelFile, 'opus\n'); fs.chmodSync(app.modelFile, 0o000); },
      folder: () => { fs.rmSync(app.modelFile, { force: true }); fs.mkdirSync(app.modelFile); },
      unknown: () => fs.writeFileSync(app.modelFile, 'sonnet\n'),
    };
    for (const [name, make] of Object.entries(states)) {
      fs.rmSync(app.modelFile, { recursive: true, force: true });
      make();
      const { out, err } = zsh(instrument, box.home, SHOW);
      const want = name === 'no newline' ? /^model=opus marker=opus /m : /^model=unset marker=unset /m;
      assert.match(out, want, name);
      assert.doesNotMatch(err, /main-model|permission denied|is a directory/i, `${name}: ${err}`);
    }
  } finally {
    fs.rmSync(path.join(box.state, 'instrument', 'main-model'), { recursive: true, force: true });
    box.done();
  }
});

test('the kill switch: no hook, no export, and the setting writes no file', { skip: !hasZsh }, () => {
  const box = sandbox();
  try {
    const app = start(box.state);
    app.set({ mainModel: 'opus' });
    const instrument = app.instrument.ensureInstrumentation('ws');
    const { out } = zsh(instrument, box.home, `${SHOW}; print -r -- "hooks=\${(j:,:)preexec_functions},\${(j:,:)precmd_functions}"`,
      { COCKPIT_NO_INSTRUMENT: '1' });
    assert.match(out, /^model=unset marker=unset /m);
    assert.match(out, /^hooks=/m);
    assert.doesNotMatch(out, /_cockpit_main_model/);
    fs.rmSync(app.modelFile);
    process.env.COCKPIT_NO_INSTRUMENT = '1';
    try {
      assert.equal(app.set({ mainModel: 'fable' }).ok, true);
      assert.equal(fs.existsSync(app.modelFile), false);
    } finally {
      delete process.env.COCKPIT_NO_INSTRUMENT;
    }
  } finally {
    box.done();
  }
});

test('the sidecar is given the file\'s path, and nothing when the kill switch is on', () => {
  const box = sandbox();
  try {
    const { instrument, modelFile } = start(box.state);
    assert.deepEqual({ ...instrument.mainModelEnv() }, { COCKPIT_MAIN_MODEL_FILE: modelFile });
    process.env.COCKPIT_NO_INSTRUMENT = '1';
    try {
      assert.deepEqual({ ...instrument.mainModelEnv() }, {});
    } finally {
      delete process.env.COCKPIT_NO_INSTRUMENT;
    }
  } finally {
    box.done();
  }
});
