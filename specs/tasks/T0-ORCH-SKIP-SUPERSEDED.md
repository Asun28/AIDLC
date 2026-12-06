---
id: T0-ORCH-SKIP-SUPERSEDED
title: "`aidlc orch` offers no superseded card: `readyItems` leaves out a card with `superseded_by` set"
status: merged
branch: T0-ORCH-SKIP-SUPERSEDED
worktree: D:\wt\AIDLC\T0-ORCH-SKIP-SUPERSEDED
allow_paths:
  - src/core/orch.ts
  - tests/core/orch-groups.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-SKIP-SUPERSEDED.md
  - specs/tasks/T0-ORCH-SKIP-SUPERSEDED.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a card has `superseded_by` set, `readyItems` shall place that card in no item, neither alone nor in a small-bug group.
  - R2. When an item id names a card that has `superseded_by` set, `admitClaim` shall fail with `ready`.
  - R3. `docs/OPERATIONS.md`, paragraph "Ready cards", shall state (a) that a card with `superseded_by` set is not ready.
  - R4. `changelog.d/T0-ORCH-SKIP-SUPERSEDED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. A new test in `tests/core/orch-groups.test.ts` gives `readyItems` small bugs T0-S1, T0-SUP (`superseded_by` set), T0-S2, T0-S3 and T0-S4 of one group key, and a plain card T0-PSUP with `superseded_by` set. It asserts the items `group:T0-S1+T0-S2+T0-S3` and `T0-S4`, and the same ids from `selectOrch`. The test fails on the base. [R1] [dod arm 2]
  - 2. The same test asserts that `admitClaim` of `T0-PSUP` and of `group:T0-S1+T0-S2+T0-SUP` each returns `{ ok: false, failed: 'ready' }`. On the base both are admitted. [R2] [dod arm 2]
  - 3. The other tests of the DoD pass with no line changed. [R1] [dod arm 2]
  - 4. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statement (a) of R3. [R3]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the fragment. Its text is reviewer-verified against the diff. [R4] [dod arm 2]
depends_on: []
budget: 30
tdd: true
diagnosis:
  root_cause: "Spec R7 (specs/orchestrator.md) and `readyItems` (src/core/orch.ts:55) define a ready card without `superseded_by`. A replaced card keeps `status: todo`. The registry holds 128 such cards, early in registry order."
  same_class: "src/artifacts/card-impact.ts:64 leaves superseded cards out of its open cards. board.ts:73 marks them, worktree-reclaim.ts:144 reads them as finished, and card.ts:151 lowers some findings to warnings. `selectArc` (src/core/arc.ts:104) picks only the cards of a goal, so it stays out of scope. `selectOrch` and `admitClaim` both call `readyItems`, so one filter covers both."
non_goals:
  - "the holds on superseded cards: a held card is already left out, and an unhold is the owner's act"
  - "a card whose `depends_on` names a superseded card that never merged: it stays not ready"
  - "R7 of specs/orchestrator.md: a plan commit changes it (doc_sync)"
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-06. The test uses the namespace import (T1-ORCH-SELECT). The RED receipt is the complete TAP output, with TEMP and TMP outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED). No test pins the OPERATIONS.md Orchestrator section (T0-BOARD-SUPERSEDED)."
doc_sync: "specs/orchestrator.md R7: add the `superseded_by` condition after merge"
---

# T0-ORCH-SKIP-SUPERSEDED

From issue 795.

## Deliverable
`aidlc orch` and `aidlc orch claim` treat a card with `superseded_by` set as not ready.

## Why
On 2026-12-06 the first dispatch offered four cards. Three of them have merged successors. A session that follows such a dispatch spends one `aidlc orch agree` call on each item that holds a superseded card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new superseded test passes; the other orch tests pass unchanged.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 3342b6be. Effort: medium, as the directive gave.

| Item | Proof | Result |
|---|---|---|
| 1 | "row S" in `tests/core/orch-groups.test.ts`: `readyItems` and `selectOrch` give `group:T0-S1+T0-S2+T0-S3` and `T0-S4`. RED on the base: `not ok 6`, actual `T0-PSUP`, `group:T0-S1+T0-S2+T0-SUP`, `group:T0-S3+T0-S4` | pass |
| 2 | "row S": `admitClaim` of `T0-PSUP` and of `group:T0-S1+T0-S2+T0-SUP` each give `{ ok: false, failed: 'ready' }`. On the base, the RED stops at the first assertion; its actual items include both ids, so `admitClaim` finds them ready | pass |
| 3 | DoD run: the other orch test files and the five earlier subtests of `orch-groups.test.ts` pass; `git diff 3342b6be -- tests/` adds lines only, after line 68 | pass |
| 4 | `docs/OPERATIONS.md`, paragraph "Ready cards": "it has no `superseded_by` field" | reviewer |
| 5 | `tests/surface/changelog-fragments.test.ts` in the DoD run: pass | pass |

Budget: 2 changed lines in `src/core/orch.ts`, 1 in `docs/OPERATIONS.md`, 15 added test lines, 1 changelog line, and this card file.

DoD (the card's `dod_command`, exit 0). Summary lines; the first block is the `check:tree` run of the typecheck, the second the card's test files:

```text
# tests 204
# pass 204
# fail 0
# skipped 0
# tests 163
# pass 163
# fail 0
# skipped 0
```

### Guard sweep

| Guard | Loosened form | Test that failed |
|---|---|---|
| `c.superseded_by === undefined` in the `readyItems` filter | removed (the base) | "row S", `not ok 6`, the RED below |
| `c.superseded_by === undefined` | `!c.superseded_by` | equivalent: `parseCard` (`src/artifacts/card.ts:129`) maps an empty `superseded_by` to `undefined`, so no parsed card tells them apart |

### RED

Commit 24dd0284 (the test only, on base 3342b6be), TEMP and TMP set to `D:\tmp\aidlc-red`. Command `node --test tests/core/orch-groups.test.ts`, exit 1, complete output:

```text
TAP version 13
# Subtest: rows K1 to K4: groupKey is the first src/ entry directory in code-unit order, else undefined [R1]
ok 1 - rows K1 to K4: groupKey is the first src/ entry directory in code-unit order, else undefined [R1]
  ---
  duration_ms: 5.7225
  type: 'test'
  ...
# Subtest: itemId: one id is itself, several are group: and the sorted ids joined by + [R2]
ok 2 - itemId: one id is itself, several are group: and the sorted ids joined by + [R2]
  ---
  duration_ms: 0.1508
  type: 'test'
  ...
# Subtest: row G: up to 3 small bugs of one src/ directory form one item at the place of the first [R3] [R4] [R5]
ok 3 - row G: up to 3 small bugs of one src/ directory form one item at the place of the first [R3] [R4] [R5]
  ---
  duration_ms: 2.1327
  type: 'test'
  ...
# Subtest: rows C1 to C6: liveClaims keeps unended claims with an unbound or non-terminal member, and ages only unbound ones [R6] [R7]
ok 4 - rows C1 to C6: liveClaims keeps unended claims with an unbound or non-terminal member, and ages only unbound ones [R6] [R7]
  ---
  duration_ms: 2.6757
  type: 'test'
  ...
# Subtest: rows A1 to A4: admitClaim returns the ready item, or fails ready or disjoint [R8] [R9]
ok 5 - rows A1 to A4: admitClaim returns the ready item, or fails ready or disjoint [R8] [R9]
  ---
  duration_ms: 1.2255
  type: 'test'
  ...
# Subtest: row S: a card with superseded_by is in no item, and admitClaim of an item that holds one fails ready [R1] [R2]
not ok 6 - row S: a card with superseded_by is in no item, and admitClaim of an item that holds one fails ready [R1] [R2]
  ---
  duration_ms: 3.6459
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-ORCH-SKIP-SUPERSEDED\\tests\\core\\orch-groups.test.ts:70:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
    +     'T0-PSUP',
    +     'group:T0-S1+T0-S2+T0-SUP',
    +     'group:T0-S3+T0-S4'
    -     'group:T0-S1+T0-S2+T0-S3',
    -     'T0-S4'
        ],
        [
    +     'T0-PSUP',
    +     'group:T0-S1+T0-S2+T0-SUP',
    +     'group:T0-S3+T0-S4'
    -     'group:T0-S1+T0-S2+T0-S3',
    -     'T0-S4'
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'group:T0-S1+T0-S2+T0-S3'
      1: 'T0-S4'
    1: <Circular>
  actual:
    0:
      0: 'T0-PSUP'
      1: 'group:T0-S1+T0-S2+T0-SUP'
      2: 'group:T0-S3+T0-S4'
    1:
      0: 'T0-PSUP'
      1: 'group:T0-S1+T0-S2+T0-SUP'
      2: 'group:T0-S3+T0-S4'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ORCH-SKIP-SUPERSEDED/tests/core/orch-groups.test.ts:80:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..6
# tests 6
# suites 0
# pass 5
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 379.5178
```

## PR summary

### What
`aidlc orch` and `aidlc orch claim` now treat a card with `superseded_by` set as not ready. No item holds such a card, alone or in a small-bug group.

### Why / Intent
On 2026-12-06 the first dispatch offered four cards, and three had merged successors (issue 795). A replaced card keeps `status: todo`, and the registry holds 128 such cards early in registry order. The fix filters at `readyItems`, the one function that both `selectOrch` and `admitClaim` call.

### How / Behaviour
`readyItems` in `src/core/orch.ts` adds `superseded_by === undefined` to its ready filter. Groups form from the remaining cards, so a superseded small bug no longer takes a group place.

### System impact
The orchestrator offers fewer items when the registry holds replaced cards.
CLI/API/state compatibility: no command, option, exit code or configuration key changes. A claim for an item with a superseded card now fails `ready`.
Performance and resource lifetime: Not applicable: one more field comparison per card.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
The change reads one field the card parser already validates.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: none reach logs or records. The RED was run with TEMP and TMP outside the user profile.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new subtest "row S" in `tests/core/orch-groups.test.ts` covers `readyItems`, `selectOrch` and `admitClaim`.
Failure cases: on the base, row S fails with the superseded cards in the items; the card holds the complete RED output.
Evidence and verification limits: the DoD passes on Windows 11. The full suite runs in CI.

### Risk
Low. A wrong filter would hide ready cards from the orchestrator.
Failure and detection: row S and the earlier orch tests check the item lists.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T0-ORCH-SKIP-SUPERSEDED, goal g-20261206051944-7e46dd, issue 795.

### Docs
`docs/OPERATIONS.md`, paragraph "Ready cards", states the new condition. `specs/orchestrator.md` R7 follows in a plan commit (`doc_sync`).
