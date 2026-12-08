---
id: T0-PRE-REVIEW-SCHEMA-ARG
title: "T0-PRE-REVIEW-SCHEMA-ARG: An R2 reviewer argument that holds {schema} receives the path of the verdict schema written for the round"
status: merged
branch: T0-PRE-REVIEW-SCHEMA-ARG
allow_paths:
  - src/loop/card-runner.ts
  - src/review/bench.ts
  - src/config.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PRE-REVIEW-SCHEMA-ARG.md
  - specs/tasks/T0-PRE-REVIEW-SCHEMA-ARG.md
dod_command: npm run typecheck && node --test tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts tests/surface/prompt-transport.test.ts tests/core/config.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the argv of a reviewer an R2 round may dispatch (the round's reviewer or its in-round fallback) holds `{schema}`, `CardRunner.preReview` shall write `materialiseVerdictSchema(reviewDir)` before it reserves the round.
  - R2. In that round, each argument that holds `{schema}` shall receive the path that `materialiseVerdictSchema` returned, for the round's reviewer and for its in-round fallback.
  - R3. When no such argv holds `{schema}`, the R2 round shall write no schema file, and each argv, prompt and stdin input shall be as on the base.
  - R4. When the schema write throws, `CardRunner.preReview` shall throw that error, with no round reserved and no reviewer run.
  - R5. With `--stage pre`, when the bench's R2 argv holds `{schema}`, each such argument shall receive the path of `materialiseVerdictSchema(reviewDir, order)`, `order` being the run's `--order`.
  - R6. The shadow-coverage refusal of `src/config.ts:186-192` and the R3 schema write shall be unchanged.
  - R7. The doc comment of `PreReviewConfig.command` in `src/config.ts` shall state that `{schema}` receives the path of the verdict schema.
  - R8. `docs/OPERATIONS.md` shall state the rule of section Doc text.
  - R9. `changelog.d/T0-PRE-REVIEW-SCHEMA-ARG.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r2-fallback.test.ts`, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 1`: with `primaryArgs: ['--output-schema', '{schema}']`, one `preReview` call gives a primary argv whose argument after `--output-schema` is `<reviewDir>/verdict.schema.json`. That file parses to `VERDICT_SCHEMA`. RED on the base. [R1] [R2]
  - 2. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 2`: with `fallbackArgs: ['--schema', '{schema}', '--effort', '{effort}']` and an empty primary answer, the fallback argv after `--schema` is the same path. RED on the base. [R1] [R2]
  - 3. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 3`: with no `{schema}` in either argv, no `verdict.schema.json` exists in the review directory after a round. Passes on the base. [R3]
  - 4. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4`: with `primaryArgs: ['--output-schema', '{schema}']` and a directory at `<reviewDir>/verdict.schema.json`, `preReview` rejects. The error's `path` is that schema path. The stored `preReview.rounds` are unchanged. No reviewer call is logged. RED on the base. [R4]
  - 5. `tests/surface/review-bench.test.ts`, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 5`. The R2 argv of a `--stage pre` run is `['reviewer', '--schema', '{schema}']`. With the default order, the argument after `--schema` is `path.join(<checkout root>, '.review', 'bench', 'verdict.schema.json')`. With `analysis-first`, it is the same directory joined with `verdict.schema.analysis-first.json`. RED on the base. [R5]
  - 6. Every other base test of the DoD files passes with no line changed, `tests/core/config.test.ts:57` (the shadow refusal) and `prompt-transport.test.ts` among them. [R3] [R6]
  - 7. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 2, 4 and 5 fail; item 3 passes. [R1] [R4] [R5]
  - 8. `changelog-fragments.test.ts` passes. The doc comment, the doc text and the changelog line state R7, R8 and R9 (reviewer-verified against the diff). [R7] [R8] [R9]
depends_on: []
budget: 110
tdd: true
sweep: "Main 8613d202. `expandCommand` `src/review/pre-review.ts:375-379` leaves an unknown placeholder as written. `materialiseVerdictSchema` `:357-365` is called only for R3: `src/loop/card-runner.ts:2638` and `src/review/bench.ts:426`. R2 vars: loop `card-runner.ts:3313` (primary `:3316`, fallback `:3314`), `reviewDir` `:3263`, `angleFallback` `:3261`, reservation `:3274-3294`; bench `bench.ts:418` and `:424`. `src/config.ts:76-80` documents `{schema}` for `formalReview` only; `PreReviewConfig.command` `:42` says the prompt arrives on stdin. The shadow refusal `config.ts:186-192` reads `preReview.command` only. `aidlc review pre` runs `CardRunner.preReview`. The `### Reviewer bench` section of OPERATIONS.md is pinned paragraph by paragraph (`review-bench.test.ts:441-500`), so the doc text goes into the Pre-review (R2) section. Estimate (added plus deleted): card-runner.ts 5; bench.ts 3; config.ts 2; r2-fallback.test.ts 50; review-bench.test.ts 22; OPERATIONS.md 2; changelog 1; total 85."
forbid: [network, credentials]
non_goals:
  - "a change to the shadow-coverage refusal, also for a fallback argv that holds `{schema}`"
  - "a schema file for an R2 round whose argv holds no `{schema}`"
  - "other R2 placeholders, and the `{effort}` tests the issue defers"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 561 (audit index 532); PRs 855 and 895 left `{schema}` as written. Owner decision in session, 2026-12-08: an R2 argument holding `{schema}` receives the schema path, as R3 does. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md
---

# T0-PRE-REVIEW-SCHEMA-ARG

## Deliverable
An R2 reviewer argument that holds `{schema}` receives the path of the verdict schema, as an R3 argument does. On the base it receives the literal text `{schema}`.

## Context
Issue 561 (audit index 532). No R2 call site passes `schema` to `runReviewPanel`. `expandCommand` leaves an unknown placeholder as written. A reviewer such as `codex exec --output-schema {schema}` then reads a file named `{schema}`.

The R2 and R3 prompts carry the same verdict contract (`VERDICT_CONTRACT`), so R2 uses the same schema file.

## Doc text
A new paragraph in `docs/OPERATIONS.md`, section `## Pre-review (R2)`, after the paragraph that begins `` `command` is argv (the prompt arrives on stdin; ``. It states:
- (a) an argument of `preReview.command` or `preReview.fallback.command` that holds `{schema}` receives the path of `.review/verdict.schema.json`, written before the round is reserved;
- (b) a round whose argv holds no `{schema}` writes no schema file;
- (c) the reviewer bench with `--stage pre` writes the schema of its `--order`;
- (d) `preReview.coverage: shadow` with `{schema}` in `preReview.command` is still refused.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts tests/surface/prompt-transport.test.ts tests/core/config.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 fail on the base and pass after; item 3 and every base test pass on both.

## PR summary

### What
An R2 reviewer argument that holds `{schema}` now receives the path of the verdict schema, as an R3 argument does. Before, `codex exec --output-schema {schema}` as `preReview.command` read a file named `{schema}`.

### Why / Intent
Issue 561 (audit index 532): no R2 call site passed `schema`, and `expandCommand` leaves an unknown placeholder as written. The owner decided on 2026-12-08 that R2 takes the R3 schema file, since both prompts carry the same verdict contract.

### How / Behaviour
Read `src/loop/card-runner.ts`, then `src/review/bench.ts`. `CardRunner.preReview` calls `materialiseVerdictSchema(reviewDir)` before it reserves the round, only when the round's reviewer argv or its in-round fallback argv holds `{schema}`. The bench with `--stage pre` writes the schema of its `--order` under the same condition.
CLI/API/state compatibility: no command, option, exit code, configuration key or stored record changes. An argv without `{schema}` runs as on main.

### System impact
An R2 round with `{schema}` in its argv writes `.review/verdict.schema.json` in the review checkout. `.review/` is already gitignored.
Performance and resource lifetime: one small file write for each such round; no process and no new file under `src/`.
Concurrency and locking: the write happens before the card-run lock. Two rounds write the same bytes to the same file.

### Security
Permissions and trust boundaries: Not applicable: the path is built from the review checkout, as for R3.
Untrusted input: Not applicable: no new input; the schema is a constant.
Secrets and personal data: Not applicable: the schema holds no data.
Dependency changes: Not applicable: no package changes.

### Tests and review
Four new tests in `tests/scenarios/r2-fallback.test.ts` and one in `tests/surface/review-bench.test.ts`. Items 1, 2, 4 and 5 are RED on main; item 3 passes on both.
Failure cases: a schema write that throws (a directory at the schema path) rejects with no round reserved and no reviewer call.
Evidence and verification limits: the DoD and the full suite ran on Windows; results are in Attempt evidence.

### Risk
Low: the change only fills a placeholder that was left as written, and only for an argv that holds it.
Failure and detection: a failed schema write throws from `aidlc review pre` with the file path, before any round is reserved.
Rollback and state recovery: revert the commit; the schema file under `.review/` can stay.

### Ownership
Card T0-PRE-REVIEW-SCHEMA-ARG, issue 561.

### Docs
`docs/OPERATIONS.md` (Pre-review (R2)), the doc comment of `PreReviewConfig.command` in `src/config.ts` and `changelog.d/T0-PRE-REVIEW-SCHEMA-ARG.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PRE-REVIEW-SCHEMA-ARG acceptance 1` in `tests/scenarios/r2-fallback.test.ts` | RED on base fdf5d939, pass on the candidate |
| 2 | `T0-PRE-REVIEW-SCHEMA-ARG acceptance 2`, same file | RED on base, pass on the candidate |
| 3 | `T0-PRE-REVIEW-SCHEMA-ARG acceptance 3`, same file | pass on base and on the candidate |
| 4 | `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4`, same file | RED on base (missing expected rejection), pass on the candidate |
| 5 | `T0-PRE-REVIEW-SCHEMA-ARG acceptance 5` in `tests/surface/review-bench.test.ts` | RED on base, pass on the candidate |
| 6 | Every other test of the DoD files, no line changed, `tests/core/config.test.ts:57` and `prompt-transport.test.ts` among them | pass (DoD) |
| 7 | Raw TAP of items 1 to 5 on base src fdf5d939, below | 4 fail, 1 pass (item 3) |
| 8 | `changelog-fragments.test.ts`; doc comment of `PreReviewConfig.command`; OPERATIONS.md paragraph after the `command` is argv paragraph states (a) to (d) | pass (DoD) |

DoD on the candidate: exit 0, 277 tests, 277 pass, 0 fail.
Diff size without this card file: 69 lines added plus deleted.

RED receipt (`node --test --test-name-pattern "T0-PRE-REVIEW-SCHEMA-ARG" tests/scenarios/r2-fallback.test.ts tests/surface/review-bench.test.ts` on base src fdf5d939):

```text
TAP version 13
# Subtest: T0-PRE-REVIEW-SCHEMA-ARG acceptance 1: a primary argument that holds {schema} receives the path of the verdict schema written for the round [R1] [R2]
not ok 1 - T0-PRE-REVIEW-SCHEMA-ARG acceptance 1: a primary argument that holds {schema} receives the path of the verdict schema written for the round [R1] [R2]
  ---
  duration_ms: 236.8009
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PRE-REVIEW-SCHEMA-ARG\\tests\\scenarios\\r2-fallback.test.ts:608:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          'primary-reviewer',
          '--output-schema',
    +     '{schema}'
    -     'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-LFoEL3\\.review\\verdict.schema.json'
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'primary-reviewer'
      1: '--output-schema'
      2: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-LFoEL3\\.review\\verdict.schema.json'
  actual:
    0:
      0: 'primary-reviewer'
      1: '--output-schema'
      2: '{schema}'
  operator: 'deepStrictEqual'
  stack: |-
    withCard.primaryArgs (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:611:10)
    async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:145:5)
    async Test.run (node:internal/test_runner/test:1054:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-PRE-REVIEW-SCHEMA-ARG acceptance 2: an in-round fallback argument that holds {schema} receives the same path after an empty primary answer [R1] [R2]
not ok 2 - T0-PRE-REVIEW-SCHEMA-ARG acceptance 2: an in-round fallback argument that holds {schema} receives the same path after an empty primary answer [R1] [R2]
  ---
  duration_ms: 165.019
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PRE-REVIEW-SCHEMA-ARG\\tests\\scenarios\\r2-fallback.test.ts:615:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    + actual - expected
    
    + '{schema}'
    - 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-gU9aCM\\.review\\verdict.schema.json'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-gU9aCM\\.review\\verdict.schema.json'
  actual: '{schema}'
  operator: 'strictEqual'
  stack: |-
    withCard.fallbackArgs (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:619:10)
    async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:145:5)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-PRE-REVIEW-SCHEMA-ARG acceptance 3: with no {schema} in either argv a round writes no schema file [R3]
ok 3 - T0-PRE-REVIEW-SCHEMA-ARG acceptance 3: with no {schema} in either argv a round writes no schema file [R3]
  ---
  duration_ms: 148.4888
  type: 'test'
  ...
# Subtest: T0-PRE-REVIEW-SCHEMA-ARG acceptance 4: a schema write that throws rejects preReview with no round reserved and no reviewer run [R4]
not ok 4 - T0-PRE-REVIEW-SCHEMA-ARG acceptance 4: a schema write that throws rejects preReview with no round reserved and no reviewer run [R4]
  ---
  duration_ms: 152.8075
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PRE-REVIEW-SCHEMA-ARG\\tests\\scenarios\\r2-fallback.test.ts:630:1'
  failureType: 'testCodeFailure'
  error: 'Missing expected rejection.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    async withCard.primaryArgs (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:635:3)
    async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/scenarios/r2-fallback.test.ts:145:5)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-PRE-REVIEW-SCHEMA-ARG acceptance 5: with --stage pre an R2 argument that holds {schema} receives the path of the schema of the run order [R5]
not ok 5 - T0-PRE-REVIEW-SCHEMA-ARG acceptance 5: with --stage pre an R2 argument that holds {schema} receives the path of the schema of the run order [R5]
  ---
  duration_ms: 2276.0865
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PRE-REVIEW-SCHEMA-ARG\\tests\\surface\\review-bench.test.ts:1294:1'
  failureType: 'testCodeFailure'
  error: |-
    order default
    + actual - expected
    
      [
    +   '{schema}'
    -   'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-rbench-lYqVlA\\repo\\.review\\bench\\verdict.schema.json'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-rbench-lYqVlA\\repo\\.review\\bench\\verdict.schema.json'
  actual:
    0: '{schema}'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PRE-REVIEW-SCHEMA-ARG/tests/surface/review-bench.test.ts:1303:14)
    async Test.run (node:internal/test_runner/test:1054:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..5
# tests 5
# suites 0
# pass 1
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2662.0914
```
