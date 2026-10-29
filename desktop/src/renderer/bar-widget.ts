// The `widget` card in the bar (FEAT-0176, TASK-0777, TASK-0778, ADR-0046).
//
// An agent sends a small HTML page from the project's `docs/`. The bar frames
// it with `sandbox="allow-scripts"` and nothing else, from the sidecar's
// `/framed/` route. A click in the page can only propose an answer: the page
// posts `{cockpitWidget: 1, propose: "<text>"}` to the cockpit window, and the
// cockpit shows that text beside its own Send button, outside the frame.
// Nothing is sent until Edwin presses Send.
//
// A proposal is accepted only from the bar's current widget frame (ADR-0046
// decision 4). `renderer.ts` has the one `message` listener on the window; it
// passes each message to `barWidgetOnMessage` here and keeps what it returns.
//
// A plain script, loaded after answer-bar.js: no imports, no exports. Tested
// in `tests/bar-widget.test.mjs` and, framed in Electron, in
// `tests/test_card_widget.py`.

/** The flags the widget's frame gets (ADR-0046 decision 1). No
 *  `allow-same-origin`: the frame keeps an opaque origin and cannot read the
 *  cockpit's page or the sidecar. */
const BAR_WIDGET_SANDBOX = 'allow-scripts';
/** The longest proposal accepted, in characters (decision 3). */
const BAR_WIDGET_MAX = 500;
/** How long Send stays disabled after the proposal changes, so a widget
 *  cannot swap the text under Edwin's cursor (decision 7). */
const BAR_WIDGET_HOLD_MS = 500;
/** At most this many ignored messages are logged per card (decision 5). */
const BAR_WIDGET_LOG_MAX = 20;

const barWidgetLogged = new Map<string, number>();

/** The sidecar's URL, from the renderer, when it has loaded. */
function barWidgetBase(): string {
  try {
    return typeof sidecarBaseUrl === 'string' ? sidecarBaseUrl : '';
  } catch {
    return '';
  }
}

/** The frame's URL: the sidecar's `/framed/` route for the card's page. */
function barWidgetSrc(base: string, card: BarCard): string {
  const rel = typeof card.payload?.widget === 'string' ? card.payload.widget : '';
  if (!base || !rel) return '';
  return `${base}/framed/${rel.split('/').map(encodeURIComponent).join('/')}`;
}

/** The proposal held in the draft, or ''. */
function barWidgetProposal(draft: BarDraft): string {
  const p = draft.extra.proposal;
  return typeof p === 'string' ? p : '';
}

/** Whether the proposal changed too recently to be sent. */
function barWidgetHeld(draft: BarDraft, now = Date.now()): boolean {
  const at = Number(draft.extra.proposedAt) || 0;
  return at > 0 && now - at < BAR_WIDGET_HOLD_MS;
}

/** Send and the proposal beside it, or a line saying to choose first. */
function barWidgetSendHtml(draft: BarDraft, now = Date.now()): string {
  const proposal = barWidgetProposal(draft);
  if (!proposal) {
    return '<span class="bar-widget-none">Choose in the widget. A click there only proposes an answer; nothing is sent until you press Send.</span>';
  }
  const held = barWidgetHeld(draft, now);
  const until = (Number(draft.extra.proposedAt) || 0) + BAR_WIDGET_HOLD_MS;
  return `<button type="button" class="bar-opt go bar-widget-go" data-bar-answer="accept" data-held-until="${until}"${held ? ' disabled' : ''}><kbd>a</kbd>Send</button>`
    + `<span class="bar-widget-proposal" data-bar-widget-proposal>${barEsc(proposal)}</span>`;
}

/** The frame and, under it, Send with the proposal. */
function barWidgetBody(card: BarCard, draft: BarDraft): string {
  const src = barWidgetSrc(barWidgetBase(), card);
  const frame = src
    ? `<iframe class="bar-widget-frame" data-bar-widget="${barEsc(card.card_id)}" sandbox="${BAR_WIDGET_SANDBOX}" referrerpolicy="no-referrer" title="A widget sent by ${barEsc(barWho(card.asked_by))}" src="${barEsc(src)}"></iframe>`
    : '<div class="bar-widget-none">The widget\'s page cannot be shown: the sidecar is not running.</div>';
  return `<div class="bar-widget-label">Made by ${barEsc(barWho(card.asked_by))} · sandboxed, cannot send</div>${frame}`
    + `<div class="bar-widget-send">${barWidgetSendHtml(draft)}</div>`;
}

/** Re-enable Send when the hold ends, if the proposal has not changed since. */
function barWidgetRelease(bar: ParentNode): void {
  const go = bar.querySelector<HTMLButtonElement>('.bar-widget-go[disabled]');
  if (!go) return;
  const wait = Number(go.dataset.heldUntil) - Date.now();
  setTimeout(() => {
    const now = bar.querySelector<HTMLButtonElement>('.bar-widget-go');
    if (now && Date.now() >= Number(now.dataset.heldUntil)) now.disabled = false;
  }, Math.max(0, wait) + 10);
}

/** Show a new proposal beside Send without repainting the bar, which would
 *  reload the widget. */
function barWidgetShowProposal(bar: ParentNode | null, draft: BarDraft): void {
  const box = bar?.querySelector<HTMLElement>('.bar-widget-send');
  if (!bar || !box) return;
  box.innerHTML = barWidgetSendHtml(draft);
  barWidgetRelease(bar);
}

function barWidgetIgnore(cardId: string, reason: string): null {
  const seen = barWidgetLogged.get(cardId) ?? 0;
  if (seen < BAR_WIDGET_LOG_MAX) {
    barWidgetLogged.set(cardId, seen + 1);
    console.warn(`[bar widget] a message was ignored: ${reason} (ADR-0046)`);
  }
  return null;
}

/** Remove control and text-direction characters, keeping newlines and tabs. */
function barWidgetClean(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F‎‏‪-‮⁦-⁩]/g, '').trim();
}

/** What a message posted to the cockpit window does to the widget card on
 *  screen: the new draft when it is a proposal from the bar's current widget
 *  frame, or null when it is ignored (ADR-0046 decisions 3 to 5).
 *  `card` is the card on screen, or null when the bar shows anything else. */
function barWidgetOnMessage(
  e: { source: unknown; origin: string; data: unknown },
  bar: ParentNode | null,
  card: BarCard | null,
  draft: BarDraft,
  now = Date.now(),
): BarDraft | null {
  const data = e.data as Record<string, unknown> | null;
  const claims = !!data && typeof data === 'object' && 'cockpitWidget' in data;
  const frame = bar?.querySelector<HTMLIFrameElement>('iframe[data-bar-widget]') ?? null;
  const fromFrame = !!frame && e.source != null && e.source === frame.contentWindow;
  // Not a widget's message and not from the widget: someone else's, silently.
  if (!claims && !fromFrame) return null;
  const id = card?.card_id ?? '';
  if (!card || card.kind !== 'widget') return barWidgetIgnore(id, 'no widget card is on screen');
  if (!frame) return barWidgetIgnore(id, 'the bar shows no widget frame');
  if (frame.dataset.barWidget !== card.card_id) return barWidgetIgnore(id, 'the frame belongs to another card');
  if (!fromFrame) return barWidgetIgnore(id, 'it did not come from the bar\'s widget frame');
  if (e.origin !== 'null') return barWidgetIgnore(id, `its origin is ${e.origin}, not a sandboxed frame's`);
  if (!claims || data?.cockpitWidget !== 1) return barWidgetIgnore(id, 'it is not a proposal');
  if (typeof data.propose !== 'string') return barWidgetIgnore(id, 'its proposal is not text');
  const text = barWidgetClean(data.propose);
  if (!text) return barWidgetIgnore(id, 'its proposal is empty');
  if (text.length > BAR_WIDGET_MAX) return barWidgetIgnore(id, `its proposal is over ${BAR_WIDGET_MAX} characters`);
  if (text === barWidgetProposal(draft)) return null;
  return { ...draft, extra: { ...draft.extra, proposal: text, proposedAt: now } };
}

barRegisterKind('widget', {
  body: barWidgetBody,
  // Send is drawn beside the proposal, so the row keeps Reply, Decline, Later.
  answers: (_card, _draft, all) => all.filter((a) => a.verb !== 'accept' && a.verb !== 'change'),
  // `a` is Send: it does nothing with no proposal, or while the proposal has
  // just changed. `c` is not offered.
  key: (_card, draft, key) => {
    if (key === 'c') return draft;
    if (key === 'a' && (!barWidgetProposal(draft) || barWidgetHeld(draft))) return draft;
    return null;
  },
  // Send's answer is the text shown beside it, and nothing else.
  answerBody: (_card, draft, verb) => (verb === 'accept' ? { text: barWidgetProposal(draft) } : {}),
  mounted: (bar) => barWidgetRelease(bar),
});
