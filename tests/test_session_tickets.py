"""A session says which tickets the main session and each of its agents
read, write and create (FEAT-0163 / TASK-0690).

Each test fails when one promise breaks:

- a Read is a read, an Edit is a write, and a Write to a path that does not
  exist yet is a create, each on the worker that made the call: the agent
  its `agent_id` names, or the main session when there is none;
- a ticket is matched by the ID in its file name, under this docs root or
  under the docs folder of one of this repository's worktrees, and nowhere
  else;
- one call is recorded once, however many times it is posted;
- a note a `Bash` command reads or writes counts as a read or a write
  (TASK-0701): a reader's file argument, `<`, `>`, `>>`, `tee`, `sed -i`, a
  glob and a `cd` count; a folder, a here-document's body and an
  unparseable command do not;
- an agent that stopped is served for a minute, marked done, and then not;
- `agents`, `files` and `work_notes` keep the meaning they had.
"""

from __future__ import annotations

import subprocess
from pathlib import Path

from project_os_cockpit import agent_hooks
from project_os_cockpit.agent_hooks import AgentSessionTracker

SID = "s-1"
TASK_REL = "features/f/plan/tasks/TASK-0683-The-Strip-Grows-A-Row.md"


def _repo(tmp_path: Path) -> Path:
    repo = tmp_path / "repo"
    note = repo / "docs" / TASK_REL
    note.parent.mkdir(parents=True)
    note.write_text("---\nid: TASK-0683\n---\n", encoding="utf-8")
    (repo / "docs" / "README.md").write_text("readme\n", encoding="utf-8")
    return repo


def _tracker(repo: Path) -> AgentSessionTracker:
    tracker = AgentSessionTracker(docs_root=repo / "docs", sessions_path=repo / "sessions.json")
    _send(tracker, "SessionStart")
    _send(tracker, "UserPromptSubmit", prompt="build it")
    return tracker


def _send(tracker: AgentSessionTracker, event: str, **body) -> None:
    tracker.ingest({"hook_event_name": event, "session_id": SID, "agent": "claude", **body})


def _pre(tracker, tuid: str, tool: str, agent_id: str | None = None, **tool_input) -> None:
    body = {"tool_use_id": tuid, "tool_name": tool, "tool_input": tool_input}
    if agent_id:
        body["agent_id"] = agent_id
    _send(tracker, "PreToolUse", **body)


def _session(tracker: AgentSessionTracker) -> dict:
    sess = tracker.snapshot()["session"]
    assert sess is not None, "the session is not live"
    return sess


def _marks(tickets: list[dict]) -> dict[str, dict[str, int]]:
    """{ticket id: {how: count}} — what a worker did to each ticket."""
    return {
        t["id"]: {how: t[how]["count"] for how in ("read", "write", "create") if how in t}
        for t in tickets
    }


def _start_agent(tracker, agent_id: str, kind: str = "planner") -> None:
    _pre(tracker, f"toolu_start_{agent_id}", "Agent", subagent_type=kind, description="plan it")
    _send(tracker, "SubagentStart", agent_id=agent_id, agent_type=kind)


def test_the_main_session_reads_writes_and_creates(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    existing = str(repo / "docs" / TASK_REL)
    new = str(repo / "docs" / "issues" / "ISS-0330-A-New-Issue.md")
    _pre(tracker, "t1", "Read", file_path=existing)
    _pre(tracker, "t2", "Edit", file_path=existing, old_string="a", new_string="b")
    _pre(tracker, "t3", "Write", file_path=new, content="x")
    tickets = _session(tracker)["tickets"]
    assert _marks(tickets) == {
        "TASK-0683": {"read": 1, "write": 1},
        "ISS-0330": {"create": 1},
    }
    # The most recently touched first, with the docs-relative path.
    assert [t["id"] for t in tickets] == ["ISS-0330", "TASK-0683"]
    assert tickets[1]["rel"] == TASK_REL
    assert tickets[1]["first"] and tickets[1]["last"]


def test_a_write_to_a_note_that_exists_is_a_write_not_a_create(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _pre(tracker, "t1", "Write", file_path=str(repo / "docs" / TASK_REL), content="x")
    assert _marks(_session(tracker)["tickets"]) == {"TASK-0683": {"write": 1}}


def test_an_agents_calls_are_its_own_and_not_the_main_sessions(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1")
    existing = str(repo / "docs" / TASK_REL)
    _pre(tracker, "t1", "Read", agent_id="a1", file_path=existing)
    _pre(tracker, "t2", "Edit", agent_id="a1", file_path=existing, old_string="a", new_string="b")
    _pre(tracker, "t3", "Write", agent_id="a1",
         file_path=str(repo / "docs" / "features" / "g" / "FEAT-0170-New.md"), content="x")
    sess = _session(tracker)
    (agent,) = sess["agents"]
    assert agent["id"] == "a1"
    assert _marks(agent["tickets"]) == {
        "TASK-0683": {"read": 1, "write": 1},
        "FEAT-0170": {"create": 1},
    }
    assert sess["tickets"] == [], "an agent's calls were credited to the main session"


def test_a_note_in_one_of_this_repos_worktrees_is_a_ticket(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    git = ["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t"]
    subprocess.run([*git, "init", "-q"], check=True)
    subprocess.run([*git, "add", "-A"], check=True)
    subprocess.run([*git, "commit", "-q", "-m", "init"], check=True)
    worktree = tmp_path / "wt"
    subprocess.run([*git, "worktree", "add", "-q", str(worktree)], check=True)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1")
    _pre(tracker, "t1", "Write", agent_id="a1",
         file_path=str(worktree / "docs" / "issues" / "ISS-0331-Found-In-A-Worktree.md"), content="x")
    (agent,) = _session(tracker)["agents"]
    assert _marks(agent["tickets"]) == {"ISS-0331": {"create": 1}}
    # Outside this docs root, so no docs-relative path.
    assert agent["tickets"][0]["rel"] is None


def test_a_note_in_another_repo_or_a_file_that_is_not_a_ticket_is_ignored(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    other = tmp_path / "other" / "docs" / "tasks" / "TASK-0001-Someone-Elses.md"
    other.parent.mkdir(parents=True)
    other.write_text("x", encoding="utf-8")
    tracker = _tracker(repo)
    _pre(tracker, "t1", "Read", file_path=str(other))
    _pre(tracker, "t2", "Read", file_path=str(repo / "docs" / "README.md"))
    _pre(tracker, "t3", "Edit", file_path=str(repo / "src" / "TASK-0683.py"), old_string="a", new_string="b")
    _pre(tracker, "t4", "Read", file_path=str(repo / "docs" / "notes" / "TASKS-0683-List.md"))
    assert _session(tracker)["tickets"] == []


def test_a_change_notes_id_is_its_whole_name(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _pre(tracker, "t1", "Write",
         file_path=str(repo / "docs" / "changes" / "CHG-20261025-The-Strip-Names-Each-Worker.md"), content="x")
    assert [t["id"] for t in _session(tracker)["tickets"]] == ["CHG-20261025-The-Strip-Names-Each-Worker"]


def test_one_call_posted_twice_is_recorded_once(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    existing = str(repo / "docs" / TASK_REL)
    _pre(tracker, "t1", "Read", file_path=existing)
    _pre(tracker, "t1", "Read", file_path=existing, limit=10)   # same call, posted again
    _pre(tracker, "t2", "Read", file_path=existing)
    assert _marks(_session(tracker)["tickets"]) == {"TASK-0683": {"read": 2}}


def test_a_post_tool_use_adds_nothing(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    existing = str(repo / "docs" / TASK_REL)
    _pre(tracker, "t1", "Edit", file_path=existing, old_string="a", new_string="b")
    _send(tracker, "PostToolUse", tool_use_id="t1", tool_name="Edit",
          tool_input={"file_path": existing, "old_string": "a", "new_string": "b"})
    assert _marks(_session(tracker)["tickets"]) == {"TASK-0683": {"write": 1}}


def test_a_codex_patch_adds_and_updates_tickets(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = AgentSessionTracker(docs_root=repo / "docs", sessions_path=repo / "sessions.json")
    tracker.ingest({"hook_event_name": "SessionStart", "session_id": SID, "agent": "codex"})
    patch = (
        "*** Begin Patch\n"
        f"*** Update File: docs/{TASK_REL}\n@@\n-a\n+b\n"
        "*** Add File: docs/issues/ISS-0332-From-Codex.md\n+x\n"
        "*** End Patch\n"
    )
    tracker.ingest({
        "hook_event_name": "PostToolUse", "session_id": SID, "agent": "codex",
        "tool_use_id": "c1", "tool_name": "apply_patch", "cwd": str(repo),
        "tool_input": {"command": patch},
    })
    assert _marks(_session(tracker)["tickets"]) == {
        "TASK-0683": {"write": 1},
        "ISS-0332": {"create": 1},
    }


def _bash(tracker, tuid: str, command: str, cwd: Path, agent_id: str | None = None,
          agent: str = "claude") -> None:
    body = {"hook_event_name": "PreToolUse", "session_id": SID, "agent": agent,
            "tool_use_id": tuid, "tool_name": "Bash", "cwd": str(cwd),
            "tool_input": {"command": command}}
    if agent_id:
        body["agent_id"] = agent_id
    tracker.ingest(body)


def test_a_note_read_through_a_shell_command_is_a_read(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    feat = repo / "docs" / "features" / "f" / "FEAT-0163-The-Strip.md"
    feat.write_text("x", encoding="utf-8")
    tracker = _tracker(repo)
    _bash(tracker, "b1", f"cat docs/{TASK_REL}", repo)
    _bash(tracker, "b2", "sed -n 1,40p docs/features/f/FEAT-0163-The-Strip.md | head -5", repo)
    _bash(tracker, "b3", "cd docs/features && grep -n Verification f/FEAT-0163-The-Strip.md", repo)
    _bash(tracker, "b4", f"wc -l < {repo / 'docs' / TASK_REL}", tmp_path)
    assert _marks(_session(tracker)["tickets"]) == {
        "TASK-0683": {"read": 2},
        "FEAT-0163": {"read": 2},
    }


def test_a_note_written_through_a_shell_command_is_a_write_or_a_create(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _bash(tracker, "b1", f"echo more >> docs/{TASK_REL}", repo)
    _bash(tracker, "b2", "printf x > docs/issues/ISS-0340-New.md", repo)
    _bash(tracker, "b3", "echo x | tee docs/issues/ISS-0341-Teed.md", repo)
    _bash(tracker, "b4", f"sed -i '' s/a/b/ docs/{TASK_REL}", repo)
    assert _marks(_session(tracker)["tickets"]) == {
        "TASK-0683": {"write": 2},
        "ISS-0340": {"create": 1},
        "ISS-0341": {"create": 1},
    }


def test_a_glob_counts_each_note_it_matches(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tasks = repo / "docs" / "features" / "f" / "plan" / "tasks"
    for n in range(25):
        (tasks / f"TASK-07{n:02d}-T.md").write_text("x", encoding="utf-8")
    tracker = _tracker(repo)
    _bash(tracker, "b1", "cat docs/features/*/plan/tasks/TASK-0683*.md", repo)
    assert _marks(_session(tracker)["tickets"]) == {"TASK-0683": {"read": 1}}
    _bash(tracker, "b2", "head -1 docs/features/f/plan/tasks/TASK-07*.md", repo)
    assert len(_session(tracker)["tickets"]) == 1 + agent_hooks.SHELL_GLOB_MAX


def test_a_shell_command_that_names_no_note_counts_nothing(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _bash(tracker, "b1", "grep -rn Verification docs/", repo)               # a folder
    _bash(tracker, "b2", f"cat <<'EOF'\ncat docs/{TASK_REL}\nEOF", repo)       # a here-document's body
    _bash(tracker, "b3", f'cat docs/{TASK_REL} "unclosed', repo)              # unbalanced quote
    _bash(tracker, "b6", f"cat <<'A' <<'B'\nx\nA\ncat docs/{TASK_REL}\nB", repo)  # two bodies
    _bash(tracker, "b4", f"git log -- docs/{TASK_REL}", repo)                # not a reader
    _bash(tracker, "b5", "cat docs/README.md", repo)                         # not a ticket
    assert _session(tracker)["tickets"] == []


def test_an_agents_shell_read_is_its_own(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1", "Explore")
    _bash(tracker, "b1", f"rg -n Strip docs/{TASK_REL}", repo, agent_id="a1")
    sess = _session(tracker)
    (agent,) = sess["agents"]
    assert _marks(agent["tickets"]) == {"TASK-0683": {"read": 1}}
    assert sess["tickets"] == []


def test_a_codex_shell_read_is_a_read(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = AgentSessionTracker(docs_root=repo / "docs", sessions_path=repo / "sessions.json")
    tracker.ingest({"hook_event_name": "SessionStart", "session_id": SID, "agent": "codex"})
    _bash(tracker, "c1", f"cat docs/{TASK_REL}", repo, agent="codex")
    assert _marks(_session(tracker)["tickets"]) == {"TASK-0683": {"read": 1}}


def test_a_stopped_agent_is_served_until_the_next_prompt(tmp_path: Path) -> None:
    # FEAT-0167 / TASK-0707: its card fades and stays until the next prompt.
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1", kind="independent-reviewer")
    _pre(tracker, "t1", "Read", agent_id="a1", file_path=str(repo / "docs" / TASK_REL))
    _send(tracker, "SubagentStop", agent_id="a1", agent_type="independent-reviewer")
    sess = _session(tracker)
    assert sess["agents"] == [], "a stopped agent is still listed as running"
    (done,) = sess["agents_done"]
    assert (done["id"], done["type"]) == ("a1", "independent-reviewer")
    assert done["ended"]
    assert _marks(done["tickets"]) == {"TASK-0683": {"read": 1}}
    # Main finishing its turn does not take it away; time passing does not
    # either, because nothing in the view reads the clock.
    _send(tracker, "Stop")
    assert [d["id"] for d in _session(tracker)["agents_done"]] == ["a1"]
    # A second agent started and still running keeps its tickets at the prompt.
    _start_agent(tracker, "a2")
    _pre(tracker, "t2", "Read", agent_id="a2", file_path=str(repo / "docs" / TASK_REL))
    _send(tracker, "UserPromptSubmit", prompt="next")
    sess = _session(tracker)
    assert sess["agents_done"] == []
    assert "a1" not in tracker._sessions[SID].get("tickets", {})
    (running,) = sess["agents"]
    assert _marks(running["tickets"]) == {"TASK-0683": {"read": 1}}


def test_a_session_starting_again_forgets_its_tickets(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _pre(tracker, "t1", "Read", file_path=str(repo / "docs" / TASK_REL))
    # A resume, not the same SessionStart posted twice (which is dropped).
    _send(tracker, "SessionStart", source="resume")
    assert _session(tracker)["tickets"] == []


def test_the_session_lists_keep_counting_an_agents_edits(tmp_path: Path) -> None:
    # FEAT-0038's progress rail and Deck read these; they keep their meaning
    # (TASK-0690 assumption 1).
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1")
    existing = str(repo / "docs" / TASK_REL)
    _pre(tracker, "t1", "Edit", agent_id="a1", file_path=existing, old_string="a", new_string="b")
    sess = _session(tracker)
    assert TASK_REL in sess["work_notes"]
    assert TASK_REL in sess["files"]


def test_the_session_list_serves_the_tickets(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    tracker = _tracker(repo)
    _start_agent(tracker, "a1")
    _pre(tracker, "t1", "Read", file_path=str(repo / "docs" / TASK_REL))
    _pre(tracker, "t2", "Read", agent_id="a1", file_path=str(repo / "docs" / TASK_REL))
    (listed,) = tracker.sessions_payload()
    assert _marks(listed["tickets"]) == {"TASK-0683": {"read": 1}}
    assert _marks(listed["agents"][0]["tickets"]) == {"TASK-0683": {"read": 1}}
    assert listed["agents_done"] == []
