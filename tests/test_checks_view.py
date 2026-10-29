"""The suite is a view, and it is the same list (FEAT-0114 / TASK-0464, TASK-0465).
Edwin's contract is verbatim and is the thing to hold: *"We can then present
them still as the same list with the same tick options for me to go through
before a release."* So the assertions are about **continuity** — the shape a
reader knew, the marks they knew — and about the one property four rounds of
work were spent buying on the old surface (ISS-0187..0189): a repaint that does
not move the reader.
"""
from __future__ import annotations
import re
from pathlib import Path
import pytest
from conftest import js_function_body
from project_os_cockpit import acceptance
from project_os_cockpit.index import Index
REPO_ROOT = Path(__file__).resolve().parent.parent
REPO_DOCS = REPO_ROOT / "docs"
RENDERER = REPO_ROOT / "desktop" / "src" / "renderer" / "renderer.ts"
@pytest.fixture(scope="module")
def view() -> dict:
    return acceptance.view_payload(REPO_DOCS, Index.build(REPO_DOCS))
def _renderer() -> str:
    return RENDERER.read_text(encoding="utf-8")
# ------------------------------------------------------- the same list
def test_the_view_holds_every_check_in_suite_order(view: dict) -> None:
    """A reader who knew the document finds nothing missing.
    Counted against the loader's own total rather than a literal: the corpus is
    alive, and a guard that pins 34 becomes a guard about a number rather than
    about completeness the first time somebody adds a check.
    """
    rows = [row for tier in view["tiers"]
            for area in tier["areas"] for row in area["items"]]
    assert len(rows) == view["total"] == len(
        acceptance.load(REPO_DOCS).items)
    # **Tier, then screen, then id** ([[TASK-0625]], 2026-09-14). This asserted
    # `(tier, id)` over the whole view, which held while areas came out in
    # suite order. They now come out in SCREEN order — a dialog's checks sit
    # under the screen it opens from — so the id order is a property of an
    # area rather than of the page, and asserting the old key here would be
    # asserting that the grouping did not happen.
    #
    # The property the old assertion was for survives, split in two: rows are
    # ordered inside their area, and the page does not reorder itself between
    # renders. A view that moves under the reader is still one nobody can
    # walk, which is what this guards.
    for tier in view["tiers"]:
        for area in tier["areas"]:
            ids = [r["number"] for r in area["items"]]
            #: Owed rows float to the top of their own area ([[TASK-0556]]),
            #: so the order inside one is settled-ness and then id.
            assert ids == [r["number"] for r in sorted(
                area["items"],
                key=lambda r: (bool(r.get("checked") or r.get("reconciled")
                                    or r.get("excepted"))
                               and not r.get("stale"),
                               str(r.get("id") or r.get("number") or "")))]
    again = acceptance.view_payload(REPO_DOCS, Index.build(REPO_DOCS))
    assert [(t["tier"], a["area"]) for t in view["tiers"] for a in t["areas"]] \
        == [(t["tier"], a["area"]) for t in again["tiers"] for a in t["areas"]]
def test_the_counts_name_reconciliation_separately(view: dict) -> None:
    """`26/27 · 1 reconciled`, never `26/26` (ISS-0141).
    The denominator is what the suite holds. A check settled by decision is
    named rather than quietly removed from both halves of the fraction —
    rounding the bar up is the exact defect that issue exists for.
    """
    tier1 = next(t for t in view["tiers"] if t["tier"] == 1)
    assert tier1["checked"] + tier1["reconciled"] + tier1["excepted"] \
        + tier1["unsettled"] == tier1["total"]
def test_every_row_can_draw_its_own_mark(view: dict) -> None:
    """The control needs the character back, which the parse used to drop."""
    for tier in view["tiers"]:
        for area in tier["areas"]:
            for row in area["items"]:
                assert row["mark"], row
                assert row["id"].startswith(("TST-", "CHK-")), row
                assert row["rel"].endswith(".md"), row
def test_the_rules_preamble_is_one_click_away_not_republished(view: dict) -> None:
    """The README holds the document's own words; the view points at it.
    Re-rendering the preamble into the header would make this surface a second
    publisher of a record — the dual-source trap, arriving as a nicety.
    """
    assert view["readme"].endswith("README.md")
    assert (REPO_DOCS / view["readme"]).exists()
# ------------------------------------------------------------ the facets
def test_every_filter_comes_from_a_field_and_none_from_prose(view: dict) -> None:
    """The concrete thing the migration bought.
    The old suite could be filtered only by whatever a section heading happened
    to say — and `missing_issue_refs` reported **158 of 158** because it could
    not read the form the headings were written in (ISS-0173). Each facet here
    is a frontmatter field, so the filter and the record cannot disagree.
    """
    facets = view["facets"]
    assert set(facets) == {"marks", "tiers", "areas", "covers", "automation"}
    suite = acceptance.load(REPO_DOCS)
    assert sum(f["count"] for f in facets["marks"]) == len(suite.items)
    assert {f["value"] for f in facets["areas"]} == {
        i.area for i in suite.items if i.area}
    # `covers:` resolves through the index — the whole point of ISS-0173's fix
    # surviving the migration as a field rather than as a heading heuristic.
    index = Index.build(REPO_DOCS)
    for facet in facets["covers"]:
        assert index.by_id(facet["value"]) is not None, facet
def test_a_facet_with_one_value_is_not_offered() -> None:
    """A filter that can only return everything costs a click and buys nothing.
    Asserted on the client, where the decision is made: a payload listing every
    axis and a view that hides the useless ones is the split that keeps the
    server free of layout opinions.
    """
    src = _renderer()
    block = src[src.index("function buildCheckFilters"):]
    block = block[:block.index("\n}")]
    assert "values.length < 2" in block
# ---------------------------------------------------- the reader's place
def test_marking_from_the_view_holds_the_readers_position() -> None:
    """The property four rounds were spent on, held from day one here.
    ISS-0187 held the scroll around a repaint, ISS-0188 moved it inside the
    animation frame because layout lands a frame late, ISS-0189 found the
    watcher re-navigating underneath both. The new surface inherits the answer
    instead of re-earning it: position held twice, once synchronously and once
    in the frame.
    """
    src = _renderer()
    block = src[src.index("async function markOneCheck"):]
    block = block[:block.index("\n}\n")]
    assert "const held = docView.scrollTop" in block
    assert "requestAnimationFrame" in block
    assert block.count("docView.scrollTop = held") == 2
def test_one_walk_layer_and_now_exactly_one_surface() -> None:
    """TASK-0465: the write goes through one function. ADR-0035: one caller.
    This asserted that **both** `markGateRow` and `markCheckRow` delegated to
    `markOneCheck`, because the two copies had drifted twice — ISS-0187's
    unhandled rejection existed in one and not the other, and ISS-0188's
    scroll fix had to be applied twice.
    `markGateRow` is now deleted: a release page reports the gate and records
    nothing. The convergence this guarded is therefore complete rather than
    abandoned — one write path, and now one caller of it — so the assertion
    narrows to the surviving surface and the endpoint count below carries the
    rest.
    """
    src = _renderer()
    block = src[src.index("async function markCheckRow"):]
    block = block[:block.index("\n}")]
    assert "markOneCheck" in block
    # …and nothing else. A caller that still posts for itself is a second
    # copy wearing a call to the first.
    assert "postJson" not in block
    #: **Live code, not comments** ([[ISS-0244]]). This used to strip ONE known
    #: comment line by exact text and then search the rest — so the guard broke
    #: the moment a SECOND comment mentioned the name, which is what happened
    #: when `gateMark` was deleted citing the same rule. A guard that fails on
    #: a comment is a guard that gets weakened to make it pass.
    live = re.findall(r"^(?!\s*(?://|\*|/\*)).*\bmarkGateRow\b.*$", src, re.M)
    assert not live, (
        f"markGateRow is back — a release page must not write a check "
        f"(ADR-0035): {live}"
    )
    assert src.count("'/api/notes/mark-check'") == 1, (
        "**one write path, full stop** (ISS-0192). It was two while a repo "
        "could still store its suite as a document; that surface is gone, and "
        "a second call site now would be a second copy of the refusal "
        "handling — which is how the first two came to disagree."
    )
def test_cancelling_writes_nothing() -> None:
    """A dialog dismissed must not repaint, let alone write.

    The `try` this used to bound the search on moved into `postCheckVerdict`
    when [[TASK-0624]] gave the step tick and the row tick one write path. The
    property is the same and the boundary is now that call: the cancel must be
    handled before it.
    """
    src = _renderer()
    block = src[src.index("async function markOneCheck"):]
    block = block[:block.index("\n}\n")]
    body = block[:block.index("postCheckVerdict(")]
    assert "if (chosen === null) return;" in body
# ------------------------------------------------------ what it says empty
def test_an_absent_suite_does_not_read_as_a_clear_gate() -> None:
    """Absent is not passing — the sentence `acceptance.load` exists to protect.
    A repo that never instantiated the contract has nothing blocking BECAUSE it
    has nothing, and that is the state that made the gate look like it worked
    for months across twelve repos.
    """
    src = _renderer()
    block = src[src.index("function buildChecksPage"):]
    block = block[:block.index("\nfunction buildCheckFilters")]
    assert "if (!v.exists)" in block
    assert "not a " in block and "clear gate" in block
def test_a_filtered_empty_list_names_what_is_hiding_the_rows() -> None:
    """`No results` is the one empty state a reader cannot act on (TASK-0318)."""
    src = _renderer()
    block = src[src.index("function paintCheckList"):]
    block = block[:block.index("\nfunction buildCheckRow")]
    assert "Clear one to see more" in block
def test_the_suite_route_is_a_page_not_a_ninth_nav_mode() -> None:
    """One corpus, one home. A ninth mode would put the suite in two places,
    which is ISS-0068's defect and one this project has already paid for."""
    src = _renderer()
    assert "normalised === '~checks'" in src
    modes = src[src.index("const QUICK_CORPUS_MODES"):]
    modes = modes[:modes.index("] as const")]
    assert "checks" not in modes
def test_the_tier_heads_open_the_view_not_a_directory() -> None:
    """`/docs/` on a directory is a 404 wearing a path.
    The head used to open the suite file; once the suite is notes there is no
    file, and the honest destination is the surface where the marks can be
    written.
    """
    from project_os_cockpit import cockpit
    index = Index.build(REPO_DOCS)
    groups = {g["key"]: g for g in
              cockpit.nav_payload(index, mode="tests")["groups"]}
    tiers = [g for k, g in groups.items() if k.startswith("tier")]
    assert tiers, "the migrated suite renders no tier groups at all"
    for group in tiers:
        # `~checks/tier/N`, not the bare route (ISS-0203). Every head carried
        # the identical address until 2026-08-18, so the label differed and the
        # destination did not — selecting Tier 2 rendered what Tier 1 had.
        assert group["url"].startswith(cockpit.CHECKS_VIEW_ROUTE + "/tier/"), group["url"]
        assert group["url"].endswith("/" + group["key"].removeprefix("tier")), group["url"]
        for row in group["items"]:
            # …and the ROW opens the check itself, which is the difference the
            # migration buys a reader over a link into a 1082-line document.
                # …and the ROW is a **surface** (ISS-0222), so it opens
                # the generated page at its tier rather than one check's
                # note. This asserted a note url, from when the nav
                # listed 579 individual checks.
                if str(row.get("id") or "").upper().startswith("TST-"):
                    # A non-acceptance test merged into this section
                    # (ADR-0039) opens its own note: it IS one check, so the
                    # generated page has nothing extra to show for it.
                    assert row["url"].endswith(".md"), row["url"]
                else:
                    assert row["url"].startswith("~checks/tier/"), row["url"]
# ---- coverage is OBSERVED, not declared (REQ-0057 / FEAT-0138) -----------
#
# `covered_by:` and `cover_check` are GONE. The standing claim rotted silently
# -- rename, delete or disable the covering test and the note kept asserting
# coverage while the check left the run list permanently, with no signal -- and
# the field held nothing on 671 of 671 notes fleet-wide (ISS-0198), so removing
# it took nothing away.
#
# The replacement is proved in `test_observed_coverage.py`: the test declares
# the check, the run emits, and deleting the test puts the check back on the
# run list by itself.


def test_a_note_can_no_longer_declare_that_a_machine_covers_it(tmp_path) -> None:
    """[[REQ-0057]] criterion 1, asserted on the mechanism rather than on the
    corpus being clean today.

    A note carrying `covered_by:` must not settle its own check. It is refused
    by this repo's validator (`LEDGER-MOVED-FIELD` — the field is one of the
    seven ADR-0037 moved into the ledger), and the reader is gone: even if one
    were written by hand, nothing reads it.
    """
    from project_os_cockpit import acceptance
    from project_os_cockpit.index import Index

    docs = tmp_path / "docs"
    (docs / "tests" / "acceptance").mkdir(parents=True)
    (docs / "tests" / "TST-0900-Covering.md").write_text(
        '---\ntype: "[[test]]"\nid: TST-0900\ntitle: "The covering test"\n'
        'status: passing\nkind: automated\nlevel: integration\n'
        'command: "pytest -q"\nlast_run: "2026-08-18"\ncovers: []\n---\n\nbody\n',
        encoding="utf-8")
    (docs / "tests" / "acceptance" / "TST-0901-Covered.md").write_text(
        '---\ntype: "[[test]]"\nid: TST-0901\ntitle: "A check"\n'
        'status: active\nlevel: acceptance\nkind: manual\nmark: "todo"\n'
        'area: "Area"\ncovered_by: ["[[TST-0900-Covering]]"]\ncovers: []\n---\n\nwalk it\n',
        encoding="utf-8")
    suite = acceptance.load(docs, Index.build(docs))
    assert len(suite.blocking()) == 1, (
        "a hand-written `covered_by:` still settles a check — the standing "
        "claim REQ-0057 removes is back"
    )
    assert not hasattr(suite.items[0], "covered_by")


def test_the_write_path_for_the_standing_claim_is_gone() -> None:
    """[[ISS-0249]]: `cover_check` was a complete, tested write path that no
    front door reached, and the capability it offered is one [[FEAT-0138]]
    ends. [[FEAT-0131]] — *the suite is refined* — closed `done` without ever
    needing it, which was the condition the issue named for deleting it."""
    from project_os_cockpit import note_writes

    assert not hasattr(note_writes, "cover_check")


# ---- the write path that WAS kept, and is now reachable (ISS-0249) --------

def _write_repo(tmp_path):
    """A repo with one acceptance check."""
    from project_os_cockpit.index import Index
    docs = tmp_path / "docs"
    (docs / "tests" / "acceptance").mkdir(parents=True)
    (docs / "features").mkdir()
    (docs / "features" / "FEAT-0001-Thing.md").write_text(
        '---\ntype: "[[feature]]"\nid: FEAT-0001\ntitle: "t"\nstatus: done\n---\n\nb\n',
        encoding="utf-8")
    (docs / "tests" / "acceptance" / "TST-0902-Covered.md").write_text(
        '---\ntype: "[[test]]"\nid: TST-0902\ntitle: "a check"\nstatus: active\n'
        'level: acceptance\nkind: manual\nmark: "done"\nverdict_date: "2026-08-01"\n'
        'area: "A"\ncovers: []\n---\n\nwalk\n', encoding="utf-8")
    return docs, Index.build(docs)


def test_retiring_is_refused_without_a_reason(tmp_path) -> None:
    """A check that leaves the gate without a reason is indistinguishable from
    one that was quietly dropped."""
    from project_os_cockpit import note_writes

    docs, index = _write_repo(tmp_path)
    with pytest.raises(note_writes.WriteError) as bare:
        note_writes.retire_check(index, check_id="TST-0902", reason="")
    assert "must say why" in str(bare.value)


def test_retiring_keeps_the_verdict_and_records_why(tmp_path) -> None:
    """**Retiring is deprecation, not erasure.** A retired check is the record
    that a behaviour was once walked by hand — which is exactly the history
    somebody wants when the automated test is later deleted as redundant."""
    import frontmatter as _fm

    from project_os_cockpit import note_writes
    from project_os_cockpit.index import Index

    docs, index = _write_repo(tmp_path)
    out = note_writes.retire_check(
        index, check_id="TST-0902", reason="the surface it walks was removed")
    assert out["status"] == "retired"
    note = _fm.loads(
        (docs / "tests" / "acceptance" / "TST-0902-Covered.md").read_text())
    assert note["status"] == "retired"
    assert note["mark"] == "done", "retiring is deprecation, not erasure"
    assert str(note["verdict_date"]) == "2026-08-01", "the walk's date survives"
    assert "the surface it walks was removed" in note.content
    #: **The reason is in the BODY, not `verdict_reason:`.** That field is one
    #: of the seven ADR-0037 moved into the ledger and this repo's validator
    #: refuses it — so the previous version wrote a field that would have
    #: failed the commit it was part of, and nothing caught it because nothing
    #: called it.
    assert "verdict_reason" not in note.metadata

    with pytest.raises(note_writes.WriteError):
        note_writes.retire_check(Index.build(docs), check_id="TST-0902",
                                 reason="again")


def test_promotion_is_gone(tmp_path) -> None:
    """`promote` wrote `tier: 3`, and [[ADR-0039]] decided there is no Tier 3:
    `tier:` is read by no section and by no gate decision. A parameter whose
    only effect is a field nothing reads is a lever that moves nothing."""
    import inspect

    from project_os_cockpit import note_writes

    assert "promote" not in inspect.signature(note_writes.retire_check).parameters


def test_retiring_is_reachable_from_a_front_door(tmp_path) -> None:
    """[[ISS-0249]]'s whole subject: *is every write routed?* It was not.

    Asserted on the dispatch and on the control, because the defect was
    precisely that the function, its guards and its unit tests were all fine
    and nothing could call it.
    """
    src = (Path(__file__).resolve().parents[1] / "src" / "project_os_cockpit"
           / "server.py").read_text(encoding="utf-8")
    assert 'path == "/api/notes/retire-check"' in src
    i = src.index("def _serve_retire_check")
    body = src[i:i + 2200]
    assert "self._require_loopback()" in body
    assert "note_writes.retire_check(" in body

    ts = (Path(__file__).resolve().parents[1] / "desktop" / "src" / "renderer"
          / "renderer.ts").read_text(encoding="utf-8")
    assert "/api/notes/retire-check" in ts
    assert "retireCheckRow(item)" in ts


def test_no_public_write_in_note_writes_is_unreachable() -> None:
    """**The general form of [[ISS-0249]]**, so the next one is caught by a
    test rather than by somebody walking the dispatch in reverse.

    The loopback enumeration walks the DISPATCH, so a function absent from it
    is absent from that rule's domain by construction — it cannot report what
    it cannot see. This asks the other question: *is every write routed?*

    **It counted a substring for one commit and was vacuous for four of the
    thirteen.** `callers.count("retire_check(")` scores two free hits on
    `_serve_retire_check` — the handler's own name contains the function's —
    so the guard passed with the real call replaced by a nonexistent one.
    `mark_released`, `release_contents`, `retire_check` and `seal_ledger` were
    all unguarded, including the function this issue is about.

    Found by independent review, 2026-08-21, and it is the pitfall the phase's
    own closing note names: *a text assertion passes on a broken
    implementation.* It resolves real `ast.Call` sites now — the same
    instrument `test_no_guard_call_has_its_answer_discarded` already used.
    """
    import ast

    root = Path(__file__).resolve().parents[1] / "src" / "project_os_cockpit"
    tree = ast.parse((root / "note_writes.py").read_text(encoding="utf-8"))
    #: A write is a public function that calls `_write`. Reads, id allocators
    #: and helpers are excluded by that predicate rather than by a list.
    writes = set()
    for node in tree.body:
        if not isinstance(node, ast.FunctionDef) or node.name.startswith("_"):
            continue
        for inner in ast.walk(node):
            if (isinstance(inner, ast.Call)
                    and isinstance(inner.func, ast.Name)
                    and inner.func.id == "_write"):
                writes.add(node.name)
                break
    assert len(writes) >= 13, f"the predicate found only {sorted(writes)}"

    #: **Resolved calls, not text.** `note_writes.retire_check(...)` is an
    #: `ast.Call` whose func is an `Attribute`; a bare `retire_check(...)`
    #: inside `note_writes` itself is a `Name`. Both count; a docstring, a
    #: comment and a handler whose NAME contains the function's do not.
    called: set[str] = set()
    # A card kind's own module (`card_<kind>.py`, TASK-0761) is a caller too:
    # the card routes in `server.py` dispatch to it (FEAT-0174).
    kinds = tuple(sorted(p.name for p in root.glob("card_*.py")))
    for name in ("server.py", "cockpit.py", "cli.py", "worker.py",
                 "agent_actions.py", "note_writes.py", *kinds):
        src = (root / name).read_text(encoding="utf-8")
        for node in ast.walk(ast.parse(src)):
            if not isinstance(node, ast.Call):
                continue
            func = node.func
            if isinstance(func, ast.Attribute):
                called.add(func.attr)
            elif isinstance(func, ast.Name):
                called.add(func.id)

    unreachable = sorted(writes - called)
    assert unreachable == [], (
        "these write paths are complete, tested and callable by nothing: %s"
        % ", ".join(unreachable)
    )


# ----- surface grouping and the progress bar (TASK-0520) --------------------
def test_the_page_groups_by_surface_and_not_as_one_flat_list() -> None:
    """TASK-0520, restoring what TASK-0513 removed.
    `area:` IS the surface — Tier 1's values in `your-trainer` are *Profile
    Management*, *Hardware Connectivity*, *Workout Execution*. TASK-0513
    flattened these headings away while answering a request that was about the
    LEFT PANE's tier sections, which is the specific mistake this guards.
    """
    src = _renderer()
    body = src[src.index("function paintCheckList("):]
    body = body[:body.index("\n}\n") + 3]
    assert "checks-area" in body, (
        "the surface heading is gone again — `area:` is where a check sits in "
        "the application, and a flat list of 579 rows answers no question"
    )
    assert "for (const area of areas)" in body
    #: **A percentage on a surface, a bar on a tier** (ISS-0223). A bar
    #: answers what SHAPE a set has, worth four segments on a card being
    #: SCANNED; this page is being WORKED, and the rows below the header
    #: already say in full what the bar summarised.
    assert "checkPercent(area.items)" in body, "a surface with no progress"
    #: **No bar on this page at all** (ISS-0234). ISS-0223 replaced the
    #: surface bar with a percentage and kept the tier's; Edwin removed both.
    #: The page is worked rather than scanned, and the heading carries the
    #: number now — so `checkProgress` went with them, as dead code.
    assert "checkProgress" not in body, "the bar came back"
def test_a_stale_tick_is_not_drawn_as_done() -> None:
    """Four segments, because three would lie.
    A stale tick stands over evidence the record says was overtaken. Counting
    it as `done` is what made `your-trainer`'s honest blocking number 113
    against a reported 60, so the bar draws it apart — and the percentage in
    the title counts only unstale ticks.
    """
    src = _renderer()
    body = src[src.index("function checkPercent("):]
    body = body[:body.index("\n}\n") + 3]
    #: The bar drew stale as its own segment; the percentage names it in
    #: the text instead, because folding it into done is what made
    #: `your-trainer`'s honest 113 read as a reported 60 (ISS-0234).
    assert "items.filter((i) => i.stale)" in body
    assert "stale} stale" in body
    # The percentage is over `done`, never over `settled`.
    assert "(done.length / total)" in body, (
        "the percentage counts stale ticks as run — the one thing this bar "
        "exists not to do"
    )
    #: **The segment-colour assertion went with the segments** (ISS-0234).
    #: It required four families because a bar HAS four bands; a percentage
    #: has none, and the one distinction that survived the compression —
    #: stale apart from done — is asserted above, in both the numerator and
    #: the text.


# ---- a write is not a navigation (ISS-0262) --------------------------------


def _renderer() -> str:
    return RENDERER.read_text(encoding="utf-8")


def test_marking_a_check_does_not_clear_the_readers_filters() -> None:
    """**Walking the page is the page's purpose, and every tick reset it.**

    `renderChecksPage(tier, area)` is address-driven: it sets both filter axes
    unconditionally, because arriving at a bare `~checks` must not inherit the
    last page's filter (ISS-0203). `markCheckRow` handed that function straight
    to `markOneCheck` as its repaint, so each mark ran it with no address and
    cleared the tier and area the reader was working in.

    Edwin, walking the suite for v2.1.7: *"it moves away from the list of
    acceptance tests and makes me having to move back to them again, this is
    really annoying if you want to do multiple checks at the same time."*

    Asserted on the repaint CALLBACK rather than on the filter lines, because
    the defect is which function is used as a repaint — the reset itself is
    correct where it lives.
    """
    src = _renderer()
    i = src.index("async function markCheckRow")
    body = src[i:i + 220]
    #: **The platform sits between the item and the repaint since 2026-09-13**
    #: ([[TASK-0619]]): `~walk` passes the platform its address names, and
    #: `~checks` passes what the picker says, which is what it always sent.
    #: The property this test is about is the LAST argument — which function
    #: repaints — and it is asserted on that.
    assert "markOneCheck(item, verdictPlatform(), repaintChecksPage)" in body, body
    assert "renderChecksPage)" not in body, \
        "the address-driven render is being used as a repaint again"


def test_the_repaint_actually_keeps_the_filters() -> None:
    """**The fix is one argument, and nothing asserted it** (ISS-0266, mutant B1).

    `repaintChecksPage` is the whole of ISS-0262's fix, and the three guards
    around it check the callback's NAME. Change its one line from
    `renderChecksPage('', '', { keepFilters: true })` to
    `renderChecksPage('', '')` and all three still pass while every tick
    clears the reader's tier and area again — measured against the full suite
    on 2026-08-30, and still true on 2026-09-19.

    So this reads inside the function's own braces. The property is not which
    function repaints, which the test above owns; it is what that repaint
    asks for.
    """
    src = _renderer()
    body = js_function_body(src, "async function repaintChecksPage")
    assert "keepFilters: true" in body, (
        "the repaint no longer opts out of the address reset, so a mark "
        "clears the filters the reader is walking (ISS-0262): " + body)
    assert "renderChecksPage(" in body, body


def test_every_write_on_the_checks_page_repaints_the_same_way() -> None:
    """Mark and retire are the two write paths, and a third will be added.

    Guarded as *no zero-argument `renderChecksPage()` call exists* rather than
    by naming the two sites: a new write path that copies the old shape is
    exactly how this regressed the first time, and it would pass a
    call-site-by-call-site assertion.
    """
    src = _renderer()
    assert "renderChecksPage()" not in src, \
        "a bare renderChecksPage() is a repaint that clears the reader's filters"


def test_the_address_still_wins_on_navigation() -> None:
    """The fix must not become ISS-0203 again: a bare `~checks` reached by
    NAVIGATION still clears both axes, and only `keepFilters` opts out.

    **Bounded by the function, not by a character count** ([[ISS-0275]]). This
    read `src[i:i + 3000]` and the `if (!keepFilters) {` it looks for sits at
    offset 3002 — so the day `renderChecksPage` grew by two characters the test
    went red with the guard fully intact, and reported a regression that had
    not happened. A window is a guess about a distance; braces are the boundary
    the language has.
    """
    src = _renderer()
    body = js_function_body(src, "async function renderChecksPage")
    assert "keepFilters = false" in body, "keeping filters must be opt-in"
    assert "if (!keepFilters) {" in body, body[:400]
    for axis in ("checkFilters.tiers =", "checkFilters.areas ="):
        assert axis in body, f"{axis} no longer set from the address"


def test_a_write_does_not_evict_the_reader_from_the_checks_page() -> None:
    """**The third round of one complaint, and the first at the real cause.**

    Marking a check writes a note; the watcher emits `file-changed`;
    `scheduleSoftReload` calls `loadWsNav`; and `loadWsNav`'s landing guard
    asked only `currentRel !== '~tests'`. From `~checks` that is always true, so
    the reader walking a filtered surface was navigated to the Needs-you
    landing on every tick.

    `~checks` belongs to the Tests view on purpose — a ninth nav mode would put
    one corpus in two places (ISS-0068) — so the fix is for the landing to know
    which pages a view owns, the property Publication and Design already have
    by guarding on their whole `~release` / `~design` family.
    """
    src = _renderer()
    assert "const VIEW_OWNED_PAGES" in src
    i = src.index("const VIEW_OWNED_PAGES")
    assert "'~checks'" in src[i:i + 200], src[i:i + 200]
    assert "onOwnedPage(currentNavMode, currentRel || '')" in src, \
        "the landing guard is not consulting the pages this view owns"
    assert "if (currentRel !== target && !skipLanding)" not in src, \
        "the exact-match landing guard is back — ~checks will be evicted again"


def test_the_landing_still_fires_when_the_reader_is_elsewhere() -> None:
    """The other side: a view whose page you are NOT on must still land, or
    FEAT-0092's whole point — a view that leaves the centre pane on whatever
    you were reading — comes back."""
    src = _renderer()
    body = js_function_body(src, "function onOwnedPage")
    assert "if (!rel) return false;" in body, body
    assert "rel === `~${navMode}`" in body, body


def test_the_landing_guard_reads_the_pages_this_view_owns() -> None:
    """**The rest of the function, which was the fix** (ISS-0266, mutant B2).

    Cut `onOwnedPage` down to its first two lines and it is exactly the
    equality test ISS-0263 replaced. `VIEW_OWNED_PAGES` stays in the file, the
    call site stays in `loadWsNav`, and both existing guards keep passing —
    one checks the constant exists, the other checks the first two lines — so
    the reader is evicted from `~checks` on every mark again with the suite
    green.

    The lookup is what the fix added, so the lookup is what is asserted, and
    the prefix match with it: `~walk/android` is a page Publication owns and
    an equality on `'~walk'` would throw the walker off it.
    """
    src = _renderer()
    body = js_function_body(src, "function onOwnedPage")
    assert "VIEW_OWNED_PAGES[navMode]" in body, (
        "onOwnedPage no longer consults the pages this view owns; it is back "
        "to the equality test ISS-0263 replaced: " + body)
    assert "rel.startsWith(" in body, (
        "a page below an owned page is no longer owned — `~walk/android` "
        "would evict the walker mid-walk: " + body)


# ---- retiring removes the obligation, not the record (ISS-0265) ------------


def _suite_repo(tmp_path: Path, status: str, mark: str = "question") -> Path:
    docs = tmp_path / "docs"
    (docs / "tests" / "acceptance").mkdir(parents=True)
    (docs / "features").mkdir(parents=True)
    (docs / "features" / "FEAT-0001-Thing.md").write_text(
        '---\ntype: "[[feature]]"\nid: FEAT-0001\ntitle: "Thing"\n'
        'status: done\n---\n\n# T\n', encoding="utf-8")
    (docs / "tests" / "acceptance" / "TST-0001-Gone.md").write_text(
        f'---\ntype: "[[test]]"\nid: TST-0001\naliases: ["TST-0001"]\n'
        f'title: "Gone"\nstatus: {status}\nowner: user:edwin\n'
        f'created: 2026-08-30\nupdated: "2026-08-30"\ntier: 1\n'
        f'area: "Monetization"\nmark: {mark}\nverdict_date: "2026-08-30"\n'
        f'verdict_reason: "its subject was removed"\ninvalidated_by: {{}}\n'
        f'automation: manual\ncovered_by: []\ncovers: ["[[FEAT-0001]]"]\n'
        f'evidence: []\nrelated: []\nlevel: acceptance\n---\n\n# Gone\n',
        encoding="utf-8")
    return docs


def test_a_retired_check_does_not_block_the_release(tmp_path: Path) -> None:
    """**`retire_check` wrote `status: retired` since ISS-0249 and nothing read
    it.** So a retired check kept its row in the mark facets and went on
    blocking — measured on `../your-trainer` the moment the first one was
    retired: `TST-0075`, retired with a reason, still in the `unclear` filter
    and still in the blocking 104.

    A button that reports success and changes no outcome is worse than no
    button, because the reader stops trusting the ones that do work.
    """
    from project_os_cockpit import acceptance
    from project_os_cockpit.index import Index

    docs = _suite_repo(tmp_path, "retired")
    suite = acceptance.load(docs, Index.build(docs))
    assert [i.number for i in suite.items] == [], \
        "a retired check is still in the walkable suite"
    assert not acceptance.gate_payload(docs)["blocking"], \
        "a retired check still blocks the release"


def test_an_active_check_with_the_same_verdict_still_blocks(tmp_path: Path) -> None:
    """The other side, and the one that makes the test above mean something:
    the filter must key on `status`, not on the verdict. Both notes carry
    `mark: question`; only the retired one leaves."""
    from project_os_cockpit import acceptance
    from project_os_cockpit.index import Index

    docs = _suite_repo(tmp_path, "active")
    suite = acceptance.load(docs, Index.build(docs))
    assert [i.number for i in suite.items] == ["TST-0001"]
    assert acceptance.gate_payload(docs)["blocking"], \
        "an active unsettled check must still block"


# ---- the walk survives leaving the project (ISS-0280) ----------------------


def test_the_tests_view_remembers_where_it_was_per_workspace() -> None:
    """[[ISS-0280]]. Coming back to a project restarted the walk.

    `openWorkspace` clears `currentRel`, so the Tests view lands on `~tests`
    and `checkFilters` — module state nothing persisted — is empty. Edwin
    walks a 624-row suite a few checks at a time, and every return put the
    whole suite back in front of him.

    Three parts, and each one alone is useless: the place is written, it is
    keyed by workspace, and the landing reads it.
    """
    src = _renderer()
    assert "cockpit:checks-place:${workspaceId}" in src, (
        "per workspace, like pinned documents and the platform picker — one "
        "repo's areas and covers: ids mean nothing in the next")
    body = js_function_body(src, "async function loadWsNav(")
    assert "loadChecksPlace(activeId)" in body, (
        "the landing must read the stored place, or the Tests view goes on "
        "landing on ~tests and the fix is unreachable")
    assert "!currentRel" in body, (
        "only when nothing else is open: a cross-repo jump or a clicked note "
        "outranks where the reader was last")


def test_a_restore_is_neither_a_navigation_nor_a_repaint() -> None:
    """[[ISS-0280]] against [[ISS-0262]]'s rule, which still stands.

    `renderChecksPage` clears the axes the address does not name — right when
    a reader typed an address, wrong when the shell is putting them back. The
    restore is a third case with its own carrier, consumed once, so a later
    ordinary navigation still clears.
    """
    body = js_function_body(_renderer(), "async function renderChecksPage(")
    assert "pendingChecksFilters = null;" in body, (
        "consumed once — a second render with no restore behind it is an "
        "ordinary navigation again")
    assert "} else if (!keepFilters) {" in body, (
        "the address must still win on an ordinary navigation (ISS-0262)")


def test_the_place_is_written_on_every_render_not_only_on_a_click() -> None:
    """A reader who arrived at `~checks/area/Monetization` from the gate's
    breakdown chose a filtered set without touching a chip."""
    body = js_function_body(_renderer(), "async function renderChecksPage(")
    assert "saveChecksPlace(" in body


# ---- the dialog shows what it is asking about (ISS-0281, ISS-0282) ---------


def test_the_mark_dialog_is_given_the_check_it_marks() -> None:
    """[[ISS-0282]]. Edwin: *"When setting the state I cannot see the actual
    test description anymore."*

    The dialog was called with the id, the name and the current mark, so
    opening it was the moment the check's own words left the screen — and the
    row clamps that prose to two lines, so they may never have been fully
    read.
    """
    body = js_function_body(_renderer(), "async function markOneCheck(")
    assert "text: item.text" in body
    assert "history: checksHistory[" in body, (
        "and everything anybody has said about it (ISS-0281)")


def _ask_for_mark_src() -> str:
    """`askForMark`'s source, bounded by the next top-level declaration.

    **Not `js_function_body`**, which counts braces from the first `{` after
    the parameter list — and this function's return type is
    `Promise<{ verdict: string; … } | null>`, so that brace is inside a
    generic and the "body" comes back as the signature. The helper's own
    docstring records two earlier ways it mis-bounded a function; this is a
    third, and it belongs here rather than in the shared helper because
    changing that would move 21 other call sites.
    """
    src = _renderer()
    start = src.index("function askForMark(")
    end = src.index("\nfunction ", src.index("{", start))
    return src[start:end]


def test_the_dialog_draws_the_description_and_the_earlier_comments() -> None:
    """Passing them in and not rendering them is the same defect one layer
    down, which is why this asserts on the dialog rather than on its call."""
    body = _ask_for_mark_src()
    assert "ask-check-text" in body, "the check's own words"
    assert "buildCheckComments(" in body, "what was said about it before"


def test_the_migration_backfill_is_not_shown_as_a_comment() -> None:
    """One boilerplate paragraph per check — 584 of them in `your-trainer` —
    explaining that a verdict predates the ledger. Shown, it would bury every
    sentence a person actually wrote."""
    body = js_function_body(_renderer(), "function buildCheckComments(")
    assert "e.method !== 'migration'" in body


def test_a_comment_is_its_own_line_on_the_row() -> None:
    """[[ISS-0281]]. It was the second clause of the meta line — `verdict
    2026-09-05 · <paragraph>` in 11px faint — so a sentence somebody wrote
    read as a continuation of a timestamp, and Edwin reported he could not
    see comments at all."""
    body = js_function_body(_renderer(), "function buildCheckRow(")
    assert "checks-row-comment" in body
    assert "meta.push(item.verdict_reason)" not in body, (
        "back in the meta line is where it was invisible")


# ---- the tier chips select something that exists (ISS-0284) ---------------


def test_a_tier_chip_selects_a_value_the_predicate_can_match(view: dict) -> None:
    """[[ISS-0284]]. Two vocabularies for one axis, and they never met.

    `_facets` emits the tier axis from the SECTION key — `feature`,
    `regression`, `automated` — because [[ADR-0039]] derived the sections and
    left the payload key as `tiers` so a pinned client kept working. The
    `~checks/tier/<n>` route puts the numeric position in the same set.
    `checkMatches` compared only the number, so every chip selected a value no
    row could match: clicking one changed nothing, and on a bare `~checks` it
    emptied the page.

    Asserted from both ends — the payload really does emit keys, and the
    predicate really does consult them — because either half alone passes
    while the surface stays broken.
    """
    values = {f["value"] for f in view["facets"]["tiers"]}
    assert values and not any(v.isdigit() for v in values), (
        "the facet is the section key; a digit here would mean the payload "
        "changed and this guard is now asserting the wrong side")
    body = js_function_body(_renderer(), "function checkMatches(")
    assert "f.tiers.has(tier.section_key" in body, (
        "the chips' vocabulary")
    assert "f.tiers.has(String(tier.tier))" in body, (
        "and the address's, which ~checks/tier/<n> still uses")


def test_every_tier_the_view_emits_carries_its_section_key(view: dict) -> None:
    """The predicate reads `tier.section_key`, so a tier without one filters
    on the number alone and its chip goes dead again in silence."""
    for tier in view["tiers"]:
        assert tier.get("section_key"), tier["label"]


def test_the_checks_payload_does_not_survive_a_workspace_switch() -> None:
    """One repo's history must not label another repo's rows.

    `buildCheckRow` reads `checksHistory` for its comment count, and the
    release page renders rows without ever fetching `~checks` — so a payload
    left standing across a switch could report a count earned in the workspace
    the reader just left. The same rule `stripLastPrompt` carries: sticky
    within a workspace, never across one ([[ISS-0015]]).
    """
    body = js_function_body(_renderer(), "async function openWorkspace(")
    assert "checksHistory = {};" in body
    assert "checksData = null;" in body


# ---- the dialog shows a check a person can read (ISS-0282, second cut) -----


def test_the_dialog_renders_the_body_rather_than_printing_it() -> None:
    """[[ISS-0282]] second cut. Edwin, on the first: *"The dialog only shows
    the main title/description not the actual tst details."*

    `TST-0062-Free-Tier-Locks` in `../your-trainer` is a structured inventory
    — two bulleted lists under bold headings — and `textContent` delivered it
    as `- **New Workout** (the FAB…)`, `## Walk history`, backticks and
    asterisks. Through `/api/render`, which is the path the centre pane and
    the review pane already use, so the dialog cannot grow a second Markdown
    dialect.
    """
    src = _renderer()
    body = js_function_body(src, "async function fillCheckProse(")
    assert "/api/render?path=" in body
    walk = js_function_body(src, "async function markOneCheck(")
    assert "rel: item.rel" in walk, "the render needs the note's address"
    # The plain text is still passed, and is what stays when the fetch fails.
    assert "text: item.text" in walk


def test_the_mark_dialog_fits_the_window() -> None:
    """A dialog a long check cannot be completed in is worse than one that
    shows too little.

    Measured before the fix on `TST-0062` (2,230 characters of body): a
    1,245px card in a 963px viewport, centred by the backdrop from -141px to
    1,104px — the check's title above the screen, **Save below it**, and no
    scrollbar on the card or the page.
    """
    css = (REPO_ROOT / "desktop" / "src" / "renderer" / "renderer.css").read_text(
        encoding="utf-8")
    card = css[css.index(".ask-card-mark {"):]
    card = card[:card.index("\n}")]
    assert "max-height" in card and "overflow-y: auto" in card
    prose = css[css.index(".ask-check-text {"):]
    prose = prose[:prose.index("\n}")]
    assert "max-height" in prose and "overflow-y: auto" in prose, (
        "the body scrolls in its own box, so the buttons keep their place")


def test_the_migration_boilerplate_is_not_quoted_on_every_row() -> None:
    """[[ISS-0281]]. The backfill wrote an identical paragraph onto every
    check it moved — 512 of `your-trainer`'s 624 rows — so promoting the
    reason to its own quoted line put one sentence under five hundred rows and
    buried the 99 a person wrote. The line's whole purpose is that a comment
    stands out, which it cannot do if almost every row has one.
    """
    body = js_function_body(_renderer(), "function buildCheckRow(")
    assert "item.verdict_method !== 'migration'" in body


def test_the_row_payload_says_how_the_verdict_was_recorded(view: dict) -> None:
    """The renderer's rule needs the field, and a payload that stops sending
    it makes the rule silently false rather than loudly broken."""
    rows = [r for t in view["tiers"] for a in t["areas"] for r in a["items"]]
    assert rows and all("verdict_method" in r for r in rows)
