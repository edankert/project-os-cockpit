// Where a link in a rendered note goes (TASK-0071, TASK-0751).
//
// A relative link resolves against the folder of the note it is written in,
// as it does in Obsidian and on GitHub. It used to resolve against `docs/`,
// so `[the page](DES-0018-round-2-solution-types.html)` in `docs/designs/`
// named a file that is not there. Measured on 2026-10-29 across this repo's
// notes: 26 relative links resolved only from the note's folder, none only
// from `docs/`, and 46 either way, so nothing that worked stops working.
//
// A link to an HTML file opens it in the viewer, framed (FEAT-0148), instead
// of asking the Markdown renderer for a page it does not have.
//
// Declares no imports and no exports: `renderer.ts` is loaded as a plain
// <script>, so this is loaded the same way, before it, and these are globals.

type LinkClass =
  | { kind: 'docs'; rel: string }
  | { kind: 'fragment'; frag: string }
  | { kind: 'external'; url: string }
  | { kind: 'unknown' };

/** The folder a relative link in the open page resolves against, under
 *  `docs/`. A virtual page (`~…`) or no page has none: its links resolve
 *  against `docs/` itself. */
function linkFolderOf(openRel: string | null): string {
  if (!openRel || openRel.startsWith('~')) return '';
  const path = openRel.split('#')[0];
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '' : path.slice(0, slash + 1);
}

/** Classify one `href` from the open page. `sidecarBase` is the active
 *  sidecar's origin, or null between workspaces. */
function classifyLinkFrom(href: string, sidecarBase: string | null, openRel: string | null): LinkClass {
  if (!href) return { kind: 'unknown' };
  if (href.startsWith('#')) return { kind: 'fragment', frag: href.slice(1) };
  // The cockpit's wikilink renderer emits absolute anchors such as
  // `/docs/features/foo.md`; only a relative href uses the note's folder.
  const base = sidecarBase
    ? `${sidecarBase}/docs/${linkFolderOf(openRel)}`
    : 'http://placeholder/';
  let parsed: URL;
  try {
    parsed = new URL(href, base);
  } catch {
    return { kind: 'unknown' };
  }
  if (sidecarBase) {
    const sidecar = new URL(sidecarBase);
    // Same origin: only `/docs/*` paths are renderable. Any other route
    // (`/_static/`) falls through to external so the user can decide.
    if (parsed.host === sidecar.host && parsed.pathname.startsWith('/docs/')) {
      const rel = parsed.pathname.slice('/docs/'.length) + (parsed.hash || '');
      return { kind: 'docs', rel };
    }
  }
  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
    return { kind: 'external', url: parsed.href };
  }
  return { kind: 'unknown' };
}

/** The route a docs link opens: an HTML file in the viewer, anything else
 *  through the ordinary render. `rel` is as `classifyLinkFrom` returns it,
 *  still percent-encoded, which is what `~view/` expects. */
function routeForDocsRel(rel: string): string {
  const path = rel.split('#')[0];
  if (/\.html?$/i.test(path)) return `~view/${path}`;
  return rel;
}
