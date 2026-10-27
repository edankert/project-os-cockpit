// The right pane's context on every page (FEAT-0166 / TASK-0702).
//
// The pane shows one note's links and backlinks, whatever page is open. On a
// page about one note it is that note: a document, or a virtual page whose
// route ends in a note ID (`~overview/PHASE-045`, `~tests/TST-0102/run`). On
// any other page it is the selected worker's note. The selection is main by
// default, and main's note is the item it works on now, `now.item` on
// `/api/cockpit/state` (TASK-0691), which the sidecar already falls back to
// the focus item when no session is live.
//
// The first line names the note and whose it is: the worker's dot, the ID in
// its type's colour, the title, then "the open note" or "main's note".
//
// **This file works nothing out on the network.** It decides which note to
// ask for and what the first line says; `renderer.ts` fetches and lays out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface CpNote { id: string; title?: string; type?: string; rel?: string | null }
/** Which worker's note the pane shows when no note is open. `note` is set by
 *  a click on a worker card (TASK-0703); null means main's own Now item. */
interface CpSelection {
  worker: string; note: CpNote | null;
  /** The selected card, an agent's id; absent for main. */
  key?: string;
}
interface CpTarget {
  /** What `/api/cockpit/context?this=` is asked for: a rel path or a note ID. */
  ask: string;
  /** Null when a note is open; otherwise the worker whose note this is. */
  worker: string | null;
}
interface CpHead {
  /** The worker whose dot leads the line, or null for no dot. */
  dot: string | null;
  id: string; title: string; type: string;
  label: string;
}

const CP_NOTE_ID = /^[A-Za-z]+-\d+$/;

/** The note a route is about, or null when it is about no one note. */
function contextNoteForRoute(route: string | null | undefined): string | null {
  const r = (route || '').replace(/^\/+/, '').split(/[?#]/)[0];
  if (!r) return null;
  if (!r.startsWith('~')) return r;
  const parts = r.split('/').filter(Boolean);
  if (parts[parts.length - 1] === 'run') parts.pop();
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  return CP_NOTE_ID.test(last) ? last.toUpperCase() : null;
}

/** What the pane asks the sidecar for on this route, or null when there is no
 *  note to show (no note open and the worker has no note). */
function contextTarget(
  route: string | null | undefined,
  selection: CpSelection | null,
  now: { item?: CpNote | null } | null | undefined,
): CpTarget | null {
  const open = contextNoteForRoute(route);
  if (open) return { ask: open, worker: null };
  const sel = selection || { worker: 'main', note: null };
  const note = sel.note || (sel.worker === 'main' ? now?.item ?? null : null);
  if (note) return { ask: note.rel || note.id, worker: sel.worker };
  // An agent with no note of its own falls back to main's, so the pane is
  // never empty while main has something.
  if (sel.worker !== 'main' && now?.item) {
    return { ask: now.item.rel || now.item.id, worker: 'main' };
  }
  return null;
}

/** A note's type from its ID, for the colour; the server's type wins when known. */
function contextTypeForId(id: string): string {
  const prefix = (id.split('-')[0] || '').toUpperCase();
  return ({
    TASK: 'task', FEAT: 'feature', REQ: 'requirement', ISS: 'issue',
    RISK: 'risk', TST: 'test', ADR: 'adr', CHG: 'change', PHASE: 'phase',
    REL: 'release', DES: 'design',
  } as Record<string, string>)[prefix] ?? '';
}

/** The first line. `active` is the context payload's own `active` block. */
function contextHead(
  target: CpTarget,
  active: { id?: string; title?: string } | null | undefined,
  now: { item?: CpNote | null } | null | undefined,
): CpHead | null {
  const id = active?.id || '';
  if (!id) return null;
  const item = now?.item ?? null;
  const isMains = Boolean(item && item.id === id);
  const type = (isMains && item?.type) || contextTypeForId(id);
  const title = active?.title || (isMains ? item?.title || '' : '');
  if (target.worker === null) {
    return { dot: isMains ? 'main' : null, id, title, type, label: 'the open note' };
  }
  return { dot: target.worker, id, title, type, label: `${target.worker}'s note` };
}
