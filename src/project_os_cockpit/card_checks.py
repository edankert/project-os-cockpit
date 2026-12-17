"""The `checks` card: an acceptance test's steps, checked one at a time in the
bar above the terminal (FEAT-0175, DES-0018 round 3, scenario 6).

**What Edwin sees.** One card for one test note. The bar shows one step at a
time and the note above it highlights that step. A number key gives the step
its result; a result other than a pass asks for one line. The last card lists
every result and what Send will write. Nothing is written before Send.

**What Send writes.** The same ledger event the release test page writes for
the same results, through the same function (`note_writes.record_verdict`,
which `POST /api/notes/mark-check` also calls). That page records one event
per test note: the most serious of the results its printed checks received,
with each non-pass reason joined onto it. `RANK` below is that page's
`RT_RANK`, and `tests/test_card_checks.py` fails if the two differ.

Two decisions TASK-0773 asks for, written down:

1. **The bar calls `record_verdict` directly, not the route.** The route adds
   only the request's parsing, the platform default and a re-index; the first
   two are done here with the same calls (`verdict_platform`) and the third
   is not needed because no page repaints from this response. Calling the
   route from inside the sidecar would be a second HTTP hop to the same
   function.
2. **A release does not have to be open, but a platform does.** The ledger is
   per platform and is created on its first write, so a test can be checked
   with no release. The platform is the card's own (`platform` or
   `payload.platform` when it is filed), else the open release's, else the
   only ledger's, as `verdict_platform` decides for the release test page. A
   card with none is refused when it is filed, not when Edwin presses Send.

**Who answered** is `ctx.who`: Edwin's name when the shell signed the answer,
an agent's otherwise. It is never read from the body.

**A failed step becomes an issue** at `triage`, linking the test and the
step, with `reported_by` set to whoever answered. Issues are created after
the ledger event, and each is remembered on the card, so an answer that fails
part way and is sent again does not write the event or the issue twice.
"""

from __future__ import annotations

from typing import Any

from . import cockpit, ledger, note_writes
from .cards import AnswerContext, CardError, FileContext, register_kind

#: The five results the bar's number keys give, in key order: 1 to 5.
RESULTS: tuple[str, ...] = ("pass", "partial", "fail", "blocked", "na")

#: How serious a result is, for the one result a test note gets from the
#: results of its steps. The release test page's `RT_RANK`, value for value.
RANK: dict[str, int] = {
    "na": 0, "pass": 1, "excused": 2, "partial": 3, "blocked": 4, "fail": 5, "question": 6,
}

#: Limits, so one card cannot fill the bar or the file.
MAX_STEPS = 60
MAX_LINE = 500


def worst(results: list[str]) -> str:
    """The most serious of several results (the page's `rtWorst`)."""
    out = ""
    for result in results:
        if not out or RANK.get(result, -1) > RANK.get(out, -1):
            out = result
    return out


def roll_up(results: list[dict[str, Any]]) -> tuple[str, str]:
    """The one result a test note gets, and its reason: each line of a result
    that is not a pass, joined, as the release test page joins them.

    The page's `rtNoteResults` writes `check N: <reason>`, so this does too,
    though the bar calls N a step. The page's wording is the existing record
    and the ledger must read the same whoever wrote it."""
    mark = worst([r["result"] for r in results])
    reasons = [f"check {r['n']}: {r['reason']}" for r in results
               if r["result"] != "pass" and r["reason"]]
    return mark, "; ".join(reasons)


def _steps(record: Any) -> list[dict[str, Any]]:
    out = []
    # Only the steps a person runs: a command covers the others (ISS-0332).
    for step in cockpit.hand_test_steps(record):
        item = {"n": int(step["n"]), "text": str(step["text"])}
        if step.get("expected"):
            item["expected"] = str(step["expected"])
        out.append(item)
    return out


def _check(raw: dict[str, Any], ctx: FileContext) -> dict[str, Any]:
    """Refuse a card that cannot be walked, and keep what the bar needs: the
    note's steps, read now, and the platform the results will be recorded on."""
    try:
        _path, record = note_writes._require_check(ctx.index, ctx.note_id)
    except note_writes.WriteError as exc:
        raise CardError(f"a checks card names an acceptance test: {exc.message}") from None
    steps = _steps(record)
    if not steps:
        raise CardError(f"{ctx.note_id} has no steps for a person to check: a command runs "
                        "them all, or its procedure is not a `## Steps` section or a body of `- [ ]` checkboxes")
    if len(steps) > MAX_STEPS:
        raise CardError(f"{ctx.note_id} has {len(steps)} steps; a checks card takes at most {MAX_STEPS}")
    sent = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    platform = note_writes.verdict_platform(
        ctx.docs_root, ctx.index, str(raw.get("platform") or sent.get("platform") or ""))
    if not platform:
        raise CardError(
            "no platform to record the results on: name one with `platform`, or open a release "
            "for one platform, or keep a ledger for only one")
    try:
        ledger.working_path(ctx.docs_root, platform)
    except ledger.LedgerError as exc:
        raise CardError(str(exc)) from None
    title = (record.title or "").strip() or ctx.note_id
    if not str(raw.get("title") or raw.get("question") or "").strip() and not raw.get("parts"):
        # The store needs a title and the agent gave none. This sets it on the
        # request, which the route copies into the card.
        raw["title"] = f"Check {title}"
    return {"steps": steps, "platform": platform, "test_title": title}


def _results(steps: list[dict[str, Any]], sent: Any) -> list[dict[str, Any]]:
    """The result of every step, from the answer's payload, or a refusal that
    names the step. Send is refused until every step has one."""
    got = sent.get("results") if isinstance(sent, dict) else None
    if not isinstance(got, list):
        raise CardError("Send needs a result for every step")
    by_n: dict[int, dict[str, Any]] = {}
    for item in got:
        if isinstance(item, dict):
            try:
                by_n[int(item.get("n"))] = item
            except (TypeError, ValueError):
                continue
    out = []
    for step in steps:
        item = by_n.get(step["n"])
        result = str((item or {}).get("result") or "").strip().lower()
        if result not in RESULTS:
            raise CardError(f"step {step['n']} has no result; one of {', '.join(RESULTS)}")
        line = str((item or {}).get("reason") or "").strip()[:MAX_LINE]
        if result != "pass" and not line:
            raise CardError(f"step {step['n']} is {result} and needs one line saying why")
        out.append({"n": step["n"], "result": result, "reason": line})
    return out


def _stale_issues(results: list[dict[str, Any]], filed: dict[str, str]) -> dict[str, str]:
    """Issues filed on an earlier Send for a step that does not fail now. They
    stay open, because the bar does not close notes it did not write; the card
    names them so the person can close them."""
    now = {str(r["n"]): r["result"] for r in results}
    return {n: issue for n, issue in filed.items() if now.get(n) != "fail"}


def _summary(results: list[dict[str, Any]], mark: str, platform: str, note_id: str,
             issues: dict[str, str], stale: dict[str, str] | None = None) -> str:
    counts = [f"{sum(1 for r in results if r['result'] == k)} {k}" for k in RESULTS
              if any(r["result"] == k for r in results)]
    text = (f"Checked {len(results)} step{'' if len(results) == 1 else 's'} in the bar: "
            f"{', '.join(counts)}. Wrote {mark} for {note_id} to the {platform} ledger.")
    if issues:
        filed = ", ".join(f"{issue} for step {n}" for n, issue in sorted(issues.items(), key=lambda kv: int(kv[0])))
        text += f" Filed {filed} at triage."
    if stale:
        names = ", ".join(f"{issue} for step {n}" for n, issue in sorted(stale.items(), key=lambda kv: int(kv[0])))
        text += (f" No longer applies, still open from an earlier Send: {names}. "
                 "That step does not fail now; close the issue if it was a mistake.")
    return text


def _file_issue(card: dict[str, Any], step: dict[str, Any], line: str, ctx: AnswerContext) -> str:
    """One issue at triage for one failed step. Links the test and the step,
    and names who reported it."""
    note_id = card["note_id"]
    payload = card.get("payload") or {}
    body = (f"Found while checking [[{note_id}]] in the cockpit's bar.\n\n"
            f"**Step {step['n']}:** {step['text']}\n\n"
            f"**Expected:** {step.get('expected') or '(not written in the test)'}\n\n"
            f"**Observed:** {line}\n")
    made = note_writes.create_issue(
        ctx.index, ctx.docs_root,
        title=f"{payload.get('test_title') or note_id} — step {step['n']} failed",
        body=body, related=[f"[[{note_id}]]"], actor=ctx.who)
    path = ctx.docs_root / made["rel"]
    # `create_issue` has no `reported_by`; the validator wants one on an open
    # issue, and the bar knows who answered.
    fm, text = note_writes._split_frontmatter(path.read_text(encoding="utf-8"))
    reporter = ctx.who if ctx.who.startswith("user:") else "agent"
    note_writes._write(path, note_writes._set_field(fm, "reported_by", reporter), text)
    # The next issue's number comes from the index, which has not seen this file.
    ctx.index.invalidate(path)
    return made["id"]


def _answer(card: dict[str, Any], ctx: AnswerContext) -> dict[str, Any] | None:
    ans = card.get("answer") or {}
    if ans.get("verb") != "accept":
        # Decline, Change and Reply write nothing to a ledger: the answer is
        # recorded in the note and goes back to the session that asked.
        ctx.record(card)
        return ctx.deliver(card)

    payload = card.get("payload") or {}
    steps = payload.get("steps") or []
    results = _results(steps, ans.get("payload"))
    platform = str(payload.get("platform") or "")
    mark, reason = roll_up(results)
    note_id = card["note_id"]

    done = card.get("ledger_written") or {}
    if done.get("mark") != mark or done.get("reason") != reason or done.get("platform") != platform:
        note_writes.record_verdict(
            ctx.docs_root, ctx.index, check_id=note_id, platform=platform,
            verdict=mark, reason=reason, by=ctx.who, method="manual")
        card = ctx.update(ledger_written={"mark": mark, "reason": reason, "platform": platform}) or card

    filed: dict[str, str] = dict(card.get("issues_filed") or {})
    for r in results:
        if r["result"] != "fail" or str(r["n"]) in filed:
            continue
        step = next(s for s in steps if s["n"] == r["n"])
        filed[str(r["n"])] = _file_issue(card, step, r["reason"], ctx)
        card = ctx.update(issues_filed=dict(filed)) or card

    stale = _stale_issues(results, filed)
    if stale != (card.get("issues_stale") or {}):
        card = ctx.update(issues_stale=stale) or card
    said = {**(card.get("answer") or ans),
            "text": _summary(results, mark, platform, note_id, filed, stale)}
    card = ctx.update(answer=said) or {**card, "answer": said}
    ctx.record(card)
    return ctx.deliver(card)


register_kind("checks", check=_check, answer=_answer)
