// A window with nothing but the overview's queue in it (FEAT-0177), for
// `overview-queue.test.mjs` and `sitting.test.mjs`.
//
// Runs the built answer-bar.js, phase-list.js and overview-queue.js whole,
// and the bar's and the queue's own functions cut from the built renderer.js,
// so a test drives the code the app runs. What lies outside the queue is a
// fake that records: the sidecar answers from `server`, navigating sets the
// page, the app element keeps its classes, and the bar element keeps its HTML.

import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'renderer');

/** The renderer functions the queue runs through, cut out by name. */
const FROM_RENDERER = [
  'stripFragment', 'isCompletedStatus', 'barCurrent', 'barPrompts', 'refreshBarCards', 'barScheduleDue', 'paintBar',
  'barOpenNote', 'barAnswer', 'barAnswerPrompt', 'barOnKey', 'answerApproval',
  'queueDispatch', 'queuePlaceBar', 'queueHoldsPage', 'queueFollowWorkspace', 'queueAnswered',
  'queueFocusSelected', 'queueCurrentRows', 'queueFetchRowCard', 'queueOpenItem', 'queueOpenRow',
  'queueStartPass', 'queueStillListed', 'queueWithdraw', 'queueListHere', 'queueWireList', 'barOnClick',
  'refreshObligationBadges', 'barPickOption', 'barShowPart',
];

let sources;
async function load() {
  if (sources) return sources;
  const read = (f) => fs.readFile(path.join(dist, f), 'utf-8');   // fail loudly rather than skip
  sources = {
    renderer: await read('renderer.js'),
    bar: await read('answer-bar.js'),
    completed: await read('completed-work.js'),
    phaseList: await read('phase-list.js'),
    queue: await read('overview-queue.js'),
  };
  return sources;
}

/** One function's text from renderer.js, `async` included. */
export function cut(renderer, name) {
  let start = renderer.indexOf(`\nfunction ${name}(`);
  let at = start + 1;
  const asyncAt = renderer.indexOf(`\nasync function ${name}(`);
  if (asyncAt >= 0) { start = asyncAt; at = asyncAt + 1; }
  assert.ok(start >= 0, `${name} is not in renderer.js`);
  return renderer.slice(at, renderer.indexOf('\n}\n', at) + 3);
}

const phase = (key, status) => ({ key, title: `${key} title`, status, rel: `phases/${key}.md`, tasks: { done: 1, in_progress: 1, backlog: 0 } });
const item = (id, type, verb, group, counted = true) =>
  ({ id, title: `${id} title`, rel: `x/${id}.md`, type, verb, group, counted, resting: !counted, reason: counted ? '' : 'waiting for a later phase', view: 'intent' });

/** The overview's rows, in drawn order: REQ-0041 and DES-0017 under
 *  PHASE-016, then ADR-0026 and ISS-0300 on the No phase line, then
 *  REQ-0032 resting under the planned PHASE-029. */
export const PHASES = [phase('PHASE-016', 'active'), phase('PHASE-029', 'planned')];
export const ITEMS = [
  item('REQ-0041', 'requirement', 'Approve', 'PHASE-016'),
  item('DES-0017', 'design', 'Accept', 'PHASE-016'),
  item('ADR-0026', 'adr', 'Decide', 'none'),
  item('ISS-0300', 'issue', 'Triage', 'none'),
  item('REQ-0032', 'requirement', 'Approve', 'PHASE-029', false),
];

/** The card the fake sidecar files for a row. */
export function rowCard(id, extra = {}) {
  const it = ITEMS.find((i) => i.id === id);
  return {
    card_id: `c-${id}`, kind: it?.type === 'issue' ? 'triage' : 'accept', note_id: id, note_rel: `x/${id}.md`,
    title: `${it?.verb ?? 'Open'} ${id}: ${id} title`, asked_by: 'the overview', options: [], ...extra,
  };
}

class FakeClassList {
  constructor() { this.set = new Set(); }
  add(c) { this.set.add(c); }
  remove(c) { this.set.delete(c); }
  contains(c) { return this.set.has(c); }
  toggle(c, on) { if (on ?? !this.set.has(c)) this.set.add(c); else this.set.delete(c); }
}

/** A window on the overview of project `p1`. `server` decides what each POST
 *  answers: `server[path](body)` returns `[status, json]`. */
export async function makeWindow({ items = ITEMS, phases = PHASES, cards = [], approvals = {}, server = {} } = {}) {
  const src = await load();
  const log = { navigated: [], posts: [], answered: [], status: [], paneDraws: 0, navLoads: 0 };
  const barElement = {
    hidden: true, className: '', innerHTML: '', focused: 0,
    contains: () => false, querySelector: () => null, focus() { this.focused += 1; },
  };
  const ctx = vm.createContext({
    console, log, Promise, Map, Set, JSON, String, Number, Array, Object, Math, Error, TypeError,
    document: { activeElement: null, addEventListener() {}, dispatchEvent() { return true; }, querySelectorAll: () => [] },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    sidecarPost: async (p, body) => {
      log.posts.push([p, body]);
      // Withdrawing a row's card succeeds unless a test says otherwise.
      const [status, json] = server[p] ? server[p](body)
        : p === '/api/cockpit/cards/row/withdraw' ? [200, { ok: true, card: null }]
        : [404, { ok: false, error: `no ${p}` }];
      return { ok: status < 400, status, json: async () => json };
    },
    // The overview's payload is `listed`, the rows the sidecar lists now.
    // Until a test sets it the sidecar has no payload to give (503): a row
    // asked about counts as gone, and the counts the bar refetches after an
    // answer (TASK-0805) change nothing. Every other GET is the card list.
    fetch: async (url) => {
      const rows = String(url).includes('/api/cockpit/obligations');
      if (rows && ctx.__listed() === null) return { ok: false, status: 503, json: async () => ({}) };
      return {
        ok: true, status: 200,
        json: async () => (rows ? { items: ctx.__listed(), total: ctx.__listed().length } : { cards: ctx.__cards() }),
      };
    },
    loadWsNav: () => { log.navLoads += 1; return Promise.resolve(); },
    navigateTo: (rel) => { log.navigated.push(rel); ctx.__t.set('currentRel', rel); return Promise.resolve(); },
    showStatus: (text, kind) => { log.status.push([text, kind ?? 'info']); },
    scheduleHide: () => {},
    barMarkPassage: () => {},
    renderOverviewScopePane: () => { log.paneDraws += 1; },
    barEl: () => barElement,
    barMove: () => {},
    effectiveName: (w) => w.name,
    approvalCardText: () => ({ note: '' }),
    cockpitApi: { approvals: { answer: async (ws, id, d) => { log.answered.push([ws, id, d]); return { ok: true }; } } },
  });
  vm.runInContext(`${src.bar}\n${src.completed}\n${src.phaseList}\n${src.queue}\n`
    + 'var COMPLETED_STATUSES = new Set(["done", "superseded", "cancelled"]);\n'
    + 'var activeId = "p1"; var sidecarBaseUrl = "http://127.0.0.1:1"; var currentRel = "~overview";\n'
    + `var workspaces = [{ id: "p1", name: "your-sudoku" }, { id: "p2", name: "your-trainer" }];\n`
    + 'var approvalsByWs = new Map(); var scopePhaseList = null; var phaseListWorkers = []; var phaseListItems = [];\n'
    + 'var storeCards = []; var lastAgentSnap = null; var listed = null; var currentNavMode = "overview"; var queueNeedsYou = null;\n'
    + 'var phaseListItemsKey = ""; var phaseListTotal = 0;\n'
    + 'var appEl = { classList: null }; var wsNavContent = { querySelectorAll: () => [] };\n'
    + 'var barState = { cards: [], answers: BAR_ANSWERS_DEFAULT, index: 0, draft: barEmptyDraft(null), draftFor: "", busy: false, opened: "", lapsed: [], showLapsed: false, dueTimer: null };\n'
    + 'var queueState = queueInitial("p1");\n'
    + FROM_RENDERER.map((n) => cut(src.renderer, n)).join('\n')
    + '\nglobalThis.__t = { set: (k, v) => { eval(k + " = v"); }, get: (k) => eval(k) };\n'
    + 'globalThis.__cards = () => storeCards;\n'
    + 'globalThis.__listed = () => listed;\n', ctx);
  ctx.__t.set('appEl', { classList: new FakeClassList() });
  ctx.__t.set('scopePhaseList', phases);
  ctx.__t.set('phaseListItems', items);
  ctx.__t.set('storeCards', cards);
  ctx.__t.set('approvalsByWs', new Map(Object.entries(approvals)));
  ctx.__t.set('barState', { ...ctx.__t.get('barState'), cards: cards.slice() });
  const t = ctx.__t;
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return {
    ctx, log, bar: barElement, settle,
    get: (k) => t.get(k),
    set: (k, v) => t.set(k, v),
    call: (code) => vm.runInContext(code, ctx),
    shown: () => t.get('barCurrent()'),
    sitting: () => t.get('appEl').classList.contains('queue-pass'),
    list: () => t.get('phaseListQueue'),
    /** The rows project `ws` hides now, answered from the bar. */
    hidden: (ws = 'p1') => [...t.get(`phaseListHidden(${JSON.stringify(ws)})`)],
    /** The store's open cards, as the sidecar would list them now. */
    store: (list) => t.set('storeCards', list),
    /** Press a key in the bar. */
    key: (k) => { let stopped = false; t.get('barOnKey')({ key: k, metaKey: false, ctrlKey: false, altKey: false, target: { matches: () => false }, preventDefault() { stopped = true; } }); return stopped; },
  };
}
