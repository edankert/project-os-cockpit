// Where a link in a rendered note goes (TASK-0751).
//
// Runs the built link-target.js the way the renderer loads it, a plain script
// defining globals, and reads the built renderer.js and index.html for how it
// is wired in. Each test fails when one promise breaks: a relative link
// resolves against the open note's folder; an HTML file opens in the viewer;
// the renderer's click handler uses both; and a design note asks for the
// design register every time it opens.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');
const BASE = 'http://127.0.0.1:8767';

let lt;
let html;
let renderer;
before(async () => {
  const src = await fs.readFile(path.join(dist, 'link-target.js'), 'utf-8');   // fail loudly rather than skip
  const ctx = vm.createContext({ URL });
  vm.runInContext(`${src}\n;globalThis.__lt = { linkFolderOf, classifyLinkFrom, routeForDocsRel };`, ctx);
  const plain = (fn) => (...a) => JSON.parse(JSON.stringify(fn(...a)) ?? 'null');
  lt = Object.fromEntries(Object.entries(ctx.__lt).map(([k, fn]) => [k, plain(fn)]));
  html = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
  renderer = await fs.readFile(path.join(dist, 'renderer.js'), 'utf-8');
});

/** The body of one top-level function in the built renderer. */
const fnBody = (name) => {
  const start = renderer.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  const end = renderer.indexOf('\n}\n', start);
  return renderer.slice(start, end);
};

test('a relative link resolves against the folder of the note it is written in', () => {
  const open = 'designs/DES-0018-One-Way-To-Answer-What-Waits-On-You.md';
  assert.deepEqual(lt.classifyLinkFrom('DES-0018-round-2-solution-types.html', BASE, open),
    { kind: 'docs', rel: 'designs/DES-0018-round-2-solution-types.html' });
  assert.deepEqual(lt.classifyLinkFrom('../issues/ISS-0001-X.md#why', BASE, 'features/f/FEAT-0001-F.md'),
    { kind: 'docs', rel: 'features/issues/ISS-0001-X.md#why' });
  assert.deepEqual(lt.classifyLinkFrom('__attachments__/a.png', BASE, open),
    { kind: 'docs', rel: 'designs/__attachments__/a.png' });
});

test('an absolute link, a virtual page or no open page resolves against docs/', () => {
  assert.deepEqual(lt.classifyLinkFrom('/docs/features/x/FEAT-0001-F.md', BASE, 'designs/DES-0001-D.md'),
    { kind: 'docs', rel: 'features/x/FEAT-0001-F.md' });
  assert.equal(lt.linkFolderOf('~overview/PHASE-045'), '');
  assert.equal(lt.linkFolderOf(null), '');
  assert.equal(lt.linkFolderOf('README.md'), '');
  assert.equal(lt.linkFolderOf('designs/DES-0001-D.md#x/y'), 'designs/');
  assert.deepEqual(lt.classifyLinkFrom('ROADMAP.md', BASE, '~overview'), { kind: 'docs', rel: 'ROADMAP.md' });
});

test('fragments, other routes and other hosts are classified as before', () => {
  assert.deepEqual(lt.classifyLinkFrom('#steps', BASE, 'a/b.md'), { kind: 'fragment', frag: 'steps' });
  assert.deepEqual(lt.classifyLinkFrom('https://example.com/x', BASE, 'a/b.md'), { kind: 'external', url: 'https://example.com/x' });
  assert.deepEqual(lt.classifyLinkFrom('/_static/x.css', BASE, 'a/b.md'), { kind: 'external', url: `${BASE}/_static/x.css` });
  assert.deepEqual(lt.classifyLinkFrom('', BASE, 'a/b.md'), { kind: 'unknown' });
  assert.deepEqual(lt.classifyLinkFrom('mailto:x@y', BASE, 'a/b.md'), { kind: 'unknown' });
});

test('an HTML file opens in the viewer; anything else renders as before', () => {
  assert.equal(lt.routeForDocsRel('designs/DES-0018-round-2-solution-types.html'), '~view/designs/DES-0018-round-2-solution-types.html');
  assert.equal(lt.routeForDocsRel('reference/Page.HTM#top'), '~view/reference/Page.HTM');
  assert.equal(lt.routeForDocsRel('designs/My%20Page.html'), '~view/designs/My%20Page.html', 'kept encoded, as the banner builds it');
  assert.equal(lt.routeForDocsRel('features/x/FEAT-0001-F.md#why'), 'features/x/FEAT-0001-F.md#why');
  assert.equal(lt.routeForDocsRel('notes/html.md'), 'notes/html.md');
});

test('the renderer loads the module first and its click handler uses both rules', () => {
  const at = html.indexOf('<script src="./link-target.js">');
  assert.ok(at > 0 && at < html.indexOf('<script src="./renderer.js">'), 'link-target.js loads before renderer.js');
  assert.match(fnBody('classifyLink'), /classifyLinkFrom\(href, sidecarBaseUrl, currentRel\)/,
    'links resolve against the open note, not against docs/');
  const click = renderer.slice(renderer.indexOf("docView.addEventListener('click'"));
  assert.match(click.slice(0, 2000), /case 'docs':\s*e\.preventDefault\(\);\s*void navigateTo\(routeForDocsRel\(cls\.rel\)\);/,
    'a docs link goes through routeForDocsRel, so an HTML file reaches the viewer');
});

test('a design note asks for the design register every time it opens', () => {
  const at = renderer.indexOf("=== 'design') {");
  assert.ok(at > 0, 'the design-note branch is in renderer.js');
  const branch = renderer.slice(at, renderer.indexOf('buildDesignNoteBanner(', at));
  assert.match(branch, /await fetchDesignRegister\(\);/);
  assert.doesNotMatch(branch, /designRegister\.length/, 'not only when the register is empty');
});
