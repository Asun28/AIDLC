---
id: T0-REVIEW-EVIDENCE-IDS
title: "`src/core/review-policy.ts` builds and reads the R3 invocation id `r3:<stem>` and the R3 evidence id `r3-<stem>`, and the card runner and review stats call it"
status: merged
branch: T0-REVIEW-EVIDENCE-IDS
worktree: D:\wt\AIDLC\T0-REVIEW-EVIDENCE-IDS
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - src/review/stats.ts
  - tests/core/review-policy.test.ts
  - tests/surface/stats.test.ts
  - tests/scenarios/second-pass.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-REVIEW-EVIDENCE-IDS.md
  - specs/tasks/T0-REVIEW-EVIDENCE-IDS.md
dod_command: npm run typecheck && node --test tests/core/review-policy.test.ts tests/surface/stats.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `r3InvocationId`, which returns `r3:` followed by the reservation file stem it receives.
  - R2. `src/core/review-policy.ts` shall export `r3Stem`, which returns the text after a leading `r3:` of an invocation id, and `undefined` for an id without that prefix.
  - R3. `src/core/review-policy.ts` shall export `r3EvidenceId`, which returns `r3-` followed by the reservation file stem it receives.
  - R4. Each site of the Sites table shall build or read the R3 id through the function that the table names, in place of its `r3:` or `r3-` literal and its `slice(3)`.
  - R5. A card run shall store each R3 invocation id as `r3:<stem>`, byte-equal to the base.
  - R6. A card run shall store the evidence id of each R3 decision as `r3-<stem>`, byte-equal to the base.
  - R7. `summarizeReviews` shall measure each decided R3 invocation to the evidence `r3-<stem>`, and an invocation id without the `r3:` prefix to the evidence `r3-<id>`.
  - R8. `tests/surface/public-surface.txt` shall list `r3EvidenceId`, `r3InvocationId` and `r3Stem` in code-unit order.
  - R9. `changelog.d/T0-REVIEW-EVIDENCE-IDS.md` shall state in one line that `src/core/review-policy.ts` exports `r3InvocationId`, `r3Stem` and `r3EvidenceId`, which build and read the R3 ids.
acceptance:
  - 1. `tests/scenarios/second-pass.test.ts`, new test. A run with a first pass and a second pass, the clock advanced 5 s while each R3 reviewer runs. Each invocation id matches `^r3:T0-TWO\.r3\.[12]\.[0-9a-f]{8}$`, the evidence holds `r3-` plus the text after `r3:` once, and `r3.durationMs` of `summarizeReviews` is 10000. A characterization test: it passes on the base. [R5] [R6] [R7] [dod arm 2]
  - 2. `tests/surface/stats.test.ts`, new test. Invocation `T1-A.r3.1.aaaaaaaa` with evidence `r3-T1-A.r3.1.aaaaaaaa` 4 minutes after its request gives `r3.durationMs` 240000. A characterization test: it passes on the base. [R7] [dod arm 2]
  - 3. `tests/core/review-policy.test.ts`, new test, through the module namespace: the rows of section Function rows. [R1] [R2] [R3] [dod arm 2]
  - 4. RED receipt, two runs on the base with the candidate's test files: the item 3 test alone fails at its first call; the item 1 and item 2 tests together pass. [R1] [R2] [R3] [R5] [R6] [R7]
  - 5. Guard sweep in the attempt evidence, each row alone in a scratch copy, anchored on text that occurs once, the named file run alone: the rows of section Guard sweep. [R4] [R5] [R6] [R7]
  - 6. `npm run typecheck` passes `tests/surface/public-surface.test.ts` through `check:tree` with the three names in the list. [R8] [dod arm 1]
  - 7. The other DoD files pass with no line changed. The candidate changes no test file other than the files of items 1 to 3 (reviewer-verified against the diff). [R5] [R6] [dod arm 2]
  - 8. Each changed line under `src/` is a Sites table site, an import name or a line of R1 to R3 (reviewer-verified against the diff). [R4]
  - 9. The changelog line states R9 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
depends_on: [T0-LEDGER-OPEN-SETS, T0-PUBLIC-SURFACE-LIST]
budget: 150
tdd: true
sweep: "Main c305fd67. Issue 563 cites fc3b8684; every R3 site moved. `git grep -n -E \"r3:|r3-|slice\\(3\\)\" -- src`: the eight `src/loop/card-runner.ts` lines and the two `src/review/stats.ts` lines of the Sites table; the comments `stats.ts:7` and `:186-187`, which stay; the `r3:` property of `stats.ts:124`, `:142` and `:573`; and `slice(3)` of other text at `src/probes/git.ts:148`, `:154` and `src/probes/processes.ts:100`. No other `src/` file builds or reads an R3 id. The stem `${card.id}.r3.${n}.<8 hex>` is built at `card-runner.ts:2658` and never parsed. Tests that pin the stored forms: `tests/scenarios/journal-owed.test.ts:252` (`^r3:T1-JO\\.r3\\.1\\.[0-9a-f]{8}$`), `tests/scenarios/t0-flow.test.ts:3246` (`r3-T1-REC.r3.4.stop`), the `r3:` and `r3-` fixtures of `tests/surface/stats.test.ts:44-51`, `:169-170` and `:236-238`. Tests of the changed methods: `repairCanonical` in t0-flow, r3-fallback and review-rule-ship; the `.failed.json` release in t0-flow and r3-fallback; the retained result in retain-stale-candidate and t0-flow. No test covers an un-prefixed id in `decidedAt`; item 2 adds it. The three functions join the library surface through `src/index.ts:13`. Prototype of 2026-12-02 on c305fd67: 32 `src/` lines and 28 test lines passed `tsc` and the DoD files (353 tests, 170 s); items 1 and 2 passed on the base and item 3 failed there with a TypeError; each guard-sweep row failed the items it names."
forbid: [network, credentials]
non_goals:
  - "T0-REVIEW-EVIDENCE-IDS-2: the R2 reservation id and the R2 evidence id `pre-review-<cycle>-<round>-<attempt>` (`card-runner.ts:3275`, `:3326`; `stats.ts:353-354`), and a scan of `src/` that finds each id text once"
  - "the R3 file stem `<card>.r3.<n>.<8 hex>` and the comments of `stats.ts` that name the id forms"
  - "a change of a stored id, a file name under `.review/`, a journal event, or the fallbacks of `decidedAt` for old records"
hygiene: "Restore a guard-sweep row by copy from a backup: the PreToolUse hook refuses `git checkout --`. Write the expected ids of items 1 and 2 as literals, never through the new functions (lesson T0-REVIEW-R3-AREAS)."
doc_sync: none
---

# T0-REVIEW-EVIDENCE-IDS

## Deliverable
Three functions of `src/core/review-policy.ts` build and read the R3 ids, and the card runner and `summarizeReviews` call them in place of literals.

## Why
Issue 563 (audit index 532). The card runner builds `r3:<stem>` and `r3-<stem>` inline, and `src/review/stats.ts` rebuilds the evidence id from the same convention. A missing artifact is a legal state in `stats.ts`. So a change of either form on one side makes the R3 durations and the wall time of `aidlc review stats` fall back to other values with no error.

This card is the first of two. T0-REVIEW-EVIDENCE-IDS-2 moves the R2 ids and adds the scan of `src/`, which can pass only after both cards.

## Order
- T0-LEDGER-OPEN-SETS (running) changes `src/loop/card-runner.ts:800`, `:1436`, `:1806`, `:1875`, `:3825`, `:3883` and its `reconcile.ts` import. This card changes the lines of the Sites table and the import `:18`. No line is shared; the coordinator runs this card after that merge.
- T0-PUBLIC-SURFACE-LIST adds the list that R8 extends.
- Required order: T0-LEDGER-OPEN-SETS, T0-LEDGER-OPEN-SETS-GUARD, T0-PUBLIC-SURFACE-LIST, this card. The coordinator refreshes the line numbers of the Sites table and the sweep after those merges.

## Sites
Line numbers at main c305fd67.

| Site | Method | Becomes |
|---|---|---|
| `src/loop/card-runner.ts:2659` | `formalReview`, the reservation | `r3InvocationId(fileStem)` |
| `src/loop/card-runner.ts:2765`, `:2778` | `repairCanonical` | one `r3Stem` call; return when it is `undefined` |
| `src/loop/card-runner.ts:2862`, `:2864` | `retainedFormalResult` | `r3Stem` |
| `src/loop/card-runner.ts:2960`, `:2961` | `releaseFailedReservation` | `r3Stem` |
| `src/loop/card-runner.ts:3004` | `commitFormalResult`, the evidence | `r3EvidenceId(fileStem)` |
| `src/review/stats.ts:190`, `:191` | `decidedAt` | `r3Stem(...) ?? invocationId`, then `r3EvidenceId` |

## Function rows
Acceptance 3.
- `r3InvocationId('T1-X.r3.1.abcd1234')` is `'r3:T1-X.r3.1.abcd1234'`.
- `r3Stem` maps `'r3:T1-X.r3.1.abcd1234'`, `'r3:'`, `'T1-X.r3.1.abcd1234'` and `'R3:x'` to `'T1-X.r3.1.abcd1234'`, `''`, `undefined` and `undefined`.
- `r3EvidenceId('T1-X.r3.1.abcd1234')` is `'r3-T1-X.r3.1.abcd1234'`.

## Guard sweep
Acceptance 5.
- G1. `r3EvidenceId` returns `r3_` and the stem: items 1, 2 and 3 fail.
- G2. `decidedAt` passes the whole invocation id to `r3EvidenceId`: item 1 fails.
- G3. `decidedAt` drops `?? invocation.invocationId`: item 2 fails.
- G4. `r3Stem` drops its prefix check and always cuts 3 characters: items 2 and 3 fail.
- G5. `r3InvocationId` returns `R3:` and the stem: items 1 and 3 fail.

## Budget
Added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/core/review-policy.ts`: the prefix constant, three functions with a comment line each, a blank line | 8 |
| `src/loop/card-runner.ts`: the import and the sites | 18 |
| `src/review/stats.ts`: the import and two lines | 6 |
| Items 1, 2 and 3: 16, 6 and 6 lines | 28 |
| `tests/surface/public-surface.txt` and the changelog fragment | 4 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: one attempt line; one text block with four label lines and four raw five-line TAP summaries (the RED run of item 3, the base run of items 1 and 2, both DoD arms); a nine-row acceptance table whose item 5 row names the items each guard-sweep row failed; three blank lines | 40 |
| Total | 146 |

The rows above the list are the line counts of the prototype. The margin is 4 lines and comes from the evidence format only: no separate guard-sweep table. A lane over 150 stops for an owner size exception.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/review-policy.test.ts tests/surface/stats.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the three new tests pass, and the other files pass with no line changed.
## PR summary
### What
`src/core/review-policy.ts` exports `r3InvocationId`, `r3Stem` and `r3EvidenceId`. The card runner and `aidlc review stats` call them in place of the `r3:` and `r3-` literals and `slice(3)`.
### Why / Intent
Issue 563. Each side built the R3 ids inline, so a change on one side made the R3 durations fall back to other values with no error. The R2 ids follow in T0-REVIEW-EVIDENCE-IDS-2.
### How / Behaviour
`r3InvocationId` and `r3EvidenceId` put `r3:` or `r3-` before a reservation file stem. `r3Stem` returns the text after a leading `r3:`, or undefined. The seven sites in `card-runner.ts` and `decidedAt` in `stats.ts` call them.
### System impact
- CLI/API/state compatibility: the stored ids stay `r3:<stem>` and `r3-<stem>`, byte-equal to the base. The library gains three exports.
- Performance and resource lifetime: Not applicable: no process, file or loop changes.
- Concurrency and locking: Not applicable: no lock or write changes.
### Security
- Permissions and trust boundaries: Not applicable: no new path or permission.
- Untrusted input: Not applicable: the functions read ids from the stored ledger, as before.
- Secrets and personal data: Not applicable: no new output.
- Dependency changes: Not applicable: no package changes.
### Tests and review
Three new tests: the function rows, a two-pass card run that pins the stored ids and the R3 duration, and the stats duration of an id without `r3:`.
- Failure cases: an id without the prefix, `R3:` in upper case, and the bare prefix `r3:`.
- Evidence and verification limits: the DoD ran on Windows in the card worktree. CI runs the full suite and the build.
### Risk
Low. The change replaces literals with calls that return the same text.
- Failure and detection: a changed id form fails the item 1 and 2 tests and `journal-owed.test.ts` in the DoD.
- Rollback and state recovery: revert the merge commit. No state changes.
### Ownership
Card T0-REVIEW-EVIDENCE-IDS, goal g-20261206101523-7b0c96, issue 563.
### Docs
Not applicable: no doc names the R3 id forms. `changelog.d/T0-REVIEW-EVIDENCE-IDS.md` records the change.
## Attempt evidence
Attempt 1 on base f43aac8f, TEMP and TMP `D:\tmp\aidlc-rei`. Sites moved one line from c305fd67 (`card-runner.ts:2660` to `:3005`); each still holds its literal.
```text
RED item 3 alone, base: node --test --test-name-pattern "T0-REVIEW-EVIDENCE-IDS acceptance 3" tests/core/review-policy.test.ts (exit 1)
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
Base, items 1 and 2: node --test --test-name-pattern "T0-REVIEW-EVIDENCE-IDS acceptance [12]" tests/scenarios/second-pass.test.ts tests/surface/stats.test.ts (exit 0)
# tests 2
# suites 1
# pass 2
# fail 0
# cancelled 0
DoD arm 1, candidate: npm run typecheck (exit 0)
# tests 209
# suites 34
# pass 209
# fail 0
# cancelled 0
DoD arm 2, candidate: node --test with the eleven DoD files (exit 0)
# tests 357
# suites 27
# pass 357
# fail 0
# cancelled 0
```
| Item | Proof | Result |
| --- | --- | --- |
| 1 | `second-pass.test.ts` `T0-REVIEW-EVIDENCE-IDS acceptance 1`; passes on the base. Repair 1 (R3 decision 1, F1): the regex escapes its three dots; it accepts `r3:T0-TWO.r3.1.abcd1234` and refuses `r3:T0-TWOXr3X1Xaaaaaaaa`, `r3:T0-TWO.r3.3.abcd1234` and `r3-T0-TWO.r3.1.abcd1234`; the repaired test passes on the base | pass |
| 2 | `stats.test.ts` `T0-REVIEW-EVIDENCE-IDS acceptance 2`; passes on the base | pass |
| 3 | `review-policy.test.ts` `T0-REVIEW-EVIDENCE-IDS acceptance 3`, through `import * as policy` | pass |
| 4 | RED above; item 3 fails at its first call, `review-policy.test.ts:887`: `TypeError: policy.r3InvocationId is not a function`. Items 1 and 2 pass on the base | recorded |
| 5 | Guard sweep, each row alone on a backup copy, restored by copy, each item test run alone: G1 fails items 1, 2, 3; G2 item 1; G3 item 2; G4 items 2, 3; G5 items 1, 3 | pass |
| 6 | `npm run typecheck` (arm 1) passes `public-surface.test.ts` with the three names after `quotedList` | pass |
| 7 | Arm 2: the other DoD files pass unchanged; only the files of items 1 to 3 change under `tests/` besides `public-surface.txt` | for review |
| 8 | `src/` diff: the R1 to R3 lines, two import lines and the sites of the Sites table | for review |
| 9 | `changelog.d/T0-REVIEW-EVIDENCE-IDS.md`; `changelog-fragments.test.ts` in arm 2 | pass |
