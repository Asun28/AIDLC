---
id: T0-PROMPT-TRANSPORT-LOOP
title: "The card runner builds its R2 and R3 prompts from the `includeDiff` value the review panel passes, and only `src/review/pre-review.ts` tests a command for `{instructions}`"
status: merged
branch: T0-PROMPT-TRANSPORT-LOOP
worktree: D:\wt\AIDLC\T0-PROMPT-TRANSPORT-LOOP
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/surface/prompt-transport.test.ts
  - changelog.d/T0-PROMPT-TRANSPORT-LOOP.md
  - package.json
  - tests/surface/check-tree.test.ts
  - specs/tasks/T0-PROMPT-TRANSPORT-LOOP.md
dod_command: npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same configuration, candidate and reviewer outputs, each R2 and R3 reviewer of the card runner, an R2 fallback rerun included, shall receive the argv and stdin it receives on the base.
  - R2. The `.ts` files under `src/` shall hold exactly one string literal whose value is `{instructions}`, in `src/review/pre-review.ts`.
  - R3. `changelog.d/T0-PROMPT-TRANSPORT-LOOP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r2-fallback.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 1`. Each R2 row holds; the setup also records stdin. Passes on the base. [R1] [dod arm 2]
  - 2. `tests/scenarios/r3-fallback.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 2`. The default primary's last argv element holds `## Candidate` and no fenced `diff` block. Passes on the base. [R1] [dod arm 2]
  - 3. `tests/surface/prompt-transport.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 3`. The files under `src/` with matches of `/['"]\{instructions\}['"]/g`, with counts, equal `[['src/review/pre-review.ts', 1]]`; `fragmentEntry(root, 'T0-PROMPT-TRANSPORT-LOOP')` starts with `- T0-PROMPT-TRANSPORT-LOOP: `. [R2] [R3] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed, `fault-points.test.ts` and the stdin diff of `delta-no-merge.test.ts:98` among them. [R1] [dod arm 2]
  - 5. RED receipt. The complete raw TAP of items 1 to 3 on the base. Item 3 fails; items 1 and 2 pass. [R2]
  - 6. Reviewer-verified against the diff. The R2 and R3 builders take `includeDiff` from their second parameter; `preReview` passes one builder to the panel and to the fallback. [R1]
  - 7. `tests/surface/prompt-transport.test.ts` is added to the `check:tree` script of `package.json` and to `FILES` of `tests/surface/check-tree.test.ts`, at its sorted place in both. `npm run typecheck` exits 0, with acceptance 1 and 4 of `check-tree.test.ts`. [R2] [dod arm 1]
depends_on: [T0-PROMPT-TRANSPORT-PANEL]
budget: 60
tdd: true
sweep: "Main 429b550a. `card-runner.ts:2708` (R3, read `:2709`) and `:3324` (R2 `promptsFor`, built for the fallback `:3326` and the primary `:3328`). `src/config.ts:68-69` names the placeholder in a comment only."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 561: what an R2 command holding `{schema}` receives. It stays as written"
  - "the `{effort}` tests (deferred by the issue)"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Read back the bytes of the regex test (T0-GATE-LINE-SHIP). Item 3 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep each builder by inverting its value (T0-JOURNAL-PAYLOAD-AUDIT). card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD and exceeds the 540 s loop-run limit; run it in the background and keep the loopDod duration (T0-SHIP-CI-WAIT-FAULTS). The DoD holds every text reader of card-runner.ts (T0-GATE-LINE-CORE). Overlap: card-runner.ts with T0-LEASE-RULES-LOOP (running), the queued card-runner cards, T0-REVIEW-REASONS-TAGS and T0-VERDICT-BINDING-LOOP. Base DoD on main 429b550a without typecheck, new tests and fault-points: 452 s, 231 pass, on a host loaded by parallel Codex runs. Issue 561, card 2 of 2."
---

# T0-PROMPT-TRANSPORT-LOOP

## Deliverable
The card runner no longer tests a command for `{instructions}`; every reviewer receives the same argv and stdin as before.

## R2 rows
One R2 round of the file's `setup`. The primary answers `not json`; the fallback passes. `F` is a fenced `diff` block of the setup's diff.

| Options | Primary | Fallback |
|---|---|---|
| `primaryArgs: ['{instructions}']` | stdin empty; last argv element holds `## Candidate`, no `F` | stdin holds `F` |
| `fallbackArgs: ['--effort', '{effort}', '{instructions}']` | stdin holds `F` | stdin empty; last argv element holds `## Candidate`, no `F` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 3 fails on the base and passes after; items 1 and 2 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 8 |
| Tests | 40 |
| Changelog | 1 |
| Margin | 11 |

## PR summary

### What
The card runner no longer tests a reviewer command for `{instructions}`. Its R2 and R3 prompt builders take `includeDiff` from the review panel. Every reviewer receives the same argv and stdin as before.

### Why / Intent
Issue 561, part 2. Part 1 (PR 855) made `runReviewPanel` pass `includeDiff` to the builder, so the card runner's own test was a second copy of that rule. The option not taken: keep both copies, which can disagree after a change to one of them.

### How / Behaviour
Read `src/loop/card-runner.ts` at the R3 builder in `formalReview` and the R2 builder in `preReview`. Each builder takes `includeDiff` from its second parameter. `preReview` passes one builder to the panel and to the fallback; `runReviewPanel` passes `includeDiff: false` when the reviewer's argv takes the prompt.

### System impact
Reviewers get the same argv and stdin as before.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the same prompts are built and the same processes start.
Concurrency and locking: Not applicable: no lock or concurrent path changes.

### Security
Permissions and trust boundaries: Not applicable: no new path can be reached.
Untrusted input: Not applicable: no new input; the reviewer command comes from the configuration as before.
Secrets and personal data: Not applicable: nothing new reaches logs, errors or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`r2-fallback.test.ts` acceptance 1 records each reviewer's stdin and last argv element for both R2 rows of the card. `r3-fallback.test.ts` acceptance 2 checks the default R3 primary. `prompt-transport.test.ts` acceptance 3 finds the `{instructions}` literal only in `src/review/pre-review.ts`.
Failure cases: A builder that inverts, fixes to true or fixes to false its `includeDiff` fails acceptance 1 or 2 (Guard sweep).
Evidence and verification limits: The DoD passed on Windows 11 with Node 22.23.1 (see Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the base tests of every DoD file pass with no line changed.
Failure and detection: A reviewer that gets the diff twice or no diff would fail acceptance 1 or 2 and `delta-no-merge.test.ts`.
Rollback and state recovery: Revert the commit; the change leaves no state behind.

### Ownership
Card T0-PROMPT-TRANSPORT-LOOP, goal g-20261207215607-1ad590, issue 561.

### Docs
Not applicable: no document describes the card runner's test of the reviewer command; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22.23.1, base origin/main 0e0c4635 (merged into the branch). Effort: medium. RED tests commit 38c699ba (on the earlier base 41303316); implementation 2a91c6ac; check:tree entry after the merge. The sweep's sites hold on 0e0c4635 with moved lines: the R3 builder at `card-runner.ts:2692`, the R2 builder at `:3307`, its fallback use at `:3309` and its primary use at `:3311`.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/r2-fallback.test.ts` `T0-PROMPT-TRANSPORT-LOOP acceptance 1`, one test per R2 row; passes on the base sources | pass |
| 2 | `tests/scenarios/r3-fallback.test.ts` `T0-PROMPT-TRANSPORT-LOOP acceptance 2`; passes on the base sources | pass |
| 3 | `tests/surface/prompt-transport.test.ts` `T0-PROMPT-TRANSPORT-LOOP acceptance 3`; fails on the base sources with `['src/loop/card-runner.ts', 2]` | pass |
| 4 | DoD run below; `git diff 0e0c4635 -- tests/` adds tests and the `input` field of the `spawned` record, and changes no assertion of a base test | pass |
| 5 | RED receipt below: items 1 and 2 pass, item 3 fails on the base sources | pass |
| 6 | Diff: both builders take `includeDiff` from their second parameter; `preReview` passes `promptFor` to the panel and to the fallback | reviewer |
| 7 | `package.json` `check:tree` and `FILES` of `check-tree.test.ts` list `tests/surface/prompt-transport.test.ts` after `path-match-core.test.ts`; `npm run typecheck` exits 0 in the DoD run | pass |

Budget (added plus deleted outside the card file, `git diff --numstat 0e0c4635`): `card-runner.ts` 12, `r2-fallback.test.ts` 18, `r3-fallback.test.ts` 11, `prompt-transport.test.ts` 9, `package.json` 2, `check-tree.test.ts` 1, changelog 1: 54 of 60.

### Guard sweep

The change adds no guard; it removes two tests of the argv. Each builder's `includeDiff` was loosened in turn, the named test file was run, and the file was restored.

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 R3 builder `includeDiff` | `!includeDiff` | `r3-fallback.test.ts` acceptance 2 |
| G2 R2 builder `includeDiff` | `!includeDiff` | `r2-fallback.test.ts` acceptance 1, both rows |
| G3 R2 builder `includeDiff` | `true` | `r2-fallback.test.ts` acceptance 1, both rows |
| G4 R2 builder `includeDiff` | `false` | `r2-fallback.test.ts` acceptance 1, both rows |

### RED receipt

`src/loop/card-runner.ts` of 0e0c4635 with the new tests and no changelog fragment. The complete raw TAP of `node --test --test-reporter=tap --test-name-pattern T0-PROMPT-TRANSPORT-LOOP` on the three files:

```
TAP version 13
# Subtest: T0-PROMPT-TRANSPORT-LOOP acceptance 1: after a malformed primary answer, primary-reviewer takes the prompt in argv with no diff, the other reviewer on stdin with the diff [R1]
ok 1 - T0-PROMPT-TRANSPORT-LOOP acceptance 1: after a malformed primary answer, primary-reviewer takes the prompt in argv with no diff, the other reviewer on stdin with the diff [R1]
  ---
  duration_ms: 231.749
  type: 'test'
  ...
# Subtest: T0-PROMPT-TRANSPORT-LOOP acceptance 1: after a malformed primary answer, fallback-reviewer takes the prompt in argv with no diff, the other reviewer on stdin with the diff [R1]
ok 2 - T0-PROMPT-TRANSPORT-LOOP acceptance 1: after a malformed primary answer, fallback-reviewer takes the prompt in argv with no diff, the other reviewer on stdin with the diff [R1]
  ---
  duration_ms: 152.6257
  type: 'test'
  ...
# Subtest: T0-PROMPT-TRANSPORT-LOOP acceptance 2: the default primary, whose argv holds {instructions}, receives the prompt as its last argv element with no fenced diff [R1]
ok 3 - T0-PROMPT-TRANSPORT-LOOP acceptance 2: the default primary, whose argv holds {instructions}, receives the prompt as its last argv element with no fenced diff [R1]
  ---
  duration_ms: 320.9296
  type: 'test'
  ...
# Subtest: T0-PROMPT-TRANSPORT-LOOP acceptance 3: only src/review/pre-review.ts holds a {instructions} string literal, once, and the changelog fragment names the card [R2] [R3]
not ok 4 - T0-PROMPT-TRANSPORT-LOOP acceptance 3: only src/review/pre-review.ts holds a {instructions} string literal, once, and the changelog fragment names the card [R2] [R3]
  ---
  duration_ms: 35.2892
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PROMPT-TRANSPORT-LOOP\\tests\\surface\\prompt-transport.test.ts:65:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
    +     'src/loop/card-runner.ts',
    +     2
    +   ],
    +   [
          'src/review/pre-review.ts',
          1
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'src/review/pre-review.ts'
      1: 1
  actual:
    0:
      0: 'src/loop/card-runner.ts'
      1: 2
    1:
      0: 'src/review/pre-review.ts'
      1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROMPT-TRANSPORT-LOOP/tests/surface/prompt-transport.test.ts:68:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..4
# tests 4
# suites 0
# pass 3
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 807.5714
```

### DoD

Hand run on the merged candidate, 2026-12-07 UTC: `npm run typecheck` exit 0 (check:tree: tests 252, pass 252, fail 0), then the DoD test files: tests 280, pass 280, fail 0, cancelled 0, skipped 0. Exit code 0; wall time 282 s, of which the test files took 228 s. The loop-run DoD of `aidlc card attempt` follows in its record.
