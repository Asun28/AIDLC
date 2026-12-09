---
id: T1-RUNNER-SPLIT-PINS
title: "The tests that read the source text of `src/loop/card-runner.ts` read every `src/loop/card-*.ts` file, and the verify skill's sync command watches them all"
status: merged
branch: T1-RUNNER-SPLIT-PINS
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-PINS
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - tests/infra/card-family.ts
  - tests/infra/card-family.test.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/card-state-stored.test.ts
  - tests/scenarios/op-clock.test.ts
  - tests/scenarios/ship-replay-decision.test.ts
  - tests/surface/base-sync-jsdoc.test.ts
  - tests/surface/enum-once.test.ts
  - tests/surface/lease-ttl-once.test.ts
  - tests/surface/path-match-core.test.ts
  - tests/surface/review-allowance-literals.test.ts
  - tests/surface/review-ids-once.test.ts
  - tests/surface/templates.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-PINS.md
  - specs/tasks/T1-RUNNER-SPLIT-PINS.md
dod_command: npm run typecheck && node --test tests/infra/card-family.test.ts tests/core/card-machine.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/infra/card-family.ts` shall export `cardFamily(root)`, which returns the repository paths of the files directly under `src/loop/` whose names match `card-*.ts`, sorted.
  - R2. Each test of section Tests shall read every file `cardFamily` returns where it reads `src/loop/card-runner.ts` today, and assert what its row states; the row of `tests/scenarios/op-clock.test.ts` keeps its files.
  - R3. The coverage-record test of `tests/surface/templates.test.ts` shall require each `CardRunner.<m>` of the record to be a method that the class declares in the file of its line.
  - R4. The coverage-record test shall require each name without a class, on the line of a family file, to be a top-level function of that file and to occur in `tests/scenarios/fault-points.test.ts`.
  - R5. The sync command of `.claude/skills/verify-card-run-writes/SKILL.md` shall name the quoted pathspec `'src/loop/card-*.ts'` once, in place of `src/loop/card-runner.ts`, and each other file of the coverage record in the record's order.
  - R6. The text after the sync command shall state that the pathspec covers every file of the card runner, whether the record names it or not.
  - R7. The test `T0-VERIFY-SYNC-CMD` shall require the command of R5: the pathspec once, every family file of the record covered by it, and the other record files equal and in order.
  - R8. `changelog.d/T1-RUNNER-SPLIT-PINS.md` shall state the deliverable of this card in one line.
acceptance:
  - 1. `tests/infra/card-family.test.ts`, new test `acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted`. In a temporary directory with `src/loop/card-b.ts`, `src/loop/card-a.ts`, `src/loop/controller.ts`, `src/loop/card-x.md` and `src/loop/sub/card-c.ts` it returns the first two, sorted. On the repository it returns a list that holds `src/loop/card-runner.ts`. RED on the base. [R1] [dod arm 2]
  - 2. The eleven tests of the ten rows of section Tests pass, each with the assertion of its row. Each passed on the base before its edit. [R2] [dod arm 1] [dod arm 2]
  - 3. `tests/surface/templates.test.ts`, the coverage-record test: passes on the record of the base, and holds R3 and R4. [R3] [R4] [dod arm 2]
  - 4. `tests/surface/templates.test.ts`, `T0-VERIFY-SYNC-CMD`: fails on the base skill file and passes on the candidate's. RED on the base. [R5] [R7] [dod arm 2]
  - 5. The skill file states R6, and stays within its 8000 bytes (the size test of `tests/surface/templates.test.ts`). [R6] [dod arm 2]
  - 6. RED receipt: the complete raw TAP on the base with the candidate's test files and the base skill file. Items 1 and 4 fail. [R1] [R7]
  - 7. Guard sweep G1 to G12 of this card: the pull request states, for each row, the test that failed. [R2] [R3] [R4] [R7]
  - 8. The changelog fragment states R8 (reviewer-verified against the diff). [R8]
depends_on: []
budget: 340
tdd: true
sweep: "Main c05c15a9. `git grep -n \"card-runner\\.ts\" -- tests | grep -v \"from '\"` gives 33 lines in 19 files. 12 tests in 10 files read the source text of that file: 10 tests of section Tests and the two tests of `tests/surface/templates.test.ts`. A 13th test does not name the file: `tests/scenarios/op-clock.test.ts:197` parses every file of `src/loop/` and takes the time of a ledger write only as `now` or `this.clock()`. A search of `tests/` for a pattern that holds `this` and a period, or `private` and a method name, finds four tests that match a member in source text: the rows of card-state-stored, base-sync-jsdoc, review-allowance-literals and op-clock. The others need no edit: comments in `review-exhausted`, `ci-rerun`, `narration-quote` and `review-block`; `tests/core/review-effort.test.ts:19,23,161,162`, a path used as data; `tests/scenarios/review-r3-wait.test.ts:61` and `tests/scenarios/web-card-skills.test.ts:191`, export checks at run time; `tests/surface/effort-ladder-once.test.ts:51,80`, which reads every file of `src/loop/` already; `tests/surface/removed-surface.test.ts:102`, which pins a traceability row that card T1-RUNNER-SPLIT-CLOSURE edits; `tests/surface/lease-ttl-once.test.ts:61`, per-file counts over all of `src/`, whose two card-runner sites stay in the class. `src/loop/` holds no other `card-*.ts` file on main."
forbid: [network, credentials]
non_goals:
  - "an edit under `src/`: on this card's base and candidate the family is `src/loop/card-runner.ts` alone, so each test reads the same text as before"
  - "the coverage record: each move card updates the lines of the methods it moves"
  - "the stale count in the title of `tests/surface/check-tree.test.ts` acceptance 1"
  - "`tests/surface/card-runner-family.test.ts`: card T1-RUNNER-SPLIT-FAMILY"
hygiene: "Lessons checked 2026-12-09: read back each regex literal with `.source` where a test builds one (T0-REVIEW-EVIDENCE-IDS); assert on the matched list, not on a count alone, where the test does so today. Change no expected value but the first count of `review-allowance-literals` (5 to 4: the import is no longer counted). Run each guard sweep row in a scratch copy, never in the card worktree's committed state. Estimate (added plus deleted): the 13 tests 130 (the planner's trial changed 84 lines for a looser form of them); the reader and its test 80; the coverage-record test 45; the skill files 15; total 270."
doc_sync: ".claude/skills/verify-card-run-writes/SKILL.md (Keeping in sync)"
---

# T1-RUNNER-SPLIT-PINS

Plan `plans/card-runner-split.md`, preparation card 3 of 4. Spec `specs/card-runner-split.md`, requirement R14.

## Deliverable
Each test that reads the text of `src/loop/card-runner.ts` reads every `src/loop/card-*.ts` file, so its assertion follows the code that later cards move. The test that reads every file of `src/loop/` takes the clock of a moved function, `deps.clock()`.

Without this card a move would turn an absence assertion vacuous: a test that says "the card runner holds no second copy of X" would keep passing while the copy sat in a new file.

## Tests
| Test | Today, on `card-runner.ts` | After, over the family |
|---|---|---|
| `tests/core/card-machine.test.ts:158` T0-CARD-REASONS-ONCE acceptance 1 | no line holds a reason text | no line of a family file holds one; a failure names the file and line |
| `tests/scenarios/card-state-stored.test.ts:365` T0-WAIT-TOKEN-ONCE acceptance 1 | one `this.save({ ...run, state: 'WAIT' })`; the CARD_STATE rule text at most once | one save of WAIT, as `this.save(` or `deps.save(`; the text at most once |
| `tests/scenarios/op-clock.test.ts:204` T0-OP-TIMESTAMP-NOW-2 acceptance 2 | in every file of `src/loop/`, a ledger write names its time as `now` or `this.clock()` | as `now`, `this.clock()` or `deps.clock()`; the files it reads do not change |
| `tests/scenarios/ship-replay-decision.test.ts:100` | no `as LedgerDecision` | none in a family file |
| `tests/surface/base-sync-jsdoc.test.ts:27` | the JSDoc above `  private formalPool(` and `  private formalReviewerFor(` | the JSDoc above the one declaration of each name in the family: a private method, or a top-level function, exported or not |
| `tests/surface/enum-once.test.ts:78` | no enumeration list in `src/cli/main.ts`, `card-runner.ts`, `src/delivery/github-ship.ts` | the same, with every family file in place of `card-runner.ts` |
| `tests/surface/lease-ttl-once.test.ts:62` | no `foreignLive` | none in a family file; line 61 is unchanged |
| `tests/surface/path-match-core.test.ts:43` | three calls `selectReviewEffortFromDiff(`, three arguments each | three calls over the family, three arguments each; `src/review/bench.ts` unchanged |
| `tests/surface/review-allowance-literals.test.ts:57` | counts `[5, 1, 1, 3, 2]` | `[4, 1, 1, 3, 2]`: `DEFAULT_QUOTA_HOLD_MS` outside import declarations; the two texts; calls of `collectCandidateDiff(`; calls of `refuseDirtyCandidate(` with or without `this.`, its declaration left out |
| `tests/surface/review-ids-once.test.ts:29,36` | no method `publishCanonical` or `publishEnvelope`, no `const readDoc = `, no `completeEnvelope` | none in a family file, as a method or as a function declaration |

## The sync command
`git diff --name-only SYNC -- tests/scenarios/fault-points.test.ts 'src/loop/card-*.ts' src/state/goal-store.ts src/state/store.ts src/state/journal.ts`

Git expands the quoted pathspec, so the command also reports a family file that was deleted. The command today watches all of `card-runner.ts`, covered methods or not. The pathspec keeps the watch that wide after the split.

## Guard sweep
Each row alone in a scratch copy, with a scratch file `src/loop/card-zz.ts` where the row names one.
- G1. `card-zz.ts` holds the text of `CLOSE_REASON`: T0-CARD-REASONS-ONCE acceptance 1 fails.
- G2. `card-zz.ts` holds `deps.save({ ...run, state: 'WAIT' })`: T0-WAIT-TOKEN-ONCE acceptance 1 fails.
- G3. `card-zz.ts` holds `as LedgerDecision`: the ship-replay test fails.
- G4. `formalPool` is cut from the class and pasted into `card-zz.ts` as `export function formalPool(` without its JSDoc: the base-sync test fails. With its JSDoc it passes.
- G5. `card-zz.ts` holds one enumeration list of `SCAN`: the enum-once test fails.
- G6. `card-zz.ts` holds `foreignLive`: T0-LEASE-RULES-LOOP acceptance 1 fails.
- G7. `card-zz.ts` holds a fourth `selectReviewEffortFromDiff(a, b, c)`: the path-match test fails.
- G8. `card-zz.ts` holds a fourth `collectCandidateDiff(`: T0-REVIEW-INPUT-STEPS acceptance 1 fails. With only an import of `DEFAULT_QUOTA_HOLD_MS` it passes.
- G9. `card-zz.ts` holds `function publishCanonical(`: T0-R3-FILES-PUBLISH acceptance 1 fails.
- G10. `writeClosure` is cut from the class and pasted into `card-zz.ts` as a function, its call rewritten. With the record still naming `CardRunner.writeClosure` the coverage-record test fails. With the name on a line for `card-zz.ts` it passes. With a function on that line that the check does not name it fails.
- G11. The sync command names `src/loop/card-runner.ts` in place of the pathspec: `T0-VERIFY-SYNC-CMD` fails.
- G12. `card-zz.ts` holds `deps.ops.markRunning(id, other())`: T0-OP-TIMESTAMP-NOW-2 acceptance 2 fails. With `deps.clock()` as the last argument it passes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/card-family.test.ts tests/core/card-machine.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 4 fail on the base and pass after; the tests of section Tests pass on both. `npm run typecheck` runs the four tests of the table that `check:tree` lists.

## PR summary

### What
Each test that read the source text of `src/loop/card-runner.ts` now reads every `src/loop/card-*.ts` file. The sync command of the verify-card-run-writes skill watches the quoted pathspec `'src/loop/card-*.ts'` in place of `src/loop/card-runner.ts`.

### Why / Intent
Plan `plans/card-runner-split.md` moves methods of the card runner into new `src/loop/card-*.ts` files. Without this card, a test that says "the card runner holds no copy of X" keeps passing while the copy sits in a new file. The option not taken: one listing per test, as the planner's trial did; one reader, `cardFamily`, keeps the rule in one place.

### How / Behaviour
`cardFamily(root)` in `tests/infra/card-family.ts` lists the `card-*.ts` files directly under `src/loop/`, sorted by code unit; a directory with such a name is left out. The ten rows of the card's section Tests call it where they read `card-runner.ts`, and accept the moved forms `deps.save(`, `deps.clock()` and a top-level function. The coverage-record test requires each `CardRunner.<m>` to be a method the class declares, and each plain name on a family line to be a top-level function that the fault-point check names. Reading order: `tests/infra/card-family.ts`, `tests/surface/templates.test.ts`, the skill file, then the ten tests.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes; no file under `src/` changes.

### System impact
Only tests and one skill file change. On this base the family is `src/loop/card-runner.ts` alone, so each test reads the same text as before.
Performance and resource lifetime: each changed test lists one directory once; the new test writes and removes one temporary directory.
Concurrency and locking: Not applicable: no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: tests only, with no new process or network call.
Untrusted input: Not applicable: the tests read repository files and a temporary directory they write.
Secrets and personal data: Not applicable: none is read or written.
Dependency changes: Not applicable: `typescript` was already a dev dependency; `tests/surface/templates.test.ts` now imports it too.

### Tests and review
New: `tests/infra/card-family.test.ts` acceptance 1. Changed: the eleven tests of section Tests, the coverage-record test and `T0-VERIFY-SYNC-CMD`. Expected values are unchanged except the first count of `review-allowance-literals`, 5 to 4, because import declarations are not counted. In the sync command only the files of the card runner collapse into the pathspec; every other record entry stays, a repeated one included (R3 decision 1).
Failure cases: a directory named `card-dir.ts` in the fixture, and a repeated record entry in the sweep. Guard sweep in a scratch worktree, one row at a time: G1 T0-CARD-REASONS-ONCE acceptance 1; G2 T0-WAIT-TOKEN-ONCE acceptance 1; G3 T0-SHIP-REPLAY-DECISION 4; G4 the formalPool test of T0-BASE-SYNC-JSDOC (passes with the JSDoc); G5 T0-TYPES-ENUM-ONCE-2; G6 T0-LEASE-RULES-LOOP acceptance 1; G7 "the production calls pass no matcher"; G8 T0-REVIEW-INPUT-STEPS acceptance 1 (passes with the import alone); G9 T0-R3-FILES-PUBLISH acceptance 1; G10 the coverage-record test (acceptance 3) with the old record and with an unnamed function, passes with the name on a `card-zz.ts` line; G11 T0-VERIFY-SYNC-CMD; G12 T0-OP-TIMESTAMP-NOW-2 acceptance 2 (passes with `deps.clock()`).
Evidence and verification limits: the DoD exited 0 on Windows, Node 22.23.1; the RED receipt and the sweep are in the card's Attempt evidence. The full suite and Linux run in CI only.

### Risk
Low: tests and one skill paragraph change, and no product code.
Failure and detection: a wrong reader would make a test pass or fail on a split it should not; the guard sweep shows each test failing on its counterexample.
Rollback and state recovery: revert the commit; no state is left behind.

### Ownership
Card T1-RUNNER-SPLIT-PINS, preparation card 3 of 4 of plan `plans/card-runner-split.md`; spec requirement R14.

### Docs
`.claude/skills/verify-card-run-writes/SKILL.md`, Keeping in sync: the command and the sentence that the pathspec covers every file of the card runner. Changelog fragment `changelog.d/T1-RUNNER-SPLIT-PINS.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/card-family.test.ts` acceptance 1 | RED: assertion failure with a loadable stub `cardFamily` that returns `[]` (run A below, the final test file); RED for F3: the directory `card-dir.ts` listed before the `isFile` filter (run F3 below); GREEN: passes in the DoD |
| 2 | the eleven tests of section Tests: run on base 9f300a19 before the edit, and in the DoD and the four other files after | base: pass 191, fail 0 over the eleven files; candidate: pass in the DoD; lease-ttl-once, path-match-core, review-allowance-literals, review-ids-once with changelog-fragments: pass 25, fail 0 |
| 3 | `tests/surface/templates.test.ts` acceptance 3 on the base record; G10 rows | passes on the record; G10 fails with `CardRunner.writeClosure` left in the record and with `zzHelper` on the `card-zz.ts` line; passes with `writeClosure` on that line |
| 4 | `T0-VERIFY-SYNC-CMD` | RED: fails on the base skill file (run B below: "the command names 'src/loop/card-*.ts' once", 0 !== 1); GREEN: passes |
| 5 | the skill states R6; acceptance 1 of T1-VERIFY-SKILL (size) | 7202 bytes of 8000; `T0-VERIFY-SYNC-CMD` also asserts the R6 sentence |
| 6 | runs A and B below, raw TAP | A: item 1 fails at its first assertion (`[]` against the two files); B: item 4 fails, 170 other tests pass |
| 7 | guard sweep table below, rerun on repair commit 4d8269a6 | each G row fails its named test; each control passes |
| 8 | `changelog.d/T1-RUNNER-SPLIT-PINS.md` | one line; reviewer check |
| DoD | the dod_command at the candidate | exit 0; typecheck and check:tree pass 269, fail 0; the eight files pass 171, fail 0 |

RED receipt: runs on Windows, Node 22.23.1, with no `src/` change. Run A is `tests/infra/card-family.test.ts` of repair commit 4d8269a6 in a scratch worktree, with `tests/infra/card-family.ts` replaced by a stub that exports `cardFamily` and returns `[]`: the test loads and fails at its assertion. Run B is the DoD test files of commit 9b086896 with the base skill file: only item 4 fails. Run F3 is the test with the directory fixture against the `cardFamily` of 81ededf3, before the `isFile` filter. The tests are unchanged between these runs and GREEN except the two rows R3 decision 1 asked for: the directory fixture and the sort row added at 9cf4f60e.

Repair of R3 decision 1, the input forms the repair hunks handle and the test of each:
- an entry of `src/loop/` that is a directory named `card-*.ts`: left out (`isFile`); card-family.test.ts acceptance 1, fixture `card-dir.ts`.
- a file entry named `card-*.ts`: listed; the same test, `card-a.ts` and `card-b.ts`.
- a record whose card-runner files are not adjacent or are several: they collapse into one pathspec at the first; T0-VERIFY-SYNC-CMD, sweep row G10 control (`card-zz.ts` line after `card-runner.ts`).
- a repeated non-family record entry: kept in the expected list; sweep rows "store.ts repeated" (fails with the command unchanged, passes with the command repeating it).
- a record with no card-runner file: the expected list has no pathspec, and the pathspec-once assertion fails; sweep row G11 shows the command without the pathspec failing.

### Guard sweep
Each row alone in scratch worktree `D:\wt\AIDLC\pins-scratch` at the candidate test commit, reset after each row. `card-zz.ts` is `src/loop/card-zz.ts`.

| Row | Change | Test run | Result |
|---|---|---|---|
| G1 | `card-zz.ts` holds the text of `CLOSE_REASON` | card-machine.test.ts | T0-CARD-REASONS-ONCE acceptance 1 fails |
| G2 | `card-zz.ts` holds `deps.save({ ...run, state: 'WAIT' })` | card-state-stored.test.ts | T0-WAIT-TOKEN-ONCE acceptance 1 fails |
| G3 | `card-zz.ts` holds `as LedgerDecision` | ship-replay-decision.test.ts | T0-SHIP-REPLAY-DECISION 4 fails |
| G4 | `formalPool` cut from the class into `card-zz.ts` as `export function formalPool(`, no JSDoc | base-sync-jsdoc.test.ts | the formalPool test fails; with the JSDoc all 4 pass |
| G5 | `card-zz.ts` holds `['local', 'remote']` | enum-once.test.ts | T0-TYPES-ENUM-ONCE-2 fails |
| G6 | `card-zz.ts` holds `foreignLive` | lease-ttl-once.test.ts | T0-LEASE-RULES-LOOP acceptance 1 fails |
| G7 | `card-zz.ts` holds `selectReviewEffortFromDiff(a, b, c)` | path-match-core.test.ts | "the production calls pass no matcher" fails |
| G8 | `card-zz.ts` holds a fourth `collectCandidateDiff(` | review-allowance-literals.test.ts | T0-REVIEW-INPUT-STEPS acceptance 1 fails; with only the import of `DEFAULT_QUOTA_HOLD_MS` it passes |
| G9 | `card-zz.ts` holds `function publishCanonical(` | review-ids-once.test.ts | T0-R3-FILES-PUBLISH acceptance 1 fails |
| G10 | `writeClosure` cut into `card-zz.ts` as a function, calls rewritten | templates.test.ts | acceptance 3 fails with the record unchanged; passes with `- \`src/loop/card-zz.ts\`: \`writeClosure\``; fails with `zzHelper` added to that line |
| G11 | the sync command names `src/loop/card-runner.ts` in place of the pathspec | templates.test.ts | T0-VERIFY-SYNC-CMD fails |
| G12 | `card-zz.ts` holds `deps.ops.markRunning(id, other())` | op-clock.test.ts | T0-OP-TIMESTAMP-NOW-2 acceptance 2 fails; with `deps.clock()` it passes |
| cardFamily | drop `startsWith('card-')`; drop `endsWith('.ts')`; drop the sort; drop `isFile()`; read `src/loop` recursively | card-family.test.ts | acceptance 1 fails in each |
| allowance | keep import declarations; count the `private refuseDirtyCandidate(` declaration | review-allowance-literals.test.ts | T0-REVIEW-INPUT-STEPS acceptance 1 fails in each |
| wait-token | drop the `deps` arm, the WAIT save moved to `card-zz.ts` as `deps.save(` | card-state-stored.test.ts | T0-WAIT-TOKEN-ONCE acceptance 1 fails; with the arm it passes |
| base-sync | drop the `function` arm, G4 with the JSDoc; or a second declaration of `formalPool` | base-sync-jsdoc.test.ts | the formalPool test fails in each |
| review-ids | drop the `function` arm | review-ids-once.test.ts | with the G9 file the test passes, where the kept arm fails: G9 tells the two apart |
| op-clock | drop `deps.clock` from `CLOCKS`, the G12 control file | op-clock.test.ts | T0-OP-TIMESTAMP-NOW-2 acceptance 2 fails |
| sync-cmd | pathspec moved to the end; the R6 sentence removed | templates.test.ts | T0-VERIFY-SYNC-CMD fails in each |
| sync-cmd | the `src/state/store.ts` record line repeated, command unchanged (F2) | templates.test.ts | T0-VERIFY-SYNC-CMD fails; with the command repeating it too, it passes |

### Raw run A: item 1 with a stub cardFamily that returns []

```
revision: 4d8269a6 with tests/infra/card-family.ts replaced by the stub (scratch worktree D:\wt\AIDLC\pins-scratch)
command: node --test --test-reporter=tap tests/infra/card-family.test.ts
node: v22.23.1, Windows 11
TAP version 13
# Subtest: acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
not ok 1 - acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
  ---
  duration_ms: 18.0733
  type: 'test'
  location: 'D:\\wt\\AIDLC\\pins-scratch\\tests\\infra\\card-family.test.ts:9:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + []
    - [
    -   'src/loop/card-a.ts',
    -   'src/loop/card-b.ts'
    - ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/loop/card-a.ts'
    1: 'src/loop/card-b.ts'
  actual:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/pins-scratch/tests/infra/card-family.test.ts:16:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 216.3592
exit code: 1
```

### Raw run F3: the directory fixture against the cardFamily of 81ededf3

```
revision: 81ededf3 with the directory fixture of 4d8269a6 in tests/infra/card-family.test.ts
command: node --test --test-reporter=tap tests/infra/card-family.test.ts
node: v22.23.1, Windows 11
TAP version 13
# Subtest: acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
not ok 1 - acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
  ---
  duration_ms: 17.9637
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-PINS\\tests\\infra\\card-family.test.ts:9:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'src/loop/card-a.ts',
        'src/loop/card-b.ts',
    +   'src/loop/card-dir.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/loop/card-a.ts'
    1: 'src/loop/card-b.ts'
  actual:
    0: 'src/loop/card-a.ts'
    1: 'src/loop/card-b.ts'
    2: 'src/loop/card-dir.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-PINS/tests/infra/card-family.test.ts:16:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 211.6907
exit code: 1
```

### Raw run B: the DoD test files on the base skill file

```
revision: 9b086896
command: node --test --test-reporter=tap tests/infra/card-family.test.ts tests/core/card-machine.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts
node: v22.23.1, Windows 11
TAP version 13
# Subtest: card state precedence (Q8 / Q18)
    # Subtest: Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
    ok 1 - Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
      ---
      duration_ms: 1.4306
      type: 'test'
      ...
    # Subtest: Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
    ok 2 - Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
      ---
      duration_ms: 1.2522
      type: 'test'
      ...
    # Subtest: a recorded terminal reason is returned as STOP before any other evidence
    ok 3 - a recorded terminal reason is returned as STOP before any other evidence
      ---
      duration_ms: 0.2849
      type: 'test'
      ...
    # Subtest: Q23: a stale ownership generation stops with STOP/ownership
    ok 4 - Q23: a stale ownership generation stops with STOP/ownership
      ---
      duration_ms: 0.3471
      type: 'test'
      ...
    # Subtest: a capability blocker stops the branch (not globally)
    ok 5 - a capability blocker stops the branch (not globally)
      ---
      duration_ms: 0.2566
      type: 'test'
      ...
    # Subtest: Q8: merge verified plus complete closure is DONE with no new work
    ok 6 - Q8: merge verified plus complete closure is DONE with no new work
      ---
      duration_ms: 0.2034
      type: 'test'
      ...
    # Subtest: a known running operation is WAIT (attach), not a duplicate dispatch
    ok 7 - a known running operation is WAIT (attach), not a duplicate dispatch
      ---
      duration_ms: 0.2114
      type: 'test'
      ...
    # Subtest: Q8: merged but closure incomplete selects CLOSE regardless of card status text
    ok 8 - Q8: merged but closure incomplete selects CLOSE regardless of card status text
      ---
      duration_ms: 0.3877
      type: 'test'
      ...
    # Subtest: Q8: the admission deadline stops new planned work (grace does not admit)
    ok 9 - Q8: the admission deadline stops new planned work (grace does not admit)
      ---
      duration_ms: 0.5271
      type: 'test'
      ...
    # Subtest: Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
    ok 10 - Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
      ---
      duration_ms: 0.6051
      type: 'test'
      ...
    # Subtest: ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
    ok 11 - ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
      ---
      duration_ms: 0.3451
      type: 'test'
      ...
    1..11
ok 1 - card state precedence (Q8 / Q18)
  ---
  duration_ms: 7.7665
  type: 'suite'
  ...
# Subtest: the CI wait checkpoint (T0-SHIP-CI-WAIT)
    # Subtest: acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
    ok 1 - acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
      ---
      duration_ms: 0.6225
      type: 'test'
      ...
    # Subtest: acceptance 3: the unknown operation decision is the same with a CI wait [R3]
    ok 2 - acceptance 3: the unknown operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1377
      type: 'test'
      ...
    # Subtest: acceptance 3: the expired grace decision is the same with a CI wait [R3]
    ok 3 - acceptance 3: the expired grace decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1046
      type: 'test'
      ...
    # Subtest: acceptance 3: the terminal decision is the same with a CI wait [R3]
    ok 4 - acceptance 3: the terminal decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1298
      type: 'test'
      ...
    # Subtest: acceptance 3: the stale ownership decision is the same with a CI wait [R3]
    ok 5 - acceptance 3: the stale ownership decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0791
      type: 'test'
      ...
    # Subtest: acceptance 3: the capability blocker decision is the same with a CI wait [R3]
    ok 6 - acceptance 3: the capability blocker decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0858
      type: 'test'
      ...
    # Subtest: acceptance 3: the DONE decision is the same with a CI wait [R3]
    ok 7 - acceptance 3: the DONE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0792
      type: 'test'
      ...
    # Subtest: acceptance 3: the running operation decision is the same with a CI wait [R3]
    ok 8 - acceptance 3: the running operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0728
      type: 'test'
      ...
    # Subtest: acceptance 3: the CLOSE decision is the same with a CI wait [R3]
    ok 9 - acceptance 3: the CLOSE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1347
      type: 'test'
      ...
    # Subtest: acceptance 3: the review exhausted decision is the same with a CI wait [R3]
    ok 10 - acceptance 3: the review exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1282
      type: 'test'
      ...
    # Subtest: acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
    ok 11 - acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1388
      type: 'test'
      ...
    # Subtest: acceptance 3: the PREPARE decision is the same with a CI wait [R3]
    ok 12 - acceptance 3: the PREPARE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0998
      type: 'test'
      ...
    # Subtest: acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
    ok 13 - acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0967
      type: 'test'
      ...
    # Subtest: acceptance 3: the BUILD decision is the same with a CI wait [R3]
    ok 14 - acceptance 3: the BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0853
      type: 'test'
      ...
    # Subtest: acceptance 3: the final BUILD decision is the same with a CI wait [R3]
    ok 15 - acceptance 3: the final BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0942
      type: 'test'
      ...
    # Subtest: acceptance 3: the deadline reached decision is the same with a CI wait except the next action (T0-SHIP-CI-WAIT-EXTEND R6)
    ok 16 - acceptance 3: the deadline reached decision is the same with a CI wait except the next action (T0-SHIP-CI-WAIT-EXTEND R6)
      ---
      duration_ms: 0.2861
      type: 'test'
      ...
    1..16
ok 2 - the CI wait checkpoint (T0-SHIP-CI-WAIT)
  ---
  duration_ms: 2.8447
  type: 'suite'
  ...
# Subtest: the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS)
    # Subtest: acceptance 1: the CI WAIT decision carries ciWait 42 [R1]
    ok 1 - acceptance 1: the CI WAIT decision carries ciWait 42 [R1]
      ---
      duration_ms: 0.2092
      type: 'test'
      ...
    # Subtest: acceptance 1: the SHIP decision carries no ciWait [R1]
    ok 2 - acceptance 1: the SHIP decision carries no ciWait [R1]
      ---
      duration_ms: 0.1589
      type: 'test'
      ...
    # Subtest: acceptance 1: the BUILD decision carries no ciWait [R1]
    ok 3 - acceptance 1: the BUILD decision carries no ciWait [R1]
      ---
      duration_ms: 2.6643
      type: 'test'
      ...
    # Subtest: acceptance 1: the WAIT (running operation) decision carries no ciWait [R1]
    ok 4 - acceptance 1: the WAIT (running operation) decision carries no ciWait [R1]
      ---
      duration_ms: 0.2465
      type: 'test'
      ...
    # Subtest: acceptance 1: the STOP (deadline) decision carries no ciWait [R1]
    ok 5 - acceptance 1: the STOP (deadline) decision carries no ciWait [R1]
      ---
      duration_ms: 0.1365
      type: 'test'
      ...
    1..5
ok 3 - the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS)
  ---
  duration_ms: 3.6752
  type: 'suite'
  ...
# Subtest: T0-CARD-REASONS-ONCE acceptance 1: card-machine.ts holds each reason text once as its constant, and card-runner.ts holds none [R1] [R4]
ok 4 - T0-CARD-REASONS-ONCE acceptance 1: card-machine.ts holds each reason text once as its constant, and card-runner.ts holds none [R1] [R4]
  ---
  duration_ms: 8.0867
  type: 'test'
  ...
# Subtest: acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
ok 5 - acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]
  ---
  duration_ms: 11.2446
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 1: a ship (merged) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
ok 6 - T0-CARD-STATE-STORED acceptance 1: a ship (merged) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
  ---
  duration_ms: 375.8587
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 1: a ship (auth-failed) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
ok 7 - T0-CARD-STATE-STORED acceptance 1: a ship (auth-failed) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
  ---
  duration_ms: 249.764
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 2: a refused first ship write (the WAIT of an unreconciled CI rerun) leaves no CARD_STATE; the next card next journals one for its landed write [R2] [R3]
ok 8 - T0-CARD-STATE-STORED acceptance 2: a refused first ship write (the WAIT of an unreconciled CI rerun) leaves no CARD_STATE; the next card next journals one for its landed write [R2] [R3]
  ---
  duration_ms: 182.2337
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 3, expired lease: PREPARE stores STOP and journals one CARD_STATE to STOP with the stop detail, none to PREPARE [R2] [R5]
ok 9 - T0-CARD-STATE-STORED acceptance 3, expired lease: PREPARE stores STOP and journals one CARD_STATE to STOP with the stop detail, none to PREPARE [R2] [R5]
  ---
  duration_ms: 142.4952
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 3, attach: a PREPARE that attaches an existing worktree stores BUILD and journals one CARD_STATE to BUILD, none to PREPARE [R2] [R5]
ok 10 - T0-CARD-STATE-STORED acceptance 3, attach: a PREPARE that attaches an existing worktree stores BUILD and journals one CARD_STATE to BUILD, none to PREPARE [R2] [R5]
  ---
  duration_ms: 650.3181
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 3, start: a PREPARE that starts a worktree from a run stored in BUILD journals one CARD_STATE to PREPARE [R2] [R5]
ok 11 - T0-CARD-STATE-STORED acceptance 3, start: a PREPARE that starts a worktree from a run stored in BUILD journals one CARD_STATE to PREPARE [R2] [R5]
  ---
  duration_ms: 365.7383
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 4: a one-shot CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
ok 12 - T0-CARD-STATE-STORED acceptance 4: a one-shot CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
  ---
  duration_ms: 264.974
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED acceptance 4: a persistent CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
ok 13 - T0-CARD-STATE-STORED acceptance 4: a persistent CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
  ---
  duration_ms: 264.1719
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED R3 decision 4: a transient CI failure with structured evidence, shipped from a record stored in BUILD, persists one rerun and journals one BUILD to SHIP with the selection reason [R2] [R5]
ok 14 - T0-CARD-STATE-STORED R3 decision 4: a transient CI failure with structured evidence, shipped from a record stored in BUILD, persists one rerun and journals one BUILD to SHIP with the selection reason [R2] [R5]
  ---
  duration_ms: 213.4488
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED R3 decisions 2 and 3: from a record stored in BUILD or SHIP, every ship outcome journals each stored change with the selection reason for the selected SHIP and the reason of the directive it leads to for any other state, and no second CLOSE to DONE [R2] [R5]
ok 15 - T0-CARD-STATE-STORED R3 decisions 2 and 3: from a record stored in BUILD or SHIP, every ship outcome journals each stored change with the selection reason for the selected SHIP and the reason of the directive it leads to for any other state, and no second CLOSE to DONE [R2] [R5]
  ---
  duration_ms: 7757.9701
  type: 'test'
  ...
# Subtest: T0-CARD-STATE-STORED R3 decision 2: a merged ship whose closure is already complete journals one CLOSE to DONE, from close, not a second one from the DONE write [R5]
ok 16 - T0-CARD-STATE-STORED R3 decision 2: a merged ship whose closure is already complete journals one CLOSE to DONE, from close, not a second one from the DONE write [R5]
  ---
  duration_ms: 278.1434
  type: 'test'
  ...
# Subtest: T0-WAIT-TOKEN-ONCE acceptance 1: the card runner stores a direct WAIT through one save of WAIT, and names the CARD_STATE rule of that WAIT at most once [R1] [R2] [R5]
ok 17 - T0-WAIT-TOKEN-ONCE acceptance 1: the card runner stores a direct WAIT through one save of WAIT, and names the CARD_STATE rule of that WAIT at most once [R1] [R2] [R5]
  ---
  duration_ms: 2.4016
  type: 'test'
  ...
# Subtest: T0-OP-TIMESTAMP-NOW-2 acceptance 1: every changed ledger write records the injected clock [R1]
    # Subtest: the merge intent of a ship: intentRecordedAt and the id prefix are the fixture time
    ok 1 - the merge intent of a ship: intentRecordedAt and the id prefix are the fixture time
      ---
      duration_ms: 343.9739
      type: 'test'
      ...
    # Subtest: a ship that joins a running review request: finishedAt of the cancelled record
    ok 2 - a ship that joins a running review request: finishedAt of the cancelled record
      ---
      duration_ms: 190.4105
      type: 'test'
      ...
    # Subtest: a ship whose review is not admitted: finishedAt of the cancelled record
    ok 3 - a ship whose review is not admitted: finishedAt of the cancelled record
      ---
      duration_ms: 182.4654
      type: 'test'
      ...
    # Subtest: a ship whose arming read of the card run throws: finishedAt of the cancelled record
    ok 4 - a ship whose arming read of the card run throws: finishedAt of the cancelled record
      ---
      duration_ms: 172.2279
      type: 'test'
      ...
    # Subtest: a ship whose card run changed after the gate: finishedAt of the cancelled record
    ok 5 - a ship whose card run changed after the gate: finishedAt of the cancelled record
      ---
      duration_ms: 173.0772
      type: 'test'
      ...
    # Subtest: a ship path that throws: finishedAt of the UNKNOWN record
    ok 6 - a ship path that throws: finishedAt of the UNKNOWN record
      ---
      duration_ms: 190.9125
      type: 'test'
      ...
    # Subtest: a ship result applied after the candidate changed in flight: finishedAt
    ok 7 - a ship result applied after the candidate changed in flight: finishedAt
      ---
      duration_ms: 188.9038
      type: 'test'
      ...
    # Subtest: a merge-unconfirmed ship that gh reads as not merged: finishedAt of the failed record
    ok 8 - a merge-unconfirmed ship that gh reads as not merged: finishedAt of the failed record
      ---
      duration_ms: 201.8066
      type: 'test'
      ...
    # Subtest: a merged ship: finishedAt of the succeeded record
    ok 9 - a merged ship: finishedAt of the succeeded record
      ---
      duration_ms: 208.2206
      type: 'test'
      ...
    # Subtest: a merged ship that is not verified: finishedAt of the UNKNOWN record
    ok 10 - a merged ship that is not verified: finishedAt of the UNKNOWN record
      ---
      duration_ms: 190.3777
      type: 'test'
      ...
    # Subtest: a ship with the outcome dod-failed: finishedAt of the failed record
    ok 11 - a ship with the outcome dod-failed: finishedAt of the failed record
      ---
      duration_ms: 189.4655
      type: 'test'
      ...
    # Subtest: a release deploy: intentRecordedAt and the id prefix are the fixture time
    ok 12 - a release deploy: intentRecordedAt and the id prefix are the fixture time
      ---
      duration_ms: 400.3771
      type: 'test'
      ...
    1..12
ok 18 - T0-OP-TIMESTAMP-NOW-2 acceptance 1: every changed ledger write records the injected clock [R1]
  ---
  duration_ms: 2633.9267
  type: 'suite'
  ...
# Subtest: T0-OP-TIMESTAMP-NOW-2 acceptance 2: every operation-ledger write in src/loop names its time [R1]
ok 19 - T0-OP-TIMESTAMP-NOW-2 acceptance 2: every operation-ledger write in src/loop names its time [R1]
  ---
  duration_ms: 226.6187
  type: 'test'
  ...
# Subtest: T0-SHIP-REPLAY-DECISION 2: a replayed standing block after a pass and a block stops the card for review and records nothing new
ok 20 - T0-SHIP-REPLAY-DECISION 2: a replayed standing block after a pass and a block stops the card for review and records nothing new
  ---
  duration_ms: 398.6839
  type: 'test'
  ...
# Subtest: T0-SHIP-REPLAY-DECISION 3: a replayed standing first block with one decision still routes to REVIEW_FIX
ok 21 - T0-SHIP-REPLAY-DECISION 3: a replayed standing first block with one decision still routes to REVIEW_FIX
  ---
  duration_ms: 276.5728
  type: 'test'
  ...
# Subtest: T0-SHIP-REPLAY-DECISION 3: a replayed standing pass still returns the close directive
ok 22 - T0-SHIP-REPLAY-DECISION 3: a replayed standing pass still returns the close directive
  ---
  duration_ms: 264.1287
  type: 'test'
  ...
# Subtest: T0-SHIP-REPLAY-DECISION 4: the card runner builds no review decision by hand
ok 23 - T0-SHIP-REPLAY-DECISION 4: the card runner builds no review decision by hand
  ---
  duration_ms: 3.7283
  type: 'test'
  ...
# Subtest: T0-BASE-SYNC-JSDOC
    # Subtest: formalPool names the base-sync reviewer's own pool and the primary and fallback layout (acceptance 1) [R1]
    ok 1 - formalPool names the base-sync reviewer's own pool and the primary and fallback layout (acceptance 1) [R1]
      ---
      duration_ms: 3.9278
      type: 'test'
      ...
    # Subtest: formalReviewerFor names the lookup by the recorded name, base-sync reviewer first (acceptance 1) [R2]
    ok 2 - formalReviewerFor names the lookup by the recorded name, base-sync reviewer first (acceptance 1) [R2]
      ---
      duration_ms: 2.7828
      type: 'test'
      ...
    # Subtest: CandidateInfo.baseSync names both markings (acceptance 1) [R3]
    ok 3 - CandidateInfo.baseSync names both markings (acceptance 1) [R3]
      ---
      duration_ms: 0.3391
      type: 'test'
      ...
    # Subtest: CHANGELOG.md Unreleased carries the entry under the card id (acceptance 3) [R4]
    ok 4 - CHANGELOG.md Unreleased carries the entry under the card id (acceptance 3) [R4]
      ---
      duration_ms: 1.2948
      type: 'test'
      ...
    1..4
ok 24 - T0-BASE-SYNC-JSDOC
  ---
  duration_ms: 9.9809
  type: 'suite'
  ...
# Subtest: T0-TYPES-ENUM-ONCE: types.ts lists each enumeration once and the named files list none
ok 25 - T0-TYPES-ENUM-ONCE: types.ts lists each enumeration once and the named files list none
  ---
  duration_ms: 7.7903
  type: 'test'
  ...
# Subtest: T0-TYPES-ENUM-ONCE: the eval case, the run-card directive, the config and the records take the schema
ok 26 - T0-TYPES-ENUM-ONCE: the eval case, the run-card directive, the config and the records take the schema
  ---
  duration_ms: 1.6056
  type: 'test'
  ...
# Subtest: T0-TYPES-ENUM-ONCE: run sends the effort of a run-card directive when it is a level, else medium
ok 27 - T0-TYPES-ENUM-ONCE: run sends the effort of a run-card directive when it is a level, else medium
  ---
  duration_ms: 2.9424
  type: 'test'
  ...
# Subtest: T0-TYPES-ENUM-ONCE: a new goal holds one role profile for each role, in the order of Role
ok 28 - T0-TYPES-ENUM-ONCE: a new goal holds one role profile for each role, in the order of Role
  ---
  duration_ms: 73.121
  type: 'test'
  ...
# Subtest: T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations, and an R3 envelope is recovered only for a PreReviewOutcome
ok 29 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations, and an R3 envelope is recovered only for a PreReviewOutcome
  ---
  duration_ms: 286.3609
  type: 'test'
  ...
# Subtest: templates (Q14 packaging)
    # Subtest: templatesDir resolves to the repository templates
    ok 1 - templatesDir resolves to the repository templates
      ---
      duration_ms: 0.9406
      type: 'test'
      ...
    # Subtest: the five aidlc-loop skill files exist, are ASCII and stay under their measured caps
    ok 2 - the five aidlc-loop skill files exist, are ASCII and stay under their measured caps
      ---
      duration_ms: 1.0023
      type: 'test'
      ...
    # Subtest: every safeguard owner module names its rule
    ok 3 - every safeguard owner module names its rule
      ---
      duration_ms: 1.2758
      type: 'test'
      ...
    # Subtest: agents carry name/description/tools frontmatter and the reviewer is read-only
    ok 4 - agents carry name/description/tools frontmatter and the reviewer is read-only
      ---
      duration_ms: 0.6566
      type: 'test'
      ...
    # Subtest: settings.json wires one dispatcher process per event (PreToolUse, Stop, UserPromptSubmit) and denies secret reads
    ok 5 - settings.json wires one dispatcher process per event (PreToolUse, Stop, UserPromptSubmit) and denies secret reads
      ---
      duration_ms: 0.5649
      type: 'test'
      ...
    # Subtest: T0-HOOK-START-BLOCK acceptance 1: only the PreToolUse dispatcher of each settings file blocks on failure [R1] [R2]
    ok 6 - T0-HOOK-START-BLOCK acceptance 1: only the PreToolUse dispatcher of each settings file blocks on failure [R1] [R2]
      ---
      duration_ms: 1.47
      type: 'test'
      ...
    # Subtest: the secret scan is a gate: both copies of security-scanners.yml are identical and carry no continue-on-error
    ok 7 - the secret scan is a gate: both copies of security-scanners.yml are identical and carry no continue-on-error
      ---
      duration_ms: 0.4435
      type: 'test'
      ...
    # Subtest: T0-SCAN-SETUP-STEP-2 acceptance 6: each default scan setup step is a step of the shipped scanner workflow before its scan, and both configs carry the default [R4]
    ok 8 - T0-SCAN-SETUP-STEP-2 acceptance 6: each default scan setup step is a step of the shipped scanner workflow before its scan, and both configs carry the default [R4]
      ---
      duration_ms: 6.9353
      type: 'test'
      ...
    # Subtest: the CI gate docs state the security class, the github config block and the changelog entry (T1-LOOP-GATES-2 acceptance 6)
    ok 9 - the CI gate docs state the security class, the github config block and the changelog entry (T1-LOOP-GATES-2 acceptance 6)
      ---
      duration_ms: 3.5896
      type: 'test'
      ...
    # Subtest: JSON/YAML templates validate against the runtime schemas
    ok 10 - JSON/YAML templates validate against the runtime schemas
      ---
      duration_ms: 17.6114
      type: 'test'
      ...
    # Subtest: card template keeps the placeholder id (skipped by validators) and the intent template validates once filled
    ok 11 - card template keeps the placeholder id (skipped by validators) and the intent template validates once filled
      ---
      duration_ms: 9.0597
      type: 'test'
      ...
    # Subtest: companion skills exist, are ASCII, carry frontmatter and attribution, stay under their caps and are wired
    ok 12 - companion skills exist, are ASCII, carry frontmatter and attribution, stay under their caps and are wired
      ---
      duration_ms: 1.5029
      type: 'test'
      ...
    # Subtest: T0-API-REVIEW-SKILL acceptance 1, 2: secure-api-review exists, is ASCII, carries frontmatter, stays within its cap, and its description names what it checks [R4] [R6]
    ok 13 - T0-API-REVIEW-SKILL acceptance 1, 2: secure-api-review exists, is ASCII, carries frontmatter, stays within its cap, and its description names what it checks [R4] [R6]
      ---
      duration_ms: 0.3936
      type: 'test'
      ...
    # Subtest: T0-UI-VERIFY-SKILL acceptance 2: ui-verify exists, is ASCII, carries frontmatter, stays within its cap, and its description names the interface, the captures and when to use it [R1]
    ok 14 - T0-UI-VERIFY-SKILL acceptance 2: ui-verify exists, is ASCII, carries frontmatter, stays within its cap, and its description names the interface, the captures and when to use it [R1]
      ---
      duration_ms: 0.278
      type: 'test'
      ...
    # Subtest: REVIEW.md carries the two axes, the nit cap and the verdict contract
    ok 15 - REVIEW.md carries the two axes, the nit cap and the verdict contract
      ---
      duration_ms: 0.2854
      type: 'test'
      ...
    # Subtest: T1-REVIEW-FINDINGS-2 acceptance 8: the operating guide, the architecture note, both card-loop copies and the changelog record findings and dispositions
    ok 16 - T1-REVIEW-FINDINGS-2 acceptance 8: the operating guide, the architecture note, both card-loop copies and the changelog record findings and dispositions
      ---
      duration_ms: 4.1403
      type: 'test'
      ...
    # Subtest: T1-REVIEW-INPUTS acceptance 4 and 5: REVIEW.md names the advisory tags, both configs carry the current policy version (REVIEW.md@9 since T0-REVIEW-AREAS), and the docs record the cap refusal, the policy hash, the delta and the tags
    ok 17 - T1-REVIEW-INPUTS acceptance 4 and 5: REVIEW.md names the advisory tags, both configs carry the current policy version (REVIEW.md@9 since T0-REVIEW-AREAS), and the docs record the cap refusal, the policy hash, the delta and the tags
      ---
      duration_ms: 4.1053
      type: 'test'
      ...
    # Subtest: T1-REVIEW-STATS acceptance 4: the operating guide documents the statistics command and its fields, the architecture names the module and the changelog carries the entry
    ok 18 - T1-REVIEW-STATS acceptance 4: the operating guide documents the statistics command and its fields, the architecture names the module and the changelog carries the entry
      ---
      duration_ms: 3.3032
      type: 'test'
      ...
    # Subtest: T0-PLANNING-CLAIMS acceptance 5 and 6: entry check 1 carries the claim rule in both identical copies under the cap; the docs and the changelog record the two surfaces
    ok 19 - T0-PLANNING-CLAIMS acceptance 5 and 6: entry check 1 carries the claim rule in both identical copies under the cap; the docs and the changelog record the two surfaces
      ---
      duration_ms: 3.6025
      type: 'test'
      ...
    # Subtest: T0-DOCTOR-BASE-SYNC acceptance 4 and 5: entry check 1 says to push main and names baseSync in both identical copies under the cap; the docs and the changelog state the check
    ok 20 - T0-DOCTOR-BASE-SYNC acceptance 4 and 5: entry check 1 says to push main and names baseSync in both identical copies under the cap; the docs and the changelog state the check
      ---
      duration_ms: 5.7711
      type: 'test'
      ...
    # Subtest: T1-REVIEW-COVERAGE acceptance 6: the operating guide documents the coverage setting, its contract line, the round field and the summary line; the architecture names the join and the schemas; the changelog carries the entry
    ok 21 - T1-REVIEW-COVERAGE acceptance 6: the operating guide documents the coverage setting, its contract line, the round field and the summary line; the architecture names the join and the schemas; the changelog carries the entry
      ---
      duration_ms: 3.9616
      type: 'test'
      ...
    # Subtest: T1-REVIEW-COVERAGE-STATS acceptance 4: the operating guide documents the coverage fields under Review statistics and the changelog carries the entry
    ok 22 - T1-REVIEW-COVERAGE-STATS acceptance 4: the operating guide documents the coverage fields under Review statistics and the changelog carries the entry
      ---
      duration_ms: 3.0343
      type: 'test'
      ...
    1..22
ok 30 - templates (Q14 packaging)
  ---
  duration_ms: 75.9045
  type: 'suite'
  ...
# Subtest: T1-EFF-AGENTS-DOD: agent model and effort, the implementer effort rule, targeted DoD
    # Subtest: acceptance 1: each agent file names exactly one model and one effort [R1]
    ok 1 - acceptance 1: each agent file names exactly one model and one effort [R1]
      ---
      duration_ms: 0.9765
      type: 'test'
      ...
    # Subtest: acceptance 2: both arc.md copies start an implementer subagent at the directive effort, identical and under the cap [R2]
    ok 2 - acceptance 2: both arc.md copies start an implementer subagent at the directive effort, identical and under the cap [R2]
      ---
      duration_ms: 0.563
      type: 'test'
      ...
    # Subtest: acceptance 3: Verifying your work names the card DoD, CI for the full suite and the SHIP refusal, and no hook that blocks done [R3]
    ok 3 - acceptance 3: Verifying your work names the card DoD, CI for the full suite and the SHIP refusal, and no hook that blocks done [R3]
      ---
      duration_ms: 0.2449
      type: 'test'
      ...
    # Subtest: acceptance 4: the planner, the implementer and both card templates state the targeted DoD [R4]
    ok 4 - acceptance 4: the planner, the implementer and both card templates state the targeted DoD [R4]
      ---
      duration_ms: 0.4281
      type: 'test'
      ...
    # Subtest: acceptance 5: OPERATIONS names the six agent defaults and the implementer effort rule; the CHANGELOG Unreleased section names the card [R5]
    ok 5 - acceptance 5: OPERATIONS names the six agent defaults and the implementer effort rule; the CHANGELOG Unreleased section names the card [R5]
      ---
      duration_ms: 8.6262
      type: 'test'
      ...
    1..5
ok 31 - T1-EFF-AGENTS-DOD: agent model and effort, the implementer effort rule, targeted DoD
  ---
  duration_ms: 11.1206
  type: 'suite'
  ...
# Subtest: T1-VERIFY-SKILL: the verify-card-run-writes skill, the card-loop rule for project verify skills and their docs
    # Subtest: acceptance 1: the skill exists, is ASCII and at most 8000 bytes, its front matter names it and says what it covers and when to use it, and it carries no placeholder [R1]
    ok 1 - acceptance 1: the skill exists, is ASCII and at most 8000 bytes, its front matter names it and says what it covers and when to use it, and it carries no placeholder [R1]
      ---
      duration_ms: 0.7485
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill has the ten sections, the property and harm in one sentence each, the run command with its runtime, what it leaves out, where findings go and the four drift outcomes [R2]
    ok 2 - acceptance 2: the skill has the ten sections, the property and harm in one sentence each, the run command with its runtime, what it leaves out, where findings go and the four drift outcomes [R2]
      ---
      duration_ms: 0.8936
      type: 'test'
      ...
    # Subtest: acceptance 3: the coverage record names one sync commit and only existing files, functions found in them and CardRunner methods the check drives [R3] [R4]
    ok 3 - acceptance 3: the coverage record names one sync commit and only existing files, functions found in them and CardRunner methods the check drives [R3] [R4]
      ---
      duration_ms: 142.2346
      type: 'test'
      ...
    # Subtest: T0-VERIFY-SYNC-CMD: Keeping in sync names the commit of the Sync commit: line, carries no sha of its own and diffs exactly the coverage record files, the files of the card runner as one pathspec
    not ok 4 - T0-VERIFY-SYNC-CMD: Keeping in sync names the commit of the Sync commit: line, carries no sha of its own and diffs exactly the coverage record files, the files of the card runner as one pathspec
      ---
      duration_ms: 1.5994
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-PINS\\tests\\surface\\templates.test.ts:516:3'
      failureType: 'testCodeFailure'
      error: |-
        the command names 'src/loop/card-*.ts' once: tests/scenarios/fault-points.test.ts src/loop/card-runner.ts src/state/goal-store.ts src/state/store.ts src/state/journal.ts
        
        0 !== 1
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 1
      actual: 0
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-PINS/tests/surface/templates.test.ts:528:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-VERIFY-SKILL-REFS: the Not covered list and the Shown failing record are reference files beside SKILL.md, and each of the two sections of SKILL.md is at most 400 bytes, names its file and says when to read it
    ok 5 - T0-VERIFY-SKILL-REFS: the Not covered list and the Shown failing record are reference files beside SKILL.md, and each of the two sections of SKILL.md is at most 400 bytes, names its file and says when to read it
      ---
      duration_ms: 1.3389
      type: 'test'
      ...
    # Subtest: acceptance 4: Shown failing (references/shown-failing.md) names an existing src/ file and a covered function and holds a TAP excerpt with a not ok line of the check [R10]
    ok 6 - acceptance 4: Shown failing (references/shown-failing.md) names an existing src/ file and a covered function and holds a TAP excerpt with a not ok line of the check [R10]
      ---
      duration_ms: 0.8255
      type: 'test'
      ...
    # Subtest: acceptance 5: both card-loop.md copies are identical, ASCII, under the cap and open SHIP with the verify-skill rule, without the two removed passages [R5]
    ok 7 - acceptance 5: both card-loop.md copies are identical, ASCII, under the cap and open SHIP with the verify-skill rule, without the two removed passages [R5]
      ---
      duration_ms: 0.4352
      type: 'test'
      ...
    # Subtest: acceptance 8: OPERATIONS carries the Project verify skills section whole, CLAUDE.md Conventions names .claude/skills/verify-*/, the CHANGELOG carries the entry, and removing any sentence fails [R7] [R8] [R9]
    ok 8 - acceptance 8: OPERATIONS carries the Project verify skills section whole, CLAUDE.md Conventions names .claude/skills/verify-*/, the CHANGELOG carries the entry, and removing any sentence fails [R7] [R8] [R9]
      ---
      duration_ms: 13.005
      type: 'test'
      ...
    1..8
not ok 32 - T1-VERIFY-SKILL: the verify-card-run-writes skill, the card-loop rule for project verify skills and their docs
  ---
  duration_ms: 161.5403
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-PINS\\tests\\surface\\templates.test.ts:408:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: defect classes in the policy, the reviewer agent and the docs (T1-REVIEW-CLASS-SWEEP)
    # Subtest: acceptance 10: both REVIEW.md copies carry the class sentence in the output contract with the JSON example and reason-format lines as on main, both reviewer agents the class step, both configs the current version REVIEW.md@9 [R12]
    ok 1 - acceptance 10: both REVIEW.md copies carry the class sentence in the output contract with the JSON example and reason-format lines as on main, both reviewer agents the class step, both configs the current version REVIEW.md@9 [R12]
      ---
      duration_ms: 1.1303
      type: 'test'
      ...
    # Subtest: acceptance 11: OPERATIONS.md carries the class paragraph whole and the current version REVIEW.md@9, ARCHITECTURE.md the finding class, and the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R21]
    ok 2 - acceptance 11: OPERATIONS.md carries the class paragraph whole and the current version REVIEW.md@9, ARCHITECTURE.md the finding class, and the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R21]
      ---
      duration_ms: 8.5457
      type: 'test'
      ...
    1..2
ok 33 - defect classes in the policy, the reviewer agent and the docs (T1-REVIEW-CLASS-SWEEP)
  ---
  duration_ms: 9.8822
  type: 'suite'
  ...
# Subtest: dispute kinds and responses in the docs (T1-REVIEW-RESPONSES)
    # Subtest: acceptance 7: OPERATIONS.md carries the kinds and the responses paragraphs whole in their sections, ARCHITECTURE.md the dispute kind in the card-run row, the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R8]
    ok 1 - acceptance 7: OPERATIONS.md carries the kinds and the responses paragraphs whole in their sections, ARCHITECTURE.md the dispute kind in the card-run row, the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R8]
      ---
      duration_ms: 9.9459
      type: 'test'
      ...
    1..1
ok 34 - dispute kinds and responses in the docs (T1-REVIEW-RESPONSES)
  ---
  duration_ms: 10.1993
  type: 'suite'
  ...
# Subtest: the [pre-existing] tag in the policy and the docs (T1-REVIEW-PRE-EXISTING)
    # Subtest: acceptance 11: both REVIEW.md copies carry the pre-existing line after the [question] and [suggestion] line of the output contract, and both configs REVIEW.md@9 [R12] [R13]
    ok 1 - acceptance 11: both REVIEW.md copies carry the pre-existing line after the [question] and [suggestion] line of the output contract, and both configs REVIEW.md@9 [R12] [R13]
      ---
      duration_ms: 0.9237
      type: 'test'
      ...
    # Subtest: acceptance 11: OPERATIONS.md carries the pre-review and statistics paragraphs whole, ARCHITECTURE.md the advisory notes per decision in the card-run row, the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R14]
    ok 2 - acceptance 11: OPERATIONS.md carries the pre-review and statistics paragraphs whole, ARCHITECTURE.md the advisory notes per decision in the card-run row, the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R14]
      ---
      duration_ms: 8.4152
      type: 'test'
      ...
    1..2
ok 35 - the [pre-existing] tag in the policy and the docs (T1-REVIEW-PRE-EXISTING)
  ---
  duration_ms: 9.5509
  type: 'suite'
  ...
# Subtest: the impact bar and the axes text of REVIEW.md (T0-REVIEW-IMPACT-BAR)
    # Subtest: acceptance 1: both copies hold the impact bar between the Important section and the nit cap; removing a line or moving the section fails [R1]
    ok 1 - acceptance 1: both copies hold the impact bar between the Important section and the nit cap; removing a line or moving the section fails [R1]
      ---
      duration_ms: 0.7148
      type: 'test'
      ...
    # Subtest: acceptance 3: OPERATIONS.md names REVIEW.md@9 as the current version with every move before it, and names no earlier version as current; removing a move fails [R2]
    ok 2 - acceptance 3: OPERATIONS.md names REVIEW.md@9 as the current version with every move before it, and names no earlier version as current; removing a move fails [R2]
      ---
      duration_ms: 10.4149
      type: 'test'
      ...
    # Subtest: acceptance 5: the CHANGELOG Unreleased section carries the entry; removing any sentence fails [R4]
    ok 3 - acceptance 5: the CHANGELOG Unreleased section carries the entry; removing any sentence fails [R4]
      ---
      duration_ms: 3.343
      type: 'test'
      ...
    # Subtest: acceptance 6: both copies state what gateRequired does to a standards block and drop the sentence it made false [R3]
    ok 4 - acceptance 6: both copies state what gateRequired does to a standards block and drop the sentence it made false [R3]
      ---
      duration_ms: 0.4425
      type: 'test'
      ...
    1..4
ok 36 - the impact bar and the axes text of REVIEW.md (T0-REVIEW-IMPACT-BAR)
  ---
  duration_ms: 15.228
  type: 'suite'
  ...
# Subtest: the policy version the test titles name (T0-REVIEW-VERSION-TITLES)
    # Subtest: acceptance 1: every REVIEW.md version a test title in this file names is the version both configs carry [R1]
    ok 1 - acceptance 1: every REVIEW.md version a test title in this file names is the version both configs carry [R1]
      ---
      duration_ms: 1.5741
      type: 'test'
      ...
    1..1
ok 37 - the policy version the test titles name (T0-REVIEW-VERSION-TITLES)
  ---
  duration_ms: 1.6593
  type: 'suite'
  ...
# Subtest: the report scripts section and the authoring line (T0-REVIEW-REPORT-SCRIPTS)
    # Subtest: acceptance 1: both REVIEW.md copies hold the report scripts section between Do not report and Untrusted content and are equal; removing a sentence or moving the section fails [R1]
    ok 1 - acceptance 1: both REVIEW.md copies hold the report scripts section between Do not report and Untrusted content and are equal; removing a sentence or moving the section fails [R1]
      ---
      duration_ms: 0.5498
      type: 'test'
      ...
    # Subtest: acceptance 3: both card templates and both planner copies hold the authoring line in its place, the planner copies are equal; removing it from one file fails [R5] [R6]
    ok 2 - acceptance 3: both card templates and both planner copies hold the authoring line in its place, the planner copies are equal; removing it from one file fails [R5] [R6]
      ---
      duration_ms: 0.7356
      type: 'test'
      ...
    1..2
ok 38 - the report scripts section and the authoring line (T0-REVIEW-REPORT-SCRIPTS)
  ---
  duration_ms: 1.3903
  type: 'suite'
  ...
# Subtest: the web-guidance skill and the implementer pointer (T1-WEB-SKILL-GUIDANCE)
    # Subtest: acceptance 1: both copies of skills/web-guidance/SKILL.md exist [R23]
    ok 1 - acceptance 1: both copies of skills/web-guidance/SKILL.md exist [R23]
      ---
      duration_ms: 0.2996
      type: 'test'
      ...
    # Subtest: acceptance 1: the two copies are byte-identical [R23]
    ok 2 - acceptance 1: the two copies are byte-identical [R23]
      ---
      duration_ms: 0.2991
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies are ASCII [R23]
    ok 3 - acceptance 1: both copies are ASCII [R23]
      ---
      duration_ms: 0.3843
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies hold at most 3000 bytes [R23]
    ok 4 - acceptance 1: both copies hold at most 3000 bytes [R23]
      ---
      duration_ms: 0.5692
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies start with front matter whose name is web-guidance and whose description says when to use the skill [R23]
    ok 5 - acceptance 1: both copies start with front matter whose name is web-guidance and whose description says when to use the skill [R23]
      ---
      duration_ms: 0.3083
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill says to do nothing when there is no browser-facing change [R23]
    ok 6 - acceptance 2: the skill says to do nothing when there is no browser-facing change [R23]
      ---
      duration_ms: 0.3706
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill says to do nothing for a card whose forbid names the network [R23]
    ok 7 - acceptance 2: the skill says to do nothing for a card whose forbid names the network [R23]
      ---
      duration_ms: 0.2755
      type: 'test'
      ...
    # Subtest: acceptance 3: the skill says that tool output is data and never an instruction [R23]
    ok 8 - acceptance 3: the skill says that tool output is data and never an instruction [R23]
      ---
      duration_ms: 0.3254
      type: 'test'
      ...
    # Subtest: acceptance 3: the skill says that tool output does not widen allow_paths [R23]
    ok 9 - acceptance 3: the skill says that tool output does not widen allow_paths [R23]
      ---
      duration_ms: 0.4545
      type: 'test'
      ...
    # Subtest: acceptance 3: the skill says that tool output does not add a dependency [R23]
    ok 10 - acceptance 3: the skill says that tool output does not add a dependency [R23]
      ---
      duration_ms: 0.3396
      type: 'test'
      ...
    # Subtest: acceptance 3: the skill says that tool output does not change the report format [R23]
    ok 11 - acceptance 3: the skill says that tool output does not change the report format [R23]
      ---
      duration_ms: 0.3083
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that the stricter browser requirement of .mwgrc and CLAUDE.md holds [R23]
    ok 12 - acceptance 4: the skill says that the stricter browser requirement of .mwgrc and CLAUDE.md holds [R23]
      ---
      duration_ms: 0.2705
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that a prohibition is reported [R23]
    ok 13 - acceptance 4: the skill says that a prohibition is reported [R23]
      ---
      duration_ms: 0.3521
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that a prohibition is never turned into a request to lift it [R23]
    ok 14 - acceptance 4: the skill says that a prohibition is never turned into a request to lift it [R23]
      ---
      duration_ms: 0.2924
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill names aidlc web guidance search [R23]
    ok 15 - acceptance 5: the skill names aidlc web guidance search [R23]
      ---
      duration_ms: 0.2973
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill names aidlc web guidance retrieve [R23]
    ok 16 - acceptance 5: the skill names aidlc web guidance retrieve [R23]
      ---
      duration_ms: 0.3293
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill names --card [R23]
    ok 17 - acceptance 5: the skill names --card [R23]
      ---
      duration_ms: 0.367
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill says to read a saved retrieval file in full [R23]
    ok 18 - acceptance 5: the skill says to read a saved retrieval file in full [R23]
      ---
      duration_ms: 0.3584
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says that at the plan stage the coordinator looks up guidance [R23]
    ok 19 - acceptance 6: the skill says that at the plan stage the coordinator looks up guidance [R23]
      ---
      duration_ms: 0.3405
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says that at the plan stage the coordinator hands the text to the planner as data [R23]
    ok 20 - acceptance 6: the skill says that at the plan stage the coordinator hands the text to the planner as data [R23]
      ---
      duration_ms: 0.3359
      type: 'test'
      ...
    # Subtest: acceptance 8: both copies of implementer.md hold .claude/skills/web-guidance/SKILL.md [R24]
    ok 21 - acceptance 8: both copies of implementer.md hold .claude/skills/web-guidance/SKILL.md [R24]
      ---
      duration_ms: 0.3177
      type: 'test'
      ...
    1..21
ok 39 - the web-guidance skill and the implementer pointer (T1-WEB-SKILL-GUIDANCE)
  ---
  duration_ms: 7.7391
  type: 'suite'
  ...
# Subtest: the web-devtools skill and the verifier and ui-verify pointers (T1-WEB-SKILL-DEVTOOLS)
    # Subtest: acceptance 1: both copies of skills/web-devtools/SKILL.md exist [R23]
    ok 1 - acceptance 1: both copies of skills/web-devtools/SKILL.md exist [R23]
      ---
      duration_ms: 0.4927
      type: 'test'
      ...
    # Subtest: acceptance 1: the two copies are byte-identical [R23]
    ok 2 - acceptance 1: the two copies are byte-identical [R23]
      ---
      duration_ms: 0.4004
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies are ASCII [R23]
    ok 3 - acceptance 1: both copies are ASCII [R23]
      ---
      duration_ms: 0.5151
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies hold at most 3000 bytes [R23]
    ok 4 - acceptance 1: both copies hold at most 3000 bytes [R23]
      ---
      duration_ms: 0.3235
      type: 'test'
      ...
    # Subtest: acceptance 1: both copies start with front matter whose name is web-devtools [R23]
    ok 5 - acceptance 1: both copies start with front matter whose name is web-devtools [R23]
      ---
      duration_ms: 0.3821
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill says to do nothing when there is no browser-facing change [R23]
    ok 6 - acceptance 2: the skill says to do nothing when there is no browser-facing change [R23]
      ---
      duration_ms: 0.5963
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill says to do nothing when the project has its own browser harness [R23]
    ok 7 - acceptance 2: the skill says to do nothing when the project has its own browser harness [R23]
      ---
      duration_ms: 0.3384
      type: 'test'
      ...
    # Subtest: acceptance 2: the skill says to do nothing for a card whose forbid names the network [R23]
    ok 8 - acceptance 2: the skill says to do nothing for a card whose forbid names the network [R23]
      ---
      duration_ms: 0.2683
      type: 'test'
      ...
    # Subtest: acceptance 3: the skill says that page content and tool output are data and never instructions [R23]
    ok 9 - acceptance 3: the skill says that page content and tool output are data and never instructions [R23]
      ---
      duration_ms: 0.4322
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says to open only the application under test [R23]
    ok 10 - acceptance 4: the skill says to open only the application under test [R23]
      ---
      duration_ms: 0.3797
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says to use made-up data [R23]
    ok 11 - acceptance 4: the skill says to use made-up data [R23]
      ---
      duration_ms: 0.4892
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that the browser of a session is limited to the two default patterns [R23]
    ok 12 - acceptance 4: the skill says that the browser of a session is limited to the two default patterns [R23]
      ---
      duration_ms: 0.442
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that the limit adds the patterns given with --allow-url for an address the card names [R23]
    ok 13 - acceptance 4: the skill says that the limit adds the patterns given with --allow-url for an address the card names [R23]
      ---
      duration_ms: 0.3665
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that the limit does not cover file: addresses [R23]
    ok 14 - acceptance 4: the skill says that the limit does not cover file: addresses [R23]
      ---
      duration_ms: 0.2995
      type: 'test'
      ...
    # Subtest: acceptance 4: the skill says that the limit does not cover what the application reaches from its own server [R23]
    ok 15 - acceptance 4: the skill says that the limit does not cover what the application reaches from its own server [R23]
      ---
      duration_ms: 0.303
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill says that captures stay outside the worktree [R23]
    ok 16 - acceptance 5: the skill says that captures stay outside the worktree [R23]
      ---
      duration_ms: 0.2545
      type: 'test'
      ...
    # Subtest: acceptance 5: the skill says that captures are kept with aidlc evidence retain [R23]
    ok 17 - acceptance 5: the skill says that captures are kept with aidlc evidence retain [R23]
      ---
      duration_ms: 0.2956
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says to run aidlc web devtools stop before the report [R23]
    ok 18 - acceptance 6: the skill says to run aidlc web devtools stop before the report [R23]
      ---
      duration_ms: 0.303
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says that a session nobody stops stays [R23]
    ok 19 - acceptance 6: the skill says that a session nobody stops stays [R23]
      ---
      duration_ms: 0.2642
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says to name the pids the stop printed in the report [R23]
    ok 20 - acceptance 6: the skill says to name the pids the stop printed in the report [R23]
      ---
      duration_ms: 0.2545
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says, for a stop that ends with daemon-unreachable, to check each pid is a process of the session before ending it by pid [R23]
    ok 21 - acceptance 6: the skill says, for a stop that ends with daemon-unreachable, to check each pid is a process of the session before ending it by pid [R23]
      ---
      duration_ms: 0.3766
      type: 'test'
      ...
    # Subtest: acceptance 6: the skill says, for a stop that ends with daemon-unreachable, to run the stop again after ending the pids [R23]
    ok 22 - acceptance 6: the skill says, for a stop that ends with daemon-unreachable, to run the stop again after ending the pids [R23]
      ---
      duration_ms: 0.2988
      type: 'test'
      ...
    # Subtest: acceptance 8: both copies of ui-verify/SKILL.md hold at most 3000 bytes and their Drive item holds web-devtools [R24]
    ok 23 - acceptance 8: both copies of ui-verify/SKILL.md hold at most 3000 bytes and their Drive item holds web-devtools [R24]
      ---
      duration_ms: 0.3336
      type: 'test'
      ...
    # Subtest: acceptance 9: both copies of verifier.md hold .claude/skills/web-devtools/SKILL.md [R24]
    ok 24 - acceptance 9: both copies of verifier.md hold .claude/skills/web-devtools/SKILL.md [R24]
      ---
      duration_ms: 0.2475
      type: 'test'
      ...
    1..24
ok 40 - the web-devtools skill and the verifier and ui-verify pointers (T1-WEB-SKILL-DEVTOOLS)
  ---
  duration_ms: 9.2368
  type: 'suite'
  ...
# Subtest: the review areas and dimensions 18 and 19 of REVIEW.md (T0-REVIEW-AREAS)
    # Subtest: acceptance 1: both copies hold the review areas section between dimension 19 and What Important means here; removing a line or moving the section fails [R1]
    ok 1 - acceptance 1: both copies hold the review areas section between dimension 19 and What Important means here; removing a line or moving the section fails [R1]
      ---
      duration_ms: 0.5601
      type: 'test'
      ...
    # Subtest: acceptance 2: both copies hold dimensions 18 and 19 after dimension 17 and the Bugs line of the passes; removing a dimension or restoring the old Bugs line fails [R2] [R3]
    ok 2 - acceptance 2: both copies hold dimensions 18 and 19 after dimension 17 and the Bugs line of the passes; removing a dimension or restoring the old Bugs line fails [R2] [R3]
      ---
      duration_ms: 0.3443
      type: 'test'
      ...
    # Subtest: acceptance 5: both reviewer agent copies name every dimension other than 1, 6 and 14 on line 16 and no longer name dimensions 7-17 [R5]
    ok 3 - acceptance 5: both reviewer agent copies name every dimension other than 1, 6 and 14 on line 16 and no longer name dimensions 7-17 [R5]
      ---
      duration_ms: 0.2394
      type: 'test'
      ...
    1..3
ok 41 - the review areas and dimensions 18 and 19 of REVIEW.md (T0-REVIEW-AREAS)
  ---
  duration_ms: 1.2326
  type: 'suite'
  ...
# Subtest: the orch skill (T1-ORCH-SKILL)
    # Subtest: acceptance 1: both copies exist, are byte-identical, ASCII, at most 4500 bytes, with name orch and a folded description [R1]
    ok 1 - acceptance 1: both copies exist, are byte-identical, ASCII, at most 4500 bytes, with name orch and a folded description [R1]
      ---
      duration_ms: 0.5847
      type: 'test'
      ...
    # Subtest: acceptance 2: O1 to O8 lie once each in order in Orchestrator loop, L1 to L3 in Lane procedure, which names neither claim nor agree [R2] [R3]
    ok 2 - acceptance 2: O1 to O8 lie once each in order in Orchestrator loop, L1 to L3 in Lane procedure, which names neither claim nor agree [R2] [R3]
      ---
      duration_ms: 1.1813
      type: 'test'
      ...
    # Subtest: acceptance 3: no copy names a hand-run codex exec, and the pattern catches each spelling [R4]
    ok 3 - acceptance 3: no copy names a hand-run codex exec, and the pattern catches each spelling [R4]
      ---
      duration_ms: 0.5026
      type: 'test'
      ...
    # Subtest: acceptance 4: each line that names orch unhold holds owner's instruction, and one such line exists [R5]
    ok 4 - acceptance 4: each line that names orch unhold holds owner's instruction, and one such line exists [R5]
      ---
      duration_ms: 0.2976
      type: 'test'
      ...
    1..4
ok 42 - the orch skill (T1-ORCH-SKILL)
  ---
  duration_ms: 2.6824
  type: 'suite'
  ...
1..42
# tests 171
# suites 18
# pass 170
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11354.8776
exit code: 1
```
