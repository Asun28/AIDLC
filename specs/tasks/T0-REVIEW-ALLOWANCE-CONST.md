---
id: T0-REVIEW-ALLOWANCE-CONST
title: "The review allowance checks of the ship path, the bounds report and decideFromLedger read their constants, and a test refuses a number literal beside a review counter outside src/core"
status: merged
branch: T0-REVIEW-ALLOWANCE-CONST
worktree: D:\wt\AIDLC\T0-REVIEW-ALLOWANCE-CONST
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - src/state/bounds.ts
  - tests/surface/review-allowance-literals.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - specs/tasks/T0-REVIEW-ALLOWANCE-CONST.md
dod_command: npm run typecheck && node --test tests/surface/review-allowance-literals.test.ts tests/core/review-policy.test.ts tests/core/review-policy-standing.test.ts tests/scenarios/review-block.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/planning-limit-constants.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each site of the Sites table shall compare with, or subtract from, the constant that the table names in place of its number literal.
  - R2. WHEN a `.ts` file under `src/` outside `src/core/` compares a number literal with `substantiveDecisions`, `substantiveBlocks` or `noVerdictRetriesUsed`, or subtracts one of them from a number literal, `tests/surface/review-allowance-literals.test.ts` shall fail and name the file, line and expression.
  - R3. The `check:tree` script of `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/review-allowance-literals.test.ts`, which reads `src/` whole.
  - R4. With the constants at their values on main (2 and 1), every card state, directive, stop detail, journal event and bounds report shall be byte-identical to the base.
acceptance:
  - 1. `tests/surface/review-allowance-literals.test.ts`, new. Its scan flags each fixture of the Guard fixtures list marked flagged and none marked clean, from the TypeScript syntax tree. [R2] [dod arm 2]
  - 2. Same file. The scan of every `.ts` file under `src/` outside `src/core/` returns none. On the base it returns the four expressions of the Sites table outside `src/core/`, and the RED receipt quotes them. [R1] [R2] [dod arm 2]
  - 3. `npm run typecheck` runs the new test through `check:tree`, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R3] [dod arm 1]
  - 4. The other DoD test files pass with no line changed: `git diff --numstat <base> -- tests` names only the new file and `tests/surface/check-tree.test.ts`. They pin `second substantive block`, the ship-path `remainingDecisions` and narration, the ledger details and the bounds report. [R1] [R4] [dod arm 2]
  - 5. Each changed line under `src/` differs from its base line only by a constant in place of a number literal, or by an added import name (reviewer-verified against the diff). [R1] [R4]
depends_on: [T0-REVIEW-EXHAUSTED-CORE]
budget: 150
tdd: true
sweep: "Main 23ff6476 (line numbers refreshed after T0-REVIEW-EXHAUSTED-CORE, PR 755) (src/ as at fa5654eb apart from `src/loop/controller.ts`). Issue 564 cites fc3b8684. `git grep -n -E 'substantiveDecisions|substantiveBlocks|noVerdictRetriesUsed' -- src`, then a syntax-tree prototype of the R2 scan over all of `src/`. On main, outside `src/core/`, it returns ten expressions: six in the predicate `src/loop/card-runner.ts:1173-1174`, which T0-REVIEW-EXHAUSTED-CORE moves to `src/core/`, and the four of the Sites table. In `src/core/` it returns `review-policy.ts:232` (Sites table) and `src/core/amendments.ts:44` (`> 0`). It does not match `review-policy.ts:211` (`MAX_NO_VERDICT_RETRIES + 1 - ...`), `:221` (`(dispatched ?? ...) >= 2`) or `card-runner.ts:2377` (`(... ?? MAX_R3_DECISIONS) - 1`). The fc3b8684 site `:3465` is gone: T0-SHIP-REPLAY-DECISION replaced it with `decideStanding` (`card-runner.ts:3484`). Constants: `src/core/types.ts:1351`, `:1354`; `card-runner.ts:24` and `review-policy.ts:19` import both, `bounds.ts:8` imports neither. The text `second substantive block` is at `review-policy.ts:232` and `card-runner.ts:3655`; tests assert it at `tests/scenarios/review-block.test.ts:255`, `tests/core/review-policy.test.ts:291` and `tests/core/review-policy-standing.test.ts:31`. The ship-path `remainingDecisions` is pinned at `review-block.test.ts:49` and `:932`, its narration at `:928`. `tests/surface/planning-limit-constants.test.ts` reads the `>=` comparisons of `bounds.ts` by counter name, so the two new constants leave its rows as they are. The `/2` displays are `src/cli/main.ts:1405` and `src/state/board.ts:80`. The scan reads `src/` with the call form of `tests/surface/check-tree.test.ts` test 4, so R3 lists it. The DoD files passed on main 89977b50 (about 130 s)."
forbid: [network, credentials]
non_goals:
  - "the denominator of `decisions N/2` (`src/cli/main.ts:1405`) and of the board review column (`src/state/board.ts:80`): issue 564 leaves it to an owner decision; neither file changes"
  - "a new constant, a changed constant value, or changed words in a stop or narration: `second substantive block` and `the two-decision allowance` stay"
  - "the literals in `src/core/` with no constant of the same meaning: `review-policy.ts:211` (`+ 1`), `:221` (`>= 2`, the decision from which a re-raised disputed finding stops) and `amendments.ts:44` (`> 0`)"
  - "a scan of `tests/`, `bench/` or `scripts/`, or of a counter read through an element access or a renamed binding"
  - "a changelog fragment: no behaviour or export changes"
hygiene: "Guard sweep, each row alone in a scratch copy, anchored on text that occurs once: drop the reverse operand order, the parenthesis strip, the minus form or the identifier form, or limit the operators to `>=`; each fails item 1."
doc_sync: none
---

# T0-REVIEW-ALLOWANCE-CONST

## Deliverable
The review allowance checks outside the predicate read `MAX_SUBSTANTIVE_REVIEW_DECISIONS` and `MAX_NO_VERDICT_RETRIES`, and a test fails on a number literal beside a review counter outside `src/core/`.

## Why
Issue 564 (audit index 532). The ship path and the bounds report restate the review allowances with bare numbers. A change of an allowance needs the constant and each of these sites, and a missed site still compiles.

This card is the second of two. T0-REVIEW-EXHAUSTED-CORE moves the predicate `card-runner.ts:1171-1174` to `src/core/`. The guard counts every number literal, 0 included, as the issue asks, so it can pass only after that move.

## Sites
Line numbers at main 67b19790. On the base of this card the `card-runner.ts` lines sit a few lines higher.

| Site | Literal on main | Becomes |
|---|---|---|
| `src/loop/card-runner.ts:3654` | `latest.review.substantiveBlocks >= 2` | `>= MAX_SUBSTANTIVE_REVIEW_DECISIONS` |
| `src/loop/card-runner.ts:3666` | `2 - next.review.substantiveDecisions` | `MAX_SUBSTANTIVE_REVIEW_DECISIONS - next.review.substantiveDecisions` |
| `src/state/bounds.ts:59` | `r.review.substantiveDecisions >= 2` | `>= MAX_SUBSTANTIVE_REVIEW_DECISIONS` |
| `src/state/bounds.ts:61` | `r.review.noVerdictRetriesUsed >= 1` | `>= MAX_NO_VERDICT_RETRIES` |
| `src/core/review-policy.ts:232` | `ledger.substantiveBlocks >= 2` | `>= MAX_SUBSTANTIVE_REVIEW_DECISIONS` |

`card-runner.ts:3654` restates `review-policy.ts:232`, so both read one constant.

## Guard fixtures
Each fixture is one expression in a source text.
- Flagged: `x.substantiveBlocks >= 2`, `2 <= x.substantiveDecisions`, `noVerdictRetriesUsed > 1`, `(x.noVerdictRetriesUsed) === 0`, `2 - x.substantiveDecisions`.
- Clean: `x.substantiveDecisions >= MAX_SUBSTANTIVE_REVIEW_DECISIONS`, `x.substantiveDecisions + 1`, `x.substantiveBlocks !== cycle`, `x.substantiveDecisions >= (a ?? MAX_R3_DECISIONS) - 1`, `x.attempts >= 2`.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/loop/card-runner.ts`: `:3654`, `:3666` | 4 |
| `src/state/bounds.ts`: the import, `:59`, `:61` | 6 |
| `src/core/review-policy.ts:232` | 2 |
| `tests/surface/review-allowance-literals.test.ts`: scan, fixture test, tree test | 40 |
| `package.json` and `tests/surface/check-tree.test.ts` (entry, test 1 title) | 5 |
| `## PR summary`, the size of the section in T0-TYPECHECK-TREE | 39 |
| `## Attempt evidence`: the acceptance table (7), the RED lines with the four expressions (10), the TAP summary lines of both DoD arms (16), the guard-sweep table (7) | 40 |
| Total | 136 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/review-allowance-literals.test.ts tests/core/review-policy.test.ts tests/core/review-policy-standing.test.ts tests/scenarios/review-block.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/planning-limit-constants.test.ts
```
- Expected exit code: 0
- Assertion: the new test passes, the typecheck runs `check:tree` with it, and the other files pass with no line changed.

## PR summary

### What
Five review allowance checks read `MAX_SUBSTANTIVE_REVIEW_DECISIONS` or `MAX_NO_VERDICT_RETRIES` in place of `2` or `1`. A new test fails on a number literal beside a review counter outside `src/core/`.

### Why / Intent
Issue 564. The ship path and the bounds report restated the allowances with bare numbers. A change of an allowance could miss a site, and the code still compiled.

### How / Behaviour
`src/loop/card-runner.ts`, `src/state/bounds.ts` and `src/core/review-policy.ts` change one literal for each site of the Sites table. `bounds.ts` imports the two constants.
`tests/surface/review-allowance-literals.test.ts` reads the TypeScript syntax tree of each file under `src/`. It joins `check:tree`.

### System impact
No behaviour changes: the constants hold 2 and 1, the values of the literals.
CLI/API/state compatibility: Not applicable: no command, option, export or stored record changes.
Performance and resource lifetime: `check:tree` parses `src/` once more, in under 1 s.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no boundary changes.
Untrusted input: Not applicable: the test reads only files of this repository.
Secrets and personal data: Not applicable: none is read or written.
Dependency changes: Not applicable: the test uses the existing `typescript` package.

### Tests and review
The fixture test checks five flagged and five clean expressions. The tree test returns the four sites on the base and none after the change.
Failure cases: reverse operand order, parentheses, the minus form, a bare identifier and each comparison operator.
Evidence and verification limits: the DoD passed on Windows with Node 22. The full suite and the build run in CI.

### Risk
Low. Each changed `src/` line differs only by a constant name.
Failure and detection: a new literal beside a counter fails `npm run typecheck` and names the file and line.
Rollback and state recovery: revert the commit. The change leaves no state.
Budget: 174 added plus deleted lines against 150; the coordinator ruled to proceed. Attempt evidence gives the parts.

### Ownership
Card T0-REVIEW-ALLOWANCE-CONST, goal g-20261202090149-8f5b2c, issue 564.

### Docs
Not applicable: the card sets `doc_sync: none`, and no command or behaviour changes.

## Attempt evidence

Attempt 1. RED commit 3455964f, GREEN commit a6cb1268, base 923f6bd5.

Budget, counted the card's way: 174 added plus deleted lines against 150 (estimate 136). `src/` takes 12 lines (estimate 12). `package.json` and `check-tree.test.ts` take 5 (estimate 5). The new test takes 52 (estimate 40): the full operator set and a line for each fixture list. The card sections take 105 (estimate 79): the PR-TEMPLATE labelled lines under each PR summary heading, the raw numstat block and this note. The coordinator ruled to proceed with no trim and no amendment.

RED, `node --test tests/surface/review-allowance-literals.test.ts` on the base `src/`:
```
    0: 'src/loop/card-runner.ts:3654 latest.review.substantiveBlocks >= 2'
    1: 'src/loop/card-runner.ts:3666 2 - next.review.substantiveDecisions'
    2: 'src/state/bounds.ts:59 r.review.substantiveDecisions >= 2'
    3: 'src/state/bounds.ts:61 r.review.noVerdictRetriesUsed >= 1'
# tests 2
# pass 1
# fail 1
# skipped 0
# duration_ms 1073.9063
```

DoD on a6cb1268, exit 0. Arm 1, `npm run typecheck` (the compiler, then the twenty-one files of `check:tree`):
```
# tests 178
# pass 178
# fail 0
# skipped 0
# duration_ms 7225.4751
```
Arm 2, the ten files in one run:
```
# tests 285
# pass 285
# fail 0
# skipped 0
# duration_ms 73065.7171
```

`git diff --numstat 923f6bd5 a6cb1268`:
```
1	1	package.json
1	1	src/core/review-policy.ts
2	2	src/loop/card-runner.ts
3	3	src/state/bounds.ts
2	1	tests/surface/check-tree.test.ts
52	0	tests/surface/review-allowance-literals.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | review-allowance-literals.test.ts, acceptance 1 | pass |
| 2 | review-allowance-literals.test.ts, acceptance 2; RED above quotes the four base expressions | pass |
| 3 | `npm run typecheck` (check:tree with the file); check-tree.test.ts | pass |
| 4 | DoD arm 2; numstat names under `tests` only the two test files | pass |
| 5 | `git diff 923f6bd5 a6cb1268 -- src`: five constant swaps, one import line | reviewer to verify |

Guard sweep: each row alone in a scratch copy, then `--test-name-pattern "acceptance 1"`.

| Loosened form | Result | Fixture that failed |
|---|---|---|
| drop the reverse operand order | exit 1, # fail 1 | `2 <= x.substantiveDecisions` |
| drop the parenthesis strip | exit 1, # fail 1 | `(x.noVerdictRetriesUsed) === 0` |
| drop the minus form | exit 1, # fail 1 | `2 - x.substantiveDecisions` |
| drop the identifier form | exit 1, # fail 1 | `noVerdictRetriesUsed > 1` |
| limit the operators to `>=` | exit 1, # fail 1 | `2 <= x.substantiveDecisions` |
