// The usage bars at the right of the footer (FEAT-0169 / TASK-0717,
// DES-0017): Claude's 5-hour and 7-day usage and Codex's 7-day usage, each a
// full bar with its percentage. They replace the Usage block that sat at the
// foot of the left pane (FEAT-0035).
//
// The readings are the ones the Usage block drew: Claude's from the
// statusline, the freshest from any workspace, and Codex's from
// `ipc/codex-usage.ts`. **An unknown reading is drawn as unknown**, an empty
// bar reading "–", never as 0%: no reading is a different fact from nothing
// used. What the block said in small print, the reset time, the time to the
// cap and the reading's age, is in each bar's tooltip.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

interface FuWindow { used_percentage: number; resets_at?: string }
interface FuBar {
  label: string;
  /** 0 to 100, or null with no reading. */
  pct: number | null;
  text: string;
  tier: '' | 'warn' | 'crit';
  title: string;
}
interface FuGroup { provider: string; bars: FuBar[]; stale: boolean }

/** A reading older than this is marked stale (the Usage block's rule). */
const FU_STALE_MS = 10 * 60_000;

function fuKnown(w: FuWindow | null | undefined): w is FuWindow {
  return Boolean(w && typeof w.used_percentage === 'number' && Number.isFinite(w.used_percentage));
}

function fuAge(capturedAt: number, nowMs: number): string {
  if (!(capturedAt > 0)) return '';
  const min = Math.max(0, Math.floor((nowMs - capturedAt) / 60_000));
  return min < 1 ? 'read just now' : `read ${min} min ago`;
}

function fuBar(label: string, long: string, w: FuWindow | null | undefined, age: string,
  resets: (iso: string) => string, extra: string | null): FuBar {
  if (!fuKnown(w)) {
    return { label, pct: null, text: '–', tier: '', title: `${long}: no reading yet` };
  }
  const pct = Math.max(0, Math.min(100, w.used_percentage));
  const tier = pct >= 85 ? 'crit' : pct >= 60 ? 'warn' : '';
  const bits = [`${long}: ${Math.round(pct)}% of the allowance used`];
  if (w.resets_at && Number.isFinite(Date.parse(w.resets_at))) bits.push(`resets ${resets(w.resets_at)}`);
  if (extra) bits.push(extra);
  if (age) bits.push(age);
  return { label, pct, text: `${Math.round(pct)}%`, tier, title: bits.join(' · ') };
}

/** The footer's three bars. `fiveHourProjection` is the time-to-cap line the
 *  Usage block printed under the 5-hour bar, or null. `resets` words a reset
 *  time; the renderer passes the locale's. */
function footerUsage(
  claude: Record<string, FuWindow> | null,
  claudeAt: number,
  codexWeekly: FuWindow | null,
  codexAt: number,
  nowMs: number,
  fiveHourProjection: string | null = null,
  resets: (iso: string) => string = (iso) => new Date(iso).toLocaleString(),
): FuGroup[] {
  const claudeAge = fuAge(claudeAt, nowMs);
  const codexAge = fuAge(codexAt, nowMs);
  return [
    {
      provider: 'Claude',
      stale: claudeAt > 0 && nowMs - claudeAt >= FU_STALE_MS,
      bars: [
        fuBar('5h', 'Claude, 5 hours', claude?.five_hour, claudeAge, resets, fiveHourProjection),
        fuBar('7d', 'Claude, 7 days', claude?.seven_day, claudeAge, resets, null),
      ],
    },
    {
      provider: 'Codex',
      stale: codexAt > 0 && nowMs - codexAt >= FU_STALE_MS,
      bars: [fuBar('7d', 'Codex, 7 days', codexWeekly, codexAge, resets, null)],
    },
  ];
}
