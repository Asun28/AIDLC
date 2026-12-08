---
id: T0-REVIEW-REASONS-TAGS
title: "`src/core/review-policy.ts` exports the class-tag pattern and the spec-axis predicate, and the bench, the citation rule, the stats and the R3 repeat filter read them"
status: merged
branch: T0-REVIEW-REASONS-TAGS
worktree: D:\wt\AIDLC\T0-REVIEW-REASONS-TAGS
allow_paths:
  - src/core/review-policy.ts
  - src/review/bench.ts
  - src/review/pre-review.ts
  - src/review/stats.ts
  - src/loop/card-runner.ts
  - tests/core/review-reasons.test.ts
  - tests/surface/review-reasons-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-REVIEW-REASONS-TAGS.md
  - specs/tasks/T0-REVIEW-REASONS-TAGS.md
dod_command: npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/stats.test.ts tests/surface/review-bench-export.test.ts tests/scenarios/t0-flow.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `FINDING_CLASS_TAG`, the regular expression `/\(class: ?([^)]*)\)/i`.
  - R2. `src/core/review-policy.ts` shall export `specAxisReason(reason)`, true exactly when `/^\s*\[spec\]/i` matches `reason`.
  - R3. For the same input, `findingClass`, `draftClass`, `enforceCitations`, `summarizeReviews` and `commitFormalResult` shall return what they return on the base.
  - R4. The `.ts` files under `src/` and `bench/` shall hold each of the texts `\(class: ?` and `^\s*\[spec\]` exactly once, in `src/core/review-policy.ts`.
  - R5. `changelog.d/T0-REVIEW-REASONS-TAGS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/review-reasons.test.ts`, new test `T0-REVIEW-REASONS-TAGS acceptance 1`, namespace import. The Tag rows hold. [R1] [R2] [dod arm 2]
  - 2. `tests/surface/review-reasons-once.test.ts`, new test `T0-REVIEW-REASONS-TAGS acceptance 2`. For each R4 text, the files that hold it, with counts, equal `[['src/core/review-policy.ts', 1]]`. [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed; they hold the drafted classes (`review-bench-export.test.ts:125-127`, `:169-171`), the axis rows of `enforceCitations`, `r3SpecFindingsAfterIncomplete` and the second-opinion row `t0-flow.test.ts:2056`. [R3] [dod arm 2]
  - 4. `npm run typecheck` exits 0; `public-surface.txt` gains the two names. [R1] [R2] [dod arm 1]
  - 5. Item 1's file reads `fragmentEntry(root, 'T0-REVIEW-REASONS-TAGS')`, which starts with `- T0-REVIEW-REASONS-TAGS: `; the line's text is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt. The complete raw TAP of items 1, 2 and 5 on the base; all fail. [R1] [R2] [R4] [R5]
  - 7. Reviewer-verified against the diff. `draftClass` keeps its lower case, slug check and dimension pattern; `SPEC_TAG` is removed. [R3]
depends_on: [T0-REVIEW-REASONS-CITATION]
budget: 70
tdd: true
sweep: "Main 429b550a. Class tag: `review-policy.ts:347`, `bench.ts:609` (`draftClass`). Spec axis: `pre-review.ts:915`, `stats.ts:210` (read `:284`), `card-runner.ts:3037` (`commitFormalResult`). Left: `pre-review.ts:885`, `:916` and `bench.ts:611` test other tags."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 559: whether `draftClass` reads the core dimension reader. It keeps its own pattern"
  - "a new module under `src/`"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Build test backslashes with String.fromCharCode(92) and read the bytes back (T0-GATE-LINE-SHIP). Item 2 asserts on matched lists (T0-TEMP-CHECKOUT-BENCH). Guard-sweep the checks each caller keeps (T0-JOURNAL-PAYLOAD-AUDIT). card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD and exceeds the 540 s loop-run limit; run it in the background and keep the loopDod duration (T0-SHIP-CI-WAIT-FAULTS). The DoD holds every text reader of the touched files (T0-GATE-LINE-CORE). Overlap: card-runner.ts with T0-LEASE-RULES-LOOP (running) and the queued card-runner cards; review-policy.ts, bench.ts, public-surface.txt with T0-VERDICT-BINDING-BENCH; pre-review.ts, bench.ts with T0-PROMPT-TRANSPORT-PANEL. Base DoD on main 429b550a without typecheck, new tests, config.test.ts and fault-points: 765 s, 394 pass, on a host loaded by parallel Codex runs; the loop-run DoD will time out at 540 s. Issue 559, card 2 of 2."
---

# T0-REVIEW-REASONS-TAGS

## Deliverable
The class-tag pattern and the spec-axis test are written once, in `src/core/review-policy.ts`.

## Tag rows

| Call | Result |
|---|---|
| `FINDING_CLASS_TAG.exec('[spec] 6 x (class: a-b) @ src/a.ts:1: y')?.[1]` | `'a-b'` |
| `FINDING_CLASS_TAG.exec('x (Class:a) y')?.[1]` | `'a'` |
| `FINDING_CLASS_TAG.exec('x class: a y')` | `null` |
| `specAxisReason` of `[spec] 6 x`, `  [SPEC] 6 x`, `[Spec]6 x` | `true` |
| `specAxisReason` of `[standards] 6 x`, `[P1] [spec] 6 x`, `x [spec] 6` | `false` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/stats.test.ts tests/surface/review-bench-export.test.ts tests/scenarios/t0-flow.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/` (five files) | 16 |
| Tests | 36 |
| `public-surface.txt`, changelog | 3 |
| Margin | 15 |

## PR summary

### What
`src/core/review-policy.ts` exports the class-tag pattern `FINDING_CLASS_TAG` and the predicate `specAxisReason`. The bench, the citation rule, the review stats and the R3 repeat filter now read them. No result changes.

### Why / Intent
Issue 559 found the class tag written twice and the spec-axis test written four times. A change to one copy could miss the others. This is card 2 of 2, after T0-REVIEW-REASONS-CITATION.

### How / Behaviour
`FINDING_CLASS_TAG` keeps its pattern and becomes an export. `specAxisReason` is true when a reason opens with `[spec]`, in any case, after any space. `draftClass` keeps its lower case, slug check and dimension pattern; `SPEC_TAG` of the stats is removed.
Read in this order: `src/core/review-policy.ts`, `src/review/bench.ts`, `src/review/pre-review.ts`, `src/review/stats.ts`, `src/loop/card-runner.ts`, then the tests.

### System impact
The library exports two more names. No message, verdict, statistic or bench class changes.
CLI/API/state compatibility: `FINDING_CLASS_TAG` and `specAxisReason` join the public surface. No command, option, configuration key or stored record changes.
Performance and resource lifetime: no new process, file or module under `src/`. The bench start count does not change.
Concurrency and locking: Not applicable: the change adds a pure function and takes no lock.

### Security
The readers test the same reason text with the same patterns as before.
Permissions and trust boundaries: Not applicable: no new path to run, read or write.
Untrusted input: the reviewer reason text, read by the same patterns as on the base.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/review-reasons.test.ts` checks the Tag rows and the changelog fragment. `tests/surface/review-reasons-once.test.ts` checks that only `src/core/review-policy.ts` holds each pattern text, once.
Failure cases: a tag with no parenthesis, a `[spec]` tag after a severity tag or in mid-text, and the `[standards]` tag each have a row.
Evidence and verification limits: the DoD result and the guard sweep are in the Attempt evidence. CI runs the full suite and the build.

### Risk
Low: each reader keeps its rule, and the base tests of each reader run unchanged.
Failure and detection: a wrong reader shows as a changed bench class, axis verdict, stats count or R3 repeat stop, and the reader tests fail.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-REVIEW-REASONS-TAGS, goal g-20261207233228-b76011, issue 559.

### Docs
Not applicable: no command, flag or file name changes; the changelog fragment records the change.

## Attempt evidence

Sites checked on main 41e89986: `FINDING_CLASS_TAG` :370 of `src/core/review-policy.ts`; `draftClass` :606 of `src/review/bench.ts`; `enforceCitations` :913 of `src/review/pre-review.ts`; `SPEC_TAG` :210, read at :284, of `src/review/stats.ts`; the R3 repeat filter :3035 of `src/loop/card-runner.ts` (`commitFormalResult`). Left as they are: `pre-review.ts:885` and `:914` and `bench.ts:608` test other tags.

RED receipt: commit eef041df (tests), run on the base sources of 41e89986. Items 1, 2 and 5 fail. The raw TAP is below.

DoD: exit 0, 502 tests, 502 pass, 0 fail, wall time 180 s on the session host (typecheck included).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/review-reasons.test.ts` `T0-REVIEW-REASONS-TAGS acceptance 1` | fails on base (no export), passes |
| 2 | `tests/surface/review-reasons-once.test.ts` `T0-REVIEW-REASONS-TAGS acceptance 2` | fails on base (`src/review/bench.ts` 1), passes |
| 3 | DoD files run with no base line changed; `git diff 41e89986 --stat -- tests` shows lines added to the two test files only | passes, DoD exit 0 |
| 4 | `npm run typecheck` in the DoD; `public-surface.txt` gains `FINDING_CLASS_TAG` and `specAxisReason` | passes, DoD exit 0 |
| 5 | `tests/core/review-reasons.test.ts` `T0-REVIEW-REASONS-TAGS acceptance 5`; `changelog-fragments.test.ts` in the DoD | fails on base (no fragment), passes |
| 6 | RED TAP below | items 1, 2 and 5 fail |
| 7 | reviewer, against the diff | for R3 |

Guard sweep: each loosened form was applied alone, its test files run, then the source restored.

| Guard | Loosened form | Test that failed |
|---|---|---|
| `specAxisReason` anchor `^` | pattern without `^` | item 1 (`x [spec] 6`) |
| `specAxisReason` leading space `\s*` | pattern without `\s*` | item 1 (`  [SPEC] 6 x`) |
| `specAxisReason` flag `i` | no `i` flag | item 1 (`[SPEC]`) |
| `FINDING_CLASS_TAG` optional space | no ` ?` | item 1 (`(class: a-b)`) |
| `FINDING_CLASS_TAG` flag `i` | no `i` flag | item 1 (`(Class:a)`) |
| `FINDING_CLASS_TAG` opening `\(` | no `\(` | item 1, after one added row `x class: a) y` gives null; the card's rows alone did not catch it |
| `enforceCitations` root spec axis | `keptRoot.some(() => false)` | `pre-review.test.ts` citation rule |
| stats spec filter | `true` | `stats.test.ts` review statistics (R11, R12) |
| R3 repeat filter | every reason kept | `t0-flow.test.ts` T1-EFF-R3-PROGRESS-2 R3 decision 1 (F2) |
| `draftClass` class tag | tag always undefined | `review-bench-export.test.ts` T1-REVIEW-BENCH-EXPORT acceptance 1 |

RED TAP (`node --test --test-name-pattern T0-REVIEW-REASONS-TAGS` on the two test files, base sources):

```text
TAP version 13
# Subtest: T0-REVIEW-REASONS-TAGS acceptance 1: FINDING_CLASS_TAG reads the class slug and specAxisReason reads the opening spec tag [R1] [R2]
not ok 1 - T0-REVIEW-REASONS-TAGS acceptance 1: FINDING_CLASS_TAG reads the class slug and specAxisReason reads the opening spec tag [R1] [R2]
  ---
  duration_ms: 0.7685
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-REVIEW-REASONS-TAGS\\tests\\core\\review-reasons.test.ts:52:1'
  failureType: 'testCodeFailure'
  error: "Cannot read properties of undefined (reading 'exec')"
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    tag (file:///D:/wt/AIDLC/T0-REVIEW-REASONS-TAGS/tests/core/review-reasons.test.ts:53:60)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-REVIEW-REASONS-TAGS/tests/core/review-reasons.test.ts:54:16)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-REVIEW-REASONS-TAGS acceptance 5: the changelog fragment states the deliverable in one entry [R5]
not ok 2 - T0-REVIEW-REASONS-TAGS acceptance 5: the changelog fragment states the deliverable in one entry [R5]
  ---
  duration_ms: 0.4788
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-REVIEW-REASONS-TAGS\\tests\\core\\review-reasons.test.ts:60:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\wt\\AIDLC\\T0-REVIEW-REASONS-TAGS\\changelog.d\\T0-REVIEW-REASONS-TAGS.md'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    fragmentEntry (file:///D:/wt/AIDLC/T0-REVIEW-REASONS-TAGS/tests/infra/changelog.ts:56:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-REVIEW-REASONS-TAGS/tests/core/review-reasons.test.ts:61:13)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-REVIEW-REASONS-TAGS acceptance 2: only src/core/review-policy.ts holds each tag text, once [R4]
not ok 3 - T0-REVIEW-REASONS-TAGS acceptance 2: only src/core/review-policy.ts holds each tag text, once [R4]
  ---
  duration_ms: 19.7673
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-REVIEW-REASONS-TAGS\\tests\\surface\\review-reasons-once.test.ts:23:1'
  failureType: 'testCodeFailure'
  error: |-
    \(class: ?
    + actual - expected
    
      [
        [
          'src/core/review-policy.ts',
          1
        ],
    +   [
    +     'src/review/bench.ts',
    +     1
    +   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'src/core/review-policy.ts'
      1: 1
  actual:
    0:
      0: 'src/core/review-policy.ts'
      1: 1
    1:
      0: 'src/review/bench.ts'
      1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-REVIEW-REASONS-TAGS/tests/surface/review-reasons-once.test.ts:27:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..3
# tests 3
# suites 0
# pass 0
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 282.2712
```
