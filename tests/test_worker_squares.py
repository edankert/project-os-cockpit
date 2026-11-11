"""The note each worker is on, and line 3 of its card (FEAT-0167 / TASK-0705).

Line 3 shows the tasks of the feature the worker is on, read from the notes
(FEAT-0167, decision 7). Each test fails when one promise breaks:

- main is on the Now item, whatever chose it;
- an agent is on the ticket it last wrote or created that is not finished,
  else the one it last wrote or created, else the one it read most; a change
  note never counts;
- a worker on a task or a feature gets the feature's tasks in its `tasks:`
  order, one the list misses after;
- a worker on an item with no feature gets its phase's features and loose
  items; with no phase either, the note alone;
- a worker on no note gets neither `on` nor `squares`;
- `on.phase` is the phase the note belongs to: its own `phase:`, else its
  parent's, the note itself when it is a phase, else '' (TASK-0709);
- a square is the overview's square for the same note;
- a task note written mid-session appears;
- a worker on an issue that waits on your check has `on.check`, the check
  text; a worker on any other note, a finished issue among them, has none
  (TASK-0809);
- `/api/cockpit/state` serves it.
"""

from __future__ import annotations

import json
import threading
import urllib.request
from pathlib import Path

from project_os_cockpit import cockpit
from project_os_cockpit.index import Index
from project_os_cockpit.now_trail import enrich_tickets, enrich_workers, now_payload
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

PROMPT = "2026-10-27T10:00:00.000+00:00"
AFTER = "2026-10-27T10:05:00.000+00:00"
LATER = "2026-10-27T10:09:00.000+00:00"

FEAT1 = "features/f/FEAT-0001-Cards.md"
NOTES: dict[str, str] = {
    "phases/PHASE-0001-Now.md": "type: phase\nid: PHASE-0001\ntitle: \"The phase\"\nstatus: active",
    FEAT1: (
        "type: feature\nid: FEAT-0001\ntitle: \"The cards\"\nstatus: doing\nphase: \"[[PHASE-0001-Now]]\"\n"
        "tasks:\n  - \"[[TASK-0002-Second]]\"\n  - \"[[TASK-0001-First]]\""
    ),
    "features/f/plan/tasks/TASK-0001-First.md": "type: task\nid: TASK-0001\ntitle: \"First\"\nstatus: doing\nparent: \"[[FEAT-0001-Cards]]\"",
    "features/f/plan/tasks/TASK-0002-Second.md": "type: task\nid: TASK-0002\ntitle: \"Second\"\nstatus: done\nparent: \"[[FEAT-0001-Cards]]\"",
    # Not in FEAT-0001's `tasks:` list, and waiting on TASK-0001.
    "features/f/plan/tasks/TASK-0003-Third.md": (
        "type: task\nid: TASK-0003\ntitle: \"Third\"\nstatus: backlog\nparent: \"[[FEAT-0001-Cards]]\"\n"
        "depends:\n  - \"[[TASK-0001-First]]\""
    ),
    "features/g/FEAT-0002-Other.md": "type: feature\nid: FEAT-0002\ntitle: \"Other\"\nstatus: planned\nphase: \"[[PHASE-0001-Now]]\"",
    "features/g/plan/tasks/TASK-0004-Elsewhere.md": "type: task\nid: TASK-0004\ntitle: \"Elsewhere\"\nstatus: backlog\nparent: \"[[FEAT-0002-Other]]\"",
    "issues/ISS-0001-In-The-Phase.md": "type: issue\nid: ISS-0001\ntitle: \"In the phase\"\nstatus: open\nphase: \"[[PHASE-0001-Now]]\"",
    "issues/ISS-0002-Nowhere.md": "type: issue\nid: ISS-0002\ntitle: \"Nowhere\"\nstatus: triage",
    "issues/ISS-0003-Check.md": (
        "type: issue\nid: ISS-0003\ntitle: \"Check\"\nstatus: open\n"
        "check: \"On an iPad, relaunch: the trainer is still set up.\""
    ),
    "issues/ISS-0004-Checked.md": (
        "type: issue\nid: ISS-0004\ntitle: \"Checked\"\nstatus: fixed\n"
        "check: \"Already done.\""
    ),
    "changes/CHG-20261027-Done.md": "type: change\nid: CHG-20261027-Done\ntitle: \"A change\"\nstatus: merged",
}


def _docs(tmp_path: Path) -> Path:
    docs = tmp_path / "docs"
    for rel, front in NOTES.items():
        path = docs / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"---\n{front}\n---\n\n# Note\n", encoding="utf-8")
    (tmp_path / "SNAPSHOT.yaml").write_text(
        'focus:\n  phase: "PHASE-0001"\n  feature: "FEAT-0001"\n  task: ""\n  note: "test"\n', encoding="utf-8",
    )
    return docs


def _ticket(nid: str, how: str = "write", at: str = AFTER, count: int = 1) -> dict:
    return {"id": nid, "first": at, "last": at, how: {"first": at, "last": at, "count": count}}


def _agent(aid: str, *tickets: dict) -> dict:
    return {"id": aid, "type": "planner", "tickets": list(tickets)}


def _enrich(index: Index, session: dict) -> dict:
    """What the state route does, in its order."""
    enrich_tickets(index, session)
    enrich_workers(index, session, now_payload(index, session))
    return session


def _session(*tickets: dict, agents: list | None = None) -> dict:
    return {"prompt_started": PROMPT, "tickets": list(tickets), "agents": agents or [], "agents_done": []}


def _ids(worker: dict) -> list[str]:
    return [sq["id"] for sq in worker["squares"]]


def _where(on: dict) -> dict:
    """The note's ID, kind and phase, less its title and path."""
    return {k: v for k, v in on.items() if k not in ("title", "rel")}


def test_on_names_the_notes_title_and_path(tmp_path: Path) -> None:
    """The overview's Now, in detail heads each card with the note's title
    (TASK-0710)."""
    session = _enrich(Index.build(_docs(tmp_path)), _session(_ticket("TASK-0001")))
    assert session["on"]["title"] == "First"
    assert session["on"]["rel"] == "features/f/plan/tasks/TASK-0001-First.md"


def test_a_worker_on_a_task_gets_its_features_tasks_in_order(tmp_path: Path) -> None:
    session = _enrich(Index.build(_docs(tmp_path)), _session(_ticket("TASK-0001")))
    assert _where(session["on"]) == {"id": "TASK-0001", "type": "task", "phase": "PHASE-0001"}
    # The `tasks:` order, then the task the list misses.
    assert _ids(session) == ["TASK-0002", "TASK-0001", "TASK-0003"]


def test_a_square_is_the_overviews_square_for_the_same_note(tmp_path: Path) -> None:
    index = Index.build(_docs(tmp_path))
    session = _enrich(index, _session(_ticket("TASK-0001")))
    (phase,) = [p for p in cockpit.stats_payload(index)["phases"] if p["key"] == "PHASE-0001"]
    overview = {c["id"]: c for f in phase["features"] for c in f["children"]}
    for square in session["squares"]:
        assert square == overview[square["id"]]
    by_id = {sq["id"]: sq for sq in session["squares"]}
    # DES-0004's marks come through: done, in progress, and the dot for a
    # task waiting on an unfinished one.
    assert by_id["TASK-0002"]["state"] == "delivered"
    assert by_id["TASK-0001"]["state"] == "doing"
    assert by_id["TASK-0003"].get("attn") is True


def test_main_is_on_the_now_item_even_when_the_focus_chose_it(tmp_path: Path) -> None:
    index = Index.build(_docs(tmp_path))
    session = _enrich(index, _session())
    assert session["on"]["id"] == now_payload(index, session)["item"]["id"] == "FEAT-0001"
    # A worker on a feature gets that feature's tasks.
    assert _ids(session) == ["TASK-0002", "TASK-0001", "TASK-0003"]


def test_an_agent_is_on_its_own_ticket_not_mains(tmp_path: Path) -> None:
    session = _enrich(
        Index.build(_docs(tmp_path)),
        _session(_ticket("TASK-0001"), agents=[_agent("a1", _ticket("TASK-0004"))]),
    )
    (agent,) = session["agents"]
    assert _where(agent["on"]) == {"id": "TASK-0004", "type": "task", "phase": "PHASE-0001"}
    assert _ids(agent) == ["TASK-0004"]
    assert session["on"]["id"] == "TASK-0001"


def test_an_agent_skips_a_finished_ticket_and_a_change_note(tmp_path: Path) -> None:
    agent = _agent(
        "a1",
        _ticket("CHG-20261027-Done", at=LATER),
        _ticket("TASK-0002", at=LATER),
        _ticket("TASK-0001", at=AFTER),
    )
    session = _enrich(Index.build(_docs(tmp_path)), _session(agents=[agent]))
    assert session["agents"][0]["on"]["id"] == "TASK-0001"
    # With every ticket finished, the newest write is the note, but never the
    # change note written after it.
    agent = _agent("a2", _ticket("CHG-20261027-Done", at=LATER), _ticket("TASK-0002", at=AFTER))
    session = _enrich(Index.build(_docs(tmp_path)), _session(agents=[agent]))
    assert session["agents"][0]["on"]["id"] == "TASK-0002"


def test_an_agent_that_only_read_is_on_the_note_it_read_most(tmp_path: Path) -> None:
    agent = _agent(
        "a1",
        _ticket("TASK-0001", how="read", at=LATER, count=1),
        _ticket("FEAT-0002", how="read", at=AFTER, count=3),
    )
    session = _enrich(Index.build(_docs(tmp_path)), _session(agents=[agent]))
    assert _where(session["agents"][0]["on"]) == {"id": "FEAT-0002", "type": "feature", "phase": "PHASE-0001"}
    assert _ids(session["agents"][0]) == ["TASK-0004"]


def test_a_worker_on_an_issue_in_a_phase_gets_the_phases_features_and_loose_items(tmp_path: Path) -> None:
    index = Index.build(_docs(tmp_path))
    session = _enrich(index, _session(_ticket("ISS-0001")))
    assert sorted(_ids(session)) == ["FEAT-0001", "FEAT-0002", "ISS-0001"]
    # In the order the overview's phase row draws them: features, then loose.
    (phase,) = [p for p in cockpit.stats_payload(index)["phases"] if p["key"] == "PHASE-0001"]
    assert _ids(session) == [f["id"] for f in phase["features"]] + [c["id"] for c in phase["loose"]]
    assert [sq["type"] for sq in session["squares"]] == ["feature", "feature", "issue"]


def test_a_worker_on_a_note_with_no_feature_or_phase_gets_the_note_alone(tmp_path: Path) -> None:
    session = _enrich(Index.build(_docs(tmp_path)), _session(_ticket("ISS-0002")))
    assert _ids(session) == ["ISS-0002"]
    assert session["squares"][0].get("attn") is True     # triage waits on a person


def test_on_names_the_phase_the_note_belongs_to(tmp_path: Path) -> None:
    index = Index.build(_docs(tmp_path))
    # Through the parent: a task has no `phase:`, its feature does.
    assert _enrich(index, _session(_ticket("TASK-0001")))["on"]["phase"] == "PHASE-0001"
    # Its own `phase:`.
    assert _enrich(index, _session(_ticket("ISS-0001")))["on"]["phase"] == "PHASE-0001"
    # A feature, by its own `phase:`.
    assert _where(_enrich(index, _session())["on"]) == {"id": "FEAT-0001", "type": "feature", "phase": "PHASE-0001"}
    # No phase anywhere.
    assert _enrich(index, _session(_ticket("ISS-0002")))["on"]["phase"] == ""
    # An agent on a phase note is on that phase.
    session = _enrich(index, _session(_ticket("TASK-0001"), agents=[_agent("a1", _ticket("PHASE-0001"))]))
    assert _where(session["agents"][0]["on"]) == {"id": "PHASE-0001", "type": "phase", "phase": "PHASE-0001"}


def test_a_worker_on_no_note_has_neither_key(tmp_path: Path) -> None:
    session = _enrich(Index.build(_docs(tmp_path)), _session(agents=[_agent("a1")]))
    agent = session["agents"][0]
    assert "on" not in agent and "squares" not in agent


def test_a_task_note_written_mid_session_appears(tmp_path: Path) -> None:
    docs = _docs(tmp_path)
    session = _session(agents=[_agent("planner", _ticket("FEAT-0002"))])
    assert _ids(_enrich(Index.build(docs), session)["agents"][0]) == ["TASK-0004"]
    new = docs / "features/g/plan/tasks/TASK-0005-New.md"
    new.write_text("---\ntype: task\nid: TASK-0005\ntitle: \"New\"\nstatus: backlog\n"
                   "parent: \"[[FEAT-0002-Other]]\"\n---\n", encoding="utf-8")
    session = _session(agents=[_agent("planner", _ticket("FEAT-0002"))])
    assert _ids(_enrich(Index.build(docs), session)["agents"][0]) == ["TASK-0004", "TASK-0005"]


def test_the_state_route_serves_each_workers_squares(tmp_path: Path) -> None:
    docs = _docs(tmp_path)
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(
        ("127.0.0.1", 0),
        _make_handler(server.docs_root, server.index, server.bus,
                      cockpit_state=server.cockpit_state, agent_tracker=server.agent_tracker),
    )
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        tracker = server.agent_tracker

        def send(event: str, **body) -> None:
            tracker.ingest({"hook_event_name": event, "session_id": "s1", "agent": "claude", **body})

        send("UserPromptSubmit", prompt="build it")
        send("PreToolUse", tool_use_id="t1", tool_name="Edit",
             tool_input={"file_path": str(docs / "features/f/plan/tasks/TASK-0001-First.md")})
        send("PreToolUse", tool_use_id="t2", tool_name="Agent",
             tool_input={"subagent_type": "planner", "description": "plan it"})
        send("SubagentStart", agent_id="a1", agent_type="planner")
        send("PreToolUse", tool_use_id="t3", tool_name="Edit", agent_id="a1",
             tool_input={"file_path": str(docs / "features/g/FEAT-0002-Other.md")})
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/cockpit/state", timeout=3) as resp:
            sess = json.loads(resp.read())["session"]
        assert _where(sess["on"]) == {"id": "TASK-0001", "type": "task", "phase": "PHASE-0001"}
        assert [sq["id"] for sq in sess["squares"]] == ["TASK-0002", "TASK-0001", "TASK-0003"]
        (agent,) = sess["agents"]
        assert _where(agent["on"]) == {"id": "FEAT-0002", "type": "feature", "phase": "PHASE-0001"}
        assert [sq["id"] for sq in agent["squares"]] == ["TASK-0004"]
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_a_worker_on_an_issue_that_waits_on_your_check_carries_it(tmp_path: Path) -> None:
    session = _enrich(
        Index.build(_docs(tmp_path)),
        _session(_ticket("ISS-0003"), agents=[
            _agent("a1", _ticket("ISS-0003")),
            _agent("a2", _ticket("ISS-0004")),
            _agent("a3", _ticket("ISS-0001")),
        ]),
    )
    assert session["on"]["id"] == "ISS-0003"
    assert session["on"]["check"] == "On an iPad, relaunch: the trainer is still set up."
    a1, a2, a3 = session["agents"]
    assert a1["on"]["check"] == "On an iPad, relaunch: the trainer is still set up."
    assert "check" not in a2["on"]   # fixed: it waits on nothing
    assert "check" not in a3["on"]   # open, with no check
