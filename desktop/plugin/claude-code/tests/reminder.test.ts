// A turn that ends with a question to Edwin in the terminal, and no card
// filed, is sent back once per session to file one (FEAT-0173, TASK-0767).
//
// Run with `claude plugin test desktop/plugin/claude-code`. The test's own
// hooks stand for the world beneath the plugin: the hook-env file, a sidecar
// that records each request and files cards, and the engine answering the
// events the tests raise. The clock is `mock.clock`, so the delivery poll a
// session start begins never runs.

import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import { FILES_A_CARD, REMINDER, endsWithQuestion, filedACard } from '../hooks/register.ts'

const DIR = '/instrument/ws'

type Call = { path: string; body: Record<string, unknown> }

function world(on: On): Call[] {
  const calls: Call[] = []
  on('fs.read', ($, e, next) =>
    e.path === `${DIR}/hook-env` ? { value: 'COCKPIT_HOOK_URL="http://127.0.0.1:8766"\n' } : next(e))
  on('http.fetch', ($, e) => {
    const path = e.url.replace('http://127.0.0.1:8766', '')
    calls.push({ path, body: JSON.parse(e.init?.body ?? '{}') })
    let text = '{"ok":true}'
    if (path === '/api/cockpit/state') text = JSON.stringify({ agent_focus: { target: 'REQ-0109' } })
    if (path === '/api/cockpit/cards') text = JSON.stringify({ ok: true, card: { card_id: 'c-1', note_id: 'REQ-0109' } })
    return { value: { status: 200, ok: true, headers: {}, text } }
  })
  on('session.id', () => ({ value: 's-1' }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('classic.Stop', () => ({}))
  on('classic.PreToolUse', () => ({}))
  on('tool.call', ($, e) => {
    const command = (e as { command?: unknown }).command
    return (e.tool === 'Bash' && typeof command === 'string' ? bash(command) : { result: { text: 'ok' } }) as any
  })
  return calls
}

/** What a Bash call of `cockpit ask` answers, as core hands it over: the
 *  card's line on success, usage for --help, an error for a refused run. */
function bash(command: string): Record<string, unknown> {
  if (command.includes('--help')) {
    return { result: { stdout: 'usage: cockpit ask [-h] [--note NOTE] ...', stderr: '', interrupted: false }, text: 'usage: cockpit ask [-h] [--note NOTE] ...' }
  }
  if (!command.includes('--note')) {
    const text = 'Exit code 2\ncockpit ask: a card must name the note it is about'
    return { isError: true, result: text, text }
  }
  const out = 'cockpit ask: card c-1 about REQ-0109 is in the bar above the terminal.\nEdwin\'s answer will arrive as your next prompt and is written into the note. End your turn now.'
  return { result: { stdout: out, stderr: '', interrupted: false }, text: out }
}

const ASKING = 'I found two ways to word criterion 7.\n\nWhich one do you want, A or B?'

async function newSession($: any): Promise<void> {
  await $.session.start({ cwd: '/repo', surface: null, isInteractive: true })
}

async function turnEnding($: any, turnId: string, last: string, active = false): Promise<{ block?: string }> {
  await $.turn.start({ text: 'go', turnId })
  return await $.classic.Stop({ session_id: 's-1', cwd: '/repo', stop_hook_active: active, last_assistant_message: last }) as { block?: string }
}

describe('the reminder', () => {
  test('a turn that ends asking, with no card, is sent back to file one', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    const calls = world(on)
    await newSession($)
    const result = await turnEnding($, 't-1', ASKING)
    expect(result.block).toBe(REMINDER)
    expect(REMINDER).toContain('cockpit ask --note')
    expect(REMINDER).toContain('--several')
    expect(REMINDER).toContain('--wanted')
    // The Stop still reaches the sidecar, as every Stop does.
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(calls.some(c => c.path === '/api/agent-hook' && c.body.hook_event_name === 'Stop')).toBe(true)
  })

  test('it comes once per session, and again in the next session', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    expect((await turnEnding($, 't-1', ASKING)).block).toBe(REMINDER)
    expect((await turnEnding($, 't-2', ASKING)).block).toBeUndefined()
    await newSession($)
    expect((await turnEnding($, 't-3', ASKING)).block).toBe(REMINDER)
  })

  test('a turn that filed a card with cockpit ask is not reminded', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    await $.turn.start({ text: 'go', turnId: 't-1' })
    await $.tool.call({ tool: 'Bash', command: 'cockpit ask --note REQ-0109 --quote "x" "A or B?"' })
    const result = await $.classic.Stop({ session_id: 's-1', cwd: '/repo', stop_hook_active: false, last_assistant_message: 'It is in the bar: A or B?' }) as { block?: string }
    expect(result.block).toBeUndefined()
    // The card was this turn's: the next turn that asks in the terminal is reminded.
    expect((await turnEnding($, 't-2', ASKING)).block).toBe(REMINDER)
  })

  test('a turn that filed a card with the Python module is not reminded', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    await $.turn.start({ text: 'go', turnId: 't-1' })
    await $.tool.call({ tool: 'Bash', command: '.venv/bin/python -m project_os_cockpit.cli ask --note REQ-0109 "A or B?"' })
    const result = await $.classic.Stop({ session_id: 's-1', cwd: '/repo', stop_hook_active: false, last_assistant_message: 'It is in the bar: A or B?' }) as { block?: string }
    expect(result.block).toBeUndefined()
  })

  test('cockpit ask --help, or a run that failed, filed no card and is reminded', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    await $.turn.start({ text: 'go', turnId: 't-1' })
    await $.tool.call({ tool: 'Bash', command: 'cockpit ask --help' })
    await $.tool.call({ tool: 'Bash', command: 'cockpit ask "A or B?"' })
    const result = await $.classic.Stop({ session_id: 's-1', cwd: '/repo', stop_hook_active: false, last_assistant_message: ASKING }) as { block?: string }
    expect(result.block).toBe(REMINDER)
  })

  test('a turn whose dialog became a card is not reminded', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    await $.turn.start({ text: 'go', turnId: 't-1' })
    const refused = await $.tool.call({ tool: 'AskUserQuestion', questions: [{ question: 'A or B?', options: [{ label: 'A' }] }] }) as { isError?: boolean }
    expect(refused.isError).toBe(true)
    const result = await $.classic.Stop({ session_id: 's-1', cwd: '/repo', stop_hook_active: false, last_assistant_message: 'Waiting in the cockpit: A or B?' }) as { block?: string }
    expect(result.block).toBeUndefined()
  })
})

describe('when there is no reminder', () => {
  test('a turn that does not end with a question', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    expect((await turnEnding($, 't-1', 'Fixed the cache.\n\nAll 340 tests pass.\n\nCommitted as a816934; nothing is pushed.')).block).toBeUndefined()
  })

  test('a Stop already continuing because of a stop hook', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    expect((await turnEnding($, 't-1', ASKING, true)).block).toBeUndefined()
  })

  test('outside a cockpit terminal', async ($, on) => {
    mock.clock(on, { now: 0 })
    world(on)
    await newSession($)
    expect((await turnEnding($, 't-1', ASKING)).block).toBeUndefined()
  })
})

describe('what counts as filing a card', () => {
  const FILED = { text: 'cockpit ask: card c-9 about TASK-0001 is in the bar above the terminal.\nEnd your turn now.' }

  test('either form of the command, with the line the command prints once it filed', () => {
    for (const command of [
      'cockpit ask --note TASK-0001 "Which?"',
      '/repo/.venv/bin/cockpit ask --note TASK-0001 "Which?"',
      'cd /repo && cockpit --cockpit-url http://127.0.0.1:8766 ask --note TASK-0001 "Which?"',
      'python3 -m project_os_cockpit.cli ask --note TASK-0001 "Which?"',
      'python -m project_os_cockpit ask --note TASK-0001 "Which?"',
    ]) {
      expect(FILES_A_CARD.test(command)).toBe(true)
      expect(filedACard(command, FILED)).toBe(true)
    }
    // Core's typed Bash record, when no text is set.
    expect(filedACard('cockpit ask --note TASK-0001 "Which?"', { result: { stdout: FILED.text } })).toBe(true)
  })

  test('not a failed run, help, another command, or a command that only names it', () => {
    expect(filedACard('cockpit ask "Which?"', { isError: true, text: 'Exit code 2\ncockpit ask: a card must name the note' })).toBe(false)
    expect(filedACard('cockpit ask --help', { text: 'usage: cockpit ask [-h] [--note NOTE]' })).toBe(false)
    // Filed, then waited and failed: the card was withdrawn, so no card waits.
    expect(filedACard('cockpit ask --note X --wait "Q"', { isError: true, text: `Exit code 1\n${FILED.text}\ncockpit ask: card c-9 was withdrawn unanswered.` })).toBe(false)
    expect(filedACard('cockpit ask --note X "Q" || true', { text: 'cockpit ask: no note X in this project' })).toBe(false)
    expect(filedACard('cockpit focus TASK-0001', FILED)).toBe(false)
    expect(filedACard('grep -n "cockpit ask" docs/x.md', FILED)).toBe(false)
    expect(filedACard('cockpit ask --note X "Q"', { deny: 'refused' })).toBe(false)
    expect(filedACard(undefined, FILED)).toBe(false)
  })
})

describe('what counts as ending with a question', () => {
  test('a question in the last three lines of prose', () => {
    expect(endsWithQuestion('Which one?')).toBe(true)
    expect(endsWithQuestion('Two options.\n\n**Shall I go with A?**\n')).toBe(true)
    expect(endsWithQuestion('Pick one (A or B?)')).toBe(true)
    expect(endsWithQuestion('Ready?\n\n```\nls\n```')).toBe(true)
    // The usual shape: the question, then a sentence after it.
    expect(endsWithQuestion('Shall I restart the cockpit?\n\nUntil it restarts, prompts still go to the terminal.')).toBe(true)
  })

  test('an ask without a question mark', () => {
    expect(endsWithQuestion('Tell me which option you want: 1, 2 or 3.')).toBe(true)
    expect(endsWithQuestion('If that is right, say go, and I will write it up.')).toBe(true)
    expect(endsWithQuestion("I'll start once you've answered question 6.")).toBe(true)
  })

  test('a question further up, a URL, or none, does not count', () => {
    expect(endsWithQuestion('Was it the cache?\n\nYes.\n\nFixed it.\n\nAll tests pass.\n\nCommitted.')).toBe(false)
    expect(endsWithQuestion('Sources:\n- [thread](https://news.ycombinator.com/item?id=50059523)')).toBe(false)
    expect(endsWithQuestion('Done. Nothing is pushed.')).toBe(false)
    expect(endsWithQuestion('')).toBe(false)
    expect(endsWithQuestion(undefined)).toBe(false)
  })
})
