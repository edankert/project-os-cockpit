---
type: "[[change]]"
id: CHG-20261029-Y-An-Unsigned-Accept-At-Review-Is-Refused-In-Its-Own-Words
aliases: ["CHG-20261029-Y-An-Unsigned-Accept-At-Review-Is-Refused-In-Its-Own-Words"]
title: "An unsigned accept of a feature at review is refused in words that say what it would have done"
status: merged
owner: user:edwin
created: 2026-10-29
updated: 2026-10-29
source: ["[[TASK-0804-An-Unsigned-Accept-At-Review-Is-Refused-In-Its-Own-Words]]"]
commit: "6bdf138"
impacts: ["src/project_os_cockpit/card_item.py"]
---

# An unsigned accept at review is refused in its own words

An unsigned `accept` card for a feature at review is still refused, but the message now says only Edwin's signed answer "records a review verdict". It used to say the answer "moves a status", which an accept at review never does. Every other unsigned accept card keeps the old message.

## Verification
- `tests/test_card_item.py::test_an_unsigned_accept_at_review_is_refused_for_what_it_would_record` fails on the old code and passes now. The file: 17 passed.
