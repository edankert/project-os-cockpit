// The overview's first section, Now, in detail (FEAT-0168 / TASK-0710,
// DES-0017 plate 1).
//
// One card per worker that is on a note. Each card heads with the worker's dot
// and name and the note it is on, then the note's title, then the tasks of the
// worker's feature as a checklist: one row per task with its square, ID and
// title. The worker's own item is ringed, as on its worker card. While a
// permission prompt is held for the worker, its item's row says so in red
// (FEAT-0167, decision 7).
//
// The rows are the worker card's squares (TASK-0705), so the checklist and the
// card's third line are one list drawn twice. A finished agent has no card.
//
// **This file works nothing out on the network.** It decides what each card
// says; `renderer.ts` lays it out.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

/** One checklist row: a task of the worker's feature. */
interface NdRow {
  square: WkSquare;
  id: string; title: string; rel: string | null; type: string;
  /** The worker is on this note: the row is ringed. */
  own: boolean;
  /** A permission prompt is held for the worker, and this is its item. */
  held: boolean;
}
interface NdCard {
  key: string; name: string; colour: string;
  /** The note the worker is on, as its card names it. */
  on: string; onType: string; onTitle: string; onRel: string | null;
  /** The check that note waits on you for, or '' (TASK-0809). */
  check: string;
  /** A permission prompt is held and no checklist row is the worker's own
   *  item, so the title line says so instead. */
  heldOnTitle: boolean;
  done: number; total: number;
  rows: NdRow[];
}

/** What a held item's row adds, in red. */
const ND_HELD_TEXT = 'waiting for your permission';

/** The cards, in the worker cards' order: main first, then the agents. */
function nowDetailCards(cards: readonly WkCard[] | null | undefined): NdCard[] {
  const out: NdCard[] = [];
  for (const c of cards ?? []) {
    if (c.done || !c.on) continue;
    const rows: NdRow[] = c.squares.map((sq) => ({
      square: sq,
      id: sq.id ?? '', title: sq.title, rel: sq.rel ?? null, type: sq.type,
      own: !!sq.id && sq.id === c.on,
      held: c.held && !!sq.id && sq.id === c.on,
    }));
    out.push({
      key: c.key, name: c.name, colour: c.colour,
      on: c.on, onType: c.onType, onTitle: c.onTitle, onRel: c.onRel,
      check: c.check,
      heldOnTitle: c.held && !rows.some((r) => r.own),
      done: c.squares.filter((sq) => sq.bucket === 'done').length,
      total: c.squares.length,
      rows,
    });
  }
  return out;
}

/** The card's count, top right: "its feature's tasks · 3 of 6", or '' when
 *  the worker's note has no feature with tasks. */
function nowDetailCount(card: NdCard): string {
  return card.total > 0 ? `its feature's tasks · ${card.done} of ${card.total}` : '';
}

/** A string that changes when any card would draw differently, so the section
 *  is redrawn when a worker moves or is held, and not on every clock tick. */
function nowDetailKey(cards: readonly NdCard[]): string {
  return cards.map((c) => [
    c.key, c.colour, c.on, c.onTitle, c.heldOnTitle ? 1 : 0,
    c.rows.map((r) => `${r.id}:${r.square.bucket}:${r.square.state ?? ''}:${r.title}:${r.held ? 1 : 0}`).join(','),
  ].join('|')).join('#');
}
