// A new cockpit terminal starts without another Claude session's variables
// (ISS-0319 / TASK-0652).
//
// Runs the built terminal.js with stand-ins for Electron, node-pty and tmux.
// The app's own environment and the tmux server's global environment both
// carry what a Claude session in another cockpit terminal leaves behind; the
// test reads back the environment the terminal is spawned with and the tmux
// commands issued before the session is created.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = path.join(here, '..', 'dist', 'ipc', 'terminal.js');
const tmux = '/opt/homebrew/bin/tmux';
const userData = '/private/tmp/terminal-inherited-env-test';
const instrument = path.join(userData, 'instrument', 'other-workspace');
const plugin = '/Applications/Cockpit/plugin/claude-code';

/** What a Claude session in another cockpit terminal leaves behind. */
const leftBehind = {
  CLAUDECODE: '1',
  CLAUDE_PID: '1247',
  CLAUDE_EFFORT: 'high',
  CLAUDE_CODE_ENTRYPOINT: 'cli',
  CLAUDE_CODE_CHILD_SESSION: '1',
  CLAUDE_CODE_SESSION_ID: '177b9b4e-b9cb-4962-9408-ed4887bc6aef',
  CLAUDE_CODE_SESSION_ATTENDED: '1',
  CLAUDE_CODE_EXECPATH: '/Users/someone/.local/share/claude/versions/2.1.292',
  CLAUDE_CODE_MAX_OUTPUT_TOKENS: '64000',
  CLAUDE_CODE_MESSAGING_SOCKET: '/tmp/cc-socks/1247.sock',
  CLAUDE_CODE_MESSAGING_TOKEN: 'e9a5',
  AI_AGENT: 'claude',
  TMUX: '/private/tmp/tmux-502/cockpit,1833,10',
  TMUX_PANE: '%3',
  ZDOTDIR: path.join(instrument, 'zdotdir'),
  COCKPIT_INSTRUMENT_DIR: instrument,
  CLAUDE_CODE_PLUGIN_DIRS: `/Users/someone/my-plugins:${plugin}`,
};

function harness({ appEnv, serverEnv }) {
  const source = fs.readFileSync(built, 'utf-8');
  const handlers = new Map();
  const tmuxCalls = [];
  const spawns = [];
  const window = { id: 7, isDestroyed: () => false, webContents: { send() {} } };
  const fakeRequire = (name) => {
    if (name === 'electron') return {
      app: { getPath: () => userData, quit() {} },
      BrowserWindow: { fromWebContents: () => window, fromId: () => window },
      ipcMain: { handle: (channel, handler) => handlers.set(channel, handler), on() {} },
    };
    if (name === 'node:child_process') return {
      execFileSync: (_binary, args) => {
        if (args[0] === '-V') return 'tmux 3.7b';
        tmuxCalls.push([...args]);
        if (args.includes('show-environment')) {
          if (serverEnv === null) throw new Error('no server running');
          return Object.entries(serverEnv).map(([k, v]) => `${k}=${v}`).join('\n') + '\n-REMOVED\n';
        }
        return '';
      },
      execFile: (_binary, _args, _options, callback) => queueMicrotask(() => callback(null, '', '')),
    };
    if (name === 'node:fs') return { existsSync: (file) => file === tmux, mkdirSync() {}, writeFileSync() {} };
    if (name === 'node:os') return os;
    if (name === 'node:path') return path;
    if (name === 'node-pty') return {
      spawn: (file, args, options) => {
        spawns.push({ file, args, env: options.env, tmuxCallsBefore: tmuxCalls.length });
        return { onData() {}, onExit() {}, write() {}, resize() {}, kill() {} };
      },
    };
    if (name === './agent-instrument') return {
      ensureInstrumentation: () => null,
      claudePluginDir: () => plugin,
    };
    throw new Error(`Unexpected import: ${name}`);
  };
  const module = { exports: {} };
  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: fakeRequire,
    process: { env: appEnv, platform: 'darwin' },
    console,
    setTimeout,
  }, { filename: built });
  module.exports.registerTerminalIpc({ getActiveWindow: () => window });
  const spawn = handlers.get('terminal:spawn')({ sender: 'owner' }, { workspaceId: 'ws', cwd: '/private/tmp' });
  assert.equal(spawn.ok, true);
  return { tmuxCalls, spawns, inheritedValue: module.exports.inheritedValue };
}

const own = { SHELL: '/bin/zsh', HOME: '/Users/someone', PATH: '/usr/bin:/bin' };

test('a terminal is spawned without the variables another Claude session left in the app', () => {
  const h = harness({ appEnv: { ...own, ...leftBehind }, serverEnv: null });
  assert.equal(h.spawns.length, 1);
  const env = h.spawns[0].env;
  for (const name of Object.keys(leftBehind)) {
    if (name === 'CLAUDE_CODE_PLUGIN_DIRS') continue;
    assert.equal(env[name], undefined, `${name} reached the terminal`);
  }
  assert.equal(env.CLAUDE_CODE_PLUGIN_DIRS, '/Users/someone/my-plugins');
  assert.equal(env.PATH, own.PATH);
  assert.equal(env.HOME, own.HOME);
  assert.equal(env.TERM, 'xterm-256color');
});

test('the running tmux server loses the same variables before the session is created', () => {
  const h = harness({ appEnv: own, serverEnv: { ...leftBehind, LANG: 'en_GB.UTF-8' } });
  const before = h.tmuxCalls.slice(0, h.spawns[0].tmuxCallsBefore);
  const unset = before.filter((a) => a.includes('-u')).map((a) => a.at(-1)).sort();
  const expected = Object.keys(leftBehind).filter((n) => n !== 'CLAUDE_CODE_PLUGIN_DIRS').sort();
  assert.deepEqual(unset, expected);
  const reset = before.filter((a) => a.includes('set-environment') && !a.includes('-u'));
  assert.deepEqual(reset.map((a) => a.slice(-2)), [['CLAUDE_CODE_PLUGIN_DIRS', '/Users/someone/my-plugins']]);
  assert.equal(before.some((a) => a.includes('LANG')), false, 'an unrelated variable was touched');
  for (const args of before.filter((a) => a.includes('set-environment'))) {
    assert.deepEqual(args.slice(0, 4), ['-L', 'cockpit', 'set-environment', '-g']);
  }
});

test('a Code Mode 1 a cockpit shell supplied is dropped, with its marker; the person\'s own value is kept (FEAT-0185)', () => {
  const ours = { CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '1', COCKPIT_CODE_MODE_DEFAULT: '1' };
  let env = harness({ appEnv: { ...own, ...ours }, serverEnv: null }).spawns[0].env;
  assert.equal(env.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE, undefined, 'a cockpit started from a cockpit terminal passed its 1 on');
  assert.equal(env.COCKPIT_CODE_MODE_DEFAULT, undefined);
  env = harness({ appEnv: { ...own, ...ours, CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '0' }, serverEnv: null }).spawns[0].env;
  assert.equal(env.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE, '0', 'a 0 typed in a cockpit terminal, which still has the marker, was dropped');
  assert.equal(env.COCKPIT_CODE_MODE_DEFAULT, undefined);
  for (const mine of ['1', '0', '']) {
    env = harness({ appEnv: { ...own, CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: mine }, serverEnv: null }).spawns[0].env;
    assert.equal(env.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE, mine, `the person's ${JSON.stringify(mine)} was dropped`);
  }
  const h = harness({ appEnv: own, serverEnv: { ...ours, LANG: 'en_GB.UTF-8' } });
  const unset = h.tmuxCalls.slice(0, h.spawns[0].tmuxCallsBefore)
    .filter((a) => a.includes('-u')).map((a) => a.at(-1)).sort();
  assert.deepEqual(unset, ['CLAUDE_CODE_EXPERIMENTAL_CODE_MODE', 'COCKPIT_CODE_MODE_DEFAULT']);
  const mineOnServer = harness({ appEnv: own, serverEnv: { CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '1' } });
  assert.equal(mineOnServer.tmuxCalls.slice(0, mineOnServer.spawns[0].tmuxCallsBefore).some((a) => a.includes('set-environment')), false);
});

test('an ANTHROPIC_MODEL a cockpit shell exported is dropped, with its marker; the person\'s own is kept (FEAT-0187)', () => {
  const ours = { ANTHROPIC_MODEL: 'opus', COCKPIT_ANTHROPIC_MODEL: 'opus' };
  let env = harness({ appEnv: { ...own, ...ours }, serverEnv: null }).spawns[0].env;
  assert.equal(env.ANTHROPIC_MODEL, undefined, 'a cockpit started from a cockpit terminal took the cockpit\'s model for the person\'s');
  assert.equal(env.COCKPIT_ANTHROPIC_MODEL, undefined);
  env = harness({ appEnv: { ...own, ANTHROPIC_MODEL: 'sonnet', COCKPIT_ANTHROPIC_MODEL: 'opus' }, serverEnv: null }).spawns[0].env;
  assert.equal(env.ANTHROPIC_MODEL, 'sonnet', 'a model typed in a cockpit terminal, which still has the marker, was dropped');
  assert.equal(env.COCKPIT_ANTHROPIC_MODEL, undefined);
  for (const mine of ['opus', 'fable', 'claude-sonnet-5-5', '']) {
    env = harness({ appEnv: { ...own, ANTHROPIC_MODEL: mine }, serverEnv: null }).spawns[0].env;
    assert.equal(env.ANTHROPIC_MODEL, mine, `the person's ${JSON.stringify(mine)} was dropped`);
  }
  const h = harness({ appEnv: own, serverEnv: { ...ours, LANG: 'en_GB.UTF-8' } });
  const unset = h.tmuxCalls.slice(0, h.spawns[0].tmuxCallsBefore)
    .filter((a) => a.includes('-u')).map((a) => a.at(-1)).sort();
  assert.deepEqual(unset, ['ANTHROPIC_MODEL', 'COCKPIT_ANTHROPIC_MODEL']);
  const mineOnServer = harness({ appEnv: own, serverEnv: { ANTHROPIC_MODEL: 'opus' } });
  assert.equal(mineOnServer.tmuxCalls.slice(0, mineOnServer.spawns[0].tmuxCallsBefore).some((a) => a.includes('set-environment')), false);
  const root = path.join(userData, 'instrument');
  assert.equal(h.inheritedValue('ANTHROPIC_MODEL', 'opus', root, plugin, false, 'opus'), undefined);
  assert.equal(h.inheritedValue('ANTHROPIC_MODEL', 'opus', root, plugin, false, 'fable'), 'opus');
  assert.equal(h.inheritedValue('ANTHROPIC_MODEL', 'opus', root, plugin), 'opus');
});

test('the person\'s own ZDOTDIR and plugin folders are kept', () => {
  const { inheritedValue } = harness({ appEnv: own, serverEnv: {} });
  const root = path.join(userData, 'instrument');
  assert.equal(inheritedValue('ZDOTDIR', '/Users/someone/.config/zsh', root, plugin), '/Users/someone/.config/zsh');
  assert.equal(inheritedValue('ZDOTDIR', `${root}-elsewhere/zdotdir`, root, plugin), `${root}-elsewhere/zdotdir`);
  assert.equal(inheritedValue('CLAUDE_CODE_PLUGIN_DIRS', plugin, root, plugin), undefined);
  assert.equal(inheritedValue('CLAUDE_CODE_PLUGIN_DIRS', '/a:/b', root, plugin), '/a:/b');
  assert.equal(inheritedValue('CLAUDE_CODE_PLUGIN_DIRS', `/a:${plugin}`, root, undefined), `/a:${plugin}`);
});

// FEAT-0162 / TASK-0685: the strip above the terminal shows the project's
// facts, so project-os's line above the Claude prompt is turned off. The
// harness's instrumentation is off, and the variable is still set.
test('a terminal turns off project-os\'s line, through the environment and the new tmux session', () => {
  const h = harness({ appEnv: own, serverEnv: {} });
  const spawn = h.spawns[0];
  assert.equal(spawn.env.PROJECT_OS_NO_LINE, '1');
  const i = spawn.args.indexOf('PROJECT_OS_NO_LINE=1');
  assert.ok(i > 0 && spawn.args[i - 1] === '-e', 'the tmux session is created with it');
});
