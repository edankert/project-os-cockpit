"""The commits not pushed, grouped by feature (FEAT-0168 / TASK-0712).

Each test builds a repository with an upstream, a handful of notes and some
commits not pushed, and reads ``/api/cockpit/unpushed``'s payload:

- a commit naming a feature goes to it;
- a commit naming only a task goes to the task's parent feature;
- a commit naming two features goes to the first, and a named feature wins
  over a named task;
- a commit naming only an issue, a change note or nothing is "no feature",
  and so is one naming an ID no note carries;
- each group carries the feature's ID, title, commit count and latest
  subject, newest first with "no feature" last, and the payload the total;
- a repository with no upstream answers with the total unknown, not zero.
"""

from __future__ import annotations

import subprocess
from pathlib import Path

from project_os_cockpit import git_state, unpushed
from project_os_cockpit.index import Index


def _git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True, text=True, check=True,
    ).stdout.strip()


def _init(repo: Path) -> None:
    repo.mkdir(parents=True, exist_ok=True)
    subprocess.run(["git", "init", "-q", "--initial-branch=main", str(repo)], check=True)
    for key, value in (("user.email", "t@e.st"), ("user.name", "T"),
                       ("commit.gpgsign", "false")):
        _git(repo, "config", key, value)


def _note(repo: Path, rel: str, note_type: str, note_id: str, title: str, extra: str = "") -> None:
    path = repo / "docs" / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f'---\ntype: "[[{note_type}]]"\nid: {note_id}\ntitle: "{title}"\nstatus: doing\n{extra}---\n\n# {title}\n',
        encoding="utf-8",
    )


def _commit(repo: Path, subject: str) -> None:
    n = len(list((repo / "work").glob("*"))) if (repo / "work").exists() else 0
    (repo / "work").mkdir(exist_ok=True)
    (repo / "work" / f"{n}.txt").write_text(subject, encoding="utf-8")
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", subject)


def _repo(tmp_path: Path, *, upstream: bool = True) -> Path:
    repo = tmp_path / "repo"
    _init(repo)
    _note(repo, "features/a/FEAT-0001-Alpha.md", "feature", "FEAT-0001", "Alpha")
    _note(repo, "features/b/FEAT-0002-Beta.md", "feature", "FEAT-0002", "Beta")
    _note(repo, "features/b/plan/tasks/TASK-0001-Beta-Task.md", "task", "TASK-0001", "A task of Beta",
          'parent: "[[FEAT-0002-Beta]]"\n')
    # The issue has a parent feature, and still counts as no feature: decision
    # 3 maps a task to its feature and nothing else.
    _note(repo, "issues/ISS-0001-Loose.md", "issue", "ISS-0001", "An issue of Alpha",
          'parent: "[[FEAT-0001-Alpha]]"\n')
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "the notes")
    if upstream:
        bare = tmp_path / "repo.git"
        subprocess.run(["git", "init", "-q", "--bare", str(bare)], check=True)
        _git(repo, "remote", "add", "origin", str(bare))
        _git(repo, "push", "-q", "-u", "origin", "main")
    else:
        _git(repo, "remote", "add", "origin", "https://github.com/example/x.git")
    return repo


def _payload(repo: Path) -> dict:
    git_state.clear_cache()
    return unpushed.unpushed_payload(repo, Index.build(repo / "docs"), fresh=True)


def _groups(payload: dict) -> list[tuple[str, int, str]]:
    return [(g["id"], g["count"], g["subject"]) for g in payload["groups"]]


def test_a_commit_naming_a_feature_goes_to_it(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _commit(repo, "FEAT-0001: the first piece of Alpha")
    _commit(repo, "CHG-20261027 FEAT-0001: the second piece of Alpha")
    p = _payload(repo)
    assert p["total"] == 2
    assert _groups(p) == [("FEAT-0001", 2, "CHG-20261027 FEAT-0001: the second piece of Alpha")]
    g = p["groups"][0]
    assert (g["title"], g["rel"]) == ("Alpha", "features/a/FEAT-0001-Alpha.md")
    assert g["sha"] and g["when"]


def test_a_commit_naming_only_a_task_goes_to_its_parent_feature(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _commit(repo, "TASK-0001: a piece of Beta")
    assert _groups(_payload(repo)) == [("FEAT-0002", 1, "TASK-0001: a piece of Beta")]


def test_two_features_count_under_the_first_and_a_feature_wins_over_a_task(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _commit(repo, "FEAT-0002 FEAT-0001: both, Beta first")
    _commit(repo, "TASK-0001 FEAT-0001: a Beta task, but Alpha is the feature named")
    assert _groups(_payload(repo)) == [
        ("FEAT-0001", 1, "TASK-0001 FEAT-0001: a Beta task, but Alpha is the feature named"),
        ("FEAT-0002", 1, "FEAT-0002 FEAT-0001: both, Beta first"),
    ]


def test_an_issue_a_change_note_or_nothing_is_no_feature_and_comes_last(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _commit(repo, "ISS-0001: fixes the loose issue")
    _commit(repo, "FEAT-0001: a piece of Alpha")
    _commit(repo, "CHG-20261027: Records the commit in the change note.")
    _commit(repo, "FEAT-9999 TASK-9999: IDs no note carries")
    _commit(repo, "a commit that names nothing")
    p = _payload(repo)
    assert p["total"] == 5
    assert _groups(p) == [
        ("FEAT-0001", 1, "FEAT-0001: a piece of Alpha"),
        ("", 4, "a commit that names nothing"),
    ]
    none = p["groups"][-1]
    assert (none["title"], none["rel"]) == ("", None)


def test_newest_feature_first_and_nothing_to_push_is_zero_groups(tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    assert (_payload(repo)["total"], _payload(repo)["groups"]) == (0, [])
    _commit(repo, "FEAT-0001: Alpha")
    _commit(repo, "FEAT-0002: Beta")
    _commit(repo, "FEAT-0001: Alpha again")
    _commit(repo, "TASK-0001: Beta again")
    assert [g["id"] for g in _payload(repo)["groups"]] == ["FEAT-0002", "FEAT-0001"]


def test_no_upstream_is_an_unknown_total_not_zero(tmp_path: Path) -> None:
    """A real remote and a branch tracking nothing: `rev-list @{u}..HEAD`
    cannot run, so how many commits are not pushed is not known."""
    repo = _repo(tmp_path, upstream=False)
    _commit(repo, "FEAT-0001: Alpha")
    p = _payload(repo)
    assert p["total"] is None
    assert p["groups"] == []
    assert p["kind"] == "backup"


def test_the_route_serves_it_without_a_cache_of_its_own() -> None:
    """A push moves the upstream and leaves HEAD where it was, so the route
    must not cache on HEAD the way /api/cockpit/commits does; `fresh=1`
    declines git_state's own reading."""
    src = (Path(__file__).resolve().parents[1] / "src" / "project_os_cockpit" / "server.py").read_text(encoding="utf-8")
    i = src.index('if path == "/api/cockpit/unpushed":')
    block = src[i:src.index("return", i)]
    assert "unpushed.unpushed_payload(" in block
    assert 'fresh=(params.get("fresh") or [""])[0] == "1"' in block
    assert "_cache" not in block
