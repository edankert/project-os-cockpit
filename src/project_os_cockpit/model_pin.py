"""Whether a Claude session runs the model its repo pins (FEAT-0162 / TASK-0687).

project-os's plugin warns above the Claude prompt when a session runs a model
other than `model` in the repo's `.claude/settings.json` (HC-011). The strip
above the cockpit's terminal repeats that warning beside the rest of the
project's state, so the two must agree on what counts as the pinned model.
The rules here are the plugin's (`modelKey` and `honoursPin` in
`tools/adapters/claude-code/plugin/hooks/register.ts`), and
`tests/test_model_pin.py` runs the plugin's own cases against them.

A repo with no pin, or a settings file that cannot be read, has no warning.

The cockpit's settings can choose the model of every cockpit terminal
(FEAT-0187). The plugin then shows no warning when `ANTHROPIC_MODEL` is set and
the session runs that model. The sidecar cannot see a terminal's environment,
so the app hands it the path of the file it writes the choice to
(`COCKPIT_MAIN_MODEL_FILE`), and `chosen_model` reads it each time the warning
is worked out. A session on the chosen model, compared the way `honours_pin`
compares a model with a pin, has no warning. With no path, no file, an empty
file or a value other than `fable` or `opus`, the warning is as before.
"""

from __future__ import annotations

import json
import re
import threading
from pathlib import Path
from typing import Any


def model_key(name: str) -> str:
    """One spelling for a model name: lower case, no `claude-` prefix, no date
    or context suffix (`[1m]` or `(1M context)`). `Opus 5.5` and
    `claude-opus-5-5[1m]` both become `opus-5-5`."""
    key = name.strip().lower()
    key = re.sub(r"\s*\([^)]*\)$", "", key)
    key = re.sub(r"\[[^\]]*\]$", "", key)
    key = re.sub(r"^claude[- ]", "", key)
    key = re.sub(r"[ .]", "-", key)
    return re.sub(r"-\d{8}$", "", key)


def honours_pin(model: str, pin: str) -> bool:
    """Whether a session's model honours the pin. A pin that names only a
    family (`opus`) is honoured by any model of that family; `default` by any
    model; `opusplan` by Opus or Sonnet, since it switches between them."""
    m = model_key(model)
    p = model_key(pin)
    if not m or not p or p == "default":
        return True
    if m == p:
        return True
    family = m.split("-")[0]
    if p == "opusplan":
        return family in ("opus", "sonnet")
    return bool(re.fullmatch(r"[a-z]+", p)) and family == p


#: The models the cockpit's main-model setting can choose (FEAT-0187).
CHOSEN_MODELS = ("fable", "opus")


def chosen_model(path: str | Path | None) -> str | None:
    """The model the cockpit's settings chose for its terminals, read from the
    file at `path`: `fable`, `opus`, or None when there is no path, no
    readable file, or any other value."""
    if not path:
        return None
    try:
        value = Path(path).read_text(encoding="utf-8").strip()
    except (OSError, ValueError):
        return None
    return value if value in CHOSEN_MODELS else None


class PinReader:
    """The repo's pin, read again only when `.claude/settings.json` changes."""

    def __init__(self, project_root: Path) -> None:
        self.path = Path(project_root) / ".claude" / "settings.json"
        self._lock = threading.Lock()
        self._key: tuple[int, int] | None = None
        self._pin: str | None = None

    def pin(self) -> str | None:
        try:
            st = self.path.stat()
        except OSError:
            return None
        key = (st.st_mtime_ns, st.st_size)
        with self._lock:
            if key == self._key:
                return self._pin
        try:
            value = json.loads(self.path.read_text(encoding="utf-8")).get("model")
        except (OSError, ValueError, AttributeError):
            value = None
        pin = value.strip() if isinstance(value, str) and value.strip() else None
        with self._lock:
            self._key, self._pin = key, pin
        return pin


def warning(agent: Any, model: Any, pin: str | None,
            chosen: str | None = None) -> dict[str, str] | None:
    """`{"model", "pin", "text"}` when a Claude session runs a model the pin
    does not allow; otherwise None. The pin is Claude's, so another agent
    never has a warning. `chosen` is the model the cockpit's settings chose
    for its terminals (`chosen_model`); a session on it has no warning."""
    if agent != "claude" or not isinstance(model, str) or not model.strip() or not pin:
        return None
    if honours_pin(model, pin):
        return None
    if chosen and honours_pin(model, chosen):
        return None
    return {"model": model, "pin": pin, "text": f"runs {model}; this repo pins {pin}"}
