---
type: "[[feature]]"
id: FEAT-0183
aliases: ["FEAT-0183"]
title: "A check says whether a test, a delegate or you proved it — a delegate's result is recorded as its own, a share is picked for your spot check, and the project counts how often you agreed"
status: backlog
phase: "[[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]]"
owner: user:edwin
created: 2026-11-14
updated: 2026-11-14
source:
  - "Edwin 2026-11-14: 'showing the feature completed with all its created screens and checks and possibly checks needed from me'"
  - "The rule Edwin agreed to on 2026-11-14: a new signal goes to a machine first and reaches him as a rule he set, an exception in his vocabulary, or a sample"
goal: "A check that an agent judged in Edwin's place is recorded as a delegate's result and never as his or as a test's, one in every few is picked for him to check himself, and the project shows how often his result agreed with the delegate's."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
related:
  - "[[FEAT-0179-A-Finished-Feature-Opens-On-Its-Parts-And-Their-Checks]]"
  - "[[FEAT-0075-The-Delegation-Policy]]"
  - "[[FEAT-0063-The-Acceptance-Runner]]"
  - "[[FEAT-0133-The-Ledger-Is-The-Only-Place-A-Verdict-Lives]]"
  - "[[FEAT-0018-Verification-Health-Surface]]"
  - "[[ADR-0037-A-Verdict-Is-An-Event]]"
  - "[[REQ-0026-Only-Human-Owned-Transitions]]"
---

# A check says whether a test, a delegate or you proved it

**Not started and not accepted.** This is the fifth feature of [[PHASE-048-A-Feature-Is-Judged-From-A-Picture-Of-Its-Parts]], and the one that decides how few checks reach Edwin. A delegate here is an agent that judges a check in his place, for example by looking at a screenshot. The other four features work without it; the page then has two words for who proved a check, not three.

## Goal

A result in the release ledger says who produced it in a way that separates a delegate from Edwin and from a test. The feature's page shows that word under each check. Out of the checks a delegate passed, a share is picked for Edwin and shown on his list as a spot check. Each spot check ends in agreement or disagreement. The project shows one number built from those: how many of his spot checks agreed with the delegate, since the last release. A disagreement opens an issue.

## Findings

- **The ledger cannot say "a delegate" today.** Read in `src/project_os_cockpit/ledger.py`: `METHODS = frozenset({"manual", "automated", "migration", "ride"})`. A ledger line also has a `by` field. Whether an agent's judgment is written today as `manual` with an agent in `by`, or is not written at all, was not read.
- **Delegated acceptance exists as an idea in the record.** INTENT.md describes a delegated acceptance run that reads the charter, and [[FEAT-0075-The-Delegation-Policy]] is the policy note. How much of either is built was not checked.
- **A machine may not perform a transition a person owns.** [[REQ-0026-Only-Human-Owned-Transitions]] refuses an agent-owned transition on the server. A result on one check is not a transition, so this feature does not reopen that requirement. It would if a delegate's pass were ever allowed to accept a feature, and that is out of the phase's scope.
- **INTENT.md already requires that evidence names its witness.** A third word for who proved a check is that rule applied to a delegate.
- **The cockpit already measures whether a test is any good.** [[FEAT-0018-Verification-Health-Surface]] shows mutation results for automated checks. The agreement count is the same question asked of a delegate: does it catch what Edwin would catch?
- **No selection of a sample exists.** Nothing picks a subset of results for a person. A fixed share is the simplest rule, and PHASE-048 decision D10 recommends starting at 1 in 5.
- **A spot check must not look like extra work with no end.** The share is his to set, and the page that shows the number also shows the share.

## Open questions

1. Is the new word a fifth value of `method`, or is `manual` kept and the witness read from `by`? A fifth value is a change to the ledger's contract and wants a decision record.
2. Does a delegate's pass settle a check for the release, or only until Edwin's spot check? [[ADR-0041]] says a release may settle and never pass; the same care applies.
3. Which checks may a delegate judge at all? A check on a costly screen, or one that needs hardware, should stay his.
4. How is the sample picked: at random, or weighted toward costly screens and toward a delegate that has been wrong before?
5. Where does the agreement number live? PHASE-048 keeps the project page out of scope, so it needs a home in a view that exists.
6. Does this need the rule "a new signal goes to a machine first" recorded as an ADR before it starts (decision D9)?
