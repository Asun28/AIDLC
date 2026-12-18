---
id: T0-BOUNDS-RULING-TIME
title: "`aidlc bounds` gives each month of `acts` `ruledFindingsTimed` and `medianHoursToRuling`, the median hours from `raisedAt` of each ruled finding to its `ruling.at` in the UTC month of the ruling, and the `Acts:` line prints the count and the median (issue 1132)"
status: todo
branch: T0-BOUNDS-RULING-TIME
worktree: D:\wt\AIDLC\T0-BOUNDS-RULING-TIME
allow_paths:
  - src/state/bounds.ts
  - tests/infra/bounds.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-BOUNDS-RULING-TIME.md
  - specs/tasks/T0-BOUNDS-RULING-TIME.md
dod_command: npm run typecheck && node --test tests/infra/bounds.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a card run given to `summarizeBounds` holds a finding with a `ruling`, `summarizeBounds` shall take the interval of that finding as `Date.parse(ruling.at)` minus `Date.parse(raisedAt)`, in milliseconds.
  - R2. Each entry of `acts` shall add `ruledFindingsTimed`, the count of the ruled findings of its month whose interval is a number of 0 or more. The month of a ruled finding is the UTC month of `ruling.at`, the month that counts it under `rulings`.
  - R3. Each entry of `acts` shall add `medianHoursToRuling`, the `medianHours` of the intervals of R2. It is in hours, the lower of the two middle values for an even count, rounded to one decimal place, and `null` when `ruledFindingsTimed` is 0.
  - R4. IF the interval of a ruled finding is negative or not a number, THEN `summarizeBounds` shall leave that finding out of `ruledFindingsTimed` and `medianHoursToRuling` only. An interval of 0 shall be timed.
  - R5. A finding with no `ruling` shall count in no field of `acts` or `actors`, as on main.
  - R6. The JSON form shall give the keys of an `acts` entry in this order. `month`, `extensions`, `extensionsAfterDeadline`, `hoursLateMedian`, `continuations`, `hoursFromStopMedian`, `amendments`, `rulings`, `ruledFindingsTimed`, `medianHoursToRuling`.
  - R7. WHEN the `rulings` of a month is above 0, its `Acts:` entry shall end `rulings <n> (<k> timed)`, with `, median <h> h from finding to ruling` before the closing bracket when `<k>` is above 0. `<h>` has one decimal. A month with `rulings 0` shall print as on main.
  - R8. `rulings` and every other field of `acts`, `actors`, `bounds`, `extensions` and `stopped`, the `aidlc bounds` options and exit codes, and the records given shall stay as on main. `summarizeBounds` shall change no record it is given.
  - R9. docs/OPERATIONS.md, Bound statistics, shall state (a) in the `acts` bullet, the two keys and the interval of R1 to R4; (b) in the `Acts:` bullet, the ruling bracket of R7; (c) one more limit. The interval includes review and repair time before the owner could rule, so it does not measure the delay of the owner. A finding with no ruling has no interval. A negative or unreadable interval is left out of the timing only. `Seven limits of the count` shall read `Eight limits of the count`.
  - R10. `changelog.d/T0-BOUNDS-RULING-TIME.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/infra/bounds.test.ts`, new describe `hours from each finding to its ruling (card T0-BOUNDS-RULING-TIME)`, test `acceptance 1`. Each row is `[month, rulings, ruledFindingsTimed, medianHoursToRuling]` of `summarizeBounds([], [run]).acts` for one run. A ruling at 2026-06-04T02:00:00.000Z of a finding raised 2026-06-01T00:00:00.000Z gives `['2026-06', 1, 1, 74]`. A finding raised 2026-06-04T00:00:00.000Z gives `['2026-06', 1, 1, 2]`. Both in one run give `['2026-06', 2, 2, 2]`, the lower middle value. RED on efd4ddd5, exit 1: deepStrictEqual gets `['2026-06', 1, undefined, undefined]`, the same row for 74 h and for 2 h, as the issue states. [R1] [R2] [R3] [dod arm 2]
  - 2. Same describe, test `acceptance 2`. Intervals of 5, 5, 9 and 9 h give `['2026-06', 4, 4, 5]`. A ruling at the `raisedAt` of its finding gives `['2026-06', 1, 1, 0]`. A ruling at 2026-05-31T23:59:59.999Z of a finding raised at 20:00 that day, and one at 2026-06-01T00:00:00.000Z of a finding raised 1 h earlier, give `[['2026-05', 1, 1, 4], ['2026-06', 1, 1, 1]]`. RED on efd4ddd5, exit 1: the two new fields are `undefined`. [R2] [R3] [R4] [dod arm 2]
  - 3. Same describe, test `acceptance 3`. A ruling 1 h before its finding gives `['2026-06', 1, 0, null]`. That finding, one with `raisedAt` `2026-13-01T00:00:00.000Z` (`Date.parse` gives NaN) and a 2 h one give `['2026-06', 3, 1, 2]`. An unruled finding alone gives no row, and beside a 2 h ruling it gives `['2026-06', 1, 1, 2]`. RED on efd4ddd5, exit 1: the two new fields are `undefined`. [R4] [R5] [dod arm 2]
  - 4. Same describe, test `acceptance 4`. For the 74 h and 2 h findings, the third line of `formatBounds` is `Acts: 2026-06 extensions 0, continuations 0, amendments 0, rulings 2 (2 timed, median 2.0 h from finding to ruling)`. For the negative one alone it ends `rulings 1 (0 timed)`. RED on efd4ddd5, exit 1: strictEqual gets the line ending `rulings 2`. [R7] [dod arm 2]
  - 5. Same describe, test `acceptance 5`. One run holds a continuation 2 h after its stop, a finding ruled 6 h after it was raised and an unruled finding. The run equals its `structuredClone` taken before the call. The keys of `JSON.parse(asciiJson(stats)).acts[0]` are those of R6, in order. `stats.acts` is the one September row with every field, and `stats.actors` is `[{ by: 'owner', extensions: 0, continuations: 1, amendments: 0, rulings: 1 }]`. RED on efd4ddd5, exit 1: the key list lacks the two new keys. [R6] [R8] [dod arm 2]
  - 6. Existing lines that change, and no other existing line of a test file. `SEPTEMBER` and `OCTOBER` (tests/infra/bounds.test.ts:166-167) gain `ruledFindingsTimed: 1` with `medianHoursToRuling` 6 and 527. The row at :210 gains `ruledFindingsTimed: 0, medianHoursToRuling: null`. The `Acts:` line at :266 gains ` (1 timed, median 6.0 h from finding to ruling)` and ` (1 timed, median 527.0 h from finding to ruling)`. Every existing value stays. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R7] [R8] [dod arm 2]
  - 7. The attempt evidence holds one run of every test file that `aidlc cards impact` lists for the paths of this card, with tests/surface/bounds.test.ts, all with `fail 0`. [R8]
  - 8. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named item fails. G1 zero left out (`> 0`): item 2. G2 no filter: items 3 and 4. G3 negatives kept (`!Number.isNaN`): items 3 and 4. G4 NaN kept: item 3. G5 the interval reversed: items 1 to 5. G6 the month of `raisedAt`: items 2 and 3. G7 the upper middle value: items 1, 2 and 4. G8 the bracket only when `<k>` is above 0: item 4. G9 no count in the bracket: item 4. G10 the new keys before `rulings`: item 5. [R1] [R2] [R3] [R4] [R6] [R7]
  - 9. Reviewer-verified against the diff: docs/OPERATIONS.md makes statements (a) to (c) of R9, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R9] [R10] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-BENCH-COMPARE-INPUTS
  - T0-REPAIR-FORMS-RETIRE
budget: 85
tdd: true
sweep: "Base: origin/main efd4ddd5. The prototype ran on efd4ddd5. Lines read with `git grep -n` on the base. The issue reviewed 34684061, and its lines still hold: `FindingRuling` (src/core/types.ts:519), `raisedAt` (:544) and `ruling` (:580) of `ReviewFinding`. `ownerActs` gives every ruling `waitMs: 0` (src/state/bounds.ts:73), and `monthActs` (:93-98) takes medians for extensions and continuations only. The gap reproduced: a ruling 74 h and one 2 h after its finding give the same row on the base (item 1). Readers of `summarizeBounds` and `formatBounds`: src/cli/main.ts:776-777 (`aidlc bounds`) and tests/scenarios/ship-effect-unknown.test.ts:329. `aidlc cards impact` lists 92 test files for the paths of this card, most of them for docs/OPERATIONS.md. With tests/surface/bounds.test.ts the prototype ran them: 2672 tests, fail 0, skipped 26, each skip a Windows, POSIX mode or symbolic link precondition. Prototype: the DoD passed, exit 0 (check:tree 470 of 470; DoD tests 49 of 49, skipped 0), and G1 to G10 each failed their named item. No test pins the Bound statistics text of docs/OPERATIONS.md. Overlap: docs/OPERATIONS.md is in the allow_paths of T0-BENCH-COMPARE-INPUTS (Reviewer bench), of the draft T0-REPAIR-FORMS-RETIRE (issue 1140), and of T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON, which wait on T1-PANEL-ARMS-REPORT. This card edits only the Bound statistics section and depends on the first two. T0-SHIP-MERGE-QUEUE, T0-ORCH-AGREE-METRICS and T0-REVERT-RATE-14D (issue 1133, drafted with this card) hold no path of this card."
forbid:
  - network
  - credentials
  - "a change to src/core/types.ts, to a record schema or to a stored record"
  - "a change to `medianHours` or to the other medians of `acts`"
  - "a change to an existing line of a test file other than the four that item 6 names"
  - "a test that reads a real goal or card-run record: every record is built by the fixtures"
non_goals:
  - "the age of a finding that is still open, or a delay attributed to the owner: the interval runs from the finding to its ruling"
  - "the delay of an amendment, or a new kind of act"
  - "a timing per actor in `actors`"
  - "the board, the journal or any other reader of rulings"
hygiene: "Issue 1132, fix cap 100 changed lines (33 implementation, 55 tests and fixtures, 12 docs and changelog). Design choices taken from the issue: the interval `ruling.at` minus `raisedAt`, grouping by the UTC month of the ruling, the names `ruledFindingsTimed` and `medianHoursToRuling`, the reuse of `medianHours`, zero kept and negative or invalid intervals left out of the timing only. Choices made here: (1) the text bracket `(<k> timed[, median <h> h from finding to ruling])` appears when the month has a ruling, as the extension bracket appears when it has an extension; (2) a time `Date.parse` cannot read gives NaN, which the one `>= 0` test leaves out with the negative intervals; (3) the new keys follow `rulings`. Prototype on efd4ddd5: 68 changed lines outside the card file (src/state/bounds.ts 13, tests/infra/bounds.test.ts 47, docs/OPERATIONS.md 7, the fragment 1). Budget 85 is 125% of 68, rounded up. RED, Windows, Node 22.23.1: `node --test tests/infra/bounds.test.ts` exits 1, tests 45, fail 9: items 1 to 5 and the four tests that item 6 changes. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test file that `cards impact` lists: item 7). Older: T1-REVIEW-STATS (derive a measure from the persisted artifact of the event: `raisedAt` and `ruling.at` of the finding); T1-OUTCOME-ESCAPED and T1-OPUS55-R3-3 (each guard its own failing test, and a mutation sweep over every branch the card adds: item 8)."
doc_sync: "docs/OPERATIONS.md, Bound statistics, is in this card's diff (R9): the `acts` bullet, the `Acts:` bullet and the limits list. changelog.d/T0-BOUNDS-RULING-TIME.md. README.md:121 describes `aidlc bounds` in one sentence that stays true. docs/ARCHITECTURE.md describes bounds.ts as a whole and needs no change."
---

# T0-BOUNDS-RULING-TIME

Issue: 1132

## Deliverable
`aidlc bounds` tells a slow ruling from a fast one. Each month of `acts` gains `ruledFindingsTimed` and `medianHoursToRuling`, the median hours from `raisedAt` of each ruled finding to its `ruling.at`. The `Acts:` line prints the count with the median, for example:

```text
Acts: 2026-06 extensions 0, continuations 0, amendments 0, rulings 2 (2 timed, median 2.0 h from finding to ruling)
```

## Context
The issue asks which review decisions get slower as throughput rises. The finding record holds `raisedAt`, and its ruling holds `at`. `ownerActs` records every ruling with a wait of 0, so a ruling 74 h after its finding and one 2 h after give the same monthly row. The fix reads the two times already stored, in the same read-only pass, and reuses `medianHours` and its lower-middle rule. The interval includes review and repair time before the owner could rule, so the docs name it as time from finding to ruling, not as the delay of the owner. A finding that is still open has no interval and no row.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/bounds.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 and the four tests of item 6 pass; on efd4ddd5 each fails as it states. Every other existing test of the DoD files passes unchanged.

## Attempt evidence

Base cc693972 (origin/main after PR 1181). The premises of item 6 hold there: `SEPTEMBER` and `OCTOBER` at tests/infra/bounds.test.ts:166-167, the null row at :210, the `Acts:` line at :266. Bound statistics is at docs/OPERATIONS.md:743. RED commit 235f42b2: `node --test tests/infra/bounds.test.ts` exits 1, tests 45, fail 9 (items 1 to 5 and the four tests that item 6 changes); each new test fails on its assertion, with the two new fields `undefined` or the `Acts:` line ending `rulings 2`.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1`, tests/infra/bounds.test.ts | pass |
| 2 | `acceptance 2` | pass |
| 3 | `acceptance 3` | pass |
| 4 | `acceptance 4` | pass |
| 5 | `acceptance 5` | pass |
| 6 | the four changed lines (:166, :167, :210, :266); `git diff origin/main...HEAD -U0 -- tests/` shows no other changed existing line | pass |
| 7 | the 92 test files that `aidlc cards impact --worktree` lists, with tests/surface/bounds.test.ts: exit 0, tests 2674, pass 2648, fail 0, skipped 26 | pass |
| 8 | mutant sweep below, each mutant alone on `node --test tests/infra/bounds.test.ts` | each named item fails |
| 9 | docs/OPERATIONS.md Bound statistics (a) `acts` bullet, (b) `Acts:` bullet, (c) the eighth limit; the fragment; `tests/surface/changelog-fragments.test.ts` in the DoD | pass |
| 10 | `npm run typecheck` in the DoD | pass |

Guard sweep (item 8):

| Guard | Loosened form | Failing tests |
|---|---|---|
| G1 | `wait > 0` | acceptance 2 |
| G2 | no filter | acceptance 3, 4 |
| G3 | `!Number.isNaN(wait)` | acceptance 3, 4 |
| G4 | `!(wait < 0)` (NaN kept) | acceptance 3 |
| G5 | `raisedAt` minus `ruling.at` | acceptance 1 to 5 |
| G6 | act month from `raisedAt` | acceptance 2, 3 |
| G7 | upper middle value for an even count | acceptance 1, 2, 4 |
| G8 | bracket only when `ruledFindingsTimed` is above 0 | acceptance 4 |
| G9 | no count in the bracket | acceptance 4 (and the :266 test) |
| G10 | new keys before `rulings` | acceptance 5 |

## PR summary

### What
`aidlc bounds` now tells a slow ruling from a fast one. Each month of `acts` gains `ruledFindingsTimed` and `medianHoursToRuling`. The `Acts:` line ends, for example, `rulings 2 (2 timed, median 2.0 h from finding to ruling)`.

### Why / Intent
Issue 1132 asks which review decisions get slower. Before this change, a ruling 74 h after its finding and one 2 h after gave the same monthly row. The interval runs from `raisedAt` to `ruling.at`, so it also holds review and repair time.

### How / Behaviour
`ownerActs` in `src/state/bounds.ts` gives each ruling the interval `ruling.at` minus `raisedAt`. `monthActs` keeps intervals of 0 or more and reuses `medianHours`. `formatBounds` adds the ruling bracket when the month has a ruling.

### System impact
The JSON `acts` entries gain two keys after `rulings`. No other field, option or exit code changes.
CLI/API/state compatibility: Records are read as before. No schema or stored record changes.
Performance and resource lifetime: One subtraction per ruled finding. No new process or file.
Concurrency and locking: Not applicable: the summary is a pure function of the records read.

### Security
Permissions and trust boundaries: Not applicable: no new input path or permission.
Untrusted input: An unreadable time gives NaN, and the filter leaves it out of the timing.
Secrets and personal data: Not applicable: only counts and hours are printed.
Dependency changes: Not applicable: no package changes.

### Tests and review
Five new tests in `tests/infra/bounds.test.ts` prove the count, the lower middle value, zero, negative and NaN intervals, the month of the ruling, the text and the key order. Four existing lines gain the new fields.
Failure cases: A negative interval, a NaN interval and an unruled finding each have a test.
Evidence and verification limits: The DoD and the impacted test files pass on Windows, Node 22. CI runs the full suite and the build.

### Risk
Low. The change adds read-only fields and one text bracket.
Failure and detection: A wrong interval shows as a wrong median in `aidlc bounds` output.
Rollback and state recovery: Revert the commit. No state is written.

### Ownership
Card T0-BOUNDS-RULING-TIME, goal g-20261218222808-2e0e0f, issue 1132.

### Docs
docs/OPERATIONS.md, Bound statistics: the `acts` bullet, the `Acts:` bullet and an eighth limit. Fragment `changelog.d/T0-BOUNDS-RULING-TIME.md`.
