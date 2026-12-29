// A permission ask is offered to the cockpit before the terminal, and only
// an ask (FEAT-0159, TASK-0665).
//
// Run with `claude plugin test desktop/plugin/claude-code`. The test's own
// `tool.check` hook stands for Claude Code beneath the plugin: its rules,
// mode and PreToolUse hooks, answering allow, ask or deny. Its `http.fetch`
// hook is the sidecar, holding one approval whose status the test sets. The
// clock is `mock.clock`, so the plugin's wait passes only as a test advances.

import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import { offerable } from '../hooks/register.ts'

const DIR = '/instrument/ws'

type Call = { method: string; path: string; body: Record<string, unknown> }
type Beneath = { decision: 'allow' | 'ask' | 'deny'; reason?: string; hook?: string; decider?: 'host' }

type Sidecar = {
  calls: Call[]
  /** The approval's status as the sidecar would report it now. */
  status: string
  /** What handed-back finds when it runs: a click may land first. */
  statusAtHandBack?: string
  /** The wait the sidecar answers with; `null` is no limit (TASK-0752). */
  waitMs: number | null
  unreachable: boolean
}

function world(on: On, beneath: Beneath, sidecar: Partial<Sidecar> = {}): Sidecar {
  const s: Sidecar = { calls: [], status: 'open', waitMs: 5000, unreachable: false, ...sidecar }
  on('fs.read', ($, e, next) =>
    e.path === `${DIR}/hook-env` ? { value: 'COCKPIT_HOOK_URL="http://127.0.0.1:8766"\n' } : next(e))
  on('http.fetch', ($, e) => {
    const path = e.url.replace('http://127.0.0.1:8766', '')
    const body = JSON.parse(e.init?.body ?? '{}')
    s.calls.push({ method: e.init?.method ?? 'GET', path, body })
    if (s.unreachable) throw new Error('connection refused')
    const record = () => ({ approval_id: 'a-1', status: s.status, decided_by: 'user:edwin' })
    let text = '{"ok":true}'
    if (path === '/api/cockpit/approvals/ask') {
      text = JSON.stringify({ ok: true, approval_id: s.waitMs === null || s.waitMs > 0 ? 'a-1' : null, wait_ms: s.waitMs })
    } else if (path.startsWith('/api/cockpit/approvals?approval_id=')) {
      text = JSON.stringify({ ok: true, approval: record() })
    } else if (path === '/api/cockpit/approvals/handed-back') {
      if (s.statusAtHandBack) s.status = s.statusAtHandBack
      else if (s.status === 'open') s.status = 'handed-to-terminal'
      text = JSON.stringify({ ok: true, approval: record() })
    }
    return { value: { status: 200, ok: true, headers: {}, text } }
  })
  on('session.id', () => ({ value: 's-1' }))
  on('classic.UserPromptSubmit', () => ({}))
  on('tool.check', () => beneath)
  return s
}

const call = { tool: 'Bash', input: { command: 'rm -rf build' }, tool_use_id: 'toolu_1' }

/** Runs a check while the clock passes `ms`, a poll's worth at a time. */
async function checkOver($: any, clock: { advance: (ms: number) => Promise<void> }, e: unknown, ms = 6000) {
  let settled = false
  const result = $.tool.check(e).finally(() => { settled = true })
  for (let t = 0; t < ms && !settled; t += 250) await clock.advance(250)
  return result
}

const posted = (s: Sidecar, path: string) => s.calls.filter(c => c.path === path)

/** The calls about approvals; the prompt event also posts to /api/agent-hook. */
const approvalCalls = (s: Sidecar) => s.calls.filter(c => c.path.startsWith('/api/cockpit/approvals'))

/** The person's prompt, which tells the plugin the session's permission mode. */
async function inMode($: any, mode: string): Promise<void> {
  await $.classic.UserPromptSubmit({ prompt: 'go', permission_mode: mode })
}

describe('what the plugin never changes', () => {
  test('an allow from beneath is returned as it is, and nothing is offered', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'allow', reason: 'rule' }, { status: 'denied' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'allow', reason: 'rule' })
    expect(approvalCalls(s)).toEqual([])
  })

  test('a deny from a PreToolUse hook survives a cockpit that would grant', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'deny', reason: 'blocked by policy', hook: 'PreToolUse' }, { status: 'granted' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'deny', reason: 'blocked by policy', hook: 'PreToolUse' })
    expect(approvalCalls(s)).toEqual([])
  })
})

describe('a deny from the person\'s own PreToolUse hook (TASK-0667)', () => {
  // A real classic PreToolUse hook of the user's kind, raised by `$.tool.call`
  // as a session raises it, with a sidecar that grants every approval at
  // once. Claude Code refuses the call before any permission check, so the
  // plugin is never asked. The case where the deny reaches `tool.check`
  // folded into its verdict is 'a deny from a PreToolUse hook survives a
  // cockpit that would grant', above; that one fails without the plugin's
  // own check.
  test('refuses the call, and nothing is offered to the cockpit', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { status: 'granted' })
    on('classic.PreToolUse', () => ({ deny: 'blocked by your hook' }))
    let ran = false
    on('tool.call', () => { ran = true; return { result: { text: 'ran' } } as any })
    await inMode($, 'default')
    const result = await $.tool.call({ tool: 'Bash', input: { command: 'rm -rf build' } } as any) as { isError?: boolean; text?: string }
    expect(result.isError).toBe(true)
    expect(result.text).toBe('blocked by your hook')
    expect(ran).toBe(false)
    expect(approvalCalls(s)).toEqual([])
  })
})

describe('an ask that is not offered', () => {
  const cases: [string, Record<string, unknown>, Beneath][] = [
    ['a query, which has no tool call', { tool: 'Bash', input: { command: 'ls' } }, { decision: 'ask' }],
    ['a question put to the person', { ...call, tool: 'AskUserQuestion' }, { decision: 'ask' }],
    ['a plan to approve', { ...call, tool: 'ExitPlanMode' }, { decision: 'ask' }],
    ['a tool whose ceiling is ask', { ...call, ceiling: 'ask' }, { decision: 'ask' }],
    // An ask a hosted program answers is tested on `offerable` below: since
    // Claude Code 2.1.310 only core can set `decider`, so a hook beneath
    // cannot stage it here (TASK-0688).
  ]
  for (const [name, e, beneath] of cases) {
    test(name, async ($, on) => {
      mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
      const clock = mock.clock(on, { now: 0 })
      const s = world(on, beneath, { status: 'granted' })
      await inMode($, 'default')
      // The engine adds the tool's ceiling to the verdict it reports.
      expect(await checkOver($, clock, e)).toEqual({ ...beneath, ...('ceiling' in e ? { ceiling: e.ceiling } : {}) })
      expect(posted(s, '/api/cockpit/approvals/ask')).toEqual([])
    })
  }

  test('an ask a hosted program answers', () => {
    // Core sets `decider: 'host'` on a hosted session's ask; the plugin leaves
    // it to that program. The same ask without it is offered.
    expect(offerable(call, { decision: 'ask', decider: 'host' }, 'default')).toBe(false)
    expect(offerable(call, { decision: 'ask' }, 'default')).toBe(true)
  })

  test('with the kill switch on', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR, COCKPIT_NO_INSTRUMENT: '1' })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { status: 'granted' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'ask' })
    expect(approvalCalls(s)).toEqual([])
  })

  test('when the workspace turned cockpit answers off', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { waitMs: 0, status: 'granted' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'ask' })
    expect(approvalCalls(s).map(c => c.path)).toEqual(['/api/cockpit/approvals/ask'])
  })
})

describe('a permission mode in which nobody is asked in the terminal', () => {
  for (const mode of ['auto', 'dontAsk', 'plan', 'bypassPermissions']) {
    test(`${mode}: the ask is not offered`, async ($, on) => {
      mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
      const clock = mock.clock(on, { now: 0 })
      const s = world(on, { decision: 'ask' }, { status: 'granted' })
      await inMode($, mode)
      expect(await checkOver($, clock, call)).toEqual({ decision: 'ask' })
      expect(posted(s, '/api/cockpit/approvals/ask')).toEqual([])
    })
  }

  test('before any event has said the mode, nothing is offered', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { status: 'granted' })
    expect(await checkOver($, clock, call)).toEqual({ decision: 'ask' })
    expect(posted(s, '/api/cockpit/approvals/ask')).toEqual([])
  })

  test('acceptEdits asks the person, so its asks are offered', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    world(on, { decision: 'ask' }, { status: 'granted' })
    await inMode($, 'acceptEdits')
    expect((await checkOver($, clock, call)).decision).toBe('allow')
  })
})

describe('an ask offered to the cockpit', () => {
  test('it carries the call, and a grant within the wait is an allow', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' })
    await inMode($, 'default')
    let settled = false
    const result = $.tool.check(call).finally(() => { settled = true })
    await clock.advance(1000)
    expect(settled).toBe(false)
    s.status = 'granted'
    await clock.advance(250)
    expect(await result).toEqual({ decision: 'allow', reason: 'Approved in the cockpit by user:edwin.' })
    expect(posted(s, '/api/cockpit/approvals/ask')[0].body).toEqual({
      session_id: 's-1', tool: 'Bash', input: { command: 'rm -rf build' }, tool_use_id: 'toolu_1',
    })
    expect(posted(s, '/api/cockpit/approvals/handed-back')).toEqual([])
  })

  test('a denial within the wait is a deny the model reads', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    world(on, { decision: 'ask' }, { status: 'denied' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'deny', reason: 'Denied in the cockpit by user:edwin.' })
  })

  test('when the wait runs out it is handed back and the terminal asks', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const beneath: Beneath = { decision: 'ask', reason: 'Bash needs permission' }
    const s = world(on, beneath)
    await inMode($, 'default')
    expect(await checkOver($, clock, call, 8000)).toEqual(beneath)
    expect(posted(s, '/api/cockpit/approvals/handed-back').map(c => c.body)).toEqual([{ approval_id: 'a-1' }])
    // About 5 s of polling, at 250 ms each.
    const polls = s.calls.filter(c => c.path.startsWith('/api/cockpit/approvals?')).length
    expect(polls >= 18 && polls <= 21).toBe(true)
  })

  test('a click that lands as the wait runs out still answers', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    world(on, { decision: 'ask' }, { statusAtHandBack: 'granted' })
    await inMode($, 'default')
    expect(await checkOver($, clock, call, 8000)).toEqual({ decision: 'allow', reason: 'Approved in the cockpit by user:edwin.' })
  })

  test('an unreachable sidecar leaves the ask as it was', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    world(on, { decision: 'ask', reason: 'Bash needs permission' }, { unreachable: true })
    await inMode($, 'default')
    expect(await checkOver($, clock, call)).toEqual({ decision: 'ask', reason: 'Bash needs permission' })
  })
})

describe('an ask with no limit on the wait (TASK-0752)', () => {
  test('it waits as long as the person takes, and their click answers', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { waitMs: null })
    await inMode($, 'default')
    let settled = false
    const result = $.tool.check(call).finally(() => { settled = true })
    // One second per step: 480 steps of 250 ms ran past the 5 s test limit on GitHub's Mac (TASK-0863).
    for (let t = 0; t < 120_000; t += 1000) await clock.advance(1000)
    expect(settled).toBe(false)
    expect(posted(s, '/api/cockpit/approvals/handed-back')).toEqual([])
    s.status = 'granted'
    await clock.advance(250)
    expect(await result).toEqual({ decision: 'allow', reason: 'Approved in the cockpit by user:edwin.' })
  })

  test('it goes to the terminal about 2 s after the sidecar stops answering', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const beneath: Beneath = { decision: 'ask', reason: 'Bash needs permission' }
    const s = world(on, beneath, { waitMs: null })
    await inMode($, 'default')
    let settled = false
    const result = $.tool.check(call).finally(() => { settled = true })
    for (let t = 0; t < 30_000; t += 250) await clock.advance(250)
    expect(settled).toBe(false)
    s.unreachable = true
    for (let t = 0; t < 1750 && !settled; t += 250) await clock.advance(250)
    expect(settled).toBe(false)
    for (let t = 0; t < 1000 && !settled; t += 250) await clock.advance(250)
    expect(settled).toBe(true)
    expect(await result).toEqual(beneath)
  })

  test('failed reads that are not in a row do not send it to the terminal', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const s = world(on, { decision: 'ask' }, { waitMs: null })
    await inMode($, 'default')
    let settled = false
    const result = $.tool.check(call).finally(() => { settled = true })
    await clock.advance(1000)   // the offer is made while the sidecar answers
    expect(settled).toBe(false)
    // Every other read fails for 10 s: 20 misses, never two in a row.
    for (let t = 0; t < 10_000; t += 250) {
      s.unreachable = (t / 250) % 2 === 0
      await clock.advance(250)
    }
    s.unreachable = false
    expect(settled).toBe(false)
    s.status = 'granted'
    await clock.advance(250)
    expect(await result).toEqual({ decision: 'allow', reason: 'Approved in the cockpit by user:edwin.' })
  })

  test('a record closed while it waits sends it to the terminal at once', async ($, on) => {
    mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
    const clock = mock.clock(on, { now: 0 })
    const beneath: Beneath = { decision: 'ask', reason: 'Bash needs permission' }
    const s = world(on, beneath, { waitMs: null })
    await inMode($, 'default')
    let settled = false
    const result = $.tool.check(call).finally(() => { settled = true })
    for (let t = 0; t < 10_000; t += 250) await clock.advance(250)
    s.status = 'closed'
    await clock.advance(250)
    await clock.advance(250)
    expect(settled).toBe(true)
    expect(await result).toEqual(beneath)
  })
})
