---
id: T0-PRE-REVIEW-OWED
title: "The write that drops an expired R2 round, and the write that stores the residual hand-off of exhausted R2 rounds, owe their PRE_REVIEW_DECIDED event (issues 1005 and 1016)"
status: merged
branch: T0-PRE-REVIEW-OWED
worktree: D:\wt\AIDLC\T0-PRE-REVIEW-OWED
allow_paths:
  - src/loop/card-pre-review.ts
  - src/loop/card-review-common.ts
  - tests/scenarios/fault-points.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/OPERATIONS.md
  - changelog.d/T0-PRE-REVIEW-OWED.md
  - specs/tasks/T0-PRE-REVIEW-OWED.md
dod_command: npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `preReviewGate` (`src/loop/card-pre-review.ts`) drops an expired pending R2 round under the card-run lock, that write shall record the round's abandoned `PRE_REVIEW_DECIDED` event, with the data of main, as owed in `journalOwed`.
  - R2. When `recordResidualHandoff` (`src/loop/card-review-common.ts`) inserts a hand-off marker under the card-run lock, that write shall record the `PRE_REVIEW_DECIDED` event with `exhausted: true`, computed from the locked record, as owed in `journalOwed`.
  - R3. After each write of R1 and R2, the command shall append the event through `deps.deliverOwed` with that event's key and every other owed entry held, so the event lands once with its `eventKey`.
  - R4. When the append of R3 fails, the next card command on the card that delivers owed events (`card next`, `card attempt`, `review pre`, `review r3`) shall append the event once, marked `completed: true`.
  - R5. When a write drops no round, or finds the marker already stored, it shall owe and append no event, as on main.
  - R6. The `Pick` lists of `ReviewCommonDeps` and `PreReviewDeps` shall name exactly the host members their files read, as rule A6 of `tests/surface/card-runner-family.test.ts` checks.
  - R7. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall state: (a) `recordResidualHandoff` for `src/loop/card-review-common.ts`; (b) `preReviewGate` for `src/loop/card-pre-review.ts`; (c) one sentence on the two new tests of this card.
  - R8. `docs/OPERATIONS.md`, in the paragraph of card T0-JOURNAL-FAULT-EVENTS, shall state in one sentence: (a) the event of an R2 round dropped as abandoned is owed in the write that drops it; (b) the event of the residual hand-off is owed in the write that stores the marker; (c) this card and issues 1005 and 1016.
  - R9. `changelog.d/T0-PRE-REVIEW-OWED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "acceptance 1 (issue 1016)" in a new describe of `tests/scenarios/fault-points.test.ts`. From stage B it stores a pending R2 round of the candidate and moves the clock past its timeout and `RECONCILE_GRACE_MS`. A fault-free `card next` must append the abandoned `PRE_REVIEW_DECIDED` once, after a card-run write. A second fixture then fails that append (`underFaults`). The test asserts that the round is gone, that no such event is journaled, that the next `card next` directs `pre-review` and appends it, and that a further `card next` appends it no second time. RED on main fb7e3336: `the next card next appends the lost event`, 0 !== 1. [R1] [R3] [R4] [dod arm 2]
  - 2. New test "acceptance 2 (issue 1005)" in the same describe, by the same steps: from stage B with the one allowed R2 round blocked and a runner whose `preReview.onExhausted` is `ship`, `card next` stores the hand-off and the event with `exhausted: true` is lost, then appended once by the next `card next`, which directs `review`. RED on main fb7e3336: `the next card next appends the lost event`, 0 !== 1. [R2] [R3] [R4] [dod arm 2]
  - 3. The existing tests of the DoD files pass with no line changed. Among them, the fault-point stages A to J (one `card next` per stage on the paths the check drives), the abandoned-round and hand-off tests of `tests/scenarios/t0-flow.test.ts`, which count each event once, and the doc pins of `tests/scenarios/journal-owed.test.ts`. [R4] [R5] [dod arm 2]
  - 4. `tests/surface/templates.test.ts` (T1-VERIFY-SKILL acceptance 3) passes with the two names of R7 in the coverage record: each is a top-level function of its file and occurs in `tests/scenarios/fault-points.test.ts`. [R7] [dod arm 2]
  - 5. Reviewer-verified against the diff. The two events carry the data of main plus `eventKey`; the hand-off event takes its data from the locked record; each `deliverOwed` call names only its own key with `hold: 'others'`. No other line of the two src files changes, apart from their comments, the `Pick` lists of R6 and one added `type OwedEvent` import in each. The SKILL.md, docs and fragment texts make the statements of R7 to R9, the `Sync commit:` line of the skill stays, and `tests/surface/changelog-fragments.test.ts` passes. [R1] [R2] [R3] [R5] [R6] [R7] [R8] [R9]
  - 6. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/card-runner-family.test.ts`. [R6] [dod arm 1]
depends_on: [T0-CLOSURE-GOAL-LOCK]
budget: 125
tdd: true
diagnosis:
  root_cause: "Two R2 writes journal their decision with a plain append after the card-run write, and record nothing owed in that write. `preReviewGate` drops an expired round (`src/loop/card-pre-review.ts:104-111`) and then appends the abandonment (`:112`). `recordResidualHandoff` stores the hand-off marker (`src/loop/card-review-common.ts:243-248`) and then appends the hand-off (`:249-255`). When the append fails, or the process stops between the write and the append, no later command appends the event: the round is gone or the marker guard returns early (`:240`, `:245`), and `journalOwed` holds nothing. Card T0-JOURNAL-FAULT-EVENTS gave the other R2 decision (`commitReviewed`) an owed event; these two writes kept the old order."
  same_class: "`git grep -n \"type: 'PRE_REVIEW_DECIDED'\" -- src` finds only these two plain appends; every other `PRE_REVIEW_DECIDED` goes through `commitReviewed` and is owed. The search `git grep -n -E \"journal\\(goal.id\\).append\" -- src/loop` finds, besides these two, the CARD_STATE append of `commitReviewed` for a stop saved meanwhile, the evidence and note appends of the closure, and appends outside the card-run write protocol; none is a decision that `docs/OPERATIONS.md` says is owed. They stay out of scope."
sweep: "Main fb7e3336. Issue 1005 cites `src/loop/card-runner.ts:505-527` at 6b0088d8 and issue 1016 cites `:1922-1930` at 3b8f2956; the split cards moved both methods unchanged to the lines above. This repository leaves `preReview.command` empty, so neither path runs here; a downstream repository that sets it reaches both. The fault-point stages drive no expired round and no hand-off, so no stage gains or loses a write: the check stays in sync, and the two new tests cover the two writes."
forbid: [network, credentials]
non_goals:
  - "a fault-point stage for the expired round or the hand-off: the two tests fail the one append after each write, which is the fault the issues name; a stage that enumerates every write of those paths is a follow-up"
  - "the `CARD_STATE` append of `commitReviewed` for a stop saved meanwhile (`src/loop/card-review-common.ts:394`): another event and another issue"
  - "`docs/ARCHITECTURE.md`: its sentence of card T0-JOURNAL-FAULT-EVENTS already says that every R2 decision event is owed"
  - "a move of the `Sync commit:` line of the verify skill: it moves at the closure, on main"
  - "a change to `tests/infra/card-family.ts` or to a src file other than the two named"
hygiene: "Issues 1005 and 1016, finding F1 of R3 decision 1 of T1-RUNNER-SPLIT-COMMON-HOST (candidate ee3f6a88) and of T1-RUNNER-SPLIT-PRE-RUN (candidate 8fc70f39). One card for both: the same defect class and the same test file. Prototype on a scratch worktree detached at fb7e3336, `git diff --numstat` with `git add -N`: card-pre-review.ts 8 added 7 deleted, card-review-common.ts 11 and 13, fault-points.test.ts 49 and 1, SKILL.md 6 and 2, OPERATIONS.md 1 and 1, fragment 1: 100 lines; budget 125 adds 25%. depends_on T0-CLOSURE-GOAL-LOCK because both cards edit docs/OPERATIONS.md."
---

# T0-PRE-REVIEW-OWED

Issues: 1005, 1016

## Deliverable
The card-run write that drops an expired R2 round, and the one that stores the residual hand-off of exhausted R2 rounds, owe their `PRE_REVIEW_DECIDED` event. An append that fails after the write is made once by the next card command.

## Context
Card T0-JOURNAL-FAULT-EVENTS made every R2 decision event owed in the write that commits it. Two R2 writes kept the old order: the drop of an abandoned round in `preReviewGate`, and the hand-off marker of `recordResidualHandoff`. Each appends its event after the write and records nothing owed. A failed append loses the event for good: the next command finds no pending round, or the stored marker, and no owed entry. The stored run and the journal then disagree, which the verify skill's property forbids.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype tests at fb7e3336, `node --test --test-name-pattern T0-PRE-REVIEW-OWED tests/scenarios/fault-points.test.ts`, main source | exit 1; tests 2, fail 2; each `the next card next appends the lost event`, 0 !== 1 (`red-1005-1016.txt`) |
| Same, with the prototype change | exit 0; tests 2, pass 2 |
| Prototype, `npm run typecheck` | exit 0; check:tree 460 pass, `card-runner-family.test.ts` included |
| Prototype, `node --test tests/scenarios/fault-points.test.ts` (verify-card-run-writes) | exit 0; tests 49, pass 49 (47 before plus the 2 new); outcome in sync (`fault-points-1005-1016.txt`) |
| Prototype, t0-flow, r2-fallback, journal-owed, mutants-review, review-rule-ship, candidate-withdraw, dispute-kind, r3-fallback, second-pass, review-policy, templates, mirror, agent-text-audit | exit 0 apart from the changelog fragment test, which needs this card registered |
| Mutants, each with the two new tests | M3a/M3b the `deliverOwed` call removed after the drop or the hand-off write: its test fails (the fault-free run journals nothing). M4a/M4b the write records nothing owed: its test fails (the lost event never comes) (`mutants-1005-1016.txt`) |
| The card's dod_command on the prototype, with this card and T0-CLOSURE-GOAL-LOCK in the scratch worktree's specs/tasks | exit 0; typecheck 460 pass; tests 357, pass 357 (`dod-1005-1016.txt`). `aidlc cards validate --worktree --card T0-PRE-REVIEW-OWED`: ok, one [CARD-TIER] warn |
| Files | `_local/issue-cards-2026-12-11e/proto-1005-1016.diff` |

## PR summary

### What
The R2 writes that drop an abandoned round and store a residual hand-off owe their `PRE_REVIEW_DECIDED` event. A failed append is made once by the next card command.

### Why / Intent
A failed append after either write lost the event for good, so the journal missed an R2 decision the run had stored. Closes #1005 and #1016.

### How / Behaviour
Each write records the event in `journalOwed` through `owe` and `owedWith`. The command appends it with `deliverOwed` right after the write, holding every other owed entry.

### System impact
The journal gets the same events, now with `eventKey`, and keeps them after a failed append.
CLI/API/state compatibility: an owed entry of type `PRE_REVIEW_DECIDED` may appear in `journalOwed`, which the schema already allows.
Performance and resource lifetime: one lock section with no write after each of the two writes.
Concurrency and locking: the append runs in the card-run lock section of `deliverOwed`, as for the other owed events.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: no new authority.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests fail the append after each write and check that the next `card next` appends the event once.
Failure cases: the append after the drop and the append after the hand-off.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build. This repository runs no R2, so the paths run only in tests here.

### Risk
Low: two writes take the owed-event form the other R2 decisions use.
Failure and detection: a lost or doubled event fails the two tests or the fault-point stages.
Rollback and state recovery: revert the commit; an owed entry left in a stored run is appended by the next command or stays inert.

### Ownership
Card T0-PRE-REVIEW-OWED, issues 1005 and 1016.

### Docs
`docs/OPERATIONS.md` gains one sentence in the paragraph of card T0-JOURNAL-FAULT-EVENTS; the verify skill's coverage record names the two functions. The changelog fragment records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `fault-points.test.ts` "acceptance 1 (issue 1016)" | RED at a23fe833 on main source: `the next card next appends the lost event`, 0 !== 1; GREEN with the change |
| 2 | `fault-points.test.ts` "acceptance 2 (issue 1005)" | RED at a23fe833 on main source: same message, 0 !== 1; GREEN with the change |
| 3 | the DoD files: fault-points stages A to J, t0-flow, journal-owed, r2-fallback | pass, no line changed (DoD receipt below) |
| 4 | `tests/surface/templates.test.ts` | pass in the DoD |
| 5 | reviewer against the diff; `tests/surface/changelog-fragments.test.ts` | fragment test passes in the DoD; diff for R3 |
| 6 | `npm run typecheck` (check:tree, `card-runner-family.test.ts` included) | exit 0; 466 pass |

Guard sweep (each mutant run against the two new tests and against t0-flow plus r2-fallback, then restored):
| Mutant | Result |
|---|---|
| G1 `preReviewGate`: `if (owed)` removed, `owed!.key` | no test fails. The guard is main's `if (cancelled)` renamed; it holds only when the locked record shows the round decided meanwhile, which no named seam drives (R5 rests on acceptance 3). Follow-up |
| G2 `recordResidualHandoff`: `if (owed)` removed, `owed!.key` | no test fails. The guard is main's `if (inserted)` renamed; it holds only when another writer stored the marker between the read and the lock. Follow-up |
| G3 `preReviewGate`: `deliverOwed` options `{ keys, hold: 'others' }` dropped | acceptance 1 fails; t0-flow plus r2-fallback 11 fail |
| G4 `recordResidualHandoff`: same | acceptance 2 fails (`the append follows a card-run write`); t0-flow plus r2-fallback 9 fail |
| M3a/M3b the `deliverOwed` call removed | acceptance 1 / acceptance 2 fails |
| M4a/M4b the write records nothing owed | acceptance 1 / acceptance 2 fails; t0-flow plus r2-fallback 1 / 4 fail |
