---
type: "[[change]]"
id: CHG-20261229-Command-Enter-Accepts-A-Question-From-The-Bar
title: "⌘⏎ accepts a question card also when the keyboard is on the bar"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["[[TASK-0862-Command-Enter-Accepts-Wherever-The-Bar-Has-The-Keyboard]]"]
commit: ""
pr: ""
impacts: ["desktop/src/renderer/renderer.ts","desktop/src/renderer/answer-bar.ts"]
platforms: []
issues: []
features: ["[[FEAT-0184-Every-Question-On-A-Card-Has-A-Note-Box]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TST-0132-The-Bar-Ticks-Several-Options-By-Mouse-And-By-Keyboard]]"]
---

# ⌘⏎ accepts a question card also when the keyboard is on the bar

## Summary

A question card shows "⌘⏎ accept", and now the keys work wherever the bar has the keyboard. Before, they worked only while you typed in a note box.

## What changed

- ⌘⏎ or Ctrl+⏎ on the bar, or on an option in it, accepts the card on screen when Accept is on. When Accept is off, it does nothing.
- A lapsed card no longer shows "⌘⏎ accept", because the keys leave it alone on the bar. In its note box they work as before.

## What you may notice

The cockpit must be restarted.

## Impact

No surface note covers the answer bar. TST-0115 and TST-0130 watch the same card; neither step depends on ⌘⏎ doing nothing, so no invalidation event is recorded.

## Verification

`cd desktop && npm run build && node --test tests/answer-bar*.test.mjs`: 56 passed, 2026-12-29.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated
