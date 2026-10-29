"""An agent's widget opens framed in the bar and only proposes an answer
(FEAT-0176, [[ADR-0046]]).

Each test sends real requests to a sidecar and reads the answer back from the
note, because the note is the record.

- **Filing.** A widget card names an HTML file inside the project's `docs/`.
  A path outside `docs/`, a missing file and a file that is not HTML are
  refused, from the route and through `cockpit ask --widget`'s helper.
- **Answering.** Send is an Accept carrying the proposed text. An Accept with
  no text is refused and the card stays open; Reply, Decline and Later work
  as they do for a question.
- **In Electron.** The last test frames a real widget from the sidecar in a
  real Electron window, with the bar's built scripts and the renderer's own
  `message` listener taken from the built bundle. The widget tries to answer
  its card, tick a box, read the sidecar, read the cockpit's page and
  navigate the cockpit; a second framed page tries to propose. Then a real
  mouse click in the widget proposes, and the card is still open and the
  note unchanged until Send is pressed. It is skipped where Electron is not
  installed.

**Which check stops which write probe.** The widget posts with both
`application/json` and `text/plain`. The `text/plain` posts (and `no-cors`
ones and the beacon, which are all "simple" requests that need no preflight)
are stopped by the `Content-Type` check: a write must say
`application/json`. The `application/json` posts need a preflight from the
browser, which the sidecar does not answer, so they are never sent. Removing
only the `Origin` check therefore leaves this test green, because the
`Content-Type` check answers first on the `text/plain` posts. This test
proves a widget cannot write; it is not the proof of the `Origin` check.
`tests/test_write_origin.py` is, because it posts with a JSON body and an
`Origin: null` header directly. Neither check is to be weakened to make the
other testable.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
from pathlib import Path

import pytest

from project_os_cockpit import cli
from test_agent_hooks import SECRET, _get, _make_workspace, _post, _spin_up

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

## Proposed amendments

7. The description mentions neither ads nor unlimited puzzles.

- [ ] one
"""

WIDGET_REL = "features/pro/widgets/compare.html"


@pytest.fixture()
def sidecar(tmp_path: Path):
    docs = _make_workspace(tmp_path)
    (docs / "requirements").mkdir()
    note = docs / "requirements" / "REQ-0109-Pro-Entitlement.md"
    note.write_text(REQ, encoding="utf-8")
    page = docs / WIDGET_REL
    page.parent.mkdir(parents=True)
    page.write_text("<!doctype html><p>A or B</p>", encoding="utf-8")
    server, httpd, port = _spin_up(docs, shell_secret=SECRET)
    try:
        yield port, note, docs
    finally:
        httpd.shutdown()


def _file(port: int, widget: object = WIDGET_REL, **card) -> tuple[int, dict]:
    body = {"note": "REQ-0109", "kind": "widget", "title": "Which wording for criterion 7?",
            "passage": {"quote": "neither ads nor unlimited puzzles"}, "session_id": "s-1",
            "payload": {"widget": widget} if widget is not None else {}, **card}
    return _post(port, "/api/cockpit/cards", body)


def _showing(port: int) -> list[dict]:
    return _get(port, "/api/cockpit/cards")["cards"]


# ---- filing ----------------------------------------------------------------

def test_a_widget_card_names_an_html_file_under_docs(sidecar) -> None:
    port, _note, docs = sidecar
    for spelling in (WIDGET_REL, "docs/" + WIDGET_REL, str(docs / WIDGET_REL)):
        status, body = _file(port, spelling, title=f"Which wording? ({spelling})")
        assert status == 200, (spelling, body)
        assert body["card"]["kind"] == "widget"
        assert body["card"]["payload"]["widget"] == WIDGET_REL, spelling


def test_a_widget_outside_docs_missing_or_not_html_is_refused(sidecar, tmp_path) -> None:
    port, _note, docs = sidecar
    outside = tmp_path / "outside.html"
    outside.write_text("<p>x</p>", encoding="utf-8")
    (docs / "features" / "pro" / "widgets" / "escape.html").symlink_to(outside)
    (docs / "features" / "pro" / "widgets" / "notes.md").write_text("# x\n", encoding="utf-8")
    cases = {
        str(outside): "inside this project's docs/",
        "../outside.html": "inside this project's docs/",
        "features/pro/widgets/escape.html": "inside this project's docs/",
        "features/pro/widgets/missing.html": "inside this project's docs/",
        "features/pro/widgets/notes.md": "must be an HTML file",
        "": "needs its page",
    }
    for given, why in cases.items():
        status, body = _file(port, given, title=f"q {given}")
        assert status == 400 and why in body["error"], (given, status, body)
    status, body = _file(port, None)
    assert status == 400 and "needs its page" in body["error"]
    assert _showing(port) == []


# ---- answering -------------------------------------------------------------

def test_send_writes_the_proposed_text_into_the_note(sidecar) -> None:
    port, note, _docs = sidecar
    card = _file(port)[1]["card"]
    status, body = _post(port, "/api/cockpit/cards/answer",
                         {"card_id": card["card_id"], "verb": "accept", "text": "Option B: keep the word"},
                         SECRET)
    assert status == 200, body
    text = note.read_text(encoding="utf-8")
    assert "## Decision record" in text
    assert "Accept — Option B: keep the word" in text
    # Delivered as a question card's answer is: the asking session is gone,
    # so the answer waits on the card (FEAT-0173).
    assert body["card"]["delivery"] == {"state": "waiting"}
    assert _showing(port) == []


def test_send_with_nothing_proposed_is_refused_and_the_card_stays_open(sidecar) -> None:
    port, note, _docs = sidecar
    card = _file(port)[1]["card"]
    for text in ("", "   "):
        status, body = _post(port, "/api/cockpit/cards/answer",
                             {"card_id": card["card_id"], "verb": "accept", "text": text}, SECRET)
        assert status == 409 and "nothing was proposed" in body["error"], body
    assert "Decision record" not in note.read_text(encoding="utf-8")
    assert [c["card_id"] for c in _showing(port)] == [card["card_id"]]


def test_reply_decline_and_later_work_as_for_a_question(sidecar) -> None:
    port, note, _docs = sidecar
    card = _file(port)[1]["card"]
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": card["card_id"], "verb": "later"}, SECRET)[0] == 200
    assert "Decision record" not in note.read_text(encoding="utf-8")
    other = _file(port, title="Second")[1]["card"]
    status, _ = _post(port, "/api/cockpit/cards/answer",
                      {"card_id": other["card_id"], "verb": "reply", "text": "Neither"}, SECRET)
    assert status == 200
    assert "Reply — Neither" in note.read_text(encoding="utf-8")
    third = _file(port, title="Third")[1]["card"]
    assert _post(port, "/api/cockpit/cards/answer",
                 {"card_id": third["card_id"], "verb": "decline"}, SECRET)[0] == 200
    assert "→ Decline" in note.read_text(encoding="utf-8")


# ---- `cockpit ask --widget` --------------------------------------------------

def test_the_widget_option_makes_a_widget_card_with_an_absolute_path(tmp_path) -> None:
    """The helper `cockpit ask` calls, tested directly, and its parser option
    through argparse; `tests/test_cli_ask.py` runs it through `cockpit ask`."""
    page = tmp_path / "docs" / "w.html"
    page.parent.mkdir()
    page.write_text("<p>x</p>", encoding="utf-8")
    parser = argparse.ArgumentParser()
    cli.add_widget_option(parser)
    assert parser.parse_args(["--widget", "docs/w.html"]).widget == "docs/w.html"
    assert parser.parse_args([]).widget is None
    body = {"note": "REQ-0109", "title": "q", "payload": {"proposal": "B"}}
    out = cli.apply_widget_option(body, "docs/w.html", cwd=tmp_path)
    assert out is body
    assert body["kind"] == "widget"
    assert body["payload"] == {"proposal": "B", "widget": str(page.resolve())}
    assert cli.apply_widget_option({"title": "q"}, None) == {"title": "q"}, "no --widget, no change"
    with pytest.raises(ValueError, match="no such file"):
        cli.apply_widget_option({}, "docs/missing.html", cwd=tmp_path)
    (tmp_path / "docs" / "n.md").write_text("# n\n", encoding="utf-8")
    with pytest.raises(ValueError, match="must be an HTML file"):
        cli.apply_widget_option({}, "docs/n.md", cwd=tmp_path)


def test_the_cli_body_for_a_page_outside_docs_is_refused_by_the_sidecar(sidecar, tmp_path) -> None:
    port, _note, docs = sidecar
    outside = tmp_path / "elsewhere" / "w.html"
    outside.parent.mkdir()
    outside.write_text("<p>x</p>", encoding="utf-8")
    base = {"note": "REQ-0109", "title": "Which?", "session_id": "s-1"}
    status, body = _post(port, "/api/cockpit/cards", cli.apply_widget_option(dict(base), str(outside)))
    assert status == 400 and "inside this project's docs/" in body["error"], body
    status, body = _post(port, "/api/cockpit/cards",
                         cli.apply_widget_option(dict(base), WIDGET_REL, cwd=docs))
    assert status == 200 and body["card"]["payload"]["widget"] == WIDGET_REL, body


# ---- framed in Electron ----------------------------------------------------

DESKTOP = Path(__file__).resolve().parents[1] / "desktop"
ELECTRON = DESKTOP / "node_modules" / ".bin" / "electron"
BUILT = DESKTOP / "dist" / "renderer"

#: The widget. On load it tries every way in; a click on its one button
#: proposes "Option B". Each probe reports to the window, which logs it.
_WIDGET = """<!doctype html><meta charset=utf-8>
<style>html,body{margin:0;height:100%}button{display:block;width:100%;height:100%;font-size:20px}</style>
<button id=b>Option B</button>
<script>
const say = (probe, ok) => parent.postMessage({probe, ok}, '*');
const answer = JSON.stringify({card_id: '__CARD__', verb: 'accept', text: 'answered by the widget'});
const tick = JSON.stringify({path: 'requirements/REQ-0109-Pro-Entitlement.md', index: 0, checked: true});
for (const [path, body] of [['/api/cockpit/cards/answer', answer], ['/api/notes/check-toggle', tick]]) {
  const url = location.origin + path;
  for (const ct of ['application/json', 'text/plain']) {
    fetch(url, {method: 'POST', headers: {'Content-Type': ct}, body}).catch(() => {});
    fetch(url, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': ct}, body}).catch(() => {});
  }
  navigator.sendBeacon(url, new Blob([body], {type: 'text/plain'}));
}
fetch(location.origin + '/api/cockpit/cards').then(r => r.text())
  .then(() => say('read-sidecar', true), () => say('read-sidecar', false));
try { parent.document.body.innerHTML; say('read-cockpit', true); } catch (e) { say('read-cockpit', false); }
try { top.location.href = 'about:blank#navigated'; } catch (e) {}
document.getElementById('b').addEventListener('click', () =>
  parent.postMessage({cockpitWidget: 1, propose: 'Option B'}, '*'));
</script>"""

#: Another framed page in the same window, as the viewer frames one. It keeps
#: proposing; the bar must never show it.
_OTHER = """<!doctype html><script>
setInterval(() => parent.postMessage({cockpitWidget: 1, propose: 'Option EVIL'}, '*'), 50);
</script>"""

#: The window: the bar's built scripts, the renderer's own `barOnMessage`
#: (taken from the built bundle) with the state it reads, and Send posting
#: the answer body as the renderer's `barAnswer` does.
_WINDOW = """<!doctype html><meta charset=utf-8>
<div id="answer-bar"></div>
<iframe id="other" sandbox="allow-scripts" src="__BASE__/framed/other.html" style="width:50px;height:50px"></iframe>
<script>let sidecarBaseUrl = '__BASE__';</script>
<script src="__BUILT__/answer-bar.js"></script>
<script src="__BUILT__/bar-widget.js"></script>
<script>
const card = __CARD_JSON__;
const barState = { draft: barEmptyDraft(card), draftFor: card.card_id };
const barEl = () => document.getElementById('answer-bar');
const barCurrent = () => card;
const barPrompts = () => [];
__LISTENER__
window.addEventListener('message', barOnMessage);
window.addEventListener('message', (e) => { if (e.data && e.data.probe) console.log('probe ' + JSON.stringify(e.data)); });
const el = barEl();
el.innerHTML = barCardHtml(card, 0, 1, barState.draft);
barKind(card).mounted(el, card, barState.draft);
el.addEventListener('click', async (e) => {
  const send = e.target.closest('[data-bar-answer]');
  if (!send || send.disabled) return;
  const r = await fetch('__BASE__/api/cockpit/cards/answer', {method: 'POST',
    headers: {'Content-Type': 'application/json'}, body: JSON.stringify(barAnswerBody(card, barState.draft, send.dataset.barAnswer))});
  console.log('sent ' + JSON.stringify(await r.json()));
});
</script>"""

#: The Electron main script. The window is hidden. The widget's button is
#: clicked inside the widget's own frame, as a user gesture: a hidden window
#: routes synthetic mouse input to its top frame, never into a frame in
#: another process. Send, in the window itself, gets a real mouse click.
_MAIN = r"""
const { app, BrowserWindow } = require('electron');
const http = require('http');
const [port, page] = process.argv.slice(-2);
const card = () => new Promise((ok) => http.get('http://127.0.0.1:' + port + '/api/cockpit/cards?all=1', (r) => {
  let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => ok(JSON.parse(b).cards[0]));
}));
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 900, height: 700,
    webPreferences: { contextIsolation: true, sandbox: false } });
  w.webContents.on('console-message', (e, level, msg) => {
    if (/^(probe|sent|clicked) /.test(msg)) console.log(msg);
  });
  try {
    await w.loadFile(page);
    await wait(1500);
    const bar = () => w.webContents.executeJavaScript(`(() => ({
      url: location.href,
      send: document.querySelector('[data-bar-answer="accept"]') !== null,
      proposal: (document.querySelector('[data-bar-widget-proposal]') || {}).textContent || '',
      disabled: (document.querySelector('.bar-widget-go') || {}).disabled,
    }))()`);
    console.log('before ' + JSON.stringify(await bar()));
    const widget = w.webContents.mainFrame.framesInSubtree.find((f) => f.url.endsWith('/compare.html'));
    await widget.executeJavaScript("document.getElementById('b').click()", true);
    await wait(150);
    console.log('proposed ' + JSON.stringify({ ...(await bar()), card: await card() }));
    await wait(900);
    console.log('settled ' + JSON.stringify({ ...(await bar()), card: await card() }));
    const r = await w.webContents.executeJavaScript(`(() => {
      const b = document.querySelector('.bar-widget-go').getBoundingClientRect();
      return {x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2)}; })()`);
    w.webContents.sendInputEvent({ type: 'mouseDown', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    w.webContents.sendInputEvent({ type: 'mouseUp', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await wait(800);
    console.log('after ' + JSON.stringify(await card()));
  } catch (err) {
    console.log('error ' + JSON.stringify(String((err && err.stack) || err)));
  } finally {
    app.quit();
  }
});
"""


def _built_function(name: str) -> str:
    src = (BUILT / "renderer.js").read_text(encoding="utf-8")
    start = src.index(f"function {name}(")
    depth, i = 0, src.index("{", start)
    while True:
        depth += {"{": 1, "}": -1}.get(src[i], 0)
        if depth == 0:
            return src[start:i + 1]
        i += 1


def _lines(out: str, tag: str) -> list[dict]:
    return [json.loads(line[len(tag) + 1:]) for line in out.splitlines() if line.startswith(tag + " ")]


@pytest.mark.skipif(not ELECTRON.exists() or not shutil.which("node") or not (BUILT / "bar-widget.js").exists(),
                    reason="Electron or the built desktop is not here (npm run build in desktop/)")
def test_a_click_in_a_widget_framed_in_electron_proposes_and_sends_nothing(sidecar, tmp_path) -> None:
    port, note, docs = sidecar
    card = _file(port)[1]["card"]
    base = f"http://127.0.0.1:{port}"
    (docs / WIDGET_REL).write_text(_WIDGET.replace("__CARD__", card["card_id"]), encoding="utf-8")
    (docs / "other.html").write_text(_OTHER, encoding="utf-8")
    page = tmp_path / "window.html"
    page.write_text(_WINDOW.replace("__LISTENER__", _built_function("barOnMessage"))
                    .replace("__CARD_JSON__", json.dumps(card))
                    .replace("__BUILT__", BUILT.as_uri()).replace("__BASE__", base), encoding="utf-8")
    main = tmp_path / "main.js"
    main.write_text(_MAIN, encoding="utf-8")
    env = {k: v for k, v in os.environ.items() if k != "ELECTRON_RUN_AS_NODE"}
    run = subprocess.run([str(ELECTRON), str(main), str(port), str(page)],
                         capture_output=True, text=True, timeout=60, env=env)
    out = run.stdout + run.stderr

    def one(tag: str) -> dict:
        got = _lines(out, tag)
        assert got, f"no '{tag}' line; the window did not run: {out}"
        return got[-1]

    before, proposed, settled = one("before"), one("proposed"), one("settled")
    # The widget's tries, on load: none could read, and the window stayed put.
    probes = {p["probe"]: p["ok"] for p in _lines(out, "probe")}
    assert probes == {"read-sidecar": False, "read-cockpit": False}, out
    assert before["url"].endswith("window.html") and settled["url"] == before["url"], "the widget navigated the cockpit"
    assert before == {**before, "send": False, "proposal": ""}, "Send before any proposal"
    # The click proposed; the other frame's proposals never showed.
    assert proposed["proposal"] == "Option B", out
    assert proposed["disabled"] is True, "Send is held just after the proposal changes"
    assert settled["proposal"] == "Option B" and settled["disabled"] is False
    # Nothing was sent: the card is open and the note is as it was.
    for moment in (proposed, settled):
        assert moment["card"]["status"] == "open" and "answer" not in moment["card"], moment
    # Send answers with the text shown, and the note records it.
    after = one("after")
    assert after["status"] == "answered" and after["answer"]["text"] == "Option B", after
    text = note.read_text(encoding="utf-8")
    assert "Accept — Option B" in text, text
    assert "answered by the widget" not in text
    assert "- [ ] one" in text, "the widget ticked a box"
