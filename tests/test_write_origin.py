"""A write sent by a page in a frame, or on another site, is refused
([[TASK-0753]], [[ISS-0301]]).

**The hole.** The sidecar's write gate asked only where a request came from,
and a page the cockpit's viewer frames comes from this Mac. The `Content-Type`
guard (TASK-0632) closed the requests a browser sends without asking first,
but a page could still send `text/plain` with `mode: 'no-cors'`: the browser
cannot show it the reply, and the write happens anyway.

**The check.** A browser names the page behind a POST in `Origin`. A
sandboxed frame sends `null`, another site sends its own origin, and both are
refused before the body is read. The cockpit's window (loaded from `file://`),
Node's `fetch`, Python and curl send no `Origin` at all, and the sidecar's own
page sends one that matches `Host`; those still write.

The last test frames a real page in a real Electron window and has it try
every way in; it is skipped where Electron is not installed.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import threading
import urllib.error
import urllib.request
from http import HTTPStatus
from pathlib import Path

import pytest

from project_os_cockpit.server import (
    DocsServer,
    _NoDNSThreadingHTTPServer,
    _make_handler,
)
from test_remote_peer_refusal import _post_routes  # noqa: E402

NOTE = "notes/boxes.md"
BOXES = "# Boxes\n\n- [ ] one\n- [ ] two\n"


@pytest.fixture()
def sidecar(tmp_path: Path):
    root = tmp_path / "proj"
    docs = root / "docs"
    (docs / "notes").mkdir(parents=True)
    (docs / "README.md").write_text("# Hi\n", encoding="utf-8")
    (docs / NOTE).write_text(BOXES, encoding="utf-8")
    (root / "SNAPSHOT.yaml").write_text("version: 1\n", encoding="utf-8")
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    httpd = _NoDNSThreadingHTTPServer(
        ("127.0.0.1", 0),
        _make_handler(server.docs_root, server.index, server.bus,
                      cockpit_state=server.cockpit_state,
                      agent_tracker=server.agent_tracker))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        yield httpd.server_address[1], docs
    finally:
        httpd.shutdown()
        httpd.server_close()


def _post(port: int, path: str, body: dict, origin: str | None,
          content_type: str = "application/json") -> tuple[int, dict]:
    headers = {"Content-Type": content_type}
    if origin is not None:
        headers["Origin"] = origin
    req = urllib.request.Request(
        f"http://127.0.0.1:{port}{path}", data=json.dumps(body).encode(),
        method="POST", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as exc:
        raw = exc.read()
        try:
            return exc.code, json.loads(raw or b"{}")
        except ValueError:
            return exc.code, {"raw": raw.decode("utf-8", "replace")}


def _tick(port: int, origin: str | None, index: int = 0) -> tuple[int, dict]:
    return _post(port, "/api/notes/check-toggle",
                 {"path": NOTE, "index": index, "checked": True}, origin)


def test_a_framed_page_cannot_tick_a_box(sidecar) -> None:
    port, docs = sidecar
    status, body = _tick(port, "null")
    assert status == int(HTTPStatus.FORBIDDEN), (status, body)
    assert "frame" in body.get("error", ""), body
    assert (docs / NOTE).read_text(encoding="utf-8") == BOXES


def test_a_page_on_another_site_cannot_tick_a_box(sidecar) -> None:
    port, docs = sidecar
    for origin in ("http://example.com", f"http://127.0.0.1:{port + 1}",
                   f"http://localhost:{port}"):
        status, _ = _tick(port, origin)
        assert status == int(HTTPStatus.FORBIDDEN), origin
    assert (docs / NOTE).read_text(encoding="utf-8") == BOXES


def test_no_origin_still_writes(sidecar) -> None:
    """The cockpit's window, Node, Python and curl send no `Origin`."""
    port, docs = sidecar
    status, body = _tick(port, None)
    assert status == 200 and body.get("ok"), (status, body)
    assert "- [x] one" in (docs / NOTE).read_text(encoding="utf-8")


def test_the_sidecars_own_page_still_writes(sidecar) -> None:
    """Its `Origin` matches the `Host` it was loaded from."""
    port, docs = sidecar
    status, body = _tick(port, f"http://127.0.0.1:{port}")
    assert status == 200 and body.get("ok"), (status, body)


def test_every_write_route_refuses_a_framed_page(sidecar) -> None:
    """Every route in the POST dispatch, guarded or not, so a new route
    cannot be added without the check."""
    port, _ = sidecar
    routes = _post_routes()
    assert len(routes) > 30, "the route enumeration is parsing nothing"
    leaked = []
    for path in sorted(routes):
        for ct in ("application/json", "text/plain"):
            status, body = _post(port, path, {"kind": "bogus"}, "null", ct)
            if status != int(HTTPStatus.FORBIDDEN) or "frame" not in body.get("error", ""):
                leaked.append((path, ct, status))
    assert not leaked, leaked


def test_a_framed_file_may_connect_only_to_its_own_server(sidecar) -> None:
    port, docs = sidecar
    (docs / "page.html").write_text("<p>hi</p>", encoding="utf-8")
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/framed/page.html", timeout=5) as resp:
        assert resp.headers.get("Content-Security-Policy") == "connect-src 'self'"


ELECTRON = Path(__file__).resolve().parents[1] / "desktop" / "node_modules" / ".bin" / "electron"

#: The Electron main script. The window is a `file://` page, as the cockpit's
#: is. It ticks box 0 itself, then frames a page from the sidecar with the
#: viewer's sandbox; that page tries box 1 with every content type a browser
#: sends, with `no-cors`, and with `sendBeacon`.
_MAIN = r"""
const { app, BrowserWindow } = require('electron');
const fs = require('fs'); const path = require('path');
const [port, dir] = process.argv.slice(-2);
const base = 'http://127.0.0.1:' + port;
app.whenReady().then(async () => {
  const page = path.join(dir, 'window.html');
  fs.writeFileSync(page, `<script>
    fetch('${base}/api/notes/check-toggle', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({path: '__NOTE__', index: 0, checked: true})})
      .then(r => r.json()).then(j => console.log('window ' + JSON.stringify(j)));
  </script><iframe sandbox="allow-scripts" src="${base}/framed/attack.html"></iframe>`);
  const w = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, sandbox: false } });
  w.webContents.on('console-message', (e, level, msg) => { if (msg.startsWith('window ')) console.log(msg); });
  await w.loadFile(page);
  setTimeout(() => app.quit(), 2500);
});
"""

_ATTACK = """<script>
const body = JSON.stringify({path: '__NOTE__', index: 1, checked: true});
const url = location.origin + '/api/notes/check-toggle';
for (const ct of ['application/json', 'text/plain', 'application/x-www-form-urlencoded',
                  'multipart/form-data; boundary=x', null]) {
  const headers = ct ? {'Content-Type': ct} : {};
  fetch(url, {method: 'POST', headers, body}).catch(() => {});
  fetch(url, {method: 'POST', mode: 'no-cors', headers, body}).catch(() => {});
}
navigator.sendBeacon(url, new Blob([body], {type: 'text/plain'}));
</script>"""


@pytest.mark.skipif(not ELECTRON.exists() or not shutil.which("node"),
                    reason="Electron is not installed in desktop/")
def test_a_page_framed_in_electron_cannot_tick_a_box(sidecar, tmp_path) -> None:
    port, docs = sidecar
    (docs / "attack.html").write_text(_ATTACK.replace("__NOTE__", NOTE), encoding="utf-8")
    main = tmp_path / "main.js"
    main.write_text(_MAIN.replace("__NOTE__", NOTE), encoding="utf-8")
    env = {k: v for k, v in os.environ.items() if k != "ELECTRON_RUN_AS_NODE"}
    out = subprocess.run([str(ELECTRON), str(main), str(port), str(tmp_path)],
                         capture_output=True, text=True, timeout=60, env=env)
    text = (docs / NOTE).read_text(encoding="utf-8")
    assert '"ok":true' in out.stdout, (
        "the window's own write did not land, so the test proves nothing: "
        + out.stdout + out.stderr)
    assert "- [x] one" in text, text
    assert "- [ ] two" in text, "a framed page ticked a box: " + text
