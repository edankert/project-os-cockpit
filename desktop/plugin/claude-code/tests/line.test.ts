// The two commands that answer in a pane (FEAT-0157, TASK-0675), and the
// project line above the prompt left to project-os alone (FEAT-0162,
// TASK-0684: the cockpit's facts moved to the strip above its terminal, and
// the Open in cockpit button went).
//
// Run with `claude plugin test desktop/plugin/claude-code`. The test's own
// hooks stand for the world beneath the plugin: `fs.read` answers the
// workspace's hook-env and needs-elsewhere.json, `http.fetch` is the sidecar
// and counts what is asked of it, and `ui.render` beneath is project-os's line.

import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import { lineAnswer, needsRows, releaseRows, NOT_ANSWERING, NO_ELSEWHERE } from '../hooks/register.ts'

const DIR = '/instrument/ws-7'
const NOW = Date.UTC(2026, 9, 14, 21, 30)
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const LINE = { schema_version: 1, needs_you: { total: 3, kinds: [{ kind: 'feature', count: 2, verb: 'Review', noun: 'features' }, { kind: 'requirement', count: 1, verb: 'Approve', noun: 'requirement' }] }, open_target: 'FEAT-0157' }
const ELSEWHERE = {
  schema_version: 1, written_at: iso(5_000), workspace_id: 'ws-7',
  projects: [
    { project: 'your-health', workspace_id: 'ws-1', count: 4, as_of: iso(5_000), source: 'live' },
    { project: 'your-trainer', workspace_id: 'ws-2', count: 1, as_of: iso(3 * 3600_000), source: 'cold' },
    { project: 'project-os-deck', workspace_id: 'ws-3', count: 0, as_of: iso(5_000), source: 'live' },
  ],
}

type World = { line: unknown; lineStatus: number; elsewhere: unknown; release: unknown; runs: string[][]; opened: string[]; submitted: string[]; projectLine: boolean; lineReads: number }

function world(on: On, w: Partial<World> = {}): World {
  const s: World = { line: LINE, lineStatus: 200, elsewhere: ELSEWHERE, release: undefined, runs: [], opened: [], submitted: [], projectLine: false, lineReads: 0, ...w }
  mock.env(on, { COCKPIT_INSTRUMENT_DIR: DIR })
  mock.clock(on, { now: NOW })
  on('fs.read', ($, e, next) => {
    if (e.path === `${DIR}/hook-env`) return { value: 'COCKPIT_HOOK_URL="http://127.0.0.1:8766"\n' }
    if (e.path === `${DIR}/needs-elsewhere.json`) {
      if (s.elsewhere === undefined) throw new Error('ENOENT')
      return { value: JSON.stringify(s.elsewhere) }
    }
    return next(e)
  })
  on('http.fetch', ($, e) => {
    const path = e.url.replace('http://127.0.0.1:8766', '')
    if (path === '/api/cockpit/line') s.lineReads++
    if (path === '/api/cockpit/line') return { value: { status: s.lineStatus, ok: s.lineStatus === 200, headers: {}, text: JSON.stringify(s.line ?? { ok: false }) } }
    if (path === '/api/cockpit/release' && s.release) return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(s.release) } }
    if (path === '/api/cockpit/release') throw new Error('connection refused')
    return { value: { status: 200, ok: true, headers: {}, text: '{"deliveries":[]}' } }
  })
  on('process.run', ($, e) => {
    s.runs.push([...e.argv])
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.open', ($, e) => { s.opened.push(e.id); return { value: { isPlaced: true } } as any })
  on('prompt.submit', ($, e) => { s.submitted.push(e.text); return { text: e.text } })
  on('command.register', ($, e) => ({ value: { command: e.name } } as any))
  on('session.id', () => ({ value: 's-1' }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return s.projectLine
      ? h(Box, { flexDirection: 'column' }, h(Box, { key: 'project-os:line', flexDirection: 'row' }, h(Text, {}, 'FEAT-0157 doing · PHASE-046')))
      : h(Box, {})
  })
  return s
}

const BAND = {
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 160, scroll: { bodyRows: 9, offset: 0 }, view: {} } as any,
}

/** Lets the plugin's first background read finish. */
const settle = () => new Promise(r => setTimeout(r, 30))

async function started($: any): Promise<void> {
  await $.session.start({ cwd: '/repo', surface: null, isInteractive: true })
  await settle()
}

describe('the project line is project-os\'s alone (TASK-0684)', () => {
  test('nothing is added to the line, and the line route is not polled', async ($, on) => {
    const w = world(on, { projectLine: true })
    await started($)
    const ui = await $.ui.mount({ plugin: 'project-os-cockpit', surface: 'terminal', ...BAND })
    expect((await ui.find({ key: 'project-os:line' }))!.text).toBe('FEAT-0157 doing · PHASE-046')
    expect(await ui.find({ key: 'segment:cockpit' })).toBeUndefined()
    expect(await ui.find({ key: 'cockpit:open' })).toBeUndefined()
    expect(w.lineReads).toBe(0)
  })

  test('with no line beneath, the plugin draws nothing of its own', async ($, on) => {
    world(on)
    await started($)
    const ui = await $.ui.mount({ plugin: 'project-os-cockpit', surface: 'terminal', ...BAND })
    expect(await ui.find({ key: 'segment:cockpit' })).toBeUndefined()
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
  })
})

describe('/cockpit-needs and /cockpit-release (TASK-0675)', () => {
  test("the needs pane lists this project's kinds, then the other projects, the empty ones last", () => {
    const rows = needsRows(lineAnswer(LINE), ELSEWHERE as any, NOW).map(r => r.text)
    expect(rows).toEqual([
      'This project', '2 features to review', '1 requirement to approve',
      'Other projects', 'your-health: 4 · live', 'your-trainer: 1 · counted 3h ago', 'project-os-deck: 0 · live',
    ])
  })

  test('the panes say when the cockpit or the shell is not answering', () => {
    expect(needsRows(undefined, ELSEWHERE as any, NOW).map(r => r.text)).toEqual([NOT_ANSWERING])
    expect(needsRows(lineAnswer(LINE), undefined, NOW).map(r => r.text)).toContain(NO_ELSEWHERE)
    expect(releaseRows(undefined).map(r => r.text)).toEqual([NOT_ANSWERING])
  })

  test('the release pane says where the release stands', () => {
    // The gate blocks on 3 checks across the repo; 2 of them are for what this
    // release carries. The blocked count is the gate's.
    const rows = releaseRows({ title: 'Next release', exists: false, preparing: false, contents: { count: 119, since: 'REL-0001' }, gate: { blocked: true, blocking: [{}, {}, {}] }, open_tests: [{}, {}], still_owed: [] }).map(r => r.text)
    expect(rows).toEqual(['Next release: not prepared yet', '119 items since REL-0001', 'Blocked: 3 manual checks not settled'])
  })

  test('each command opens its pane and starts no turn', async ($, on) => {
    const w = world(on, { release: { title: 'Next release', exists: false, contents: { count: 1 }, gate: { blocked: false }, open_tests: [] } })
    await started($)
    const needs = await $.command.run({ command: 'cockpit-needs' } as any)
    const release = await $.command.run({ command: 'cockpit-release' } as any)
    expect(needs.text).toBeUndefined()
    expect(release.text).toBeUndefined()
    expect(w.opened).toEqual(['cockpit-needs', 'cockpit-release'])
    expect(w.submitted).toEqual([])
    const pane = await $.ui.mount({ plugin: 'project-os-cockpit', surface: 'terminal', component: 'Pane', requestId: 'cockpit-needs', props: {} as any })
    expect(await pane.find({ type: 'Text', text: '2 features to review' })).toBeDefined()
  })
})
