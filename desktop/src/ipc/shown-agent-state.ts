// A turn that is over while a helper works does not call you (TASK-0850).
//
// The sidecar keeps the state `waiting`, which the prompt queue delivers on,
// and adds `helper_running`. Here is what the shell makes of that flag.

interface Row { state: string; ts: string; agent?: string; message?: string; session_id?: string; helper_running?: boolean }
interface Payload extends Row {
  decayed_from?: string;
  attention?: Row[];
  hook_sessions?: Record<string, Row>;
}

/** The payload with every helper unheard of for `quietMs` given up on: a
 *  helper can die without waking main, and no event says so. Its session
 *  waits for you again, and is listed among those that do. */
export function expireQuietHelpers<T extends Payload>(payload: T, now: number, quietMs: number): T {
  const stale = (row: Row): boolean => !!row.helper_running && now - Date.parse(row.ts) > quietMs;
  const gone = Object.values(payload.hook_sessions ?? {}).filter(stale);
  if (!stale(payload) && !gone.length) return payload;
  const listed = new Set((payload.attention ?? []).map((row) => row.session_id));
  const back = gone.filter((row) => row.state === 'waiting' && !listed.has(row.session_id))
    .map(({ helper_running: _quiet, ...row }) => row);
  return {
    ...payload,
    ...(stale(payload) ? { helper_running: false } : {}),
    attention: [...(payload.attention ?? []), ...back],
  };
}

/** The state as a person is shown it, the same as `shownAgentState` in
 *  `renderer/cache-temperature.ts`. */
export function shownAgentState<T extends Payload>(payload: T): T {
  if (!payload.helper_running || payload.state !== 'waiting' || payload.decayed_from) return payload;
  return { ...payload, state: 'busy', message: undefined };
}
