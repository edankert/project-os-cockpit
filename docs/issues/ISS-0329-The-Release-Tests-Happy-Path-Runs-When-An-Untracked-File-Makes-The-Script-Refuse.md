---
type: "[[issue]]"
id: ISS-0329
aliases: ["ISS-0329"]
title: "The release test's happy path runs when an untracked file makes the release script refuse, so it fails instead of skipping"
status: fixed
phase: ""
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
reported_by: agent
source: ["Full Python run on e7d4c2f, 2026-10-29: 1 failed, 2641 passed, 16 skipped. The failure was test_release_happy_path_writes_expected_files: 'error: canonical repo ... is not clean ... ?? .claude/worktrees/'."]
severity: low
component: tests
parent: ""
related: ["[[REQ-0017-Release-To-Project-Os]]"]
tests: []
tasks: []
---

# The release test's happy path runs when an untracked file makes the release script refuse

`tests/test_release.py::test_release_happy_path_writes_expected_files` fails whenever the repository holds an untracked file. On 2026-10-29 that file was `.claude/worktrees/`, the folder where Claude Code keeps the worktrees of agents it starts.

## Problem

The test is meant to skip when the repository is not clean, because the release script then refuses to run. It decides whether the repository is clean with `git diff --quiet` and `git diff --cached --quiet`, and both ignore untracked files. The script decides with `git status --porcelain`, which counts them. Commit 7bd49eb tightened the script to `git status --porcelain` and left the test's check as it was. So with an untracked file present, the test runs, the script refuses, and the test fails instead of skipping.

## Fix

The test asks `git status --porcelain`, the question the script asks, and skips when it prints anything. Found and fixed in the same session; the cause was known, so it was fixed rather than left open.

## Evidence

- Before: `.venv/bin/python -m pytest tests/test_release.py` with `.claude/worktrees/` untracked gave 1 failed, 1 passed.
- After: the same command gives 1 passed, 1 skipped.
