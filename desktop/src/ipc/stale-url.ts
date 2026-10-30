// The start-up check of one `.cockpit/url` file (ISS-0007 / TASK-0146,
// TASK-0807).
//
// After an unclean exit a repo's `.cockpit/url` can still name a port
// that another repo's sidecar claims at the next launch, misrouting the
// `cockpit` CLI and external hooks. main.ts's janitor calls this for every
// discovered workspace a few seconds after start-up: it asks the address
// who it is and deletes the file when the answer is another repo, or when
// nothing answers twice.
//
// It deletes only the file it checked. A sidecar starting at the same
// moment rewrites the file with its own address, and on 2026-10-30 the
// janitor deleted two of those fresh files because it unlinked whatever
// was there after the check (TASK-0807). So the file is read again just
// before deleting, and kept if it changed.
//
// No Electron import, so `tests/stale-url.test.mjs` drives it with real
// HTTP servers.

import * as fsp from 'node:fs/promises';

export type UrlVerdict = 'ok' | 'wrong-root' | 'down';
export type JanitorOutcome = 'none' | 'not-local' | 'kept' | 'removed' | 'rewritten';

export interface JanitorOptions {
  probeTimeoutMs?: number;
  retryDelayMs?: number;
}

async function probe(url: string, root: string, timeoutMs: number): Promise<UrlVerdict> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const resp = await fetch(`${url}/api/cockpit/identity`, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return 'down';
    const identity = (await resp.json()) as { root?: string };
    const answeredRoot = (identity.root ?? '').toLowerCase();
    let wsRoot = root;
    try { wsRoot = await fsp.realpath(root); } catch { /* keep raw */ }
    return answeredRoot === wsRoot.toLowerCase() ? 'ok' : 'wrong-root';
  } catch {
    return 'down'; // unreachable (dead port) — classic post-kill leftover
  }
}

async function readUrl(urlFile: string): Promise<string | null> {
  try {
    return (await fsp.readFile(urlFile, 'utf-8')).trim();
  } catch {
    return null;
  }
}

/** Check one workspace's `.cockpit/url` and delete it when stale.
 *  `rewritten` means it was stale when checked but a sidecar replaced it
 *  meanwhile, so it was kept. */
export async function janitorUrlFile(
  urlFile: string,
  root: string,
  opts: JanitorOptions = {},
): Promise<JanitorOutcome> {
  const timeoutMs = opts.probeTimeoutMs ?? 800;
  const retryDelayMs = opts.retryDelayMs ?? 1500;
  const url = await readUrl(urlFile);
  if (url === null) return 'none'; // no url file — nothing to clean
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) return 'not-local';
  let verdict = await probe(url, root, timeoutMs);
  if (verdict === 'down') {
    // One retry: a sidecar spawning right now writes its url a beat
    // before its socket listens — don't unlink a live server's fresh
    // file over that sliver. A wrong-root answer is definitive.
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    verdict = await probe(url, root, timeoutMs);
  }
  if (verdict === 'ok') return 'kept';
  if ((await readUrl(urlFile)) !== url) return 'rewritten';
  try {
    await fsp.unlink(urlFile);
  } catch { /* already gone */ }
  return 'removed';
}
