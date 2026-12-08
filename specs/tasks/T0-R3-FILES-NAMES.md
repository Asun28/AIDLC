---
id: T0-R3-FILES-NAMES
title: "`src/review/formal-artifacts.ts` holds the R3 stem rule, the four R3 file names under `.review/` and the retained-record write, and the card runner uses them"
status: merged
branch: T0-R3-FILES-NAMES
worktree: D:\wt\AIDLC\T0-R3-FILES-NAMES
allow_paths:
  - src/review/formal-artifacts.ts
  - src/loop/card-runner.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/surface/review-ids-once.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-R3-FILES-NAMES.md
  - bench/baseline.json
  - specs/tasks/T0-R3-FILES-NAMES.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/review/formal-artifacts.ts` shall export `formalStem`, which returns `<card>.r3.<n>.<8 hex>` from a card id and an invocation number.
  - R2. `src/review/formal-artifacts.ts` shall export one path function each for `<stem>.reservation.json`, `<stem>.result.json`, `<stem>.failed.json` and `<card>.json` under a review directory.
  - R3. `src/review/formal-artifacts.ts` shall export `writeRetainedJson`, which writes a record with `writeFileSync` as `JSON.stringify(record, null, 2)` and a final newline.
  - R4. Each site of section Sites shall use the function the table names.
  - R5. For the same state, clock, configuration and reviewer answers, the card runner shall write each R3 file under `.review/` with the base name, keys, key order, indentation and final newline.
  - R6. Of the `.ts` files under `src/`, only `src/review/formal-artifacts.ts` shall hold the texts `.result.json`, `.reservation.json` and `.r3.${`.
  - R7. The Module map of `docs/ARCHITECTURE.md` shall state (a) that `src/review/formal-artifacts.ts` holds the R3 stem rule, file names and retained-record write, and (b) that `aidlc card close --cleanup` copies those files.
  - R8. `changelog.d/T0-R3-FILES-NAMES.md` shall hold one line that states the deliverable.
  - R9. `bench/baseline.json` shall raise the `startFsCalls` ceiling of each journey by the count the new file adds, and change no other value. The PR body shall give issue 889 as the reason.
acceptance:
  - 1. `tests/scenarios/r3-fallback.test.ts`, new test `T0-R3-FILES-NAMES acceptance 1`, an R3 pass with no fallback. The stem of the decided invocation matches `/^<card>\.r3\.1\.[0-9a-f]{8}$/`, and `.review/` holds `<stem>.reservation.json`, `<stem>.result.json` and `<card>.json`. The reservation's text equals `JSON.stringify(doc, null, 2) + '\n'` of its parse, with the key list in order a literal written from a base run. The envelope's and the canonical verdict's texts equal `stableStringify(doc) + '\n'`, with their key lists as literals. Passes on the base. [R1] [R2] [R3] [R5] [dod arm 2]
  - 2. Same file, new test `T0-R3-FILES-NAMES acceptance 2`. A dispatch with `formalReview.command` `['']` rejects with `/review command is empty/` and leaves `<stem>.failed.json`. Its text equals `JSON.stringify(doc, null, 2) + '\n'`, and its keys in order are `invocationId`, `candidateSha`, `at`, `error`, `key`, `seq`. Passes on the base. [R2] [R3] [R5] [dod arm 2]
  - 3. `tests/surface/review-ids-once.test.ts`, new test `T0-R3-FILES-NAMES acceptance 3`. For each of `.result.json`, `.reservation.json` and `.r3.${`, the list of `.ts` files under `src/` whose text holds it is `['src/review/formal-artifacts.ts']`. RED on the base. [R6] [dod arm 1] [dod arm 2]
  - 4. RED receipt: the complete raw TAP on the base with the candidate's test files. Item 3 fails; items 1 and 2 pass. [R5] [R6]
  - 5. The base tests of the DoD files pass with no line changed, among them the envelope recovery of `t0-flow.test.ts` (T1-ENV2, T1-ENV3), its failed-marker tests (T1-REVIEW-FINDINGS-4), its canonical repairs, the envelopes `review-r3-areas.test.ts` reads, and `fault-points.test.ts`. [R4] [R5] [dod arm 2]
  - 6. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R1] [R2] [R3] [R5]
  - 7. `npm run typecheck` passes `module-map.test.ts`, `layers.test.ts` and `export-importers.test.ts` through `check:tree`, and the third DoD arm passes (T1-REVIEW-BENCH acceptance 7 reads every `src/` file, acceptance 9 reads `docs/ARCHITECTURE.md`). [R7] [dod arm 1] [dod arm 3]
  - 8. Reviewer-verified against the diff: each changed line of `card-runner.ts` is a site of section Sites, an import or a reworded comment, and each object literal written at a site keeps its keys and their order. [R4] [R5]
  - 9. The Module map text states R7 (a) and (b) (reviewer-verified against the diff). [R7]
  - 10. The changelog line states R8 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 11. Attempt evidence: `npm run build && npm run bench -- --check --json` on the candidate exits 0, and every journey reports entry `dist` and a `startFsCalls` count within its raised ceiling. The diff of `bench/baseline.json` changes only the six `startFsCalls` ceilings (reviewer-verified against the diff). [R9]
depends_on: [T0-REVIEW-EVIDENCE-IDS-2]
budget: 122
tdd: true
sweep: "Main a230896a; issue 565 cites fc3b8684, every site moved. `git grep -n -F -e .result.json -e .reservation.json -e .failed.json -e .r3. -- src`: only `src/loop/card-runner.ts` (the sites below; `.r3.` in `stats.ts:455-459` is property access, not the text `.r3.${`). The R2 marker `:2134` and `:3328` and the sidecar `<stem>.json` and `<stem>.log` of `runReviewPanel` (`src/review/pre-review.ts:1084`; read at `card-runner.ts:2816`, `:2911`, `:2982`) stay. `src/review` may import `core` and `state`, not `loop` (`layers.test.ts`). Every exported value needs an importer under `src/` (`export-importers.test.ts`). `review-bench.test.ts` T1-REVIEW-BENCH acceptance 7 reads every `src/` file for imports of `src/review/bench.ts` (2 s alone, 220 s for the file), so the third arm runs acceptances 7 and 9 only (acceptance 9 reads `docs/ARCHITECTURE.md`); `bench.test.ts:245-254` reads every `src/` file. Pins: `r3-fallback.test.ts:636-642` reads `timeoutMs` of the reservation; `t0-flow.test.ts:3312` reads `key` and `seq` of the marker; `journal-owed.test.ts:252` and `second-pass.test.ts:432` pin invocation stems and the ids built from them; no test pins a file's bytes, so items 1 and 2 add that. T0-R3-FILES-PUBLISH and T0-R3-FILES-READ extend the R7 sentence as they move code. Estimate (added plus deleted): formal-artifacts.ts 30; card-runner.ts 25 (import 1, ten sites 20, two comments 4); r3-fallback.test.ts 30; review-ids-once.test.ts 8; ARCHITECTURE.md 2; changelog 1; total 96."
forbid: [network, credentials]
non_goals:
  - "moving `publishCanonical`, `publishEnvelope` and the `readDoc` closures: card T0-R3-FILES-PUBLISH"
  - "moving `completeEnvelope`: card T0-R3-FILES-READ"
  - "the R2 failure marker (`card-runner.ts:2134`, `:3328`), another record shape (issue 565)"
  - "the reviewer's sidecar `<stem>.json` and log `<stem>.log`, which `runReviewPanel` names"
  - "zod schemas for the R3 files (issue 565, later and separate)"
hygiene: "R9, acceptance 11, `bench/baseline.json` and budget 110 to 122 added 2026-12-08 before any run, under the owner's delegation of 2026-11-24 (coordinator and a fresh Codex read both chose option A of issue 889: on main every journey counts `startFsCalls` 142 of a limit of 142, so a new `src/` file fails the CI bench job; Codex answer: `_local/bench-startfs-consult/answer.txt`). Issue 565 (audit index 532), card 1 of 3: the issue's estimate of 260 moved lines counts twice against the 150-line budget, so the work is split by function group. Lessons checked 2026-12-08: grep tests for a comment's text before rewording it (T0-GATE-LINE-CORE); write expected names and key lists as literals (T0-REVIEW-R3-AREAS); read back regex literals (T0-REVIEW-EVIDENCE-IDS); assert on matched lists (T0-TEMP-CHECKOUT-BENCH); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.formalReview` and `commitFormalResult`: no store write or journal append changes, in sync. Unloaded, each file alone: t0-flow 85 s, review-rule-ship 40 s, review-r3-areas 39 s, fault-points 34 s, bench 33 s. Depends on T0-REVIEW-EVIDENCE-IDS-2, which creates `review-ids-once.test.ts`."
doc_sync: "docs/ARCHITECTURE.md (Module map)"
---

# T0-R3-FILES-NAMES

From issue 565 (audit index 532), card 1 of 3. Cards 2 and 3: T0-R3-FILES-PUBLISH, T0-R3-FILES-READ.

## Deliverable
One module, `src/review/formal-artifacts.ts`, holds the R3 stem rule and the names of the four R3 files, and the card runner writes and finds them through it with the same bytes.

## Sites
`src/loop/card-runner.ts` at main a230896a.

| Site | Method | Becomes |
|---|---|---|
| `:2679` | `formalReview`, the stem | `formalStem(card.id, n)` |
| `:2689` | `formalReview`, the reservation | `writeRetainedJson(` reservation path, the same object literal `)` |
| `:2726` | `formalReview`, the failure marker | `writeRetainedJson(` marker path, the same object literal `)` |
| `:2773` | `publishCanonical` | the canonical path |
| `:2789` | `repairCanonical` | the canonical path |
| `:2809`, `:2897` | `repairCanonical`, `retainedFormalResult` | the result path |
| `:2836` | `publishEnvelope` | the result path |
| `:2899`, `:2981` | `retainedFormalResult`, `releaseFailedReservation` | the marker path, with the stem the filter checked |
| `:2780`, `:2833` | doc comments naming `<stem>.result.json` | "the result envelope", without the file name |

## Guard sweep
- G1. `writeRetainedJson` drops the final newline: items 1 and 2 fail.
- G2. `formalStem` writes `.r4.`: item 1 fails.
- G3. The marker path is `<stem>.fail.json`: item 2 and T1-REVIEW-FINDINGS-4 R3 decision 2 of `t0-flow.test.ts` fail.
- G4. The result path is `<stem>.results.json`: item 1 and the T1-ENV2 tests of `t0-flow.test.ts` fail.
- G5. The canonical path is `<card>.verdict.json`: item 1 fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: item 3 fails on the base and passes after; items 1 and 2 and every base test pass on both.

## PR summary

### What
`src/review/formal-artifacts.ts` holds the R3 stem rule, the four R3 file names under `.review/` and the retained-record write. The card runner writes and finds those files through it. Each file keeps its name, keys, key order and bytes.

### Why / Intent
Issue 565, card 1 of 3. The R3 file names were template texts repeated at ten sites in `card-runner.ts`. Cards T0-R3-FILES-PUBLISH and T0-R3-FILES-READ move the publish and read code next.

### How / Behaviour
The module exports `formalStem`, four path functions and `writeRetainedJson`. Each site of the card's Sites table calls the function the table names. Two doc comments no longer name `<stem>.result.json`.

### System impact
No behaviour change. The files under `.review/` keep their names and bytes.
CLI/API/state compatibility: No command, option, exit code or schema changes.
Performance and resource lifetime: The new `src/` file adds one file call at start, because the entry resolver stats every `src/` file. `bench/baseline.json` raises the six `startFsCalls` ceilings from 117 to 118 (issue 889).
Concurrency and locking: Locks, writes and journal appends are unchanged.

### Security
No new input, path or output.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 and 2 in `r3-fallback.test.ts` pin the bytes and key order of the four R3 files; they pass on main and after. Acceptance 3 in `review-ids-once.test.ts` fails on main and passes after.
Failure cases: An empty review command leaves the failure marker with its keys and bytes.
Evidence and verification limits: The DoD result, the guard sweep and the bench check are in Attempt evidence.

### Risk
Low. Each site keeps its object literal; only the file name expression moves.
Failure and detection: A changed name or byte fails acceptance 1 or 2, or the envelope and marker tests of `t0-flow.test.ts`.
Rollback and state recovery: Revert the commit. Files written before or after read the same.

### Ownership
Card T0-R3-FILES-NAMES, issue 565; the bench ceiling raise, issue 889.

### Docs
The Module map of `docs/ARCHITECTURE.md` and `changelog.d/T0-R3-FILES-NAMES.md`.

## Attempt evidence

RED commit 01f20005 on base f5d30e7c (test files only). A run of only the new tests (`--test-name-pattern "T0-R3-FILES-NAMES"`) on the base source: 5 tests, 2 pass (items 1, 2), 3 fail (item 3, one test per text). Complete raw TAP:

```text
TAP version 13
# Subtest: T0-R3-FILES-NAMES acceptance 1: an R3 pass writes the reservation, the result envelope and the canonical verdict under .review/ with the stem rule, the keys and the bytes of the base [R1] [R2] [R3] [R5]
ok 1 - T0-R3-FILES-NAMES acceptance 1: an R3 pass writes the reservation, the result envelope and the canonical verdict under .review/ with the stem rule, the keys and the bytes of the base [R1] [R2] [R3] [R5]
  ---
  duration_ms: 700.2235
  type: 'test'
  ...
# Subtest: T0-R3-FILES-NAMES acceptance 2: a dispatch whose command is empty rejects and leaves <stem>.failed.json with the keys and the bytes of the base [R2] [R3] [R5]
ok 2 - T0-R3-FILES-NAMES acceptance 2: a dispatch whose command is empty rejects and leaves <stem>.failed.json with the keys and the bytes of the base [R2] [R3] [R5]
  ---
  duration_ms: 486.2893
  type: 'test'
  ...
# Subtest: T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .result.json [R6]
not ok 3 - T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .result.json [R6]
  ---
  duration_ms: 27.5391
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-R3-FILES-NAMES\\tests\\surface\\review-ids-once.test.ts:21:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/loop/card-runner.ts'
    -   'src/review/formal-artifacts.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/review/formal-artifacts.ts'
  actual:
    0: 'src/loop/card-runner.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-R3-FILES-NAMES/tests/surface/review-ids-once.test.ts:24:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .reservation.json [R6]
not ok 4 - T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .reservation.json [R6]
  ---
  duration_ms: 33.1755
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-R3-FILES-NAMES\\tests\\surface\\review-ids-once.test.ts:21:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/loop/card-runner.ts'
    -   'src/review/formal-artifacts.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/review/formal-artifacts.ts'
  actual:
    0: 'src/loop/card-runner.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-R3-FILES-NAMES/tests/surface/review-ids-once.test.ts:24:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .r3.${ [R6]
not ok 5 - T0-R3-FILES-NAMES acceptance 3: of the .ts files under src/, only src/review/formal-artifacts.ts holds .r3.${ [R6]
  ---
  duration_ms: 28.5764
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-R3-FILES-NAMES\\tests\\surface\\review-ids-once.test.ts:21:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/loop/card-runner.ts'
    -   'src/review/formal-artifacts.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/review/formal-artifacts.ts'
  actual:
    0: 'src/loop/card-runner.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-R3-FILES-NAMES/tests/surface/review-ids-once.test.ts:24:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..5
# tests 5
# suites 0
# pass 2
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3207.9518
```

Guard sweep, each row alone in a scratch copy of the candidate with its own TEMP and TMP, each named test file run alone:

| Row | Mutation in `formal-artifacts.ts` | Result |
|---|---|---|
| G1 | `writeRetainedJson` drops the final newline | `r3-fallback.test.ts` 42 pass, 2 fail: items 1 and 2 |
| G2 | `formalStem` writes `.r4.` | `r3-fallback.test.ts` 42 pass, 2 fail: items 1 and 2 |
| G3 | marker path `<stem>.fail.json` | `r3-fallback.test.ts` 1 fail: item 2; `t0-flow.test.ts` 3 fail, among them T1-REVIEW-FINDINGS-4 R3 decision 2 (findings 5 and 15) |
| G4 | result path `<stem>.results.json` | `r3-fallback.test.ts` 3 fail, item 1 among them; `t0-flow.test.ts` 4 fail, among them the T1-ENV2 envelope tests (T1-REVIEW-FINDINGS-4 R3 decision 1, R2 cycle 1 round 1) |
| G5 | canonical path `<card>.verdict.json` | `r3-fallback.test.ts` 5 fail, item 1 among them |

Bench (item 11): `npm run build && npm run bench -- --check --json` on the candidate exits 0. Every journey reports entry `dist` and `startFsCalls` 143, within the limit 143 of the raised ceiling 118 (`max(118 * 1.1, 118 + 25)`). Before the raise the same check exited 1 with 143 above 142 on all six journeys.

| Item | Proof | Result |
|---|---|---|
| 1 | `r3-fallback.test.ts` T0-R3-FILES-NAMES acceptance 1 | pass on base and after |
| 2 | `r3-fallback.test.ts` T0-R3-FILES-NAMES acceptance 2 | pass on base and after |
| 3 | `review-ids-once.test.ts` T0-R3-FILES-NAMES acceptance 3, three texts | RED on base, pass after |
| 4 | RED TAP above | 2 pass, 3 fail |
| 5 | DoD; base lines of the DoD files unchanged (`git diff` adds lines only) | see DoD line |
| 6 | Guard sweep table | each row fails its named tests |
| 7 | `npm run typecheck` (module-map, layers, export-importers) and DoD arm 3 | pass |
| 8 | `card-runner.ts` diff: ten sites, one import, two comments | reviewer-verified |
| 9 | Module map sentence after the `src/review/repro.ts` sentence | reviewer-verified |
| 10 | `changelog.d/T0-R3-FILES-NAMES.md`; `changelog-fragments.test.ts` | pass |
| 11 | bench check above; `bench/baseline.json` diff changes the six `startFsCalls` ceilings only | exit 0 |

DoD: exit 0; typecheck arm 264 tests, 264 pass; test arm 335 tests, 335 pass, 0 fail; bench arm 2 tests, 2 pass; 119 s.

Diff, added plus deleted: formal-artifacts.ts 35; card-runner.ts 25; r3-fallback.test.ts 50; review-ids-once.test.ts 9; ARCHITECTURE.md 2; changelog 1; baseline.json 12; total 134 against the estimate of 96 plus 12.
