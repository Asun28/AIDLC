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
