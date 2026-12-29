"""A turn that ends while a helper works does not call you (TASK-0850, TST-0129).

The notification itself and the window's words are in
`desktop/tests/helper-running.test.mjs`; here is what the sidecar serves.
"""

from __future__ import annotations

import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

import pytest

from project_os_cockpit import helpers
from project_os_cockpit.agent_hooks import AgentSessionTracker

from test_agent_hooks import SID, _ev, _get, _hook, _make_workspace, _post, _spin_up


def _task(kind: str = "subagent", status: str | None = "running") -> dict[str, Any]:
    task = {"id": "t1", "type": kind, "description": "d"}
    if status is not None:
        task["status"] = status
    return task


HELPER = [_task()]


@pytest.fixture
def work(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "TASK-0001.md").write_text("---\ntype: \"[[task]]\"\nid: TASK-0001\ntitle: T\n---\n")
    server, httpd, port = _spin_up(docs)

    class Work:
        def post(self, event: str, **fields: Any) -> None:
            status, body = _hook(port, _ev(event, **fields))
            assert (status, body["ok"]) == (200, True)

        def state(self) -> dict:
            return _get(port, "/api/cockpit/state")

        def file(self) -> dict:
            return json.loads((tmp_path / ".cockpit" / "agent-state.json").read_text())

        def quiet(self) -> bool:
            """What both readers say, which must agree."""
            served = self.state()["session"]["helper_running"]
            assert served == bool(self.file().get("helper_running"))
            return served

        def start(self) -> None:
            self.post("UserPromptSubmit", prompt="go")

        def stop(self, tasks: Any = HELPER, **fields: Any) -> None:
            self.post("Stop", background_tasks=tasks, **fields)

    work = Work()
    work.port, work.root, work.server = port, tmp_path, server
    yield work
    httpd.shutdown()


def _estimate(root: Path, finished: str | None) -> None:
    now = dt.datetime.now(dt.timezone.utc)
    stamp = lambda t: t.strftime("%Y-%m-%dT%H:%M:%SZ")
    folder = root / ".project-os" / "estimates"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f"{SID}.json").write_text(json.dumps({
        "format": "project-os/estimate", "version": 1, "session": SID,
        "earliest": stamp(now), "back": stamp(now), "latest": stamp(now),
        "updated": stamp(now), "finished": finished,
    }))


def test_a_turn_that_ends_while_a_helper_runs_says_so_and_stays_waiting(work):
    work.start()
    work.stop()
    assert work.quiet() is True
    assert work.state()["session"]["state"] == "waiting"
    assert work.file()["state"] == "waiting"
    assert work.file()["attention"] == []
    assert "message" not in work.file()


@pytest.mark.parametrize("tasks", [
    None, [], "subagent", ["subagent"], [_task("shell")], [_task("unknown")],
    *[[_task(status=s)] for s in ("completed", "failed", "killed", "stopped", "cancelled")],
])
def test_only_a_running_helper_counts(work, tasks):
    work.start()
    work.post("Stop", **({} if tasks is None else {"background_tasks": tasks}))
    assert work.quiet() is False
    assert [r["state"] for r in work.file()["attention"]] == ["waiting"]


@pytest.mark.parametrize("tasks", [
    [_task("workflow")], [_task(status="pending")], [_task(status=None)],
    [_task("shell"), _task()],
])
def test_each_kind_of_running_helper_counts(work, tasks):
    work.start()
    work.stop(tasks)
    assert work.quiet() is True


@pytest.mark.parametrize("event, fields", [
    ("UserPromptSubmit", {"prompt": "more"}),
    ("PreToolUse", {"tool_name": "Read", "tool_use_id": "m1", "tool_input": {}}),
    ("PostToolUse", {"tool_name": "Read", "tool_use_id": "m1", "tool_input": {}}),
    ("PostToolUseFailure", {"tool_name": "Read", "tool_use_id": "m1"}),
    ("PermissionRequest", {"tool_name": "Bash"}),
    ("Interrupt", {}),
    ("Stop", {"background_tasks": []}),
])
def test_main_at_work_or_a_stop_with_no_helper_clears_it(work, event, fields):
    work.start()
    work.stop()
    work.post(event, **fields)
    assert work.quiet() is False


def test_the_end_of_the_session_clears_it(work):
    work.start()
    work.stop()
    work.post("SessionEnd")
    assert not work.file().get("helper_running")
    assert work.state()["session"] is None


def test_mains_own_tool_call_makes_it_busy(work):
    work.start()
    work.stop()
    work.post("PreToolUse", tool_name="Read", tool_use_id="m1", tool_input={})
    assert work.state()["session"]["state"] == "busy"


def test_a_compaction_and_a_helpers_events_leave_it(work):
    work.start()
    work.stop()
    work.post("SessionStart", source="compact")
    work.post("SubagentStart", agent_id="a1", agent_type="implementer")
    work.post("PreToolUse", agent_id="a1", tool_name="Read", tool_use_id="h1", tool_input={})
    work.post("Notification", notification_type="idle_prompt", message="waiting for your input")
    assert work.quiet() is True
    assert work.state()["session"]["state"] == "waiting"
    assert "message" not in work.file()


def test_a_helpers_permission_prompt_calls_you_and_its_answer_goes_back_to_quiet(work):
    work.start()
    work.stop()
    work.post("PermissionRequest", agent_id="a1", tool_name="Bash")
    assert work.file()["state"] == "needs-input"
    assert [r["state"] for r in work.file()["attention"]] == ["needs-input"]
    assert not work.file().get("helper_running")
    work.post("PostToolUse", agent_id="a1", tool_name="Bash", tool_use_id="h1", tool_input={})
    assert work.state()["session"]["state"] == "waiting"
    assert work.quiet() is True
    assert work.file()["attention"] == []


def test_an_estimate_finished_during_the_turn_calls_you(work):
    work.start()
    _estimate(work.root, dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    work.stop()
    assert work.quiet() is False


@pytest.mark.parametrize("finished", [None, "2020-01-01T00:00:00Z"])
def test_an_open_or_an_old_finished_estimate_does_not(work, finished):
    work.start()
    _estimate(work.root, finished)
    work.stop()
    assert work.quiet() is True


@pytest.mark.parametrize("message, quiet", [
    ("I handed it over. Which one do you want?", False),
    ("I handed the work to a helper.", True),
])
def test_a_turn_that_ends_in_a_question_calls_you(work, message, quiet):
    work.start()
    work.stop(last_assistant_message=message)
    assert work.quiet() is quiet


def test_a_card_filed_during_the_turn_calls_you(work):
    work.start()
    status, body = _post(work.port, "/api/cockpit/cards", {
        "note": "TASK-0001", "title": "Which one?", "session_id": SID,
    })
    assert status == 200, body
    work.stop()
    assert work.quiet() is False
    # The next turn filed none, so the helper's quiet holds again.
    # Another body each, or the tracker takes them for a second capture.
    work.post("UserPromptSubmit", prompt="and on")
    later = dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=5)
    work.server.agent_tracker._sessions[SID]["prompt_started"] = later.isoformat()
    work.stop([_task("workflow")])
    assert work.quiet() is True


def test_a_second_stop_after_a_stop_hook_keeps_what_the_first_one_asked(work):
    work.start()
    work.stop(last_assistant_message="Which one do you want?")
    work.stop(last_assistant_message="The helper still works.", stop_hook_active=True)
    assert work.quiet() is False
    # The next turn asks nothing.
    work.post("UserPromptSubmit", prompt="and on")
    work.stop(last_assistant_message="The helper goes on.", stop_hook_active=False)
    assert work.quiet() is True


def test_a_second_stop_keeps_a_card_filed_before_the_first(work):
    work.start()
    status, body = _post(work.port, "/api/cockpit/cards", {
        "note": "TASK-0001", "title": "Which one?", "session_id": SID,
    })
    assert status == 200, body
    work.stop()
    sess = work.server.agent_tracker._sessions[SID]
    later = dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=5)
    sess["last_stop"] = later.isoformat()
    work.stop(stop_hook_active=True)
    assert work.quiet() is False


def test_another_sessions_card_does_not(work):
    work.start()
    status, body = _post(work.port, "/api/cockpit/cards", {
        "note": "TASK-0001", "title": "Which one?", "session_id": "other-1",
    })
    assert status == 200, body
    work.stop()
    assert work.quiet() is True


def test_a_silent_helper_stops_counting_after_ten_minutes(work):
    work.start()
    work.stop()
    sess = work.server.agent_tracker._sessions[SID]
    old = dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=helpers.QUIET_SECONDS + 5)
    sess["helper_seen"] = old.isoformat()
    assert work.state()["session"]["helper_running"] is False
    # A helper that is heard from again is at work again.
    work.post("PreToolUse", agent_id="a1", tool_name="Read", tool_use_id="h1", tool_input={})
    assert work.quiet() is True


def test_a_session_that_waits_outranks_one_whose_helper_works(work):
    work.start()
    work.stop()
    other = {"session_id": "other-1", "hook_event_name": "Stop"}
    assert _hook(work.port, other)[0] == 200
    work.post("PreToolUse", agent_id="a1", tool_name="Read", tool_use_id="h1", tool_input={})
    assert work.file()["session_id"] == "other-1"
    assert not work.file().get("helper_running")
    assert [r["session_id"] for r in work.file()["attention"]] == ["other-1"]
    assert work.state()["session"]["session_id"] == "other-1"


def test_the_prompt_queue_still_delivers(work):
    work.start()
    work.post("PreToolUse", tool_name="Read", tool_use_id="m1", tool_input={},
              _cockpit_plugin=True)
    work.stop(_cockpit_plugin=True)
    delivery, refused = work.server.agent_tracker.add_delivery(
        {"id": "TASK-0001", "prompt": "do it"}, SID)
    assert refused is None
    assert delivery["state"] == "waiting"
    assert work.file()["state"] == "waiting"


# ---- the installed command hook ----

def test_the_installed_command_hook_passes_background_tasks_on(work):
    """It reaches the sidecar through the hook Edwin can install, too."""
    from test_external_hook import APP_SETTINGS_TS

    found = re.search(r"function hookScript\(\): string \{\n  return `(.*?)`;\n\}",
                      APP_SETTINGS_TS.read_text(encoding="utf-8"), re.DOTALL)
    assert found, "hookScript template not found in app-settings.ts"
    script = work.root / "agent-state-hook.py"
    script.write_text(found.group(1), encoding="utf-8")
    (work.root / ".cockpit").mkdir(exist_ok=True)
    (work.root / ".cockpit" / "url").write_text(f"http://127.0.0.1:{work.port}")
    (work.root / "SNAPSHOT.yaml").write_text("x: 1\n")
    for payload in (_ev("UserPromptSubmit", prompt="go"), _ev("Stop", background_tasks=HELPER)):
        subprocess.run([sys.executable, str(script)], check=True, timeout=20,
                       input=json.dumps({**payload, "cwd": str(work.root)}), text=True)
    assert work.quiet() is True


# ---- the question check is the plugin's ----

MESSAGES = [
    "Done.", "Shall I push it?", "**Which one?**", "Is it (this one?)", "Tell me which you want.",
    "Let me know.\nThe tests pass.", "Should I?\none\ntwo\nthree", "See http://x/y?a=1 for it.",
    "```\nwhy?\n```\nDone.", "~~~\n?\n~~~\nOk", "Say go.", "When you agree, I start.",
    "Once you've decided, I go on.", "which option do you prefer", "Reply with a number.",
    "Why? I fixed it.\n\nAll good.\nNothing left.\nBye.", "He asked “why?” today",
]


def test_the_question_check_agrees_with_the_plugins(tmp_path: Path):
    source = (Path(__file__).parents[1] / "desktop" / "plugin" / "claude-code"
              / "hooks" / "register.ts").read_text(encoding="utf-8")
    start = source.index("/** Phrases that ask Edwin")
    end = source.index("/** What the agent is told", start)
    code = source[start:end].replace("export ", "")
    code = code.replace("(text: unknown): boolean", "(text)").replace("const prose: string[]", "const prose")
    script = tmp_path / "ask.js"
    script.write_text(code + f"\nconsole.log(JSON.stringify({json.dumps(MESSAGES)}.map(endsWithQuestion)));\n")
    try:
        out = subprocess.run(["node", str(script)], check=True, capture_output=True, text=True, timeout=60)
    except FileNotFoundError:
        pytest.skip("no node")
    theirs = json.loads(out.stdout)
    assert [helpers.ends_with_question(m) for m in MESSAGES] == theirs
    assert True in theirs and False in theirs


def test_a_tracker_with_no_card_store_still_answers(tmp_path: Path):
    tracker = AgentSessionTracker(docs_root=_make_workspace(tmp_path))
    tracker.ingest(_ev("UserPromptSubmit", prompt="go"))
    tracker.ingest(_ev("Stop", background_tasks=HELPER))
    assert tracker.helper_running(SID) is True
