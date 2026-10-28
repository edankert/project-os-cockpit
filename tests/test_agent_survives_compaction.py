"""An agent stays listed while it works, whatever session events arrive
(ISS-0328 / TASK-0748).

A general-purpose agent in your-sudoku vanished from the workers pane at
13:34 on 2026-10-28, while it kept committing. It had compacted its own
conversation, which fires `SessionStart` with the parent's session id, and
the sidecar read that as the session starting again.

Each test fails when one promise breaks:

- compaction, the session's or an agent's own, keeps the agents; a resume
  still empties the session;
- an agent at work that the sidecar does not list is listed again, with its
  kind and description from the event, a pending `Agent` call or the meta
  file Claude Code writes; one that stopped is not listed again;
- an unlisted agent's stop is recorded, and an agent's own `SessionEnd` does
  not end the session;
- the sidecar serves its last hook events at `/api/cockpit/hook-log`.
"""

from __future__ import annotations

import json
import threading
import urllib.request
from pathlib import Path

from project_os_cockpit.agent_hooks import HOOK_LOG_MAX, AgentSessionTracker
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

SID = "sess-1"


def _tracker(tmp_path: Path, transcript: Path | None = None) -> AgentSessionTracker:
    docs = tmp_path / "docs"
    docs.mkdir()
    t = AgentSessionTracker(docs_root=docs)
    extra = {"transcript_path": str(transcript)} if transcript else {}
    _send(t, "SessionStart", source="startup", **extra)
    _send(t, "UserPromptSubmit", prompt="build it")
    return t


def _send(t: AgentSessionTracker, event: str, **body) -> None:
    t.ingest({"hook_event_name": event, "session_id": SID, "agent": "claude", **body})


def _start(t, agent_id: str = "ag1", kind: str = "general-purpose", description: str = "Build", tuid: str = "tu1") -> None:
    _send(t, "PreToolUse", tool_name="Agent", tool_use_id=tuid,
          tool_input={"subagent_type": kind, "description": description})
    _send(t, "SubagentStart", agent_id=agent_id, agent_type=kind)
    _send(t, "PostToolUse", tool_name="Agent", tool_use_id=tuid)


def _work(t, agent_id: str, tuid: str, **extra) -> None:
    _send(t, "PreToolUse", tool_name="Bash", tool_use_id=tuid, tool_input={"command": "ls"}, agent_id=agent_id, **extra)


def _listed(t) -> tuple[list[tuple[str, str]], list[str]]:
    s = next(x for x in t.sessions_payload() if x["session_id"] == SID)
    return ([(a["type"], a["description"]) for a in s["agents"]],
            [a["id"] for a in s["agents_done"]])


def test_the_issues_reproduction_keeps_the_agent(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _start(t)
    _send(t, "Stop")
    _send(t, "UserPromptSubmit", prompt="next question")
    _send(t, "SessionStart", source="compact")
    assert _listed(t) == ([("general-purpose", "Build")], [])
    _work(t, "ag1", "tu2")
    assert _listed(t) == ([("general-purpose", "Build")], [])
    # Its calls and its running call were kept too.
    s = next(x for x in t.sessions_payload() if x["session_id"] == SID)
    assert s["agents"][0]["running"]["tool"] == "Bash"


def test_an_agents_own_compaction_keeps_it_and_its_neighbours(tmp_path: Path) -> None:
    # What happened in your-sudoku: the agent's SessionStart:compact.
    t = _tracker(tmp_path)
    _start(t, "ag1", "general-purpose", "Build")
    _start(t, "ag2", "Explore", "Look", tuid="tu9")
    _work(t, "ag2", "tu3")
    _send(t, "SessionStart", source="compact", agent_id="ag1", agent_type="general-purpose")
    assert _listed(t)[0] == [("general-purpose", "Build"), ("Explore", "Look")]
    s = next(x for x in t.sessions_payload() if x["session_id"] == SID)
    assert s["agents"][1]["running"]["tool"] == "Bash", "the other agent's open call was cleared"
    # Even with no source given, an event naming an agent is the agent's.
    _send(t, "SessionStart", agent_id="ag2")
    assert len(_listed(t)[0]) == 2
    # An agent the sidecar never listed is listed by its compaction.
    _send(t, "SessionStart", source="compact", agent_id="ag7", agent_type="Plan")
    assert _listed(t)[0][-1] == ("Plan", "")


def test_a_resume_or_a_clear_still_empties_the_session(tmp_path: Path) -> None:
    for source in ("resume", "clear", "startup"):
        sub = tmp_path / source
        sub.mkdir()
        t = _tracker(sub)
        _start(t)
        # `cwd` differs, or a copy of the first SessionStart is dropped as a duplicate.
        _send(t, "SessionStart", source=source, cwd=str(sub))
        assert _listed(t) == ([], []), source


def test_an_unlisted_agent_at_work_is_listed_again(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _send(t, "PreToolUse", tool_name="Agent", tool_use_id="tu1",
          tool_input={"subagent_type": "general-purpose", "description": "Build"})
    # Its SubagentStart never arrived; its first call names it and its kind.
    _work(t, "ag1", "tu2", agent_type="general-purpose")
    assert _listed(t) == ([("general-purpose", "Build")], [])
    # The late SubagentStart does not duplicate it or lose the description.
    _send(t, "SubagentStart", agent_id="ag1", agent_type="general-purpose")
    assert _listed(t) == ([("general-purpose", "Build")], [])
    # Nothing known about it at all: listed as a plain agent.
    _work(t, "ag9", "tu3")
    assert _listed(t)[0][-1] == ("", "")


def test_a_late_subagent_start_fills_in_what_the_first_call_lacked(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _send(t, "PreToolUse", tool_name="Agent", tool_use_id="tu1",
          tool_input={"subagent_type": "Explore", "description": "Find it"})
    _work(t, "ag1", "tu2")
    assert _listed(t)[0] == [("", "")]
    _send(t, "SubagentStart", agent_id="ag1", agent_type="Explore")
    assert _listed(t)[0] == [("Explore", "Find it")]


def test_the_meta_file_names_an_agent_the_sidecar_did_not_see_start(tmp_path: Path) -> None:
    transcript = tmp_path / "proj" / f"{SID}.jsonl"
    sub = transcript.with_suffix("") / "subagents"
    sub.mkdir(parents=True)
    transcript.write_text("")
    (sub / "agent-a944d7.meta.json").write_text(json.dumps(
        {"agentType": "general-purpose", "description": "Build navigation redesign tasks", "requestShape": "background"}))
    (sub / "agent-bad.meta.json").write_text("not json")
    t = _tracker(tmp_path, transcript)
    _work(t, "a944d7", "tu2")
    _work(t, "bad", "tu3")
    # An id that would leave the folder is never looked up: `x/../../leak`
    # resolves to a file outside `subagents/`.
    (sub / "agent-x").mkdir()
    (sub.parent / "leak.meta.json").write_text(json.dumps({"agentType": "escaped"}))
    _work(t, "x/../../leak", "tu4")
    assert _listed(t)[0] == [("general-purpose", "Build navigation redesign tasks"), ("", ""), ("", "")]
    # A stop the sidecar never saw start is recorded when its meta file names it.
    _send(t, "SubagentStop", agent_id="a944d7")
    (sub / "agent-m2.meta.json").write_text(json.dumps({"agentType": "Plan", "description": "Plan it"}))
    _send(t, "SubagentStop", agent_id="m2")
    assert _listed(t)[1][:2] == ["m2", "a944d7"]
    # The meta file is found from an agent's own transcript path as well.
    (tmp_path / "t2").mkdir()
    t2 = _tracker(tmp_path / "t2", sub / "agent-a944d7.jsonl")
    _work(t2, "a944d7", "tu5")
    assert _listed(t2)[0] == [("general-purpose", "Build navigation redesign tasks")]


def test_a_stopped_agent_is_not_listed_again_and_an_unlisted_stop_is_recorded(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _start(t)
    _send(t, "SubagentStop", agent_id="ag1", agent_type="general-purpose")
    _work(t, "ag1", "tu7")            # a late call, after its stop
    _send(t, "SessionStart", source="compact", agent_id="ag1")
    assert _listed(t) == ([], ["ag1"])
    # An agent never listed still shows as finished when it stops, once.
    _send(t, "SubagentStop", agent_id="ag5", agent_type="Explore")
    _send(t, "SubagentStop", agent_id="ag5", agent_type="Explore", last_assistant_message="again")
    assert _listed(t) == ([], ["ag5", "ag1"])
    # One nobody started and nothing names, Claude Code's own every ~32 s,
    # draws nothing (TASK-0750)…
    _send(t, "SubagentStop", agent_id="aadacd55f9f672ba7")
    _send(t, "SubagentStop", agent_id="a0aa73fe232b63560", agent_type="")
    assert _listed(t) == ([], ["ag5", "ag1"])
    # …while one listed from its calls, about which nothing is known, still finishes.
    _work(t, "ag8", "tu8")
    _send(t, "SubagentStop", agent_id="ag8")
    assert _listed(t) == ([], ["ag8", "ag5", "ag1"])


def test_an_agents_own_session_end_does_not_end_the_session(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _start(t)
    _send(t, "SessionEnd", agent_id="ag1", reason="other")
    s = next(x for x in t.sessions_payload() if x["session_id"] == SID)
    assert s["ended"] is None and s["live"] and s["state"] != "idle"
    assert _listed(t)[0] == [("general-purpose", "Build")]
    _send(t, "SessionEnd", reason="logout")
    s = next(x for x in t.sessions_payload() if x["session_id"] == SID)
    assert s["ended"] is not None and _listed(t) == ([], [])


def test_the_hook_log_serves_the_last_events(tmp_path: Path) -> None:
    t = _tracker(tmp_path)
    _send(t, "SessionStart", source="compact", agent_id="ag1")
    log = t.hook_log()
    assert [e["event"] for e in log] == ["SessionStart", "UserPromptSubmit", "SessionStart"]
    assert log[-1] == {**log[-1], "session_id": SID, "agent_id": "ag1", "source": "compact"}
    assert log[1]["agent_id"] is None and log[1]["source"] is None
    # The kind and whether a transcript exists tell a real agent from Claude Code's own (TASK-0750).
    real = tmp_path / "agent-r.jsonl"
    real.write_text("")
    _send(t, "SubagentStop", agent_id="r", agent_type="Explore", agent_transcript_path=str(real))
    _send(t, "SubagentStop", agent_id="x", agent_transcript_path=str(tmp_path / "missing.jsonl"))
    _send(t, "SubagentStop", agent_id="y")
    assert [(e["agent_type"], e["has_transcript"]) for e in t.hook_log()[-3:]] == [("Explore", True), (None, False), (None, False)]
    assert log[0]["agent_type"] is None and log[0]["has_transcript"] is False
    for i in range(HOOK_LOG_MAX + 5):
        _send(t, "Notification", message=f"m{i}")
    assert len(t.hook_log()) == HOOK_LOG_MAX == 200
    # Served by the sidecar.
    server = DocsServer(docs_root=tmp_path / "docs", bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(("127.0.0.1", 0), _make_handler(
        server.docs_root, server.index, server.bus, cockpit_state=server.cockpit_state, agent_tracker=t))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{httpd.server_address[1]}/api/cockpit/hook-log", timeout=3) as resp:
            body = json.loads(resp.read())
        assert len(body["events"]) == 200 and body["events"][-1]["event"] == "Notification"
    finally:
        httpd.shutdown()
