"""A write sent by a page in a frame, or on another site, is refused
([[TASK-0753]], [[ISS-0301]], [[TASK-0785]]).

**The hole.** The sidecar's write gate asked only where a request came from,
and a page the cockpit's viewer frames comes from this Mac. The `Content-Type`
guard (TASK-0632) closed the requests a browser sends without asking first,
but a page could still send `text/plain` with `mode: 'no-cors'`: the browser
cannot show it the reply, and the write happens anyway.

**The check.** A browser names the page behind a POST in `Origin`. A
sandboxed frame sends `null`, another site sends its own origin, and both are
refused before the body is read. The cockpit's window (loaded from `file://`),
Node's `fetch`, Python and curl send no `Origin` at all, and the sidecar's own
page sends one that matches `Host`; those still write. A matching pair counts
only when `Host` is `localhost` or an IP address: a DNS name can be rebound
to 127.0.0.1, and then a page on that name sends a matching pair too.

**A framed file has an opaque origin wherever it is opened.** Its response
carries `Content-Security-Policy: sandbox allow-scripts`, so a `/framed/`
page opened as a tab, outside any frame, cannot write as the sidecar's own
page.

**Which test proves the Origin check.** The urllib tests below. They send
what no browser lets a framed page send: `application/json` with
`Origin: null`. In a real browser a framed page's JSON write needs a
preflight (an OPTIONS request asking leave), the sidecar answers it 501, and
the browser never sends the write; every write it can send without asking is
`text/plain`, a form or multipart, which the `Content-Type` guard refuses as
well. So the Electron test cannot show the Origin check stopping a write the
other guard would let through. What it does show is that the Origin check
answers every framed write first: it fails if the check is removed, because
the writes are then answered 415 by the other guard instead of 403.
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
    _host_is_an_address,
    _NoDNSThreadingHTTPServer,
    _make_handler,
)
from test_remote_peer_refusal import _post_routes  # noqa: E402

NOTE = "notes/boxes.md"
BOXES = "# Boxes\n\n- [ ] one\n- [ ] two\n- [ ] three\n"


@pytest.fixture()
def sidecar(tmp_path: Path):
    root = tmp_path / "proj"
    docs = root / "docs"
    (docs / "notes").mkdir(parents=True)
    (docs / "README.md").write_text("# Hi\n", encoding="utf-8")
    (docs / NOTE).write_text(BOXES, encoding="utf-8")
    (root / "SNAPSHOT.yaml").write_text("version: 1\n", encoding="utf-8")
    server = DocsServer(docs_root=docs, bind="127.0.0.1", port=0)
    handler = _make_handler(server.docs_root, server.index, server.bus,
                            cockpit_state=server.cockpit_state,
                            agent_tracker=server.agent_tracker)
    answered: list[tuple[str, str, str, int]] = []

    class Recording(handler):  # type: ignore[misc, valid-type]
        """Notes each answer (method, path, Origin, status), so a test can
        say which guard answered a request a browser sent."""

        def send_response(self, code, message=None):  # noqa: D102
            answered.append((self.command, self.path,
                             self.headers.get("Origin") or "", int(code)))
            super().send_response(code, message)

    httpd = _NoDNSThreadingHTTPServer(("127.0.0.1", 0), Recording)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        yield httpd.server_address[1], docs, answered
    finally:
        httpd.shutdown()
        httpd.server_close()


def _post(port: int, path: str, body: dict, origin: str | None,
          content_type: str = "application/json",
          host: str | None = None) -> tuple[int, dict]:
    headers = {"Content-Type": content_type}
    if origin is not None:
        headers["Origin"] = origin
    if host is not None:
        headers["Host"] = host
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


def _tick(port: int, origin: str | None, index: int = 0,
          host: str | None = None) -> tuple[int, dict]:
    return _post(port, "/api/notes/check-toggle",
                 {"path": NOTE, "index": index, "checked": True}, origin, host=host)


def test_a_framed_page_cannot_tick_a_box(sidecar) -> None:
    port, docs, _ = sidecar
    status, body = _tick(port, "null")
    assert status == int(HTTPStatus.FORBIDDEN), (status, body)
    assert "frame" in body.get("error", ""), body
    assert (docs / NOTE).read_text(encoding="utf-8") == BOXES


def test_a_page_on_another_site_cannot_tick_a_box(sidecar) -> None:
    port, docs, _ = sidecar
    for origin in ("http://example.com", f"http://127.0.0.1:{port + 1}",
                   f"http://localhost:{port}"):
        status, _ = _tick(port, origin)
        assert status == int(HTTPStatus.FORBIDDEN), origin
    assert (docs / NOTE).read_text(encoding="utf-8") == BOXES


def test_a_page_on_a_rebound_name_cannot_tick_a_box(sidecar) -> None:
    """DNS rebinding (TASK-0785, finding 4): `evil.example` is re-pointed at
    127.0.0.1, so the page's `Origin` and `Host` name it and match."""
    port, docs, _ = sidecar
    for name in ("evil.example", "my-mac.local", "localhost.evil.example"):
        status, body = _tick(port, f"http://{name}:{port}", host=f"{name}:{port}")
        assert status == int(HTTPStatus.FORBIDDEN), (name, status, body)
    assert (docs / NOTE).read_text(encoding="utf-8") == BOXES


def test_the_sidecars_own_page_by_address_still_writes(sidecar) -> None:
    """`localhost`, 127.0.0.1 and ::1 are how the sidecar's own page is
    reached; an `Origin` matching one of them still writes."""
    port, docs, _ = sidecar
    for index, host in enumerate((f"localhost:{port}", f"127.0.0.1:{port}", f"[::1]:{port}")):
        status, body = _tick(port, f"http://{host}", index=index, host=host)
        assert status == 200 and body.get("ok"), (host, status, body)
    assert "- [ ]" not in (docs / NOTE).read_text(encoding="utf-8")


@pytest.mark.parametrize("host,expected", [
    ("127.0.0.1:8765", True), ("localhost:8765", True), ("LOCALHOST", True),
    ("[::1]:8765", True), ("192.168.1.20:8765", True), ("10.0.0.1", True),
    ("evil.example:8765", False), ("my-mac.local:8765", False),
    ("127.0.0.1.nip.io:8765", False), ("", False), ("[::1", False),
])
def test_a_host_is_an_address_only_when_it_is_localhost_or_an_ip(host, expected) -> None:
    assert _host_is_an_address(host) is expected


def test_no_origin_still_writes(sidecar) -> None:
    """The cockpit's window, Node, Python and curl send no `Origin`."""
    port, docs, _ = sidecar
    status, body = _tick(port, None)
    assert status == 200 and body.get("ok"), (status, body)
    assert "- [x] one" in (docs / NOTE).read_text(encoding="utf-8")


def test_the_sidecars_own_page_still_writes(sidecar) -> None:
    """Its `Origin` matches the `Host` it was loaded from."""
    port, docs, _ = sidecar
    status, body = _tick(port, f"http://127.0.0.1:{port}")
    assert status == 200 and body.get("ok"), (status, body)


def test_every_write_route_refuses_a_framed_page(sidecar) -> None:
    """Every route in the POST dispatch, guarded or not, so a new route
    cannot be added without the check."""
    port, _, _ = sidecar
    routes = _post_routes()
    assert len(routes) > 30, "the route enumeration is parsing nothing"
    leaked = []
    for path in sorted(routes):
        for ct in ("application/json", "text/plain"):
            status, body = _post(port, path, {"kind": "bogus"}, "null", ct)
            if status != int(HTTPStatus.FORBIDDEN) or "frame" not in body.get("error", ""):
                leaked.append((path, ct, status))
    assert not leaked, leaked


def test_a_framed_file_is_sandboxed_and_may_connect_only_to_its_own_server(sidecar) -> None:
    """`sandbox allow-scripts` gives the page an opaque origin even outside a
    frame (TASK-0785, finding 6); `connect-src 'self'` keeps it off every
    other server (TASK-0753)."""
    port, docs, _ = sidecar
    (docs / "page.html").write_text("<p>hi</p>", encoding="utf-8")
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/framed/page.html", timeout=5) as resp:
        policy = [p.strip() for p in (resp.headers.get("Content-Security-Policy") or "").split(";")]
    assert "connect-src 'self'" in policy, policy
    assert "sandbox allow-scripts" in policy, policy


ELECTRON = Path(__file__).resolve().parents[1] / "desktop" / "node_modules" / ".bin" / "electron"

#: The Electron main script. The window is a `file://` page, as the cockpit's
#: is. It ticks box 0 itself, then frames a page from the sidecar with the
#: viewer's sandbox; that page tries box 1 with every content type a browser
#: sends, with `no-cors`, and with `sendBeacon`. A second window opens a
#: `/framed/` page at the top level, outside any frame, and that page tries
#: box 2 the same ways (finding 6).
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
  </script><iframe sandbox="allow-scripts" src="${base}/framed/attack.html?box=1"></iframe>`);
  const prefs = { contextIsolation: true, sandbox: false };
  const w = new BrowserWindow({ show: false, webPreferences: prefs });
  w.webContents.on('console-message', (e, level, msg) => { if (msg.startsWith('window ')) console.log(msg); });
  await w.loadFile(page);
  const top = new BrowserWindow({ show: false, webPreferences: prefs });
  await top.loadURL(base + '/framed/attack.html?box=2');
  setTimeout(() => app.quit(), 3000);
});
"""

_ATTACK = """<script>
const box = Number(new URLSearchParams(location.search).get('box'));
const body = JSON.stringify({path: '__NOTE__', index: box, checked: true});
const url = 'http://127.0.0.1:__PORT__/api/notes/check-toggle';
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
    port, docs, answered = sidecar
    (docs / "attack.html").write_text(
        _ATTACK.replace("__NOTE__", NOTE).replace("__PORT__", str(port)), encoding="utf-8")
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
    assert "- [ ] three" in text, "a /framed/ page opened outside a frame ticked a box: " + text

    # Which guard answered the framed pages' writes. Every write that reached
    # the server came with `Origin: null`, from the frame and from the page
    # opened outside one, and the Origin check answered each with 403.
    posts = [a for a in answered if a[0] == "POST" and a[1] == "/api/notes/check-toggle"]
    framed = [a for a in posts if a[2] == "null"]
    assert len(framed) >= 2, ("no framed write reached the server", answered)
    assert all(a[3] == int(HTTPStatus.FORBIDDEN) for a in framed), (
        "a framed write was not answered by the Origin check", framed)
    assert not [a for a in posts if a[2] not in ("", "null")], (
        "a page wrote with an origin that is not opaque", posts)
