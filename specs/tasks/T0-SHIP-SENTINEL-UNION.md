---
id: T0-SHIP-SENTINEL-UNION
title: "The failure sentinels of the GitHub ship path are one exported list with a union type, so a mistyped name fails the typecheck"
status: merged
branch: T0-SHIP-SENTINEL-UNION
worktree: D:\wt\AIDLC\T0-SHIP-SENTINEL-UNION
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-sentinels.test.ts
  - changelog.d/T0-SHIP-SENTINEL-UNION.md
  - specs/tasks/T0-SHIP-SENTINEL-UNION.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-sentinels.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/surface/budget-doc.test.ts tests/surface/enum-once.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/github-ship.ts` shall export `GITHUB_SHIP_FAILURES`, a readonly list of the 19 names of the Names section.
  - R2. `src/delivery/github-ship.ts` shall export `GitHubShipFailure`, the union type of the members of `GITHUB_SHIP_FAILURES`.
  - R3. The first parameter of `fail` in `GitHubShipPath.ship` and the `sentinel` member that `baseSync` and `mergeChangelog` return shall have the type `GitHubShipFailure`.
  - R4. WHEN a receipt with exit code 1 and no timeout holds a member of `GITHUB_SHIP_FAILURES` and a detail, then `[SAGA-FAIL]`, then a `[SAGA-RESUME]` line, `classifyShipOutput` shall return an outcome other than `unclassified`.
  - R5. The ship output of `GitHubShipPath` shall stay as on main for every run.
  - R6. The outcome that `classifyShipOutput` returns shall stay as on main for every receipt.
  - R7. `changelog.d/T0-SHIP-SENTINEL-UNION.md` shall hold one line, in the form of `changelog.d/README.md`, stating that the GitHub ship path exports its failure sentinel names as `GITHUB_SHIP_FAILURES` and their union type as `GitHubShipFailure`.
  - R8. The candidate shall change at most 40 lines of `src/delivery/github-ship.ts`, counted as added plus deleted lines by `git diff --numstat` against the base.
acceptance:
  - 1. `tests/infra/github-ship-sentinels.test.ts`, new, test 1. For each member of `GITHUB_SHIP_FAILURES`, the R4 receipt gives an outcome other than `unclassified`, and the assertion message names the member. The same receipt with `[SHIP-TYPO]` gives `unclassified`. [R1] [R4] [dod arm 2]
  - 2. Same file, test 2. One `// @ts-expect-error` line each passes `'[SHIP-TYPO]'` as a `GitHubShipFailure`, and as the `sentinel` of the return type of `baseSync` and of `mergeChangelog`; an indexed access type reaches a private method. No such line holds another error, such as an unused local. [R2] [R3] [dod arm 1]
  - 3. Issue acceptance 1, `fail('[SHIP-TYPO]', '')` fails the typecheck. In a scratch copy, the line `if (req.cardId === '') return fail('[SHIP-TYPO]', '');` before the first `fail` call of `ship` makes `npm run typecheck` report TS2345 at that line. The Attempt evidence quotes it, and the candidate holds no such line. [R3] [dod arm 1]
  - 4. Guard sweep in a scratch copy, each mutation anchored on text found once, the Attempt evidence quoting each result. `GitHubShipFailure` widened to `string` gives TS2578 at each line of item 2. A `baseSync` return type with `sentinel: string` fails the typecheck. `'[SHIP-GH-UNAVAILABLE]'` removed from the list gives TS2345 at its `fail` call. `'[SHIP-TYPO]'` added to the list fails test 1 and names it. [R1] [R2] [R3] [R4] [dod arm 1] [dod arm 2]
  - 5. Issue acceptance 3. The DoD test files that run `GitHubShipPath` (`github-ship`, `github-ship-account`, `github-ship-merge-refused`, `pr-summary`, `ship-effect-unknown`, `journal-owed`, `review-rule-ship`) pass with no line changed. [R5] [dod arm 2]
  - 6. `src/delivery/ship.ts` is outside `allow_paths`, so `SENTINEL_MAP` keeps its order, and `tests/infra/ship.test.ts` and `tests/scenarios/ship-failure-text.test.ts` pass with no line changed. [R6] [dod arm 2]
  - 7. The list holds exactly the 19 names of the Names section (reviewer-verified against the diff). [R1]
  - 8. The changelog line states R7 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 9. The Attempt evidence quotes `git diff --numstat <base> <candidate>`, and its `src/delivery/github-ship.ts` row sums to 40 or fewer. [R8]
  - 10. `npm run typecheck` exits 0, `check:tree` included. [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main 67b19790; github-ship.ts, ship.ts, card-runner.ts and ci-policy.ts unchanged since e800581d. The grep of the Names section gives 36 literal sites and 19 distinct names; `fail` is at :322, and its two calls with a variable name are :414 and :515. At fc3b8684, the main of issue 554, there were 18 names: `[SHIP-GH-UNAVAILABLE]` came after it, with T0-SHIP-AUTH-EXIT-CODE (PR 653). T0-SHIP-CALL-RETRY (PR 701) added no name. Readers of the names: `src/delivery/ship.ts:73` (`GH_UNAVAILABLE`), `:75-102` (`SENTINEL_MAP`), `:280` (`[SHIP-EFFECT-UNKNOWN]`), `:314` (`unclassified`); `src/loop/card-runner.ts:3772`, `:3774`; `src/core/ci-policy.ts:59`, `:123`, `:139`, `:142`, `:149`, `:166`. `src/index.ts:38` re-exports github-ship.ts, so both new names become package exports. Tests that read github-ship.ts as text: `tests/surface/budget-doc.test.ts:29-30` (no `CARD-BUDGET-*` or `R3-DIFF-TOO-LARGE` in the file), `tests/surface/enum-once.test.ts:78`, `tests/infra/update-json.test.ts:235-237`, `tests/infra/github-ship.test.ts:1281` (the file header). `tests/infra/ship.test.ts:17-43` covers one name per class. `tests/scenarios/t0-flow.test.ts:4753` subclasses `GitHubShipPath` and overrides only `ship`. Overlap: the open cards T1-SHIP-PUBLISH and T1-SHIP-SCAN also change github-ship.ts; their github-ship.ts changes are serialized after this card. T1-SHIP-SCAN prints `check-secrets: <detail>` through `fail` (its R8), so at its PREPARE it must add the name `check-secrets:` to `GITHUB_SHIP_FAILURES` and run `tests/infra/github-ship-sentinels.test.ts` in its DoD."
forbid: [network, credentials]
non_goals:
  - "a change of a sentinel name, of its class or of the order of `SENTINEL_MAP`"
  - "a type for `ShipResult.sentinels`, for `SENTINEL_MAP` or for the reads in `src/loop/card-runner.ts` and `src/core/ci-policy.ts`"
  - "the names that the scaffold `scripts/task.ps1` prints, and the lines that are no failure: `[SAGA-DONE]`, `[SHIP-TIME]`, `[CI-GATE-WAIT]`, `[CI-GATE-PASS]`, `[CI-GATE-LOG]`, `[CI-GATE-STEP]`"
  - "a test that drives `GitHubShipPath` to print each name"
hygiene: "No behaviour changes. RED on main is the missing export: TS2305, then TS2578 at the item 2 lines, and the import error of test 1. The test 1 assertions pass on main for each of the 19 names. The arrow helpers `failed` (:624), `failedStep` (:675) and `failed` (:719) return object literals; TypeScript widens their `sentinel` to `string`, so each needs a return type (TS2322 without one). The src change is capped at 40 lines (R8); a prototype took 26 src lines and 28 test lines. The 14 DoD test files after the typecheck took about 48 s on main. `tests/scenarios/t0-flow.test.ts` stays out of the DoD: the typecheck covers its subclass, and CI runs it."
doc_sync: none
---

# T0-SHIP-SENTINEL-UNION

## Deliverable
Every failure sentinel that `GitHubShipPath` prints is a member of one exported list, and a name outside it fails the typecheck. Issue 554 (index 532), the proposed work.

`fail(sentinel: string, ...)` (`src/delivery/github-ship.ts:322`) and the `{ sentinel: string }` returns of `baseSync` (:621) and `mergeChangelog` (:672) take any text. A name that `classifyShipOutput` does not know becomes `unclassified` (`src/delivery/ship.ts:314`). The card runner stops that card as a tool failure.

The list sits in `src/delivery/github-ship.ts`, beside the code that prints the names. The type is derived from the list, so test 1 reads the same members that the typecheck allows. `src/delivery/ship.ts` does not change.

## Names
The 19 names at main 67b19790, the `src/delivery/github-ship.ts` lines that print them, and the class each gives on main for the R4 receipt. The grep:

```
git grep -n -o -E "(fail\(|sentinel: )'\[[A-Z0-9-]+\]'" -- src/delivery/github-ship.ts
```

| Name | Lines | Class |
|---|---|---|
| `[SHIP-SCOPE-CARD-ABSENT]` | 350 | scope-blocked |
| `[SHIP-GH-UNAVAILABLE]` | 355 | pr-failed |
| `[SHIP-AUTH]` | 356 | auth-failed |
| `[SHIP-COMMIT-FAIL]` | 360, 362, 365 | merge-failed |
| `[R3-NO-VERDICT-JSON]` | 372, 377 | review-no-verdict |
| `[R3-SPEC-BLOCK]` | 380 | review-blocked |
| `[R3-STALE-VERDICT-SHA]` | 381 | review-no-verdict |
| `[SHIP-PR-BASE-UNKNOWN]` | 394, 396, 401, 404 | pr-failed |
| `[SHIP-EFFECT-UNKNOWN]` | 418, 427, 444, 495 | effect-unknown |
| `[SHIP-LOCAL-MERGE-FAIL]` | 419 | merge-failed |
| `[SHIP-PUSH-FAIL]` | 428 | push-failed |
| `[SHIP-PR-NUMBER-FAIL]` | 445, 447 | pr-failed |
| `[CI-GATE-TIMEOUT]` | 464, 484 | ci-timeout |
| `[CI-GATE-RED]` | 481 | ci-red |
| `[SHIP-MERGE-FAIL]` | 516, 518, 521 | merge-failed |
| `[SHIP-BASE-SYNC-FAIL]` | 624, 675, 714, 718, 719 | merge-failed |
| `[SHIP-BASE-SYNC-CONFLICT]` | 660 | merge-failed |
| `[SHIP-BASE-SYNC-COMMITTED]` | 728 | merge-failed |
| `[SHIP-BASE-SYNC-MERGED]` | 730 | merge-failed |

## Budget
Added plus deleted lines of the lane. The card is committed to main before the lane starts, so its front matter and the sections above do not count. The sections the implementer adds do count.

| Part | Lines |
|---|---|
| `src/delivery/github-ship.ts`: the list, the type and a `SyncFailure` alias with their comments (14); `fail`, two return types and three helper return types, six lines changed (12) | 26 |
| `tests/infra/github-ship-sentinels.test.ts`: imports and the receipt helper (10), test 1 (5), test 2 (11), header and blank lines (4) | 30 |
| The changelog fragment | 1 |
| This card, Attempt evidence: RED output (10), the TAP summaries of the two DoD arms (14), numstat (6), item table (12), guard-sweep table with the item 3 row (8), headings and blank lines (6) | 56 |
| This card, `## PR summary`: nine `###` headings, one or two lines each, with blank lines | 32 |
| Total | 145 |

`budget: 150` keeps 5 lines of margin. At the 40-line src cap of R8 the total is 159, above 150. The Attempt evidence quotes the TAP summary of each DoD arm, not of each file.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-sentinels.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/surface/budget-doc.test.ts tests/surface/enum-once.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the two tests of `tests/infra/github-ship-sentinels.test.ts` pass, the typecheck reports no error, and the other test files pass with no line changed.
