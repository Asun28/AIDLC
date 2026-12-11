---
id: T0-LEDGER-OPEN-SETS-GUARD
title: "The three open-status sites of `src/loop/release-runner.ts` read the ledger constants, and a `check:tree` test refuses either set written inline under `src/`"
status: merged
branch: T0-LEDGER-OPEN-SETS-GUARD
worktree: D:\wt\AIDLC\T0-LEDGER-OPEN-SETS-GUARD
allow_paths:
  - src/loop/release-runner.ts
  - tests/surface/ledger-open-sets.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - specs/tasks/T0-LEDGER-OPEN-SETS-GUARD.md
dod_command: npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/fault-points.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each site of the Sites table shall test an operation status against the constant that the table names, in place of its array literal.
  - R2. WHEN a `.ts` file under `src/` holds a string-literal array with the members of either set, in any order, quotes, spacing or line breaks, other than the declarations in `reconcile.ts`, `tests/surface/ledger-open-sets.test.ts` shall fail and name the file and line.
  - R3. Each site of the Sites table shall give an operation of each status the outcome it gives on the base.
  - R4. The `check:tree` script of `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/ledger-open-sets.test.ts`, which reads `src/` whole.
acceptance:
  - 1. `tests/surface/ledger-open-sets.test.ts`, test 2. The scan of a fixture text with CRLF line ends finds the four-member set out of order, the three-member set over four lines with mixed quotes and a trailing comma, and the three-member set with no spaces, each at the line of its `[`. It does not find `['issued', 'running']`, `['intended', 'issued', 'running']` or a set with a fifth member. [R2] [dod arm 2]
  - 2. In test 3, the scan of every `.ts` file under `src/` finds only the declarations of `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES` in `src/coordination/reconcile.ts`, at their lines. On the base it also finds the three sites of the Sites table, and the RED receipt quotes them. [R1] [R2] [dod arm 2]
  - 3. Guard sweep in the attempt evidence. At `:273` and `:508`, the constant swapped for the other fails the test file that the Sites table names. The swap at `:308` changes no outcome, for the reason the table gives. [R1] [R3]
  - 4. Scan sweep in the attempt evidence. Each loosened scan of the Scan sweep list, run alone, fails test 2. [R2]
  - 5. The other DoD files pass with no line changed. The candidate changes no test file other than `tests/surface/ledger-open-sets.test.ts` and `tests/surface/check-tree.test.ts` (reviewer-verified against the diff). [R3] [dod arm 2]
  - 6. Each changed line under `src/` differs from its base line only by a constant in place of an array literal or an added import name (reviewer-verified against the diff). [R1] [R3]
  - 7. `npm run typecheck` runs the new tests through `check:tree`, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R4] [dod arm 1]
depends_on: [T0-LEDGER-OPEN-SETS, T0-LOOP-DEAD-PARAMS]
budget: 150
tdd: true
sweep: "Main 89c4d2bb. `git grep -n -E \"\\[('(intended|issued|running|UNKNOWN)',? ?)+\\]\" -- src`, then a prototype of the R2 scan over every `.ts` file under `src/`: ten sites on main. T0-LEDGER-OPEN-SETS takes seven (`src/coordination/reconcile.ts:105` and six in `src/loop/card-runner.ts`); on its candidate the scan finds the two declarations and the three sites of the Sites table. The grep also finds three other sets, which the scan does not match: `src/audit/verifier.ts:92` (`intended`, `issued`, `running`), `release-runner.ts:325` (`issued`, `running`) and `:328` (`intended`, `UNKNOWN`). Issue 536 cites fc3b8684; the release-runner lines are unchanged since. T0-LOOP-DEAD-PARAMS (PR 759, main 34eb9b52) changed `release-runner.ts` at `:644` only; every cited line holds at 34eb9b52. Probe of 2026-12-02 on the prototype of T0-LEDGER-OPEN-SETS: the swap at `:273` fails release-lease, at `:508` release-reissue. The swap at `:308` passed release, release-lease and release-reissue there, and also release-publication, release-report-step, health-op, op-clock, ops-cwd and unresolved-narration on 3124f0ff. The scan reads `src/` with the call form of `tests/surface/check-tree.test.ts` test 4, so R4 lists it; the list has 21 files on main, so test 1 says twenty-two. Tests write the four-status set inline at `tests/scenarios/release-lease.test.ts:26` and `tests/scenarios/release-reissue.test.ts:21`; the scan reads `src/` only."
forbid: [network, credentials]
non_goals:
  - "part 2 of issue 536: the strict enumeration of `ReleaseRunner.strictLedger` (`src/loop/release-runner.ts:200-223`) moved into `OperationLedger`"
  - "the sets of one site each (`release-runner.ts:325`, `:328`) and the set of `src/audit/verifier.ts:92`: the scan matches the members of a whole literal, so a subset or superset does not count"
  - "a scan of `tests/`, or of a set built other than as one array literal of string literals: a template literal, a spread, a variable or a comment inside the brackets is not matched"
  - "a changelog fragment: no export, status, refusal text, wait or stop changes"
hygiene: "The scan matches each literal over the whole file text, so a literal split over lines counts, and it gives the line of the `[`. Test 3 compares the complete list of hits with the two declarations at the lines where `reconcile.ts` declares them; there is no exempt list. Guard sweep, each row a pattern edit anchored on text that occurs once, the named file run alone, then restored. Scan sweep, each row alone in a scratch copy of the test, then `--test-name-pattern \"R2: the scan\"`."
doc_sync: none
---

# T0-LEDGER-OPEN-SETS-GUARD

## Deliverable
The three open-status sites of `src/loop/release-runner.ts` read `OPEN_OPERATION_STATUSES` or `OPEN_PAST_INTENT_STATUSES`, and a `check:tree` test fails on either set written inline under `src/`.

## Why
Issue 536, part 1 (audit index 532), second of two cards. T0-LEDGER-OPEN-SETS exports the two sets and changes seven sites. This card changes the last three, so the scan the issue asks for can pass.

## Sites
Line numbers at main 89c4d2bb. T0-LEDGER-OPEN-SETS leaves `release-runner.ts` as it is and moves the `reconcile.ts` lines below `:26` down 5 lines.

| Site | Method | Constant | Test that fails when the other constant is used |
|---|---|---|---|
| `src/loop/release-runner.ts:273` | `releaseLeases` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/release-lease.test.ts` |
| `src/loop/release-runner.ts:308` | `step`, reconcile first | `OPEN_PAST_INTENT_STATUSES` | none: `recordIntent` writes an `intended` record with no `providerOperationId` (`src/coordination/reconcile.ts:61-76`), only `markIssued` and `reconcile` set one, and they set another status; the loop skips a record without one (`release-runner.ts:311`) |
| `src/loop/release-runner.ts:508` | `settleStep` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/release-reissue.test.ts` |

## Scan sweep
Each row loosens the scan in one way, and test 2 fails on it:
- line breaks: `[ \t]*` in place of each `\s*`;
- quotes: single-quoted strings only;
- trailing comma: no optional `,` before `]`;
- order: members compared in order, not as a sorted set.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/loop/release-runner.ts`: three sites and the import | 8 |
| `tests/surface/ledger-open-sets.test.ts`: two imports, the root, the scan, tests 2 and 3 | 31 |
| `package.json` and `tests/surface/check-tree.test.ts` (entry, test 1 title) | 5 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: the attempt line, one text block with the three RED hits and the raw five-line TAP summaries of the RED run and both DoD arms, the acceptance table (10), the sweep table (11), blank lines | 48 |
| Total | 134 |

The rows above the PR summary are the line counts of a prototype on the prototype of T0-LEDGER-OPEN-SETS. It passed `tsc`, `check-tree.test.ts` and the DoD test files. On its base, test 3 failed on the three sites; each loosened scan of the Scan sweep failed test 2. The card sections follow T0-REVIEW-ALLOWANCE-CONST (41 and 63 lines) and T0-STORE-LOCK-SECTION (29 and 33 lines).

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/fault-points.test.ts
```
- Expected exit code: 0
- Assertion: the new tests pass, the typecheck runs them through `check:tree`, and the other files pass with no line changed.
