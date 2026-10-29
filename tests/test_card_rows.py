"""A card for any row on the overview that waits on Edwin (FEAT-0177,
TASK-0779), and the triage card it makes for an issue (TASK-0781).

The first tests run on this repository's own rows: whatever the overview
lists here today, each kind of row present gets the card its type maps to.
The rest drive a sidecar over a real socket with a small workspace, because
the note file, not the card, is the record of an answer.
"""

from __future__ import annotations

import getpass
import re
from pathlib import Path

import pytest

from project_os_cockpit import card_rows, card_triage
from project_os_cockpit import cards as cards_mod
from project_os_cockpit import obligations
from project_os_cockpit.index import Index
from project_os_cockpit.review import ReviewStore
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

REPO_DOCS = Path(__file__).resolve().parents[1] / "docs"


# ---- this repository's own rows -------------------------------------------


@pytest.fixture(scope="module")
def repo_index() -> Index:
    return Index.build(REPO_DOCS)


def _repo_rows(index: Index) -> dict[str, dict]:
    """One row per type the overview lists in this repository today."""
    out: dict[str, dict] = {}
    for item in obligations.badges_payload(index)["items"]:
        out.setdefault(str(item["type"]), item)
    return out


def test_each_kind_of_row_in_this_repo_gets_the_card_its_type_maps_to(repo_index, tmp_path) -> None:
    rows = _repo_rows(repo_index)
    assert rows, "this repository lists nothing on its overview; the test has nothing to read"
    store = cards_mod.CardStore(tmp_path)
    seen: dict[str, str] = {}
    for kind, row in rows.items():
        found = card_rows.card_for_row(row["id"], index=repo_index, docs_root=REPO_DOCS, store=store)
        card = found["card"]
        want = card_rows.ROW_KINDS.get(kind)
        if want is None:
            assert card["kind"] == card_rows.ROW_ONLY_KIND and not found["filed"], kind
            continue
        if not found["filed"]:
            # The kind's own check refused this row, such as a test that is
            # not an acceptance check (card_checks): it gets the Later-only
            # card, with the kind's reason.
            assert card["kind"] == card_rows.ROW_ONLY_KIND and found["reason"], kind
            seen[kind] = card["kind"]
            continue
        assert card["kind"] == want, kind
        assert card["note_id"] == row["id"]
        assert card["note_rel"] == row["rel"], "the card does not open the row's note"
        assert card["asked_by"] == card_rows.ASKER
        assert row["id"] in card["title"] and row["verb"] in card["title"]
        seen[kind] = card["kind"]
    # The kinds the overview lists here on 2026-10-29. A kind that stops
    # being listed only narrows this; one that maps elsewhere fails above.
    for kind in set(seen) & {"requirement", "adr", "design"}:
        assert seen[kind] == "accept"
    if "test" in seen:
        assert seen["test"] in ("checks", card_rows.ROW_ONLY_KIND)
    if "issue" in seen:
        assert seen["issue"] == "triage"


def test_an_issue_row_offers_the_moves_the_server_allows_at_triage(repo_index, tmp_path) -> None:
    rows = _repo_rows(repo_index)
    if "issue" not in rows:
        pytest.skip("no issue is at triage in this repository today")
    card = card_rows.card_for_row(rows["issue"]["id"], index=repo_index, docs_root=REPO_DOCS,
                                  store=cards_mod.CardStore(tmp_path))["card"]
    assert card["options"] == ["Accept as critical", "Accept as high", "Accept as medium",
                               "Accept as low", "Defer", "Decline"]
    assert [m["to"] for m in card["payload"]["moves"]] == ["open"] * 4 + ["deferred", "declined"]


def test_opening_the_same_row_twice_makes_one_card(repo_index, tmp_path) -> None:
    store = cards_mod.CardStore(tmp_path)
    row = next(r for r in _repo_rows(repo_index).values()
               if card_rows.card_for_row(r["id"], index=repo_index, docs_root=REPO_DOCS,
                                         store=cards_mod.CardStore(tmp_path / "probe"))["filed"])
    a = card_rows.card_for_row(row["id"], index=repo_index, docs_root=REPO_DOCS, store=store)["card"]
    b = card_rows.card_for_row(row["id"], index=repo_index, docs_root=REPO_DOCS, store=store)["card"]
    assert a["card_id"] == b["card_id"]
    assert len(store.all()) == 1


# ---- a small workspace, over a real socket ---------------------------------

ISSUE = """---
type: "[[issue]]"
id: ISS-0131
aliases: ["ISS-0131"]
title: "Timer keeps running when paused"
status: triage
created: 2026-10-29
updated: 2026-10-29
---

# Timer keeps running when paused

Pausing the puzzle leaves the timer counting.
"""

FEATURE = """---
type: "[[feature]]"
id: FEAT-0021
aliases: ["FEAT-0021"]
title: "Puzzle library"
status: review
acceptance: requested
created: 2026-10-29
updated: 2026-10-29
---

# Puzzle library
"""

REQ = """---
type: "[[requirement]]"
id: REQ-0109
aliases: ["REQ-0109"]
title: "Pro entitlement"
status: active
created: 2026-10-29
updated: 2026-10-29
---

# Pro entitlement
"""

REQ_PROPOSED = """---
type: "[[requirement]]"
id: REQ-0110
aliases: ["REQ-0110"]
title: "Sync between devices"
status: proposed
created: 2026-10-29
updated: 2026-10-29
---

# Sync between devices
"""


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "issues").mkdir()
    (docs / "features").mkdir()
    (docs / "requirements").mkdir()
    issue = docs / "issues" / "ISS-0131-Timer.md"
    issue.write_text(ISSUE, encoding="utf-8")
    (docs / "features" / "FEAT-0021-Puzzle-Library.md").write_text(FEATURE, encoding="utf-8")
    (docs / "requirements" / "REQ-0109-Pro.md").write_text(REQ, encoding="utf-8")
    (docs / "requirements" / "REQ-0110-Sync.md").write_text(REQ_PROPOSED, encoding="utf-8")
    ReviewStore(tmp_path).add("question", title="Should the library sort by date?", agent="main")
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, issue, server
    finally:
        httpd.shutdown()


def _field(text: str, name: str) -> str:
    """A frontmatter field's value, quoted or not."""
    m = re.search(rf'^{name}:\s*"?([^"\n]*)"?\s*$', text, re.M)
    return m.group(1) if m else ""


def _row(port: int, row_id: str) -> tuple[int, dict]:
    return _post(port, "/api/cockpit/cards/row", {"id": row_id})


def _overview_ids(port: int) -> list[str]:
    return [i["id"] for i in _get(port, "/api/cockpit/obligations")["items"]]


def test_a_feature_to_accept_becomes_an_accept_card(sidecar) -> None:
    port, _, _ = sidecar
    assert "FEAT-0021" in _overview_ids(port)
    status, body = _row(port, "FEAT-0021")
    assert status == 200, body
    assert body["filed"] and body["card"]["kind"] == "accept"
    assert body["card"]["note_rel"] == "features/FEAT-0021-Puzzle-Library.md"
    # Filed, so the bar's list carries it and an answer can name it.
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [body["card"]["card_id"]]


def test_a_row_no_card_answers_opens_its_page_and_offers_later_only(sidecar) -> None:
    port, _, _ = sidecar
    request = next(i for i in _get(port, "/api/cockpit/obligations")["items"] if i["type"] == "agent request")
    status, body = _row(port, request["id"])
    assert status == 200, body
    card = body["card"]
    assert not body["filed"] and card["card_id"] == "", "a Later-only card is not filed"
    assert card["kind"] == card_rows.ROW_ONLY_KIND
    assert card["note_rel"] == "~review", "the card does not open the row's page"
    assert "Should the library sort by date?" in card["title"]
    assert _get(port, "/api/cockpit/cards")["cards"] == []


def test_an_agents_question_is_its_own_card(sidecar) -> None:
    port, _, _ = sidecar
    filed = _post(port, "/api/cockpit/cards", {"note": "REQ-0109", "title": "Reword criterion 7?",
                                               "session_id": "s-1"})[1]["card"]
    status, body = _row(port, filed["card_id"])
    assert status == 200 and body["card"] == filed


def test_a_row_that_is_not_there_is_refused(sidecar) -> None:
    port, _, _ = sidecar
    status, body = _row(port, "ISS-9999")
    assert status == 404 and "ISS-9999" in body["error"]


def test_a_kind_whose_check_refuses_the_row_gives_the_later_only_card(sidecar) -> None:
    """Where FEAT-0174's `card_item.py` plugs in: its check runs on a row's
    card exactly as on an agent's, and a refusal falls back, never fails."""
    port, _, _ = sidecar
    seen = []

    def check(raw, ctx):
        seen.append((raw["kind"], ctx.note_id))
        raise cards_mod.CardError("a feature has no move a person makes")

    saved = cards_mod._HANDLERS.get("accept")
    cards_mod.register_kind("accept", check=check)
    try:
        status, body = _row(port, "FEAT-0021")
    finally:
        if saved is None:
            cards_mod._HANDLERS.pop("accept", None)
        else:
            cards_mod._HANDLERS["accept"] = saved
    assert seen == [("accept", "FEAT-0021")]
    assert status == 200 and not body["filed"]
    assert body["card"]["kind"] == card_rows.ROW_ONLY_KIND
    assert "a feature has no move a person makes" in body["card"]["body"]


def test_a_kinds_check_payload_is_kept_on_the_rows_card(sidecar) -> None:
    """Where FEAT-0175's `card_checks.py` plugs in: what its check returns
    (a test's steps) is the card's payload."""
    port, _, _ = sidecar
    saved = cards_mod._HANDLERS.get("accept")
    cards_mod.register_kind("accept", check=lambda raw, ctx: {"steps": ["one"], **raw["payload"]})
    try:
        body = _row(port, "FEAT-0021")[1]
    finally:
        if saved is None:
            cards_mod._HANDLERS.pop("accept", None)
        else:
            cards_mod._HANDLERS["accept"] = saved
    assert body["card"]["payload"]["steps"] == ["one"]
    assert body["card"]["payload"]["row"]["id"] == "FEAT-0021"


# ---- the triage card (TASK-0781) -------------------------------------------


def _triage(port: int) -> dict:
    status, body = _row(port, "ISS-0131")
    assert status == 200 and body["filed"], body
    return body["card"]


def test_answering_a_triage_card_makes_the_move_and_the_row_goes(sidecar) -> None:
    port, issue, _ = sidecar
    card = _triage(port)
    assert card["kind"] == "triage"
    high = card["options"].index("Accept as high") + 1
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept", "option": high}, SECRET)
    assert status == 200, body
    text = issue.read_text(encoding="utf-8")
    assert _field(text, "status") == "open" and _field(text, "severity") == "high"
    assert "## Decision record" in text and f"(user:{getpass.getuser()})" in text
    assert _get(port, "/api/cockpit/cards")["cards"] == []
    assert "ISS-0131" not in _overview_ids(port), "the triaged issue is still on the overview"


def test_decline_and_defer_are_the_servers_moves(sidecar) -> None:
    port, issue, _ = sidecar
    card = _triage(port)
    defer = card["options"].index("Defer") + 1
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card["card_id"], "verb": "accept", "option": defer}, SECRET)[0] == 200
    assert _field(issue.read_text(encoding="utf-8"), "status") == "deferred"


def test_decline_with_no_option_declines(sidecar) -> None:
    port, issue, _ = sidecar
    card = _triage(port)
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card["card_id"], "verb": "decline"}, SECRET)[0] == 200
    assert _field(issue.read_text(encoding="utf-8"), "status") == "declined"


def test_an_unsigned_triage_answer_moves_nothing_and_the_card_stays(sidecar) -> None:
    port, issue, _ = sidecar
    card = _triage(port)
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "decline"})
    assert status == 409 and "REQ-0026" in body["error"]
    assert _field(issue.read_text(encoding="utf-8"), "status") == "triage"
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [card["card_id"]]


def test_a_reply_to_a_triage_card_moves_nothing(sidecar) -> None:
    port, issue, _ = sidecar
    card = _triage(port)
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card["card_id"], "verb": "reply", "text": "Which device?"}, SECRET)[0] == 200
    text = issue.read_text(encoding="utf-8")
    assert _field(text, "status") == "triage" and "Which device?" in text


def test_a_triage_card_names_an_issue_at_triage_with_the_servers_moves(sidecar) -> None:
    port, _, _ = sidecar
    status, body = _post(port, "/api/cockpit/cards", {"kind": "triage", "note": "REQ-0109", "title": "Triage?"})
    assert status == 400 and "issue at triage" in body["error"]
    status, body = _post(port, "/api/cockpit/cards", {"kind": "triage", "note": "ISS-0131", "title": "Triage?",
                                                      "options": ["Accept", "Ignore"]})
    assert status == 400 and "moves the server allows" in body["error"]


def test_the_moves_are_read_from_the_servers_table() -> None:
    labels = [m["label"] for m in card_triage.moves()]
    assert labels[-2:] == ["Defer", "Decline"]
    assert all(lab.startswith("Accept as ") for lab in labels[:-2])


# ---- the round-one review's findings (TASK-0791) ---------------------------


def _answer_row(port: int, row_id: str, verb: str = "accept", **extra) -> dict:
    status, body = _row(port, row_id)
    assert status == 200 and body["filed"], body
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": body["card"]["card_id"], "verb": verb, **extra}, SECRET)
    assert status == 200, body
    return body["card"]


def test_accepting_a_proposed_requirements_row_drops_it_from_the_next_overview(sidecar) -> None:
    """Finding 2: the row goes because the answer decided it, not because the
    window hid it. The overview's next payload, the one the window reads
    after an answer, no longer lists it."""
    port, _, _ = sidecar
    assert "REQ-0110" in _overview_ids(port)
    card = _answer_row(port, "REQ-0110")
    assert card["answer"]["to"] == "approved"
    assert "REQ-0110" not in _overview_ids(port), "the accepted requirement is still on the overview"


def test_a_row_answered_without_a_decision_stays_on_the_overview(sidecar) -> None:
    """Finding 2: an answer that is only recorded leaves the row listed, so
    the window must not say it is gone. Accept on a feature at review
    records Edwin's verdict and moves no status; Change on a requirement
    sends it back and moves none either."""
    port, _, _ = sidecar
    _answer_row(port, "FEAT-0021")
    assert "FEAT-0021" in _overview_ids(port)
    _answer_row(port, "REQ-0110", "change", text="Say which devices.")
    assert "REQ-0110" in _overview_ids(port)


def test_leaving_a_rows_card_withdraws_it(sidecar) -> None:
    """Finding 4: Esc on a row's card closes the card, so the store and
    Deck keep no open card for a row nobody answered."""
    port, _, _ = sidecar
    first = _row(port, "REQ-0110")[1]["card"]
    status, body = _post(port, "/api/cockpit/cards/row/withdraw", {"card_id": first["card_id"]})
    assert status == 200 and body["card"]["status"] == "withdrawn", body
    assert _get(port, "/api/cockpit/cards")["cards"] == [], "the card left with Esc is still served"
    assert "REQ-0110" in _overview_ids(port), "withdrawing the card took the row off the overview"
    # Opened again, the row gets a new card, and still only one is open.
    again = _row(port, "REQ-0110")[1]["card"]
    assert again["card_id"] != first["card_id"]
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [again["card_id"]]


def test_withdrawing_a_rows_card_writes_nothing_into_the_note(sidecar) -> None:
    port, issue, _ = sidecar
    before = issue.read_text(encoding="utf-8")
    card = _triage(port)
    assert _post(port, "/api/cockpit/cards/row/withdraw", {"card_id": card["card_id"]})[0] == 200
    assert issue.read_text(encoding="utf-8") == before


def test_an_agents_card_is_not_withdrawn_by_leaving_it(sidecar) -> None:
    port, _, _ = sidecar
    filed = _post(port, "/api/cockpit/cards", {"note": "REQ-0109", "title": "Reword criterion 7?",
                                               "session_id": "s-1"})[1]["card"]
    status, body = _post(port, "/api/cockpit/cards/row/withdraw", {"card_id": filed["card_id"]})
    assert status == 400 and "not the overview" in body["error"]
    assert [c["card_id"] for c in _get(port, "/api/cockpit/cards")["cards"]] == [filed["card_id"]]


def test_a_triage_option_out_of_range_is_refused_with_a_message() -> None:
    """Finding 5: an option past the moves is a refusal, not an IndexError
    (a 500 from the answer route)."""
    listed = card_triage.moves()
    for bad in (len(listed) + 1, -1, "x"):
        card = {"answer": {"verb": "accept", "option": bad}, "payload": {"moves": listed}}
        with pytest.raises(cards_mod.CardError):
            card_triage._move(card)
    last = {"answer": {"verb": "decline", "option": len(listed)}, "payload": {"moves": listed}}
    assert card_triage._move(last)["to"] == "declined"


def test_a_rows_answer_is_never_given_to_a_session(sidecar) -> None:
    """Finding 6: Edwin asked a row's card himself, so its answer is not
    handed to the next session started as an earlier session's card."""
    from test_card_delivery import _deliveries, _start

    port, _, _ = sidecar
    _answer_row(port, "REQ-0110")
    _start(port, "s-next")
    assert _deliveries(port, "s-next") == [], "a row's answer was typed into a new session"


def test_the_store_leaves_row_cards_out_of_deliveries(tmp_path) -> None:
    store = cards_mod.CardStore(tmp_path)
    for asker in (card_rows.ASKER, "agent:main"):
        card = store.file({"title": asker}, note_id="REQ-1", note_rel="r.md", note_mtime=1.0, asked_by=asker)
        store.update(card["card_id"], status="answered", answer={"verb": "accept", "at": "2026-10-29T10:00:00Z"},
                     delivery={"state": "waiting"})
    assert [c["title"] for c in store.deliveries("waiting")] == ["agent:main"]
