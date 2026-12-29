// In a cockpit terminal, Claude Code's question dialog becomes a card
// (FEAT-0173, TASK-0766).
//
// Run with `claude plugin test desktop/plugin/claude-code`. The test's own
// `classic.PreToolUse` hook stands for the person's settings hooks beneath
// the plugin, which by default say nothing. Its `http.fetch` hook is the
// sidecar: it answers the cockpit's state with the note last focused and the
// snapshot's focus item, and files cards.

import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import { INFERRED_FROM, dialogCard } from '../hooks/register.ts'

const DIR = '/instrument/ws'

type Call = { method: string; path: string; body: Record<string, unknown> }
type Sidecar = {
  calls: Call[]
  /** What `GET /api/cockpit/state` answers. */
  state: Record<string, unknown>
  /** Notes the sidecar refuses a card about, as a note it does not have. */
  refuses: string[]
  unreachable: boolean
}

function world(on: On, sidecar: Partial<Sidecar> = {}, beneath: Record<string, unknown> = {}): Sidecar {
  const s: Sidecar = {
    calls: [],
    state: { agent_focus: { target: 'REQ-0109' }, now: { is_focus: true, item: { id: 'TASK-0281' }, focus: null } },
    refuses: [],
    unreachable: false,
    ...sidecar,
  }
  on('fs.read', ($, e, next) =>
    e.path === `${DIR}/hook-env` ? { value: 'COCKPIT_HOOK_URL="http://127.0.0.1:8766"\n' } : next(e))
  on('http.fetch', ($, e) => {
    const path = e.url.replace('http://127.0.0.1:8766', '')
    const body = JSON.parse(e.init?.body ?? '{}')
    s.calls.push({ method: e.init?.method ?? 'GET', path, body })
    if (s.unreachable) throw new Error('connection refused')
    let status = 200
    let text = '{"ok":true}'
    if (path === '/api/cockpit/state') text = JSON.stringify(s.state)
    else if (path === '/api/cockpit/cards') {
      if (s.refuses.includes(String(body.note))) {
        status = 400
        text = JSON.stringify({ ok: false, error: `a card must name the note it is about; '${body.note}' is not a note in this project` })
      } else {
        text = JSON.stringify({ ok: true, card: { card_id: 'c-7', note_id: body.note } })
      }
    }
    return { value: { status, ok: status === 200, headers: {}, text } }
  })
  on('session.id', () => ({ value: 's-1' }))
  on('classic.PreToolUse', () => beneath as any)
  // The dialog, standing in for the person's answer when it is shown.
  on('tool.call', () => ({ result: { text: 'answered in the dialog' } }) as any)
  return s
}

const questions = [
  {
    question: 'Which file format should the export use?',
    header: 'Format',
    options: [{ label: 'CSV', description: 'One row per item.' }, { label: 'JSON', description: 'For programs.' }],
    multiSelect: false,
  },
]
type Result = { isError?: boolean; text?: string; result?: { text?: string } }

/** The model calls the dialog, its arguments beside the tool's name as the
 *  engine passes them. Returns what the model reads back when the call is
 *  refused, or undefined when the dialog ran. */
async function askWith($: any, args: Record<string, unknown> = { questions }, tool = 'AskUserQuestion'): Promise<string | undefined> {
  const result = await $.tool.call({ tool, ...args }) as Result
  if (!result.isError) {
    expect(result.result?.text).toBe('answered in the dialog')
    return undefined
  }
  return result.text
}
const cardsFiled = (s: Sidecar) => s.calls.filter(c => c.path === '/api/cockpit/cards')

describe('the dialog becomes a card', () => {
  test('the call is refused, its question and options are filed, and the agent is told the answer comes next', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on)
    const reason = await askWith($)
    expect(reason).toContain('card c-7 about REQ-0109')
    expect(reason).toContain('His answer arrives as your next prompt')
    expect(reason).toContain('Do not ask again')
    // How to take the card back once it is out of date (TASK-0816), and the
    // sentence TASK-0765's live test needed still comes last.
    expect(reason).toContain('cockpit withdraw c-7 --reason')
    // What to do when the question wanted more than a card holds (FEAT-0190).
    expect(reason).toContain('cockpit ask --wanted')
    expect(String(reason).trim().endsWith('then end your turn.')).toBe(true)
    const [filed] = cardsFiled(s)
    expect(filed?.body).toEqual(expect.objectContaining({
      note: 'REQ-0109',
      title: 'Which file format should the export use?',
      options: ['CSV: One row per item.', 'JSON: For programs.'],
      // The session that asked, so the answer is sent back to it (TASK-0764).
      session_id: 's-1',
    }))
    expect(String(filed?.body.body)).toContain(INFERRED_FROM.focus)
  })

  test("the model reads the plugin's own words, not Claude Code's generic refusal", async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    world(on)
    const reason = await askWith($)
    expect(reason).toContain('filed as card c-7')
    expect(reason).not.toContain('Permission to use AskUserQuestion has been denied')
  })

  test('several questions go as one card with a part each', () => {
    const card = dialogCard({ questions: [
      { question: 'Format?', header: ' Format ', options: [{ label: 'CSV' }, { label: 'JSON', description: 'One object per row' }] },
      { question: 'Which columns?', options: ['Title', 'Due date'], multiSelect: true },
    ] })
    expect(card).toEqual({ parts: [
      { title: 'Format?', options: ['CSV', 'JSON: One object per row'], header: 'Format' },
      { title: 'Which columns? (any number may be chosen)', options: ['Title', 'Due date'], several: true,
        labels: ['Title', 'Due date'] },
    ] })
  })

  // The expected value is copied into tests/test_cards.py (PLUGIN_CARD), which
  // feeds it to the sidecar's store.
  test('one question that allows several goes with several and the old words', () => {
    const card = dialogCard({ questions: [{
      question: 'Which columns?', multiSelect: true,
      options: [{ label: 'Title', description: "the note's title" }, { label: 'Due date' }],
    }] })
    expect(card).toEqual({
      title: 'Which columns? (any number may be chosen)',
      options: ["Title: the note's title", 'Due date'],
      several: true,
      labels: ['Title', 'Due date'],
    })
  })

  // TASK-0861: the sidecar cannot tell where a label with a colon stops.
  test("a multi-select question sends the dialog's own labels, in the order of the options", () => {
    const long = 'A label that says in more than sixty characters what choosing it does here'
    const card = dialogCard({ questions: [{ question: 'Which versions?', multiSelect: true, options: [
      { label: 'Python: 3.11', description: 'The older one.' }, { label: ' ' }, { label: 'Python: 3.12' },
      { label: long, description: 'Both.' },
    ] }] })
    expect(card?.labels).toEqual(['Python: 3.11', 'Python: 3.12', long])
    expect(card?.options).toEqual(['Python: 3.11: The older one.', 'Python: 3.12', long + ': Both.'])
  })

  test('a question that takes one option, or says nothing of it, sends no several field', () => {
    for (const multiSelect of [false, undefined, 'true', 1]) {
      const card = dialogCard({ questions: [{ question: 'Which?', options: ['A', 'B'], multiSelect }] })
      expect(card).toEqual({ title: 'Which?', options: ['A', 'B'] })
    }
  })

  test('a filed multi-select card says several, and the refusal does not say only one can be chosen', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on)
    const reason = await askWith($, { questions: [{ question: 'Which?', options: ['A', 'B'], multiSelect: true }] })
    expect(cardsFiled(s)[0]?.body).toEqual(expect.objectContaining({ several: true,
      payload: expect.objectContaining({ asked_with: 'AskUserQuestion' }) }))
    expect(String(reason)).not.toMatch(/only one|one option|single/i)
  })
})

describe('the note the card names', () => {
  test("with nothing focused, the snapshot's focus item, and the card says so", async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on, { state: { agent_focus: null, now: { is_focus: false, item: { id: 'TASK-0281' }, focus: { id: 'FEAT-0173' } } } })
    expect(await askWith($)).toContain(`about FEAT-0173 (${INFERRED_FROM.snapshot})`)
    expect(cardsFiled(s)[0]?.body.note).toBe('FEAT-0173')
    expect(String(cardsFiled(s)[0]?.body.body)).toContain(INFERRED_FROM.snapshot)
  })

  test('a focused note the sidecar does not know falls back to the focus item', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on, { refuses: ['REQ-0109'] })
    expect(await askWith($)).toContain('card c-7 about TASK-0281')
    expect(cardsFiled(s).map(c => c.body.note)).toEqual(['REQ-0109', 'TASK-0281'])
  })

  test('with no note at all the dialog is let through', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on, { state: { agent_focus: null, now: null } })
    expect(await askWith($)).toBeUndefined()
    expect(cardsFiled(s)).toEqual([])
  })

  test('when every note is refused the dialog is let through', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    world(on, { refuses: ['REQ-0109', 'TASK-0281'] })
    expect(await askWith($)).toBeUndefined()
  })
})

describe('what is left alone', () => {
  test('outside a cockpit terminal nothing changes and nothing is asked', async ($, on) => {
    const s = world(on)
    expect(await askWith($)).toBeUndefined()
    expect(s.calls).toEqual([])
  })

  test('with COCKPIT_NO_INSTRUMENT set nothing changes', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR, COCKPIT_NO_INSTRUMENT: '1' })
    const s = world(on)
    expect(await askWith($)).toBeUndefined()
    expect(s.calls).toEqual([])
  })

  test("a deny from the person's own hook stays theirs and files nothing", async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on, {}, { deny: 'blocked by policy' })
    expect(await askWith($)).toBe('blocked by policy')
    expect(cardsFiled(s)).toEqual([])
  })

  test('another tool is not touched', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on)
    expect(await askWith($, { command: 'ls' }, 'Bash')).toBeUndefined()
    expect(s.calls.filter(c => c.path !== '/api/agent-hook')).toEqual([])
  })

  test('a call with no question in it is let through', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const s = world(on)
    expect(await askWith($, { questions: [] })).toBeUndefined()
    expect(cardsFiled(s)).toEqual([])
  })

  test('a sidecar that does not answer lets the dialog through', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    world(on, { unreachable: true })
    expect(await askWith($)).toBeUndefined()
  })
})
