"""The strip names a Claude session on a model the repo does not pin
(FEAT-0162 / TASK-0687).

Each test fails when one promise breaks:

- the comparison is project-os's plugin's, case for case, read from the
  plugin's own test file as synced into this repo;
- the sidecar keeps the model a `Statusline` post carries, even a post that
  carries nothing else;
- `/api/cockpit/state` gives a live Claude session on another model a
  warning, and gives none to a session on the pin, a Codex session, an ended
  session, or a repo with no pin or an unreadable settings file;
- the pin is read again when `.claude/settings.json` changes;
- a session on the model the cockpit's settings chose for its terminals has
  no warning, read from the file the app names in `COCKPIT_MAIN_MODEL_FILE`;
  with no such file, an empty one or an unknown value, the warning is as
  before (FEAT-0187 / TASK-0837, TST-0122).
"""

from __future__ import annotations

import json
import re
import threading
import urllib.request
from pathlib import Path

from project_os_cockpit import model_pin
from project_os_cockpit.agent_hooks import AgentSessionTracker
from project_os_cockpit.server import DocsServer, _NoDNSThreadingHTTPServer, _make_handler

REPO = Path(__file__).resolve().parents[1]
PLUGIN_TESTS = REPO / "tools" / "adapters" / "claude-code" / "plugin" / "tests" / "project-os.test.ts"

CASE = re.compile(r"expect\((modelKey|honoursPin)\(((?:'[^']*'(?:, )?)+)\)\)\.toBe\(('[^']*'|true|false)\)")


def test_the_comparison_is_project_os_plugins_case_for_case() -> None:
    cases = CASE.findall(PLUGIN_TESTS.read_text(encoding="utf-8"))
    # The plugin's two tests held 13 cases on 2026-10-24; fewer means the
    # pattern no longer reads them, and this test would pass by checking
    # nothing.
    assert len(cases) >= 13
    for fn, args, expected in cases:
        values = re.findall(r"'([^']*)'", args)
        want = expected.strip("'") if expected.startswith("'") else expected == "true"
        got = model_pin.model_key(*values) if fn == "modelKey" else model_pin.honours_pin(*values)
        assert got == want, f"{fn}({args}) gave {got!r}, the plugin's test expects {expected}"


def test_a_warning_is_for_a_claude_session_off_the_pin_only() -> None:
    assert model_pin.warning("claude", "claude-sonnet-5-5", "opus") == {
        "model": "claude-sonnet-5-5", "pin": "opus", "text": "runs claude-sonnet-5-5; this repo pins opus"}
    assert model_pin.warning("claude", "claude-opus-5-5[1m]", "opus") is None
    assert model_pin.warning("codex", "gpt-6", "opus") is None
    assert model_pin.warning("claude", "claude-sonnet-5-5", None) is None
    assert model_pin.warning("claude", None, "opus") is None


# ---- the sidecar ------------------------------------------------------------


def _workspace(tmp_path: Path, settings: str | None) -> Path:
    docs = tmp_path / "docs"
    docs.mkdir()
    (docs / "README.md").write_text("# Hi\n", encoding="utf-8")
    if settings is not None:
        (tmp_path / ".claude").mkdir()
        (tmp_path / ".claude" / "settings.json").write_text(settings, encoding="utf-8")
    return docs


def _session(tracker: AgentSessionTracker, sid: str, agent: str, model: str | None) -> None:
    tracker.ingest({"hook_event_name": "SessionStart", "session_id": sid, "agent": agent})
    if model is not None:
        tracker.ingest({"hook_event_name": "Statusline", "session_id": sid, "agent": agent,
                        "model": {"id": model}})


def _state(docs: Path, tracker: AgentSessionTracker) -> dict:
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(
        ("127.0.0.1", 0),
        _make_handler(server.docs_root, server.index, server.bus,
                      cockpit_state=server.cockpit_state, agent_tracker=tracker),
    )
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{httpd.server_address[1]}/api/cockpit/state", timeout=5) as r:
            return json.loads(r.read())
    finally:
        httpd.shutdown()


def _tracker(docs: Path, tmp_path: Path) -> AgentSessionTracker:
    return AgentSessionTracker(docs_root=docs, sessions_path=tmp_path / "sessions.json")


def test_a_statusline_post_with_only_the_model_is_kept(tmp_path: Path) -> None:
    docs = _workspace(tmp_path, None)
    tracker = _tracker(docs, tmp_path)
    _session(tracker, "s-1", "claude", "claude-sonnet-5-5")
    assert tracker.snapshot()["session"]["model"] == "claude-sonnet-5-5"
    tracker.ingest({"hook_event_name": "Statusline", "session_id": "s-1", "agent": "claude",
                    "model": {"id": "claude-opus-5-5"}})
    assert tracker.snapshot()["session"]["model"] == "claude-opus-5-5", "a switch replaces it"


def test_the_state_route_warns_about_a_live_claude_session_off_the_pin(tmp_path: Path) -> None:
    docs = _workspace(tmp_path, '{"model": "opus"}')
    tracker = _tracker(docs, tmp_path)
    _session(tracker, "s-1", "claude", "claude-sonnet-5-5")
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == "runs claude-sonnet-5-5; this repo pins opus"


def test_no_warning_on_the_pin_for_codex_or_after_the_session_ended(tmp_path: Path) -> None:
    docs = _workspace(tmp_path, '{"model": "opus"}')
    tracker = _tracker(docs, tmp_path)
    _session(tracker, "s-1", "claude", "claude-opus-5-5")
    assert _state(docs, tracker)["session"]["model_warning"] is None

    tracker = _tracker(docs, tmp_path / "codex")
    (tmp_path / "codex").mkdir()
    _session(tracker, "c-1", "codex", "gpt-6")
    assert _state(docs, tracker)["session"]["model_warning"] is None

    tracker = _tracker(docs, tmp_path / "ended")
    (tmp_path / "ended").mkdir()
    _session(tracker, "s-2", "claude", "claude-sonnet-5-5")
    tracker.ingest({"hook_event_name": "SessionEnd", "session_id": "s-2", "agent": "claude"})
    state = _state(docs, tracker)
    for key in ("session", "last_session"):
        sess = state.get(key)
        assert not (isinstance(sess, dict) and sess.get("model_warning")), key


def test_no_pin_or_an_unreadable_settings_file_has_no_warning(tmp_path: Path) -> None:
    for name, settings in (("none", None), ("nopin", '{"hooks": {}}'), ("broken", "{not json")):
        root = tmp_path / name
        root.mkdir()
        docs = _workspace(root, settings)
        tracker = _tracker(docs, root)
        _session(tracker, "s-1", "claude", "claude-sonnet-5-5")
        assert _state(docs, tracker)["session"]["model_warning"] is None, name


def test_the_pin_is_read_again_when_the_settings_change(tmp_path: Path) -> None:
    docs = _workspace(tmp_path, '{"model": "opus"}')
    reader = model_pin.PinReader(tmp_path)
    assert reader.pin() == "opus"
    (tmp_path / ".claude" / "settings.json").write_text('{"model": "claude-sonnet-5-5"}', encoding="utf-8")
    assert reader.pin() == "claude-sonnet-5-5"


# ---- the model the cockpit's settings chose (FEAT-0187 / TST-0122) ----------


def test_a_session_on_the_chosen_model_has_no_warning() -> None:
    # Opus in a repo pinned to fable, with Opus chosen for the terminal.
    assert model_pin.warning("claude", "claude-opus-5-5[1m]", "fable", "opus") is None
    assert model_pin.warning("claude", "Opus 5.5", "fable", "opus") is None
    assert model_pin.warning("claude", "claude-fable-5", "opus", "fable") is None
    # The same session with nothing chosen: the warning names Opus and the pin.
    assert model_pin.warning("claude", "claude-opus-5-5", "fable", None) == {
        "model": "claude-opus-5-5", "pin": "fable", "text": "runs claude-opus-5-5; this repo pins fable"}
    # Opus chosen, but the session runs Sonnet: the warning shows.
    assert model_pin.warning("claude", "claude-sonnet-5-5", "fable", "opus") == {
        "model": "claude-sonnet-5-5", "pin": "fable", "text": "runs claude-sonnet-5-5; this repo pins fable"}
    # A choice never gives Codex a warning, nor a repo without a pin one.
    assert model_pin.warning("codex", "gpt-6", "fable", "opus") is None
    assert model_pin.warning("claude", "claude-sonnet-5-5", None, "opus") is None


def test_the_chosen_model_is_read_from_the_file_and_only_fable_or_opus_counts(tmp_path: Path) -> None:
    chosen = tmp_path / "main-model"
    assert model_pin.chosen_model(None) is None
    assert model_pin.chosen_model("") is None
    assert model_pin.chosen_model(chosen) is None, "no file"
    for text, want in (("opus\n", "opus"), ("fable", "fable"), ("", None), ("\n", None),
                       ("sonnet\n", None), ("project\n", None), ("Opus\n", None)):
        chosen.write_text(text, encoding="utf-8")
        assert model_pin.chosen_model(chosen) == want, repr(text)
    chosen.write_bytes(b"\xff\xfe")
    assert model_pin.chosen_model(chosen) is None, "bytes that are not text"
    assert model_pin.chosen_model(tmp_path) is None, "a folder"


def test_the_state_route_follows_the_file_the_app_names(tmp_path: Path, monkeypatch) -> None:
    docs = _workspace(tmp_path, '{"model": "fable"}')
    chosen = tmp_path / "instrument" / "main-model"
    chosen.parent.mkdir()
    monkeypatch.setenv("COCKPIT_MAIN_MODEL_FILE", str(chosen))
    tracker = _tracker(docs, tmp_path)
    _session(tracker, "s-1", "claude", "claude-opus-5-5")
    want = "runs claude-opus-5-5; this repo pins fable"
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == want, "no file: as before"
    chosen.write_text("", encoding="utf-8")
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == want, "an empty file: as before"
    chosen.write_text("sonnet\n", encoding="utf-8")
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == want, "an unknown value: as before"
    chosen.write_text("opus\n", encoding="utf-8")
    assert _state(docs, tracker)["session"]["model_warning"] is None, "Opus chosen, the session runs Opus"
    _session(tracker, "s-1", "claude", "claude-sonnet-5-5")
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == "runs claude-sonnet-5-5; this repo pins fable"


def test_a_sidecar_started_without_the_path_warns_as_before(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.delenv("COCKPIT_MAIN_MODEL_FILE", raising=False)
    docs = _workspace(tmp_path, '{"model": "fable"}')
    tracker = _tracker(docs, tmp_path)
    _session(tracker, "s-1", "claude", "claude-opus-5-5")
    assert _state(docs, tracker)["session"]["model_warning"]["text"] == "runs claude-opus-5-5; this repo pins fable"
