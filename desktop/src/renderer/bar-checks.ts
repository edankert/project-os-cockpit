// The `checks` card in the bar (FEAT-0175, TASK-0774, DES-0018 round 3,
// scenario 6). Registers its drawing and keys with `barRegisterKind`
// (TASK-0761); until it does, a `checks` card is drawn and answered as a
// question. A plain script, loaded after answer-bar.js and release-test.js:
// no imports, no exports.
//
// One card is one acceptance test. The bar shows one of its steps at a time,
// and the test note above the bar highlights that step. Keys 1 to 5 give the
// step its result and move on: pass, partial, fail, blocked, not applicable.
// Every result but a pass asks for one line first. After the last step the
// card lists every result and what Send will write; nothing is written
// before Send. A result is a value picked in a step, never a sixth answer
// (DES-0018, rule 3): the answers on this card are Send, Decline and Later.
//
// What the person has picked so far lives in `draft.extra`:
//   at       the step on screen, counted from 0; past the last step is the
//            review card
//   results  step number -> { result, reason }
//   asking   the result waiting for its line, or ''

interface BarChecksStep { n: number; text: string; expected?: string }
interface BarChecksResult { result: string; reason: string }
interface BarChecksState { at: number; results: Record<string, BarChecksResult>; asking: string }
interface BarChecksView { stage: 'step' | 'ask' | 'review'; at: number; step: BarChecksStep | null }

/** The five results the number keys give, in key order. */
const BAR_CHECKS_RESULTS: { key: string; result: string; label: string }[] = [
  { key: '1', result: 'pass', label: 'Pass' },
  { key: '2', result: 'partial', label: 'Partial' },
  { key: '3', result: 'fail', label: 'Fail' },
  { key: '4', result: 'blocked', label: 'Blocked' },
  { key: '5', result: 'na', label: 'N/A' },
];

function barChecksLabel(result: string): string {
  return BAR_CHECKS_RESULTS.find((r) => r.result === result)?.label ?? result;
}

function barChecksSteps(card: BarCard): BarChecksStep[] {
  const steps = (card.payload as { steps?: BarChecksStep[] } | undefined)?.steps;
  return Array.isArray(steps) ? steps : [];
}

function barChecksPlatform(card: BarCard): string {
  return String((card.payload as { platform?: string } | undefined)?.platform ?? '');
}

function barChecksState(draft: BarDraft): BarChecksState {
  const e = draft.extra as Partial<BarChecksState>;
  return {
    at: typeof e.at === 'number' && e.at >= 0 ? e.at : 0,
    results: e.results && typeof e.results === 'object' ? e.results : {},
    asking: typeof e.asking === 'string' ? e.asking : '',
  };
}

function barChecksWith(draft: BarDraft, next: Partial<BarChecksState>, text?: string): BarDraft {
  return { ...draft, mode: '', text: text ?? draft.text, extra: { ...draft.extra, ...barChecksState(draft), ...next } };
}

function barChecksView(card: BarCard, draft: BarDraft): BarChecksView {
  const steps = barChecksSteps(card);
  const st = barChecksState(draft);
  const at = Math.min(st.at, steps.length);
  if (at >= steps.length) return { stage: 'review', at, step: null };
  return { stage: st.asking ? 'ask' : 'step', at, step: steps[at] };
}

function barChecksComplete(card: BarCard, draft: BarDraft): boolean {
  const st = barChecksState(draft);
  return barChecksSteps(card).every((s) => !!st.results[String(s.n)]?.result);
}

/** Give the step on screen a result. A pass moves on; any other result asks
 *  for its line first. */
function barChecksPick(card: BarCard, draft: BarDraft, result: string): BarDraft {
  const v = barChecksView(card, draft);
  if (v.stage !== 'step' || !v.step || !BAR_CHECKS_RESULTS.some((r) => r.result === result)) return draft;
  if (result !== 'pass') return barChecksWith(draft, { asking: result }, '');
  const results = { ...barChecksState(draft).results, [String(v.step.n)]: { result, reason: '' } };
  return barChecksWith(draft, { results, at: v.at + 1 }, '');
}

/** Record the line the person typed for the result they picked. */
function barChecksCommit(card: BarCard, draft: BarDraft): BarDraft {
  const v = barChecksView(card, draft);
  const st = barChecksState(draft);
  const line = draft.text.replace(/\s+/g, ' ').trim().slice(0, 500);
  if (v.stage !== 'ask' || !v.step || !line) return draft;
  const results = { ...st.results, [String(v.step.n)]: { result: st.asking, reason: line } };
  return barChecksWith(draft, { results, asking: '', at: v.at + 1 }, '');
}

function barChecksCancel(draft: BarDraft): BarDraft {
  return barChecksWith(draft, { asking: '' }, '');
}

/** One step back; from the review card, to the last step. */
function barChecksBack(card: BarCard, draft: BarDraft): BarDraft {
  const v = barChecksView(card, draft);
  return barChecksWith(draft, { asking: '', at: Math.max(0, v.at - 1) }, '');
}

function barChecksGoto(card: BarCard, draft: BarDraft, n: number): BarDraft {
  const at = barChecksSteps(card).findIndex((s) => s.n === n);
  return at < 0 ? draft : barChecksWith(draft, { asking: '', at }, '');
}

/** Keep the result a step already has and go to the next step. */
function barChecksNext(card: BarCard, draft: BarDraft): BarDraft {
  const v = barChecksView(card, draft);
  if (v.stage !== 'step' || !v.step || !barChecksState(draft).results[String(v.step.n)]) return draft;
  return barChecksWith(draft, { at: v.at + 1 }, '');
}

/** The one result the test note gets and the words written with it: the
 *  most serious result, each line of a result that is not a pass joined as
 *  `check N: <line>`. That is the release test page's `rtNoteResults`
 *  wording, kept so the ledger reads the same whichever wrote it, and
 *  Python's `roll_up` in card_checks.py makes the same pair.
 *
 *  `rtWorst` comes from release-test.js, which index.html loads first. If it
 *  is missing, `error` says so and the card offers no Send: an empty result
 *  would read as "no result yet", which is not what is wrong. */
function barChecksRollUp(card: BarCard, draft: BarDraft): { mark: string; reason: string; error?: string } {
  if (typeof rtWorst !== 'function') {
    return { mark: '', reason: '', error: 'The release test page (release-test.js) did not load before this card, so the result cannot be worked out. Reload the cockpit.' };
  }
  const st = barChecksState(draft);
  const rows = barChecksSteps(card).filter((s) => st.results[String(s.n)]?.result)
    .map((s) => ({ n: s.n, ...st.results[String(s.n)] }));
  const mark = rtWorst(rows.map((r) => r.result));
  const reason = rows.filter((r) => r.result !== 'pass' && r.reason).map((r) => `check ${r.n}: ${r.reason}`).join('; ');
  return { mark, reason };
}

function barChecksProgress(card: BarCard, draft: BarDraft): string {
  const steps = barChecksSteps(card);
  const st = barChecksState(draft);
  const v = barChecksView(card, draft);
  const pips = steps.map((s, k) => {
    const r = st.results[String(s.n)]?.result;
    return `<span class="${k === v.at && v.stage !== 'review' ? 'cur' : r ? 'done' : ''}" title="${barEsc(`step ${s.n}${r ? `: ${barChecksLabel(r)}` : ''}`)}"></span>`;
  }).join('');
  const where = v.stage === 'review' ? `All ${steps.length} steps` : `Step ${v.at + 1} of ${steps.length}`;
  const platform = barChecksPlatform(card);
  return `<div class="checks-progress"><span class="bar-pips">${pips}</span> ${barEsc(where)}`
    + `${platform ? ` · results go to the ${barEsc(platform)} ledger` : ''}</div>`;
}

function barChecksStepHtml(card: BarCard, draft: BarDraft, v: BarChecksView): string {
  const st = barChecksState(draft);
  const step = v.step as BarChecksStep;
  const has = st.results[String(step.n)];
  const buttons = BAR_CHECKS_RESULTS.map((r) => {
    const on = v.stage === 'ask' ? st.asking === r.result : has?.result === r.result;
    return `<button type="button" class="bar-opt checks-r checks-r-${r.result}${on ? ' sel' : ''}" data-bar-kind="checks" data-act="pick" data-result="${r.result}"`
      + `${v.stage === 'ask' ? ' disabled' : ''}><kbd>${r.key}</kbd>${r.label}</button>`;
  }).join('');
  const expected = step.expected ? `<div class="checks-expect"><span>Expect</span> ${barEsc(barChecksQuote(step.expected))}</div>` : '';
  const had = has && v.stage === 'step'
    ? `<div class="checks-had">Recorded: ${barEsc(barChecksLabel(has.result))}${has.reason ? ` — ${barEsc(has.reason)}` : ''}. <kbd>⏎</kbd> keeps it.</div>` : '';
  const back = v.at > 0 ? '<button type="button" class="bar-opt" data-bar-kind="checks" data-act="back"><kbd>b</kbd>Back</button>' : '';
  const line = v.stage === 'ask'
    ? `<div class="bar-words checks-line"><textarea class="bar-text" data-bar-text placeholder="One line: what ${st.asking === 'na' ? 'makes it not apply' : st.asking === 'blocked' ? 'stopped you' : 'happened'}">${barEsc(draft.text)}</textarea>`
      + `<button type="button" class="bar-opt go" data-bar-kind="checks" data-act="commit"><kbd>⏎</kbd>Record ${barEsc(barChecksLabel(st.asking))}</button>`
      + '<button type="button" class="bar-opt" data-bar-kind="checks" data-act="cancel"><kbd>Esc</kbd>Cancel</button></div>'
    : '';
  return `${barChecksProgress(card, draft)}<div class="checks-step"><span class="checks-n">${step.n}</span>`
    + `<span class="checks-text">${barEsc(barChecksQuote(step.text))}</span></div>${expected}${had}`
    + `<div class="bar-opts checks-results">${buttons}${back}</div>${line}`;
}

function barChecksReviewHtml(card: BarCard, draft: BarDraft): string {
  const st = barChecksState(draft);
  const rows = barChecksSteps(card).map((s) => {
    const r = st.results[String(s.n)];
    return `<li class="checks-row" data-bar-kind="checks" data-act="goto" data-step="${s.n}" title="Change this step">`
      + `<span class="checks-n">${s.n}</span><span class="checks-text">${barEsc(barChecksQuote(s.text))}</span>`
      + `<span class="checks-r-chip checks-r-${barEsc(r?.result || 'none')}">${r ? barEsc(barChecksLabel(r.result)) : 'no result'}</span>`
      + `${r?.reason ? `<span class="checks-why">${barEsc(r.reason)}</span>` : ''}</li>`;
  }).join('');
  const { mark, reason, error } = barChecksRollUp(card, draft);
  const fails = barChecksSteps(card).filter((s) => st.results[String(s.n)]?.result === 'fail');
  const write = error
    ? `<li class="checks-error">${barEsc(error)}</li>`
    : barChecksComplete(card, draft) && mark
    ? `<li>The ${barEsc(barChecksPlatform(card))} ledger gets one result for ${barEsc(card.note_id)}: <b>${barEsc(barChecksLabel(mark))}</b>${reason ? ` — ${barEsc(reason)}` : ''}.</li>`
      + fails.map((s) => `<li>An issue at triage for step ${s.n}, linked to ${barEsc(card.note_id)}.</li>`).join('')
      + `<li>A line under Decision record in ${barEsc(card.note_id)} says what was sent.</li>`
    : '<li>Some steps have no result yet; click one to give it one.</li>';
  return `${barChecksProgress(card, draft)}<ol class="checks-rows">${rows}</ol>`
    + `<div class="checks-write"><b>What Send writes.</b> Nothing is written until you press it.<ul>${write}</ul></div>`
    + '<div class="bar-opts"><button type="button" class="bar-opt" data-bar-kind="checks" data-act="back"><kbd>b</kbd>Back</button></div>';
}

/** The text of a step as the note shows it: no wikilink, link or emphasis
 *  marks, so it can be found in the rendered page. */
function barChecksQuote(text: string): string {
  return text.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
}

/** Where the steps are in the rendered note: the elements after the heading
 *  called Steps, up to the next heading of the same or a higher level. A
 *  step's words often also appear earlier (Purpose, Setup), so the search
 *  stays inside this region. A note with no such heading (a body of `- [ ]`
 *  checkboxes) is searched whole. */
function barChecksRegion(doc: HTMLElement): HTMLElement[] {
  const heads = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')) as HTMLElement[];
  const head = heads.find((h) => (h.textContent || '').trim().toLowerCase() === 'steps');
  if (!head) return [doc];
  const level = Number(head.tagName.slice(1));
  const out: HTMLElement[] = [];
  for (let el = head.nextElementSibling as HTMLElement | null; el; el = el.nextElementSibling as HTMLElement | null) {
    if (/^H[1-6]$/.test(el.tagName) && Number(el.tagName.slice(1)) <= level) break;
    out.push(el);
  }
  return out.length ? out : [doc];
}

/** Mark a step's text in the note with the given classes; the first mark. */
function barChecksMark(doc: HTMLElement, text: string, classes: string[]): HTMLElement | null {
  if (typeof barMarkQuote !== 'function') return null;
  const quote = barChecksQuote(text);
  const before = new Set(Array.from(doc.querySelectorAll('mark.bar-passage')));
  const find = (q: string): HTMLElement | null => {
    for (const root of barChecksRegion(doc)) {
      const hit = barMarkQuote(root, q);
      if (hit) return hit;
    }
    return null;
  };
  let first = find(quote);
  if (!first && quote.length > 48) first = find(quote.slice(0, 48));
  doc.querySelectorAll('mark.bar-passage').forEach((m) => { if (!before.has(m)) m.classList.add(...classes); });
  return first;
}

barRegisterKind('checks', {
  body(card, draft) {
    const v = barChecksView(card, draft);
    return v.stage === 'review' ? barChecksReviewHtml(card, draft) : barChecksStepHtml(card, draft, v);
  },

  answers(card, draft, all) {
    const pick = (verb: string, fallback: BarAnswer): BarAnswer => all.find((a) => a.verb === verb) ?? fallback;
    const decline = pick('decline', { verb: 'decline', label: 'Decline', key: 'd' });
    const later = pick('later', { verb: 'later', label: 'Later', key: 'l' });
    const send = barChecksView(card, draft).stage === 'review' && barChecksComplete(card, draft)
      && !barChecksRollUp(card, draft).error;
    return send ? [{ ...pick('accept', { verb: 'accept', label: 'Accept', key: 'a' }), label: 'Send' }, decline, later] : [decline, later];
  },

  key(card, draft, key) {
    const v = barChecksView(card, draft);
    if (v.stage === 'ask') {
      if (key === 'Enter') return barChecksCommit(card, draft);
      if (key === 'Escape') return barChecksCancel(draft);
      return draft;
    }
    if (key === 'b') return barChecksBack(card, draft);
    // Decline throws the whole check away, so it is a click, never a key
    // pressed by mistake between two number keys. Change and Reply mean
    // nothing here.
    if (key === 'c' || key === 'r' || key === 'd') return draft;
    if (v.stage === 'review') {
      if (key === 'a') return barChecksComplete(card, draft) && !barChecksRollUp(card, draft).error ? null : draft;
      return /^[1-9]$/.test(key) ? draft : null;
    }
    if (key === 'a') return draft;
    const picked = BAR_CHECKS_RESULTS.find((r) => r.key === key);
    if (picked) return barChecksPick(card, draft, picked.result);
    if (key === 'Enter' || key === 'n') return barChecksNext(card, draft);
    return /^[0-9]$/.test(key) ? draft : null;
  },

  click(card, draft, target) {
    const act = target.dataset.act;
    if (act === 'pick') return barChecksPick(card, draft, target.dataset.result || '');
    if (act === 'commit') return barChecksCommit(card, draft);
    if (act === 'cancel') return barChecksCancel(draft);
    if (act === 'back') return barChecksBack(card, draft);
    if (act === 'goto') return barChecksGoto(card, draft, Number(target.dataset.step));
    return null;
  },

  answerBody(card, draft, verb) {
    if (verb !== 'accept') return {};
    const st = barChecksState(draft);
    return {
      payload: {
        results: barChecksSteps(card).map((s) => ({
          n: s.n, result: st.results[String(s.n)]?.result ?? '', reason: st.results[String(s.n)]?.reason ?? '',
        })),
      },
    };
  },

  // The line for a result is typed in a box the bar draws; Enter records it
  // and Esc cancels, by pressing the buttons beside it. The bar's own handler
  // for that box sends an answer on Cmd+Enter, which this card must not.
  mounted(bar, card, draft) {
    if (barChecksView(card, draft).stage !== 'ask') return;
    const box = bar.querySelector<HTMLTextAreaElement>('textarea[data-bar-text]');
    if (!box) return;
    box.addEventListener('keydown', (e) => {
      const act = e.key === 'Enter' ? 'commit' : e.key === 'Escape' ? 'cancel' : '';
      if (!act) return;
      e.preventDefault();
      e.stopPropagation();
      bar.querySelector<HTMLElement>(`[data-bar-kind="checks"][data-act="${act}"]`)?.click();
    });
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  },

  // The step on screen is highlighted in the test note; steps already given a
  // result are marked with it.
  noteShown(doc, card, draft) {
    const v = barChecksView(card, draft);
    const st = barChecksState(draft);
    for (const s of barChecksSteps(card)) {
      const r = st.results[String(s.n)]?.result;
      if (r && !(v.step && s.n === v.step.n)) barChecksMark(doc, s.text, ['checks-mark', `checks-mark-${r}`]);
    }
    if (v.step) {
      const first = barChecksMark(doc, v.step.text, ['checks-mark', 'checks-mark-current']);
      first?.scrollIntoView({ block: 'center' });
    }
  },
});

/** Start checking a test from the cockpit's own screen: file a `checks` card
 *  for it, show it in the bar and hand the bar the keyboard. The sidecar
 *  refuses a note it cannot check and says why. */
async function barChecksStart(noteId: string): Promise<void> {
  try {
    // No platform is sent. The sidecar picks the open release's, else the only
    // ledger's, else refuses (`verdict_platform`). The checks page's filter
    // (`verdictPlatform()`) is a view setting that may name another platform
    // than the release being tested.
    const r = await sidecarPost('/api/cockpit/cards', { kind: 'checks', note: noteId });
    const data = await r.json() as { ok?: boolean; error?: string; card?: BarCard };
    if (!r.ok || data.ok === false || !data.card) {
      showStatus(data.error || `Could not start checking ${noteId}: HTTP ${r.status}`, 'error');
      scheduleHide(6000);
      return;
    }
    await refreshBarCards();
    const at = barState.cards.findIndex((c) => c.card_id === data.card?.card_id);
    if (at >= 0) { barState.index = at; barMove(0); }
    barEl()?.focus();
  } catch (err) {
    showStatus(`Could not start checking ${noteId}: ${(err as Error).message}`, 'error');
    scheduleHide(6000);
  }
}
