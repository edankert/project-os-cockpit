// project-os-cockpit plugin for Claude Code (FEAT-0156 / TASK-0649).
//
// A Claude session started in a cockpit terminal reports to that
// workspace's sidecar through this module. The shell puts this folder on
// CLAUDE_CODE_PLUGIN_DIRS (desktop/src/ipc/agent-instrument.ts); nothing is
// written under ~/.claude (RISK-0004).
//
// It replaces the generated claude-settings.json, hook-forward.sh and
// statusline.sh, and posts what they posted to /api/agent-hook:
//
//   * nine hook events, as the JSON a command hook reads on stdin: eight
//     through `forward`, and SessionEnd, which waits for its post. Claude
//     Code raises `classic.<Event>` wherever it would run a settings hook,
//     with that same JSON, so they are forwarded unchanged.
//   * PreToolUse, rebuilt from `tool.call`, which hands over the tool call
//     itself (`tool` and the tool's arguments), not the stdin shape. It is
//     `tool.call` and not `classic.PreToolUse` because only `tool.call`
//     says which loop the call runs in (`agentId`), and it fires only for a
//     call that runs, so a refused call never shows as running (TASK-0689).
//   * the cockpit's own `Statusline` event, rebuilt from `session.measure`
//     into the shape statusline.sh forwarded, so the sidecar and the
//     renderer read cost, context and rate limits as before.
//
// Every hook passes its event on unchanged. A post is never awaited by the
// hook (SessionEnd excepted, for at most a second) and its failure is
// swallowed, so a stalled or missing sidecar never slows a tool call.
//
// The sidecar's address is read from $COCKPIT_INSTRUMENT_DIR/hook-env on
// every post, because the sidecar can respawn on a new port and the shell
// rewrites that file when it does. COCKPIT_NO_INSTRUMENT set to anything
// turns every post off, as it did for the scripts.
//
// The event mapping, and what the status line carried that this cannot, is
// in docs/features/cockpit-plugin/plan/PLAN.md.
//
// It also delivers prompts dispatched from the cockpit (FEAT-0158). Once a
// second it asks the sidecar for deliveries addressed to its own session.
// While no main-loop turn runs, it claims the oldest waiting one, submits it
// with `$.prompt.submit` as the person's own words, and reports the turn that
// starts with it. Nothing is typed into the terminal. The states and routes
// are in docs/features/submitted-dispatch/plan/PLAN.md.
//
// And it lets the person answer a permission prompt from the cockpit
// (FEAT-0159). When Claude Code's own rules, mode and PreToolUse hooks answer
// `ask`, the plugin offers the call to the sidecar and waits for a click,
// until it comes unless the workspace sets a limit (TASK-0752). A grant or a
// denial there is the answer; when the sidecar stops answering, the record is
// closed or a limit runs out, the terminal shows its own prompt as before. An
// `allow` or a `deny` from beneath is never changed. The plugin never holds
// the shell's secret: it offers and reads, it does not answer. The flow is in
// docs/features/answerable-approvals/plan/PLAN.md.

import type { EngineInterface, Register, SessionMeasureInput, Timer } from 'claude-code'

/** How long SessionEnd may hold the exiting session for its post. */
const SESSION_END_WAIT_MS = 1000

/** Marks a post as this plugin's; the sidecar then ignores a second,
 *  unmarked capture of the same session (FEAT-0156, open question 1). */
const MARK = '_cockpit_plugin'

type Payload = Record<string, unknown>

/** The sidecar's base URL, or undefined when nothing should be posted. */
async function sidecarUrl($: EngineInterface): Promise<string | undefined> {
  if (await $.env.get('COCKPIT_NO_INSTRUMENT')) return undefined
  const dir = await $.env.get('COCKPIT_INSTRUMENT_DIR')
  if (!dir) return undefined
  let text: string
  try {
    text = String(await $.fs.read(`${dir}/hook-env`))
  } catch {
    return undefined
  }
  const match = /^COCKPIT_HOOK_URL="?([^"\n]+)"?\s*$/m.exec(text)
  const url = match?.[1]
  // The shell only ever writes a loopback sidecar here; anything else is
  // not ours to post a session's prompts and file paths to.
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(url)) return undefined
  return url.replace(/\/$/, '')
}

/** One request to a sidecar route; its JSON body, or undefined on any failure. */
async function sidecarCall(
  $: EngineInterface, path: string, body?: Payload,
): Promise<{ status: number; json: Payload } | undefined> {
  try {
    const url = await sidecarUrl($)
    if (!url) return undefined
    const response = await $.http.fetch(`${url}${path}`, body === undefined
      ? { method: 'GET' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: response.status, json: JSON.parse(response.text || '{}') as Payload }
  } catch {
    return undefined
  }
}

/** POST one payload to the sidecar. Resolves either way; never throws. */
async function post($: EngineInterface, body: Payload): Promise<void> {
  try {
    const url = await sidecarUrl($)
    if (!url) return
    await $.http.fetch(`${url}/api/agent-hook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, agent: 'claude', [MARK]: true }),
    })
  } catch {
    // The sidecar is gone or refused the post: drop the event, as curl -s did.
  }
}

/** Waits for a post, but no longer than `ms`. */
async function postWithin($: EngineInterface, body: Payload, ms: number): Promise<void> {
  const timer = new AbortController()
  const posting = post($, body)
  // A sleep that fails, or cannot start, ends the wait at once: an exiting
  // session is never held past `ms`, even when that drops its last post.
  let limit: Promise<void>
  try {
    limit = $.clock.sleep(ms, { signal: timer.signal }).then(() => undefined, () => undefined)
  } catch {
    limit = Promise.resolve()
  }
  await Promise.race([posting, limit])
  timer.abort()
}

/** session.measure's figures in the shape statusline.sh forwarded. */
export function statuslinePayload(
  e: Pick<SessionMeasureInput, 'context' | 'rateLimits' | 'cost'>,
  extra: { sessionId: string; cwd: string; startedAt?: number; now?: number; model?: string },
): Payload {
  const cost: Payload = {}
  if (typeof e.cost?.usd === 'number') cost.total_cost_usd = e.cost.usd
  if (typeof extra.startedAt === 'number' && typeof extra.now === 'number') {
    cost.total_duration_ms = Math.max(0, extra.now - extra.startedAt)
  }
  const contextWindow: Payload = { context_window_size: e.context.window }
  if (typeof e.context.percent === 'number') contextWindow.used_percentage = e.context.percent
  const rateLimits: Payload = {}
  for (const limit of e.rateLimits) {
    rateLimits[limit.kind] = { used_percentage: limit.percentUsed, resets_at: limit.resetsAt }
  }
  return {
    hook_event_name: 'Statusline',
    session_id: extra.sessionId,
    cwd: extra.cwd,
    cost,
    context_window: contextWindow,
    rate_limits: rateLimits,
    // The strip names a session on a model the repo does not pin (TASK-0687).
    ...(extra.model ? { model: { id: extra.model } } : {}),
  }
}

/** Starts the post of a hook's stdin JSON and passes the event on. */
const forward = <E, R>($: EngineInterface, e: E, next: (e: E) => R): R => {
  noteMode(e)
  void post($, e as unknown as Payload)
  return next(e)
}

/** PreToolUse in the stdin shape, from the tool call `tool.call` hands over. */
async function preToolUsePayload($: EngineInterface, e: Payload): Promise<Payload> {
  // `agentId` marks a call made inside an agent; the stdin shape names it
  // `agent_id`, beside the call rather than inside its input (TASK-0689).
  // `requestMeta` is a hook's note to an MCP server, never an argument.
  const { tool, tool_use_id: toolUseId, agentId, requestMeta: _meta, ...input } = e
  return {
    hook_event_name: 'PreToolUse',
    session_id: await $.session.id(),
    cwd: await $.session.cwd(),
    tool_name: tool,
    tool_use_id: toolUseId,
    tool_input: input,
    ...(typeof agentId === 'string' && agentId ? { agent_id: agentId } : {}),
  }
}

/** How often the plugin reads an offered approval while it waits. */
const APPROVAL_POLL_MS = 250

/** Reads in a row that may fail before the plugin stops waiting: about 2 s.
 *  With no limit on the wait (TASK-0752), this is what hands a prompt to the
 *  terminal when the app has quit and nobody can answer in the cockpit. */
const APPROVAL_MISSES = 8

/** Tools whose ask a hook can only tighten: a question put to the person and
 *  a plan to approve. A hook's allow does not dismiss their dialog, so they
 *  are never offered to the cockpit. */
const PERSON_ONLY = new Set(['AskUserQuestion', 'ExitPlanMode'])

type Verdict = { decision: 'allow' | 'ask' | 'deny'; reason?: string; decider?: string }

/** The answer a person gave in the cockpit, or undefined while there is none. */
export function cockpitVerdict(record: unknown): Verdict | undefined {
  const r = (record ?? {}) as { status?: unknown; decided_by?: unknown }
  const who = typeof r.decided_by === 'string' && r.decided_by ? r.decided_by : 'a person'
  if (r.status === 'granted') return { decision: 'allow', reason: `Approved in the cockpit by ${who}.` }
  if (r.status === 'denied') return { decision: 'deny', reason: `Denied in the cockpit by ${who}.` }
  return undefined
}

/** The permission modes in which an ask is put to the person in the
 *  terminal. In `auto` the classifier settles it, in `dontAsk` nobody is
 *  asked, and in `plan` a hook can only tighten; offering those would make
 *  every such call wait for nothing (live run, 2026-10-14). */
const PERSON_ASKED_MODES = new Set(['default', 'acceptEdits'])

/** The session's permission mode, from the last classic event that carried
 *  one. Unknown until the first, and an unknown mode offers nothing. */
const session: { mode?: string } = {}

/** Remember the mode a classic event reports. */
function noteMode(e: unknown): void {
  const mode = (e as { permission_mode?: unknown } | null)?.permission_mode
  if (typeof mode === 'string' && mode) session.mode = mode
}

/** Whether an ask from beneath may be offered to the cockpit at all. */
export function offerable(
  e: { tool: string; tool_use_id?: string; ceiling?: string }, asked: Verdict, mode: string | undefined,
): boolean {
  if (asked.decision !== 'ask') return false
  if (!mode || !PERSON_ASKED_MODES.has(mode)) return false
  // A `$.tool.check` query has no call to wait on.
  if (!e.tool_use_id) return false
  if (PERSON_ONLY.has(e.tool)) return false
  // The organization's ceiling is ask: an allow from a hook cannot stand.
  if (e.ceiling === 'ask') return false
  // A hosted session's program answers its asks, not a dialog here.
  if (asked.decider === 'host') return false
  return true
}

/** Offer the call, wait for a click, and hand it back when none comes.
 *  Returns the cockpit's answer, or `asked` unchanged. */
async function askCockpit(
  $: EngineInterface,
  e: { tool: string; input: unknown; tool_use_id?: string; agentId?: string },
  asked: Verdict,
  signal: AbortSignal,
): Promise<Verdict> {
  const offer = await sidecarCall($, '/api/cockpit/approvals/ask', {
    session_id: await $.session.id(),
    tool: e.tool,
    input: e.input,
    tool_use_id: e.tool_use_id,
    agent_id: e.agentId,
  })
  const id = offer?.status === 200 ? offer.json.approval_id : undefined
  // `null` is no limit: wait until the person answers (TASK-0752). An older
  // sidecar always sends a number, and one without `wait_ms` offers nothing.
  const untilAnswered = offer?.json.wait_ms === null
  const waitMs = Number(offer?.json.wait_ms ?? 0)
  if (typeof id !== 'string' || !id || !(untilAnswered || waitMs > 0)) return asked
  try {
    const until = untilAnswered ? Infinity : (await $.clock.now()) + waitMs
    let misses = 0
    while ((await $.clock.now()) < until) {
      await $.clock.sleep(APPROVAL_POLL_MS, { signal })
      const read = await sidecarCall($, `/api/cockpit/approvals?approval_id=${encodeURIComponent(id)}`)
      const record = read?.status === 200
        ? read.json.approval as { status?: unknown } | null | undefined : undefined
      const answer = cockpitVerdict(record)
      if (answer) return answer
      if (!record) {
        if (++misses >= APPROVAL_MISSES) break
        continue
      }
      misses = 0
      // Closed by the session's turn ending, or handed back already: no click
      // can answer it now.
      if (record.status !== 'open') break
    }
  } catch {
    // Interrupted, or the clock failed: fall through and give it back.
  }
  // The sidecar decides under its lock: a click that landed first comes back
  // as the answer; an approval still open goes to the terminal.
  const back = await sidecarCall($, '/api/cockpit/approvals/handed-back', { approval_id: id })
  return cockpitVerdict(back?.json.approval) ?? asked
}

// ---------------------------------------------------------------------------
// Edwin is asked through the bar above the terminal (FEAT-0173, DES-0018).
//
// Claude Code's question dialog becomes a card (D4, TASK-0766). In a cockpit
// terminal the plugin refuses the AskUserQuestion call, files its questions
// and options as one card, and tells the agent the answer comes as its next
// prompt; the sidecar sends it there (TASK-0764). A live test on Claude Code
// 2.1.312 refused the dialog six times: each time the agent ended its turn
// and asked nothing again (TASK-0765). The dialog is let through whenever no
// card can be filed, so a question is never lost.
//
// And a turn that ends with a question to Edwin in the terminal, with no card
// filed, is sent back once per session to file it (TASK-0767).

/** The tool whose dialog becomes a card. */
export const DIALOG_TOOL = 'AskUserQuestion'

/** A card's fields, from the dialog's questions. */
export type DialogCard = {
  title?: string
  options?: string[]
  /** The question takes any number of its options (FEAT-0190). */
  several?: true
  /** With `several`: the dialog's own labels, in the order of `options`. The
   *  sidecar names a ticked option by them (TASK-0861). */
  labels?: string[]
  /** `header` is the dialog's short name for the question ("Horns"), which
   *  the bar shows in its list of questions. */
  parts?: { title: string; options: string[]; header?: string; several?: true; labels?: string[] }[]
}

/** One option as the card shows it: its label, then its description. */
function optionText(o: unknown): string {
  if (typeof o === 'string') return o.trim()
  const r = (o ?? {}) as { label?: unknown; description?: unknown }
  const label = typeof r.label === 'string' ? r.label.trim() : ''
  const description = typeof r.description === 'string' ? r.description.trim() : ''
  return label && description ? `${label}: ${description}` : label || description
}

/** The option's own name, which begins `optionText`'s text. */
function optionLabel(o: unknown): string {
  const r = (o ?? {}) as { label?: unknown }
  return (typeof r.label === 'string' ? r.label.trim() : '') || optionText(o)
}

/** The dialog's questions as a card: one question with its options, or
 *  several as parts. Undefined when the call carries no question. */
export function dialogCard(input: unknown): DialogCard | undefined {
  const questions = (input as { questions?: unknown } | null)?.questions
  if (!Array.isArray(questions)) return undefined
  const parts: NonNullable<DialogCard['parts']> = []
  for (const q of questions) {
    const r = (q ?? {}) as { question?: unknown; options?: unknown; multiSelect?: unknown; header?: unknown }
    const question = typeof r.question === 'string' ? r.question.trim() : ''
    if (!question) continue
    const offered: unknown[] = Array.isArray(r.options) ? r.options.filter((o) => optionText(o)) : []
    const options = offered.map(optionText)
    const header = typeof r.header === 'string' ? r.header.trim() : ''
    const several = r.multiSelect === true
    // The words stay in the title beside `several`: a sidecar older than the
    // field ignores it, and then the words are all Edwin sees. A current one
    // takes them out again (FEAT-0190).
    parts.push({ title: several ? `${question} (any number may be chosen)` : question, options,
      ...(header ? { header } : {}),
      ...(several ? { several: true as const, labels: offered.map(optionLabel) } : {}) })
  }
  if (!parts.length) return undefined
  if (parts.length > 1) return { parts }
  const [{ title, options, several, labels }] = parts
  return { title, options, ...(several ? { several, labels } : {}) }
}

/** Where an inferred note came from, in the words the card and the agent read. */
export const INFERRED_FROM = {
  focus: 'the note last opened in this project with cockpit focus',
  snapshot: "the snapshot's focus item",
} as const

/** The notes a dialog's card may name, best first, from what
 *  `GET /api/cockpit/state` answers. The dialog names none, so the plugin
 *  uses the note last focused with `cockpit focus`, then the snapshot's
 *  focus item (FEAT-0173, open question 3). */
export function dialogNotes(state: unknown): { note: string; from: keyof typeof INFERRED_FROM }[] {
  const s = (state ?? {}) as {
    agent_focus?: { target?: unknown } | null
    now?: { is_focus?: unknown; item?: { id?: unknown } | null; focus?: { id?: unknown } | null } | null
  }
  const out: { note: string; from: keyof typeof INFERRED_FROM }[] = []
  const focused = s.agent_focus?.target
  if (typeof focused === 'string' && focused.trim()) out.push({ note: focused.trim(), from: 'focus' })
  const focusId = s.now?.is_focus === true ? s.now.item?.id : s.now?.focus?.id
  if (typeof focusId === 'string' && focusId && !out.some(c => c.note === focusId)) {
    out.push({ note: focusId, from: 'snapshot' })
  }
  return out
}

/** What the agent reads when its dialog is refused. Its last sentence was
 *  the one the live test needed: without it, three runs of five repeated the
 *  questions in the terminal (TASK-0765). */
export function dialogRefusal(cardId: string, note: string, from: keyof typeof INFERRED_FROM): string {
  return `Edwin answers questions in the cockpit, not in this dialog. Your questions were filed as card ${cardId} `
    + `about ${note} (${INFERRED_FROM[from]}), and he answers them in the bar above the terminal. `
    + `If the questions go out of date before he answers, take the card back with `
    + `\`cockpit withdraw ${cardId} --reason "<why>"\`. `
    + 'His answer arrives as your next prompt. Do not ask again, in this dialog or in text, and do not repeat '
    + 'the questions here. If they wanted something a card cannot hold, such as a number or a date, say so with '
    + '`cockpit ask --wanted "<what>"` next time. Now say in one line that they wait in the cockpit, then end your turn.'
}

/** File the dialog's questions as a card. Returns the refusal the agent
 *  reads, or undefined when no card was filed and the dialog must show. */
async function dialogToCard($: EngineInterface, input: unknown): Promise<string | undefined> {
  const card = dialogCard(input)
  if (!card) return undefined
  const state = await sidecarCall($, '/api/cockpit/state')
  if (state?.status !== 200) return undefined
  const sessionId = await $.session.id()
  for (const { note, from } of dialogNotes(state.json)) {
    const filed = await sidecarCall($, '/api/cockpit/cards', {
      ...card,
      note,
      body: `Asked with Claude Code's question dialog. The dialog names no note, so this card is about ${note}, `
        + `${INFERRED_FROM[from]}.`,
      payload: { asked_with: DIALOG_TOOL, note_inferred_from: from },
      session_id: sessionId,
      asked_by: 'agent:claude',
    })
    const filedCard = filed?.status === 200 ? filed.json.card as { card_id?: unknown; note_id?: unknown } | undefined : undefined
    if (typeof filedCard?.card_id === 'string' && filedCard.card_id) {
      asking.cardFiled = true
      const noteId = typeof filedCard.note_id === 'string' && filedCard.note_id ? filedCard.note_id : note
      return dialogRefusal(filedCard.card_id, noteId, from)
    }
  }
  return undefined
}

/** Whether a call is one the plugin turns into a card: the dialog, which
 *  no settings hook beneath has refused or let through already. */
export function cardable(e: { tool: string }, beneath: { allow?: unknown; deny?: unknown }): boolean {
  return e.tool === DIALOG_TOOL && !beneath.deny && !beneath.allow
}

/** Whether a command runs `cockpit ask`: as `cockpit` (a path to it
 *  included), or as the Python module, `python -m project_os_cockpit.cli`. */
export const FILES_A_CARD = /(^|[\s;&|(/])(cockpit|-m\s+project_os_cockpit(\.cli)?)(\s+--cockpit-url(=|\s+)\S+)?\s+ask(\s|$)/

/** The line `cockpit ask` prints once the sidecar has filed its card. */
const FILED_LINE = /^cockpit ask: card \S+ about \S+ is in the bar/m

/** Whether a Bash call filed a card: it ran `cockpit ask`, did not fail,
 *  and printed the line the command prints once the card is filed. A failed
 *  run, a refusal and `cockpit ask --help` print no such line (TASK-0789). */
export function filedACard(command: unknown, out: unknown): boolean {
  if (typeof command !== 'string' || !FILES_A_CARD.test(command)) return false
  const o = (out ?? {}) as { isError?: unknown; deny?: unknown; text?: unknown; result?: { stdout?: unknown } }
  if (o.isError || o.deny) return false
  const text = typeof o.text === 'string' ? o.text : o.result?.stdout
  return typeof text === 'string' && FILED_LINE.test(text)
}

/** Phrases that ask Edwin for an answer without a question mark. */
const ASKS = /\b(tell me (which|whether|if)|let me know|say (go|yes|which)|reply with|which (one|option)? ?do you (want|prefer)|once you('ve)? (answer|choose|confirm|decide|settle|agree|pick)\w*|when you (agree|settle|decide)\w*)\b/i

/** How many lines of prose at the end of a message are read for a question. */
const ASKING_LINES = 3

/** Whether the last message to the person ends by asking them something: a
 *  sentence ending in a question mark, or a phrase such as "tell me which",
 *  in its last three lines of prose (code blocks skipped; a URL's `?` is not
 *  a question). Checked against the 248 turn ends of 20 recent transcripts,
 *  93 of which asked Edwin: 7 false alarms and 6 misses. The last line alone
 *  had no false alarms and missed 54, because an agent usually adds a
 *  sentence after its question (TASK-0767). */
export function endsWithQuestion(text: unknown): boolean {
  if (typeof text !== 'string') return false
  let inFence = false
  const prose: string[] = []
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue }
    if (!inFence && line.trim()) prose.push(line)
  }
  const tail = prose.slice(-ASKING_LINES).join('\n')
  return /\?(?=[\s*_`"'”’)\]]|$)/u.test(tail) || ASKS.test(tail)
}

/** What the agent is told, once per session, when it asked in the terminal. */
export const REMINDER = 'You ended your turn with a question for Edwin in the terminal. In the cockpit he answers '
  + 'in the bar above the terminal, with the note in front of him. File the question there and end your turn: '
  + '`cockpit ask --note <ID> --quote "<the passage>" --option "<A>" --option "*<your proposal>" "<the question>"` '
  + '(`--several` lets him tick more than one option, `--wanted "<what>"` says what a card cannot hold, and '
  + '`cockpit ask --help` has the rest). Where that command is not installed yet, ask with your question dialog '
  + 'instead: the cockpit turns it into a card. Do not repeat the question here. This reminder comes once per session.'

/** One session's asking: whether this turn filed a card, and whether the
 *  session has had its reminder. */
const asking: { cardFiled: boolean; reminded: boolean } = { cardFiled: false, reminded: false }

/** How often the plugin asks the sidecar for prompts addressed to its session. */
const DELIVERY_POLL_MS = 1000

/** A delivery as the sidecar lists it; only what the plugin reads. */
type Delivery = { did: string; prompt: string; state: string }

/** The prompt between its claim and the report of its turn's start. */
type Sending = { did: string; text: string; candidateTurn?: string; reported: boolean; resolved: boolean }

const isoNow = async ($: EngineInterface): Promise<string> => new Date(await $.clock.now()).toISOString()

/** The session's delivery state; one Claude session per load. */
type DeliveryState = {
  poll?: Timer
  mainTurnRunning: boolean
  /** The person stopped the last main-loop turn with Esc. Claude Code then
   *  refuses a plugin's prompt until the person sends input, so a waiting
   *  prompt is held until their next turn has run (TST-0095, 2026-10-14). */
  interrupted: boolean
  polling: boolean
  sending?: Sending
}

/** How often the plugin tries to report a turn's start when the sidecar
 *  does not answer (TASK-0662): a report lost to a sidecar restart left the
 *  prompt "being submitted" with its turn unrecorded. */
const STARTED_REPORT_TRIES = 3

/** Tell the sidecar the prompt's turn started, once. An answer, a refusal
 *  included, is final; no answer is tried again a second later. */
function reportStarted($: EngineInterface, st: DeliveryState, s: Sending, turnId: string): void {
  if (s.reported) return
  s.reported = true
  void (async () => {
    const startedAt = await isoNow($)
    for (let attempt = 1; attempt <= STARTED_REPORT_TRIES; attempt++) {
      const answer = await sidecarCall($, '/api/cockpit/deliveries/started', { did: s.did, turn_id: turnId, started_at: startedAt })
      if (answer || attempt === STARTED_REPORT_TRIES) return
      await $.clock.sleep(1000).catch(() => undefined)
    }
  })()
    .catch(() => undefined)
    .finally(() => { if (st.sending === s) st.sending = undefined })
}

/** One look at the sidecar: claim and submit the oldest waiting prompt. */
async function deliverOne($: EngineInterface, st: DeliveryState): Promise<void> {
  if (st.polling || st.mainTurnRunning || st.interrupted || st.sending) return
  st.polling = true
  try {
    const sessionId = await $.session.id()
    const listed = await sidecarCall($, `/api/cockpit/deliveries?session=${encodeURIComponent(sessionId)}`)
    const deliveries = (listed?.json.deliveries ?? []) as Delivery[]
    const next = deliveries.find(d => d.state === 'waiting')
    if (!next || st.mainTurnRunning || st.interrupted) return
    const claim = await sidecarCall($, '/api/cockpit/deliveries/claim', { did: next.did })
    // A refused claim means something else moved it first, a cancel among them.
    if (!claim || claim.status !== 200) return
    const s: Sending = { did: next.did, text: next.prompt, reported: false, resolved: false }
    st.sending = s
    const result = await $.prompt.submit({ text: next.prompt, asUser: true })
    s.resolved = true
    if (result.drop !== undefined) {
      st.sending = undefined
      await sidecarCall($, '/api/cockpit/deliveries/dropped', { did: s.did, reason: String(result.drop) })
      return
    }
    // The submit resolves once its turn started. A turn heard while it ran
    // whose text did not match is still the likeliest one; without any, the
    // next main-loop turn is reported (turn.start below).
    if (!s.reported && s.candidateTurn) reportStarted($, st, s, s.candidateTurn)
  } catch {
    // The sidecar is gone or the session refused: try again next tick.
  } finally {
    st.polling = false
  }
}

/** Tell the sidecar the person stopped the turn: the `Interrupt` event a
 *  Codex session already sends. The session then shows as waiting for the
 *  person until their next prompt. */
async function reportInterrupt($: EngineInterface): Promise<void> {
  try {
    await post($, { hook_event_name: 'Interrupt', session_id: await $.session.id(), cwd: await $.session.cwd() })
  } catch {
    // No session id: nothing to say it about.
  }
}

/** Starts the poll once. A plugin reloaded mid-session hears no
 *  session.start, so the end of a main-loop turn starts it too. */
function ensurePoll($: EngineInterface, st: DeliveryState): void {
  if (!st.poll) st.poll = $.clock.every(DELIVERY_POLL_MS, () => { void deliverOne($, st) })
}

// ---------------------------------------------------------------------------
// What the cockpit answers at the prompt (FEAT-0157 / TASK-0675).
//
// `/cockpit-needs` and `/cockpit-release` draw the cockpit's answer in a pane
// and start no Claude turn. The cockpit's facts also used to sit on the
// project line above the prompt, with an Open in cockpit button; FEAT-0162
// moved them to the strip above the cockpit's terminal, and Edwin chose to
// drop the button (TASK-0684), so nothing here draws on the line any more.
// A number that could not be read is left out, never shown as zero.

/** What `GET /api/cockpit/line` answers. */
export type LineAnswer = {
  needs_you: { total: number; kinds: { kind: string; count: number; verb: string; noun: string }[] }
  open_target: string | null
}

/** What the shell writes in `needs-elsewhere.json`. */
export type Elsewhere = {
  written_at: string
  workspace_id: string
  projects: { project: string; workspace_id: string; count: number | null; as_of: string | null; source: string }[]
}

/** The line route's answer, or undefined when it did not answer as promised. */
export function lineAnswer(json: unknown): LineAnswer | undefined {
  const j = json as Partial<LineAnswer> | undefined
  const total = j?.needs_you?.total
  if (typeof total !== 'number' || !Number.isFinite(total) || !Array.isArray(j?.needs_you?.kinds)) return undefined
  return { needs_you: j!.needs_you!, open_target: typeof j!.open_target === 'string' ? j!.open_target : null }
}

/** The shell's `needs-elsewhere.json`, or undefined when there is none. */
async function readElsewhere($: EngineInterface): Promise<Elsewhere | undefined> {
  try {
    if (await $.env.get('COCKPIT_NO_INSTRUMENT')) return undefined
    const dir = await $.env.get('COCKPIT_INSTRUMENT_DIR')
    if (!dir) return undefined
    return JSON.parse(String(await $.fs.read(`${dir}/needs-elsewhere.json`))) as Elsewhere
  } catch {
    return undefined
  }
}

/** "counted 3h ago", "live" or "not read", for one other project's count. */
export function countSource(p: Elsewhere['projects'][number], now: number): string {
  if (p.count === null || p.source === 'unknown') return 'not read'
  if (p.source === 'live') return 'live'
  const at = p.as_of ? Date.parse(p.as_of) : NaN
  if (!Number.isFinite(at)) return 'not read'
  const mins = Math.max(0, Math.round((now - at) / 60_000))
  const ago = mins < 60 ? `${mins}m` : mins < 48 * 60 ? `${Math.round(mins / 60)}h` : `${Math.round(mins / 1440)}d`
  return `counted ${ago} ago`
}

export const NOT_ANSWERING = 'The cockpit is not answering for this project'
export const NO_ELSEWHERE = "The cockpit shell has not written the other projects' counts"

/** /cockpit-needs's rows: this project's kinds, then each other project. */
export function needsRows(answer: LineAnswer | undefined, elsewhere: Elsewhere | undefined, now: number): { text: string; dim?: boolean; head?: boolean }[] {
  if (!answer) return [{ text: NOT_ANSWERING }]
  const rows: { text: string; dim?: boolean; head?: boolean }[] = [{ text: 'This project', head: true }]
  if (!answer.needs_you.kinds.length) rows.push({ text: 'Nothing needs you here.', dim: true })
  for (const k of answer.needs_you.kinds) rows.push({ text: `${k.count} ${k.noun} to ${k.verb.toLowerCase()}` })
  rows.push({ text: 'Other projects', head: true })
  if (!elsewhere || !Array.isArray(elsewhere.projects)) {
    rows.push({ text: NO_ELSEWHERE })
    return rows
  }
  const owing = elsewhere.projects.filter(p => p.count === null || p.count > 0)
    .sort((a, b) => (b.count ?? -1) - (a.count ?? -1) || a.project.localeCompare(b.project))
  const none = elsewhere.projects.filter(p => p.count === 0).sort((a, b) => a.project.localeCompare(b.project))
  for (const p of owing) rows.push({ text: `${p.project}: ${p.count === null ? '?' : p.count} · ${countSource(p, now)}` })
  for (const p of none) rows.push({ text: `${p.project}: 0 · ${countSource(p, now)}`, dim: true })
  return rows
}

/** /cockpit-release's rows, from `GET /api/cockpit/release`. */
export function releaseRows(release: Record<string, unknown> | undefined): { text: string; dim?: boolean; head?: boolean }[] {
  if (!release) return [{ text: NOT_ANSWERING }]
  const rows: { text: string; dim?: boolean; head?: boolean }[] = []
  const title = String(release.version || release.title || 'Next release')
  const state = release.preparing ? 'being prepared' : release.exists ? String(release.status || 'recorded') : 'not prepared yet'
  rows.push({ text: `${title}: ${state}`, head: true })
  const contents = release.contents as { count?: number; since?: string } | undefined
  if (typeof contents?.count === 'number') {
    rows.push({ text: `${contents.count} item${contents.count === 1 ? '' : 's'}${contents.since ? ` since ${contents.since}` : ''}` })
  }
  // The gate's own list: it counts every unsettled check in the repo, which
  // is what blocks. `open_tests` is narrower (the checks for this release's
  // contents), so it is not the blocked count (FEAT-0157 review, round 1).
  const gate = release.gate as { blocked?: boolean; blocking?: unknown[]; rule?: string } | undefined
  const blocking = Array.isArray(gate?.blocking) ? gate!.blocking!.length : undefined
  if (gate?.blocked) {
    rows.push({ text: blocking === undefined
      ? 'Blocked: manual checks not settled'
      : `Blocked: ${blocking} manual check${blocking === 1 ? '' : 's'} not settled` })
  }
  else if (gate) rows.push({ text: 'Nothing blocks it' })
  const owed = Array.isArray(release.still_owed) ? release.still_owed as { id?: string; title?: string }[] : []
  if (owed.length) {
    rows.push({ text: 'Still owed before it ships', head: true })
    for (const o of owed.slice(0, 8)) rows.push({ text: `${o.id ?? ''} ${o.title ?? ''}`.trim() })
    if (owed.length > 8) rows.push({ text: `and ${owed.length - 8} more`, dim: true })
  }
  return rows
}

/** What the two command panes draw, set when a command runs. */
const panes: { needs?: ReturnType<typeof needsRows>; release?: ReturnType<typeof releaseRows> } = {}

export const NEEDS_PANE = 'cockpit-needs'
export const RELEASE_PANE = 'cockpit-release'

/** Declares the two commands once per session. */
const commands = { registered: false }

async function registerCommands($: EngineInterface): Promise<void> {
  if (commands.registered) return
  commands.registered = true
  try {
    await $.command.register({ name: NEEDS_PANE, description: 'What needs you, here and in the other projects (from the cockpit)', immediate: true })
    await $.command.register({ name: RELEASE_PANE, description: "Where this project's next release stands (from the cockpit)", immediate: true })
  } catch {
    commands.registered = false
  }
}

async function runNeeds($: EngineInterface): Promise<void> {
  const reply = await sidecarCall($, '/api/cockpit/line')
  const answer = reply?.status === 200 ? lineAnswer(reply.json) : undefined
  panes.needs = needsRows(answer, answer ? await readElsewhere($) : undefined, await $.clock.now())
  await $.ui.open({ id: NEEDS_PANE, title: 'Needs you', focus: true, closeOnEscape: true })
  $.ui.invalidate('ui.render')
}

async function runRelease($: EngineInterface): Promise<void> {
  const reply = await sidecarCall($, '/api/cockpit/release')
  panes.release = releaseRows(reply?.status === 200 ? reply.json : undefined)
  await $.ui.open({ id: RELEASE_PANE, title: 'Release', focus: true, closeOnEscape: true })
  $.ui.invalidate('ui.render')
}

export const register: Register = on => {
  const st: DeliveryState = { mainTurnRunning: false, interrupted: false, polling: false }

  on('session.start', ($, e, next) => {
    asking.cardFiled = false
    asking.reminded = false
    ensurePoll($, st)
    void registerCommands($)
    return next(e)
  })

  on('turn.start', ($, e, next) => {
    // A subagent's turn runs inside the main loop's and says nothing about
    // whether the session is idle.
    if (e.agentId === undefined) {
      st.mainTurnRunning = true
      asking.cardFiled = false
      // A turn the plugin did not start is the person's input: after an
      // interruption, that is what lets a plugin's prompt in again.
      if (!st.sending) st.interrupted = false
      const s = st.sending
      if (s && !s.reported) {
        if (e.text === s.text || s.resolved) reportStarted($, st, s, e.turnId)
        else s.candidateTurn ??= e.turnId
      }
    }
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      st.mainTurnRunning = false
      if (e.isAborted) {
        st.interrupted = true
        // Claude Code fires no Stop hook for a turn stopped with Esc, so
        // without this the cockpit shows the session busy (TASK-0659).
        void reportInterrupt($)
      }
      ensurePoll($, st)
      void registerCommands($)
    }
    return next(e)
  })

  // /cockpit-needs and /cockpit-release: a pane, and no Claude turn (TASK-0675).
  on('command.run', { command: NEEDS_PANE }, async ($) => {
    await runNeeds($).catch(() => undefined)
    return {}
  })
  on('command.run', { command: RELEASE_PANE }, async ($) => {
    await runRelease($).catch(() => undefined)
    return {}
  })
  on('ui.render', { component: 'Pane' }, async ($, e, next) => {
    const rows = e.requestId === NEEDS_PANE ? panes.needs : e.requestId === RELEASE_PANE ? panes.release : undefined
    if (!rows) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return h(Box, { flexDirection: 'column' },
      ...rows.map(r => h(Text, r.head ? { bold: true } : r.dim ? { dimColor: true } : {}, r.text)))
  })


  // Nine of the ten events whose input is already the stdin JSON;
  // SessionEnd, the tenth, is below. PostToolUseFailure ends a call the
  // cockpit shows as running (TASK-0689). The engine reads each event name only
  // as a literal at the call site.
  on('classic.SessionStart', forward)
  on('classic.UserPromptSubmit', forward)
  on('classic.PostToolUse', forward)
  on('classic.PostToolUseFailure', forward)
  on('classic.Notification', forward)
  on('classic.PermissionRequest', forward)
  // A turn that ends asking Edwin in the terminal, with no card filed, is
  // sent back once per session to file one (TASK-0767). `block` is the
  // classic Stop hook's re-prompt: the agent carries on with the reminder
  // as its instruction, at the cost of one more request (the context is
  // cached); it is the only way the agent hears it before Edwin must answer.
  on('classic.Stop', async ($, e, next) => {
    const result = await forward($, e, next)
    try {
      if (asking.reminded || asking.cardFiled || e.stop_hook_active) return result
      if (!endsWithQuestion(e.last_assistant_message)) return result
      if (!(await sidecarUrl($))) return result
      asking.reminded = true
      return { ...result, block: REMINDER }
    } catch {
      return result
    }
  })
  on('classic.SubagentStart', forward)
  on('classic.SubagentStop', forward)

  on('tool.call', async ($, e, next) => {
    void preToolUsePayload($, e as unknown as Payload)
      .then(body => post($, body))
      .catch(() => undefined)
    const out = await next(e)
    // Only a run that filed a card spares the turn its reminder (TASK-0789).
    if (e.tool === 'Bash' && filedACard((e as { command?: unknown }).command, out)) asking.cardFiled = true
    return out
  })

  // Claude Code's question dialog becomes a card (TASK-0766). It is refused
  // from PreToolUse because only a classic hook's deny reaches the model as
  // its own words; a `tool.check` deny reaches it as Claude Code's generic
  // "Permission to use AskUserQuestion has been denied", which invites a
  // workaround. With no card filed, the dialog shows as before.
  on('classic.PreToolUse', async ($, e, next) => {
    const beneath = await next(e)
    if (!cardable(e, beneath)) return beneath
    try {
      const reason = await dialogToCard($, (e as unknown as { questions?: unknown }))
      return reason ? { deny: reason } : beneath
    } catch {
      return beneath
    }
  })

  on('classic.SessionEnd', async ($, e, next) => {
    noteMode(e)
    await postWithin($, e as unknown as Payload, SESSION_END_WAIT_MS)
    return next(e)
  })

  // A permission ask, offered to the cockpit before the terminal (FEAT-0159).
  // Claude Code's own verdict comes first; only its `ask` is ever replaced,
  // and only by the person's answer. A fault anywhere returns that verdict.
  on('tool.check', async ($, e, next) => {
    const asked = await next(e)
    if (!offerable(e, asked, session.mode)) return asked
    try {
      return await askCockpit($, e, asked, next.signal)
    } catch {
      return asked
    }
  }).catch(($, e, next) => next(e))

  on('session.measure', ($, e, next) => {
    void (async () => {
      try {
        const [sessionId, cwd, usage, now, model] = await Promise.all([
          $.session.id(), $.session.cwd(), $.session.usage(), $.clock.now(),
          // The name as /model shows it, as project-os's warning reads it.
          $.session.model().catch(() => undefined),
        ])
        await post($, statuslinePayload(e, { sessionId, cwd, startedAt: usage.startedAt, now, model }))
      } catch {
        // A reading the session could not give: skip this one.
      }
    })()
    return next(e)
  })
}
