---
id: T0-DONE-GOAL-TERMINAL
title: "A DONE goal stays out of the orch lanes: `aidlc orch` reads state DONE as terminal and a resume with no revision is refused on a DONE goal"
status: merged
branch: T0-DONE-GOAL-TERMINAL
worktree: D:\wt\AIDLC\T0-DONE-GOAL-TERMINAL
allow_paths:
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - tests/scenarios/resume-done-goal.test.ts
  - tests/scenarios/goal-owed.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DONE-GOAL-TERMINAL.md
  - specs/tasks/T0-DONE-GOAL-TERMINAL.md
dod_command: npm run typecheck && node --test tests/core/card-goal.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/surface/changelog-fragments.test.ts tests/surface/doc-claims.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a goal record has state DONE, `aidlc orch`, `aidlc orch claim` and `aidlc orch bind` shall treat that goal as terminal, whatever its `terminal` field holds.
  - R2. When `aidlc goal resume` carries no revision (no `--text`, `--cards` or `--replace`) and the goal is in state DONE, the controller shall refuse it before any goal write or journal entry.
  - R3. The refusal of R2 shall name the goal id and DONE, and say that a DONE goal has no work to resume.
  - R4. The refusal of a card command on a goal in DONE shall keep the text of the base.
  - R5. A resume that carries a revision on a DONE goal shall keep the behaviour of the base.
  - R6. The refusal of a card command on a goal in STOP shall keep the text of the base.
  - R7. `docs/ARCHITECTURE.md` shall state (a) that DONE accepts only a `resume` that carries a revision and (b) that the orch lane count reads a DONE goal as terminal.
  - R8. `changelog.d/T0-DONE-GOAL-TERMINAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts` adds a row with a goal record in state DONE and `terminal` false that lists a card and is bound by a claim: `aidlc orch` counts no running lane for it and dispatches a card that shares a path with its card, `aidlc orch claim` admits that card, and `aidlc orch bind` to that goal fails `terminal`. The test fails on the base. [R1] [dod arm 2]
  - 2. `tests/scenarios/resume-done-goal.test.ts` runs `report` with result `resume` and data `{ reason }` only on a goal in DONE, once with `terminal` true (driven to DONE) and once with `terminal` false (the record a resume on the base leaves), and asserts each throw names the goal id, DONE and "no work to resume", and that the goal file and the journal file are byte-identical before and after. The test fails on the base. [R2] [R3] [dod arm 2]
  - 3. The same file runs a resume with `text` and `cards` on a DONE goal and asserts the goal of the returned report has generation 1 and state CARDS, and the stored goal and the returned directive equal those of the same run on the base. [R5] [dod arm 2]
  - 4. `tests/core/card-goal.test.ts`, `adopt-merge-stopped-goal`, `review-rule-goal`, `card-continue-goal`, `card-continue-command` and `continue-act-checks` pass with no line changed. [R4] [R6] [dod arm 2]
  - 5. `tests/scenarios/goal-owed.test.ts`, case "After a DONE, whose generation a resume continues twice", resumes with a revision (`text` and `cards`) instead of `{ reason }` only, and keeps its assertions on the failed first write, the generation and the one `GOAL_TAKEOVER`. [R2] [R5] [dod arm 2]
  - 6. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) and (b) of R7. [R7]
  - 7. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R8. [R8] [dod arm 2]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "The resume report (src/loop/controller.ts:819) links a new generation, sets `terminal: false` and keeps a DONE goal in DONE, because only a time stop or STOP moves the state to WAIT. The card-command refusal for DONE (src/core/card-goal.ts:61) names that resume as the re-admit command (issue 592). `orchInput` (src/cli/main.ts:99-100) and `orch bind` (src/cli/main.ts:1634) read only the `terminal` field, so goal g-20261128230702-68a916 (T0-CARD-SIZE-150, DONE, terminal false since 2026-11-29) counts as a running lane and blocks every card that shares a path with T0-CARD-SIZE-150."
  same_class: "Other readers already treat state DONE as terminal: src/loop/controller.ts:265 and :397, src/hooks/index.ts:473, src/core/card-goal.ts:58. The readers of the `terminal` field alone are src/cli/main.ts:99, :100, :239, :765, :1634 and :1751, src/core/card-goal.ts:29, src/hooks/index.ts:725, src/loop/worktree-reclaim.ts:137 and src/state/claims.ts:94. This card changes the orch readers (:99, :100, :1634); R2 stops new DONE records with `terminal` false, so the others need no change for new goals."
sweep: "rg 'terminal' src: the readers listed in diagnosis. rg 'resume' tests: one test resumes a DONE goal without a revision, goal-owed.test.ts:434-436 (helper at :79), and changes under acceptance 5; the others (amendment, deadline, journal-owed, prod-gate-generation, review-rule-goal, followup-issue and run-driver resume STOP or cancelled goals; deadline.test.ts:269 resumes a DELIVER record). rg 're-admit it with' tests: card-goal.test.ts:91, :101-113 assert the DONE text and stay unchanged under R4; adopt-merge-stopped-goal.test.ts:245-256 refuse STOP goals; review-rule-goal.test.ts:228, card-continue-command.test.ts:92, card-continue-goal.test.ts:175 and continue-act-checks.test.ts:80 match only the prefix `is DONE; card commands do no card work on it`. docs: ARCHITECTURE.md:199 says STOP and DONE accept `resume` only; OPERATIONS.md:333 stays true and is not changed, since T0-CARD-SIZE-150 holds that path."
non_goals:
  - "repair of goal g-20261128230702-68a916 by hand: R1 ends its lane without a write to `.aidlc/`"
  - "the readers of the `terminal` field outside orch (listed in diagnosis)"
  - "the text of the DONE refusal of card commands and the recording of a lesson on a DONE goal: issue 592, which the owner put on hold on 2026-12-06; that text still names `aidlc goal resume`, which R2 refuses without a revision"
  - "skipping superseded cards in `readyItems` (issue 795)"
hygiene: "Issue 592 offered two options; the owner chose to fix the stale orch lane on 2026-12-06 and, on the same day, put issue 592 on hold, so R4 (amended) keeps the DONE refusal text of the base. Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-06: the RED receipt is the complete TAP output (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL), with TEMP and TMP outside the user profile (T0-SHIP-SKIPRED-DECLARED); the refusal test checks that nothing is written (T1-ORCH-AGREE). Fixed ISO timestamps."
doc_sync: docs/ARCHITECTURE.md
---

# T0-DONE-GOAL-TERMINAL

From issue 796, issue 592 and issue 795 (Related).

## Deliverable
A goal in DONE holds no orch lane, and a resume with no revision cannot reopen it.

## Why
`aidlc goal resume` on goal g-20261128230702-68a916 kept it DONE with `terminal: false`. Since then `aidlc orch` counts it as a running lane. On 2026-12-06 it blocked T0-GRACE-STORED-GE, T0-LOCK-DUMMY-READ-DROP, T0-REVIEW-DIM6-SPECIAL-CASE and T0-PROMPT-QUALITY-BAR, which share `docs/OPERATIONS.md` or `.claude/agents/planner.md` with T0-CARD-SIZE-150. Any plain resume of a DONE goal can make that record again.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/card-goal.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/surface/changelog-fragments.test.ts tests/surface/doc-claims.test.ts
```
- Expected exit code: 0
- Assertion: the new orch row and the DONE resume refusal pass; the STOP and DONE refusals of card commands and the resume with a revision pass unchanged.

## PR summary

### What
`aidlc orch`, `aidlc orch claim` and `aidlc orch bind` now read a goal in state DONE as terminal, whatever its `terminal` field holds. `aidlc goal resume` with no revision is refused on a DONE goal. Before: `aidlc goal resume <id> --reason r` on a DONE goal linked generation 1 and left the goal DONE with `terminal: false`. After: it exits non-zero with `goal <id> is DONE: a DONE goal has no work to resume; resume it only with a revision (--text, --cards or --replace)`.

### Why / Intent
Issue 796: goal g-20261128230702-68a916 is DONE with `terminal: false` after a plain resume. `aidlc orch` counted it as a running lane and blocked four cards on shared paths. The option not taken: repair that record by hand under `.aidlc/`; the orch change ends its lane with no state write. The DONE refusal text of card commands (issue 592) is on hold and stays as on the base.

### How / Behaviour
Read in this order: `src/cli/main.ts`, `src/loop/controller.ts`. In `main.ts`, `goalEnded` is true for a terminal goal or a goal in DONE. The claim status, the open-goal list of `orchInput` and the `orch bind` check use it. In `controller.ts`, the `resume` case refuses a DONE goal with no `text`, `cards` or `replacements` before the existing terminal check.

### System impact
Operators see the stale DONE goal leave the orch lane count. No option, configuration key or record schema changes.
CLI/API/state compatibility: `aidlc goal resume` with no revision on a DONE goal exits non-zero. `aidlc orch bind` to a DONE goal fails `terminal`. Older records with `terminal: false` in DONE are read as terminal by orch.
Performance and resource lifetime: Not applicable: the change adds one field read per goal and starts no process.
Concurrency and locking: Not applicable: no lock changes; the refusal throws before the goal lock section, as other report refusals do.

### Security
No trust boundary changes. The change reads fields already parsed with the goal schema.
Permissions and trust boundaries: Not applicable: no new command or path.
Untrusted input: Not applicable: no new input; the goal record is parsed with its zod schema as before.
Secrets and personal data: Not applicable: the refusal names only the goal id.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/orch-cli.test.ts` adds three tests on a DONE goal with `terminal` false: orch, claim and bind. `tests/scenarios/resume-done-goal.test.ts` adds two refusal tests, a resume with text and cards pinned to the base output, and a resume with only replacements. `tests/scenarios/goal-owed.test.ts` resumes its DONE goal with a revision.
Failure cases: A plain resume on DONE with `terminal` true and false, each with byte-identical goal and journal files. A bind to the DONE goal.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: two small guards on reads and one early refusal.
Failure and detection: A script that ran a plain resume on a DONE goal now gets a non-zero exit with the refusal text on stderr.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-DONE-GOAL-TERMINAL, goal g-20261206021529-a5b122, issues 796, 592 and 795.

### Docs
`docs/ARCHITECTURE.md` states that DONE accepts only a resume with a revision and that orch reads DONE as terminal. `changelog.d/T0-DONE-GOAL-TERMINAL.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 0493caa1, then merged with origin/main 01ef0153 (card revision 1). Effort: medium, as the directive gave. RED commit c645b492 holds the test changes alone, after the owner amendment of revision 1 put `tests/core/card-goal.test.ts` back to the base.

| Item | Proof | Result |
|---|---|---|
| 1 | tests "orch counts no running lane for a claim bound to a DONE goal with terminal false and dispatches a card on its paths", "claim admits a card on the paths of a claim bound to a DONE goal with terminal false" and "bind to a DONE goal with terminal false refuses terminal" in `tests/surface/orch-cli.test.ts`; all three fail in RED (tests 87 to 89) | pass |
| 2 | tests "T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal true / terminal false is refused and writes nothing [R2] [R3]" in `tests/scenarios/resume-done-goal.test.ts`; both fail in RED (tests 18 and 19); each compares the goal file and the journal file before and after | pass |
| 3 | test "T0-DONE-GOAL-TERMINAL acceptance 3: a resume with text and cards on a DONE goal links generation 1 and re-enters CARDS as on the base [R5]"; the directive and the complete stored goal are pinned from the same run on 0493caa1; only `repository` (the fixture's temporary directory, asserted equal to it) and `updatedAt` (real clock, asserted a date) are left out. The test passes with `src/` at 0493caa1. Test "a resume with only replacements on a DONE goal links generation 1 [R2] [R5]" keeps the `--replace` arm of R2 | pass |
| 4 | `tests/core/card-goal.test.ts`, `adopt-merge-stopped-goal`, `review-rule-goal`, `card-continue-goal`, `card-continue-command` and `continue-act-checks` in the DoD; `git diff 0493caa1 -- tests/core src/core` is empty | pass |
| 5 | `tests/scenarios/goal-owed.test.ts`, case "After a DONE, whose generation a resume continues twice", resumes with `text` and `cards`; its three assertions are unchanged | pass |
| 6 | `docs/ARCHITECTURE.md`: the sentence after the result table ("DONE accepts only a `resume` that carries a revision") and the state table row, statement (a); the `orch.ts` sentence of the module map ("read a goal in state DONE as terminal"), statement (b) | reviewer |
| 7 | `tests/surface/changelog-fragments.test.ts` with `changelog.d/T0-DONE-GOAL-TERMINAL.md` | pass |

Budget: added plus deleted lines against 0493caa1 outside this file: `src/cli/main.ts` 8, `src/loop/controller.ts` 4, `tests/surface/orch-cli.test.ts` 19, `tests/scenarios/resume-done-goal.test.ts` 64, `tests/scenarios/goal-owed.test.ts` 6, `docs/ARCHITECTURE.md` 6, fragment 1. Total 108 against the card's 110.

Repair 1 (R3 decision 1, finding F1): acceptance 3 compared only the resumed goal fields. It now compares the complete stored goal of the base run.

Not changed, for the owner: `docs/OPERATIONS.md` (the paragraph that begins "A goal that is terminal, or in `STOP` or `DONE`, takes no card work") still says a DONE goal is re-admitted by `aidlc goal resume <id> --reason "..."`; R2 now refuses that command without a revision. The path is outside `allow_paths`, and the DONE refusal text is on hold under issue 592.

DoD summary lines (the card's `dod_command`, exit 0; the first block is the typecheck's `check:tree` run, the second the card's tests):

```text
# tests 204
# pass 204
# fail 0
# skipped 0
# tests 185
# pass 185
# fail 0
# skipped 0
```

### Guard sweep

Each guard was loosened in turn in the worktree, its test files were run, and the file was restored (TEMP and TMP under `D:\tmp`).

| Guard | Loosened form | Test that failed |
|---|---|---|
| `goalEnded`: `goal.terminal \|\| goal.state === 'DONE'` | `goal.terminal` | orch-cli tests "orch counts no running lane ...", "claim admits ..." and "bind to a DONE goal ... refuses terminal" |
| `goalEnded` | `goal.state === 'DONE'` | orch-cli "goal statuses: a claim bound to a terminal goal ends ..." and "bind refuses terminal" |
| claim status in `orchInput` uses `goalEnded` | `goal.terminal` | "orch counts no running lane ..." and "claim admits ..." |
| open-goal filter in `orchInput` uses `goalEnded` | `!goal.terminal` | "orch counts no running lane ..." and "claim admits ..." |
| `orch bind` check uses `goalEnded` | `goal.terminal` | "bind to a DONE goal with terminal false refuses terminal" |
| resume refusal `goal.state === 'DONE' && !carries` | removed | both acceptance 2 tests |
| resume refusal | `goal.state === 'DONE'` (drops `!carries`) | acceptance 3, the replace-only test and goal-owed "a resume given again after it failed ..." |
| resume refusal | `!carries` (drops DONE) | goal-owed tests 1, 4, 5 and 10 |
| resume refusal, placed before the `!goal.terminal` throw | `goal.terminal && goal.state === 'DONE' && !carries` | acceptance 2, terminal false |
| `carries` counts `replacements` | `replacements` dropped | "a resume with only replacements on a DONE goal links generation 1" (added for this mutant, which first survived) |

### RED

Commit c645b492, with `src/` at the base 0493caa1. TEMP and TMP set to `D:	mpidlc-red`. Command, with stdout and stderr captured whole (`# tests 101`, `# pass 96`, `# fail 5`, exit 1):

```text
node --test tests/core/card-goal.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/goal-owed.test.ts
TAP version 13
# Subtest: resolveCardGoal (T0-CARD-GOAL-RESOLVE)
    # Subtest: the older active goal that projects the card is chosen over a newer active goal that does not (issue \#72) [R1]
    ok 1 - the older active goal that projects the card is chosen over a newer active goal that does not (issue \#72) [R1]
      ---
      duration_ms: 1.7104
      type: 'test'
      ...
    # Subtest: with no active goal projecting the card, the one terminal goal that does is chosen; an active projecting goal wins over a terminal one [R1]
    ok 2 - with no active goal projecting the card, the one terminal goal that does is chosen; an active projecting goal wins over a terminal one [R1]
      ---
      duration_ms: 0.2439
      type: 'test'
      ...
    # Subtest: two active goals projecting the card are refused naming both and --goal, and so are two terminal ones with no active one [R2]
    ok 3 - two active goals projecting the card are refused naming both and --goal, and so are two terminal ones with no active one [R2]
      ---
      duration_ms: 0.5074
      type: 'test'
      ...
    # Subtest: a card no goal projects is refused naming it and aidlc goal new --card, with goals and without any [R2]
    ok 4 - a card no goal projects is refused naming it and aidlc goal new --card, with goals and without any [R2]
      ---
      duration_ms: 0.2427
      type: 'test'
      ...
    # Subtest: the command the no-goal refusal names carries the request text `aidlc goal new` requires
    ok 5 - the command the no-goal refusal names carries the request text `aidlc goal new` requires
      ---
      duration_ms: 0.1676
      type: 'test'
      ...
    # Subtest: an explicit goal that projects the card is used, and one that does not but holds its run is used [R3]
    ok 6 - an explicit goal that projects the card is used, and one that does not but holds its run is used [R3]
      ---
      duration_ms: 0.3347
      type: 'test'
      ...
    # Subtest: an explicit goal that neither projects the card nor holds its run is refused naming it and the projecting goals; an unknown goal is refused [R3]
    ok 7 - an explicit goal that neither projects the card nor holds its run is refused naming it and the projecting goals; an unknown goal is refused [R3]
      ---
      duration_ms: 0.2686
      type: 'test'
      ...
    1..7
ok 1 - resolveCardGoal (T0-CARD-GOAL-RESOLVE)
  ---
  duration_ms: 4.7924
  type: 'suite'
  ...
# Subtest: terminalGoalRefusal (T0-CARD-TERMINAL-GOAL)
    # Subtest: a goal in RUN, WAIT or CLOSE is not refused [R3]
    ok 1 - a goal in RUN, WAIT or CLOSE is not refused [R3]
      ---
      duration_ms: 1.6348
      type: 'test'
      ...
    # Subtest: a goal stopped for time names the goal, STOP, time and aidlc goal extend [R2]
    ok 2 - a goal stopped for time names the goal, STOP, time and aidlc goal extend [R2]
      ---
      duration_ms: 0.2578
      type: 'test'
      ...
    # Subtest: a goal stopped for ownership or cancelled names the reason and aidlc goal resume [R2]
    ok 3 - a goal stopped for ownership or cancelled names the reason and aidlc goal resume [R2]
      ---
      duration_ms: 0.2507
      type: 'test'
      ...
    # Subtest: a DONE goal names DONE and aidlc goal resume [R2]
    ok 4 - a DONE goal names DONE and aidlc goal resume [R2]
      ---
      duration_ms: 0.0949
      type: 'test'
      ...
    # Subtest: a non-terminal goal left in STOP by the resume of a time stop names aidlc goal extend [R2]
    ok 5 - a non-terminal goal left in STOP by the resume of a time stop names aidlc goal extend [R2]
      ---
      duration_ms: 0.0696
      type: 'test'
      ...
    1..5
ok 2 - terminalGoalRefusal (T0-CARD-TERMINAL-GOAL)
  ---
  duration_ms: 2.6398
  type: 'suite'
  ...
# Subtest: terminalGoalRefusal with the continue flag (T1-CONTINUE-AUDIT)
    # Subtest: continue lifts the refusal for a goal stopped for review or ci and keeps it for time, card, tool, risk, cancelled and DONE [R1]
    ok 1 - continue lifts the refusal for a goal stopped for review or ci and keeps it for time, card, tool, risk, cancelled and DONE [R1]
      ---
      duration_ms: 0.1737
      type: 'test'
      ...
    # Subtest: no flag, false and true answer as on main for each of those goals [R2]
    ok 2 - no flag, false and true answer as on main for each of those goals [R2]
      ---
      duration_ms: 0.1472
      type: 'test'
      ...
    1..2
ok 3 - terminalGoalRefusal with the continue flag (T1-CONTINUE-AUDIT)
  ---
  duration_ms: 0.3891
  type: 'suite'
  ...
# Subtest: doneGoalTakeover (T0-TAKEOVER-DONE-GOAL)
    # Subtest: a DONE goal gives a text naming the goal and DONE [R3]
    ok 1 - a DONE goal gives a text naming the goal and DONE [R3]
      ---
      duration_ms: 0.1213
      type: 'test'
      ...
    # Subtest: a goal in PLAN, RUN, CLOSE or STOP gives nothing [R3]
    ok 2 - a goal in PLAN, RUN, CLOSE or STOP gives nothing [R3]
      ---
      duration_ms: 0.0937
      type: 'test'
      ...
    1..2
ok 4 - doneGoalTakeover (T0-TAKEOVER-DONE-GOAL)
  ---
  duration_ms: 0.2929
  type: 'suite'
  ...
# Subtest: T1-GOAL-OWED acceptance 1 and 2: an owner act survives a failure of its event or of its record, and the recovery leaves each event once [R1] [R2] [R3] [R4] [R5]
ok 5 - T1-GOAL-OWED acceptance 1 and 2: an owner act survives a failure of its event or of its record, and the recovery leaves each event once [R1] [R2] [R3] [R4] [R5]
  ---
  duration_ms: 92701.8066
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1 and 2: each result of aidlc report survives the same failures [R1] [R3] [R4] [R5]
ok 6 - T1-GOAL-OWED acceptance 1 and 2: each result of aidlc report survives the same failures [R1] [R3] [R4] [R5]
  ---
  duration_ms: 64126.8289
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1 and 2: each derived write of aidlc next survives the same failures, and aidlc next recovers it [R1] [R3] [R4] [R5]
ok 7 - T1-GOAL-OWED acceptance 1 and 2: each derived write of aidlc next survives the same failures, and aidlc next recovers it [R1] [R3] [R4] [R5]
  ---
  duration_ms: 123347.6578
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a resume that landed, whose derived stop was not written, is recovered by aidlc next with one generation step and one GOAL_TAKEOVER [R4]
ok 8 - T1-GOAL-OWED acceptance 1: a resume that landed, whose derived stop was not written, is recovered by aidlc next with one generation step and one GOAL_TAKEOVER [R4]
  ---
  duration_ms: 3652.068
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: the next goal command that writes the goal appends an owed event once, marked completed, before its own [R3]
ok 9 - T1-GOAL-OWED acceptance 1: the next goal command that writes the goal appends an owed event once, marked completed, before its own [R3]
  ---
  duration_ms: 4669.1905
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a ruling and a continuation append an owed GOAL_STOPPED before their own events [R2] [R3]
ok 10 - T1-GOAL-OWED acceptance 1: a ruling and a continuation append an owed GOAL_STOPPED before their own events [R2] [R3]
  ---
  duration_ms: 12496.108
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a failed extension keeps the event of the card run it moved, and the recovery journals no second one [R4]
ok 11 - T1-GOAL-OWED acceptance 1: a failed extension keeps the event of the card run it moved, and the recovery journals no second one [R4]
  ---
  duration_ms: 2762.5952
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a report that is refused leaves an owed event to the command that recovers it [R3]
ok 12 - T1-GOAL-OWED acceptance 1: a report that is refused leaves an owed event to the command that recovers it [R3]
  ---
  duration_ms: 723.9545
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: aidlc next appends an owed event under the goal lock, so two of them append it once, and a held lock refuses it [R3] [R4]
ok 13 - T1-GOAL-OWED acceptance 1: aidlc next appends an owed event under the goal lock, so two of them append it once, and a held lock refuses it [R3] [R4]
  ---
  duration_ms: 943.4398
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a resume given again after it failed is compared with the stop it lifts, not with an earlier one [R2]
ok 14 - T1-GOAL-OWED acceptance 1: a resume given again after it failed is compared with the stop it lifts, not with an earlier one [R2]
  ---
  duration_ms: 6946.7676
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: a resume given with another reason after one that failed is journaled as the one that landed [R2]
ok 15 - T1-GOAL-OWED acceptance 1: a resume given with another reason after one that failed is journaled as the one that landed [R2]
  ---
  duration_ms: 1121.0187
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 1: aidlc goal cancel exits non-zero when its append fails, and aidlc next completes it [R4]
ok 16 - T1-GOAL-OWED acceptance 1: aidlc goal cancel exits non-zero when its append fails, and aidlc next completes it [R4]
  ---
  duration_ms: 1065.0971
  type: 'test'
  ...
# Subtest: T1-GOAL-OWED acceptance 3: a record stored with no journalOwed, as main writes it, is read and written, and the first write over it appends only its own events [R1]
ok 17 - T1-GOAL-OWED acceptance 3: a record stored with no journalOwed, as main writes it, is read and written, and the first write over it appends only its own events [R1]
  ---
  duration_ms: 733.9795
  type: 'test'
  ...
# Subtest: T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal true is refused and writes nothing [R2] [R3]
not ok 18 - T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal true is refused and writes nothing [R2] [R3]
  ---
  duration_ms: 9143.2915
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-DONE-GOAL-TERMINAL\\tests\\scenarios\\resume-done-goal.test.ts:35:1'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refusedResume (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:28:10)
    file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:37:3
    onDone (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:19:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:35:151)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal false is refused and writes nothing [R2] [R3]
not ok 19 - T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal false is refused and writes nothing [R2] [R3]
  ---
  duration_ms: 10557.0776
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-DONE-GOAL-TERMINAL\\tests\\scenarios\\resume-done-goal.test.ts:40:1'
  failureType: 'testCodeFailure'
  error: 'resume applies only to a terminal goal names g-20260911000000-0630b7'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  actual: false
  operator: '=='
  stack: |-
    Object.<anonymous> (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:29:71)
    expectedException (node:assert:576:17)
    expectsError (node:assert:701:21)
    Function.throws (node:assert:757:3)
    refusedResume (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:28:10)
    file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:40:170
    onDone (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:19:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/scenarios/resume-done-goal.test.ts:40:152)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
  ...
# Subtest: T0-DONE-GOAL-TERMINAL acceptance 3: a resume with text and cards on a DONE goal links generation 1 and re-enters CARDS as on the base [R5]
ok 20 - T0-DONE-GOAL-TERMINAL acceptance 3: a resume with text and cards on a DONE goal links generation 1 and re-enters CARDS as on the base [R5]
  ---
  duration_ms: 10913.9214
  type: 'test'
  ...
# Subtest: T0-DONE-GOAL-TERMINAL acceptance 2: a resume with only replacements on a DONE goal links generation 1 [R2] [R5]
ok 21 - T0-DONE-GOAL-TERMINAL acceptance 2: a resume with only replacements on a DONE goal links generation 1 [R2] [R5]
  ---
  duration_ms: 10223.588
  type: 'test'
  ...
# Subtest: dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied
ok 22 - dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied
  ---
  duration_ms: 1251.6245
  type: 'test'
  ...
# Subtest: wait: five unbound live claims fill the five lanes
ok 23 - wait: five unbound live claims fill the five lanes
  ---
  duration_ms: 1150.1052
  type: 'test'
  ...
# Subtest: idle: no ready card leaves the five lanes free
ok 24 - idle: no ready card leaves the five lanes free
  ---
  duration_ms: 1063.824
  type: 'test'
  ...
# Subtest: goal statuses: a claim bound to a terminal goal ends, one bound to a missing or open goal runs
ok 25 - goal statuses: a claim bound to a terminal goal ends, one bound to a missing or open goal runs
  ---
  duration_ms: 1559.6822
  type: 'test'
  ...
# Subtest: claim
ok 26 - claim
  ---
  duration_ms: 487.9031
  type: 'test'
  ...
# Subtest: claim T1-D refuses ready
ok 27 - claim T1-D refuses ready
  ---
  duration_ms: 484.4701
  type: 'test'
  ...
# Subtest: claim T1-H refuses ready
ok 28 - claim T1-H refuses ready
  ---
  duration_ms: 444.9477
  type: 'test'
  ...
# Subtest: claim T1-E refuses disjoint
ok 29 - claim T1-E refuses disjoint
  ---
  duration_ms: 551.3045
  type: 'test'
  ...
# Subtest: claim T1-F refuses disjoint
ok 30 - claim T1-F refuses disjoint
  ---
  duration_ms: 344.3288
  type: 'test'
  ...
# Subtest: claim of a group item records its members
ok 31 - claim of a group item records its members
  ---
  duration_ms: 534.4444
  type: 'test'
  ...
# Subtest: claim reads goals in the section
ok 32 - claim reads goals in the section
  ---
  duration_ms: 576.5688
  type: 'test'
  ...
# Subtest: two claim processes
ok 33 - two claim processes
  ---
  duration_ms: 1371.4682
  type: 'test'
  ...
# Subtest: bind
ok 34 - bind
  ---
  duration_ms: 870.9513
  type: 'test'
  ...
# Subtest: bind refuses goal
ok 35 - bind refuses goal
  ---
  duration_ms: 1231.3455
  type: 'test'
  ...
# Subtest: bind refuses terminal
ok 36 - bind refuses terminal
  ---
  duration_ms: 1328.7796
  type: 'test'
  ...
# Subtest: bind refuses lists
ok 37 - bind refuses lists
  ---
  duration_ms: 975.8059
  type: 'test'
  ...
# Subtest: bind refuses member
ok 38 - bind refuses member
  ---
  duration_ms: 1132.3329
  type: 'test'
  ...
# Subtest: bind refuses bound
ok 39 - bind refuses bound
  ---
  duration_ms: 1303.2064
  type: 'test'
  ...
# Subtest: bind refuses generation
ok 40 - bind refuses generation
  ---
  duration_ms: 1168.5704
  type: 'test'
  ...
# Subtest: bind refuses session
ok 41 - bind refuses session
  ---
  duration_ms: 942.5844
  type: 'test'
  ...
# Subtest: bind refuses live on 1 stored claims
ok 42 - bind refuses live on 1 stored claims
  ---
  duration_ms: 1158.1698
  type: 'test'
  ...
# Subtest: bind refuses live on 2 stored claims
ok 43 - bind refuses live on 2 stored claims
  ---
  duration_ms: 1347.0755
  type: 'test'
  ...
# Subtest: release
ok 44 - release
  ---
  duration_ms: 1824.8776
  type: 'test'
  ...
# Subtest: release --force
ok 45 - release --force
  ---
  duration_ms: 520.7114
  type: 'test'
  ...
# Subtest: release of an expired claim
ok 46 - release of an expired claim
  ---
  duration_ms: 563.2655
  type: 'test'
  ...
# Subtest: with -C and no session variable, claim, bind and release act as the default session of the -C repository
ok 47 - with -C and no session variable, claim, bind and release act as the default session of the -C repository
  ---
  duration_ms: 1863.6912
  type: 'test'
  ...
# Subtest: hold group
ok 48 - hold group
  ---
  duration_ms: 738.2439
  type: 'test'
  ...
# Subtest: hold card
ok 49 - hold card
  ---
  duration_ms: 489.9378
  type: 'test'
  ...
# Subtest: hold group:T1-B+T1-A refuses item
ok 50 - hold group:T1-B+T1-A refuses item
  ---
  duration_ms: 359.4757
  type: 'test'
  ...
# Subtest: hold group:T1-A refuses item
ok 51 - hold group:T1-A refuses item
  ---
  duration_ms: 393.2173
  type: 'test'
  ...
# Subtest: hold T9-NONE refuses card
ok 52 - hold T9-NONE refuses card
  ---
  duration_ms: 427.0278
  type: 'test'
  ...
# Subtest: hold T1-H refuses held
ok 53 - hold T1-H refuses held
  ---
  duration_ms: 456.2088
  type: 'test'
  ...
# Subtest: hold group:T1-A+T1-H refuses held
ok 54 - hold group:T1-A+T1-H refuses held
  ---
  duration_ms: 487.1841
  type: 'test'
  ...
# Subtest: hold T1-A --reason    refuses reason
ok 55 - hold T1-A --reason    refuses reason
  ---
  duration_ms: 353.336
  type: 'test'
  ...
# Subtest: unhold T1-C refuses not-held
ok 56 - unhold T1-C refuses not-held
  ---
  duration_ms: 407.1461
  type: 'test'
  ...
# Subtest: unhold T1-H --reason    refuses reason
ok 57 - unhold T1-H --reason    refuses reason
  ---
  duration_ms: 318.8254
  type: 'test'
  ...
# Subtest: unhold
ok 58 - unhold
  ---
  duration_ms: 549.1054
  type: 'test'
  ...
# Subtest: holds
ok 59 - holds
  ---
  duration_ms: 445.9962
  type: 'test'
  ...
# Subtest: agree
ok 60 - agree
  ---
  duration_ms: 989.5163
  type: 'test'
  ...
# Subtest: disagree
ok 61 - disagree
  ---
  duration_ms: 773.9341
  type: 'test'
  ...
# Subtest: agree exit3 as S1 refuses agreement command exited 3
ok 62 - agree exit3 as S1 refuses agreement command exited 3
  ---
  duration_ms: 561.8527
  type: 'test'
  ...
# Subtest: agree none as S1 refuses no verdict line
ok 63 - agree none as S1 refuses no verdict line
  ---
  duration_ms: 501.6367
  type: 'test'
  ...
# Subtest: agree malformed as S1 refuses malformed verdict
ok 64 - agree malformed as S1 refuses malformed verdict
  ---
  duration_ms: 538.1866
  type: 'test'
  ...
# Subtest: agree blank as S1 refuses malformed verdict
ok 65 - agree blank as S1 refuses malformed verdict
  ---
  duration_ms: 474.5396
  type: 'test'
  ...
# Subtest: agree linger as S1 refuses agreement timed out
ok 66 - agree linger as S1 refuses agreement timed out
  ---
  duration_ms: 1439.4901
  type: 'test'
  ...
# Subtest: agree agree as S2 refuses claim
ok 67 - agree agree as S2 refuses claim
  ---
  duration_ms: 433.5852
  type: 'test'
  ...
# Subtest: agree agree as no session refuses claim
ok 68 - agree agree as no session refuses claim
  ---
  duration_ms: 302.3654
  type: 'test'
  ...
# Subtest: agree agree as no session and a blank session-default refuses claim
ok 69 - agree agree as no session and a blank session-default refuses claim
  ---
  duration_ms: 366.5173
  type: 'test'
  ...
# Subtest: agree agree as S1 with an empty command refuses orch.agree.command is empty and --verdict is missing
ok 70 - agree agree as S1 with an empty command refuses orch.agree.command is empty and --verdict is missing
  ---
  duration_ms: 365.7648
  type: 'test'
  ...
# Subtest: agree as the default session of the state directory
ok 71 - agree as the default session of the state directory
  ---
  duration_ms: 760.6247
  type: 'test'
  ...
# Subtest: agree after a ledger swap: expired during the run
ok 72 - agree after a ledger swap: expired during the run
  ---
  duration_ms: 654.686
  type: 'test'
  ...
# Subtest: agree after a ledger swap: generation replaced
ok 73 - agree after a ledger swap: generation replaced
  ---
  duration_ms: 674.0442
  type: 'test'
  ...
# Subtest: agree after a ledger swap: recorded by another process
ok 74 - agree after a ledger swap: recorded by another process
  ---
  duration_ms: 695.2467
  type: 'test'
  ...
# Subtest: timeout
ok 75 - timeout
  ---
  duration_ms: 2054.3067
  type: 'test'
  ...
# Subtest: agree of T1-A by S2 replays the stored verdict and exits 0
ok 76 - agree of T1-A by S2 replays the stored verdict and exits 0
  ---
  duration_ms: 173.0243
  type: 'test'
  ...
# Subtest: agree of T1-B by S2 replays the stored verdict and exits 2
ok 77 - agree of T1-B by S2 replays the stored verdict and exits 2
  ---
  duration_ms: 200.0756
  type: 'test'
  ...
# Subtest: replay is per generation
ok 78 - replay is per generation
  ---
  duration_ms: 523.9843
  type: 'test'
  ...
# Subtest: manual verdict
ok 79 - manual verdict
  ---
  duration_ms: 552.6055
  type: 'test'
  ...
# Subtest: agree as S1 refuses orch.agree.command is set and --verdict is given
ok 80 - agree as S1 refuses orch.agree.command is set and --verdict is given
  ---
  duration_ms: 194.8229
  type: 'test'
  ...
# Subtest: agree as no session refuses orch.agree.command is set and --verdict is given
ok 81 - agree as no session refuses orch.agree.command is set and --verdict is given
  ---
  duration_ms: 224.2991
  type: 'test'
  ...
# Subtest: agree as S1 refuses orch.agree.command is empty and --verdict is missing
ok 82 - agree as S1 refuses orch.agree.command is empty and --verdict is missing
  ---
  duration_ms: 220.3031
  type: 'test'
  ...
# Subtest: agree as no session refuses orch.agree.command is empty and --verdict is missing
ok 83 - agree as no session refuses orch.agree.command is empty and --verdict is missing
  ---
  duration_ms: 202.309
  type: 'test'
  ...
# Subtest: agree as S1 refuses orch.agree.command is empty and --reason has no text
ok 84 - agree as S1 refuses orch.agree.command is empty and --reason has no text
  ---
  duration_ms: 189.0457
  type: 'test'
  ...
# Subtest: agree as no session refuses orch.agree.command is empty and --reason has no text
ok 85 - agree as no session refuses orch.agree.command is empty and --reason has no text
  ---
  duration_ms: 192.8632
  type: 'test'
  ...
# Subtest: repository config
ok 86 - repository config
  ---
  duration_ms: 4.2569
  type: 'test'
  ...
# Subtest: orch counts no running lane for a claim bound to a DONE goal with terminal false and dispatches a card on its paths
not ok 87 - orch counts no running lane for a claim bound to a DONE goal with terminal false and dispatches a card on its paths
  ---
  duration_ms: 1185.3208
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-DONE-GOAL-TERMINAL\\tests\\surface\\orch-cli.test.ts:385:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
    +   item: [],
    +   kind: 'idle',
    -   item: [
    -     'T1-E'
    -   ],
    -   kind: 'dispatch',
        lanes: {
    +     free: 4,
    +     running: 1,
    -     free: 5,
    -     running: 0,
          target: 5
        }
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    kind: 'dispatch'
    lanes:
      target: 5
      running: 0
      free: 5
    item:
      0: 'T1-E'
  actual:
    kind: 'idle'
    lanes:
      target: 5
      running: 1
      free: 4
    item:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/surface/orch-cli.test.ts:387:10)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: claim admits a card on the paths of a claim bound to a DONE goal with terminal false
not ok 88 - claim admits a card on the paths of a claim bound to a DONE goal with terminal false
  ---
  duration_ms: 305.1593
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-DONE-GOAL-TERMINAL\\tests\\surface\\orch-cli.test.ts:389:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   1,
    +   'aidlc: disjoint\n',
    +   'T1-A'
    -   0,
    -   '',
    -   'T1-E'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 0
    1: ''
    2: 'T1-E'
  actual:
    0: 1
    1: |-
      aidlc: disjoint
      
    2: 'T1-A'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/surface/orch-cli.test.ts:392:10)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: bind to a DONE goal with terminal false refuses terminal
not ok 89 - bind to a DONE goal with terminal false refuses terminal
  ---
  duration_ms: 223.5275
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-DONE-GOAL-TERMINAL\\tests\\surface\\orch-cli.test.ts:394:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   0,
    +   '',
    -   1,
    -   'aidlc: terminal\n',
        Buffer(168) [Uint8Array] [
          123,
          34,
          99,
          108,
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 1
    1: |-
      aidlc: terminal
      
    2:
      0: 123
      1: 34
      2: 99
      3: 108
      4: 97
      5: 105
      6: 109
      7: 115
      8: 34
      9: 58
      10: 91
      11: 123
      12: 34
      13: 105
      14: 116
      15: 101
      16: 109
      17: 34
      18: 58
      19: 34
      20: 84
      21: 49
      22: 45
      23: 65
      24: 34
      25: 44
      26: 34
      27: 99
      28: 97
      29: 114
      30: 100
      31: 115
      32: 34
      33: 58
      34: 91
      35: 34
      36: 84
      37: 49
      38: 45
      39: 65
      40: 34
      41: 93
      42: 44
      43: 34
      44: 115
      45: 101
      46: 115
      47: 115
      48: 105
      49: 111
      50: 110
      51: 34
      52: 58
      53: 34
      54: 83
      55: 50
      56: 34
      57: 44
      58: 34
      59: 97
      60: 116
      61: 34
      62: 58
      63: 34
      64: 50
      65: 48
      66: 50
      67: 54
      68: 45
      69: 49
      70: 50
      71: 45
      72: 48
      73: 53
      74: 84
      75: 48
      76: 54
      77: 58
      78: 48
      79: 48
      80: 58
      81: 48
      82: 48
      83: 46
      84: 48
      85: 48
      86: 48
      87: 90
      88: 34
      89: 44
      90: 34
      91: 103
      92: 101
      93: 110
      94: 101
      95: 114
      96: 97
      97: 116
      98: 105
      99: 111
      100: 110
      101: 34
      102: 58
      103: 49
      104: 44
      105: 34
      106: 103
      107: 111
      108: 97
      109: 108
      110: 115
      111: 34
      112: 58
      113: 123
      114: 34
      115: 84
      116: 49
      117: 45
      118: 65
      119: 34
      120: 58
      121: 34
      122: 103
      123: 45
      124: 100
      125: 34
      126: 125
      127: 125
      128: 93
      129: 44
      130: 34
      131: 104
      132: 111
      133: 108
      134: 100
      135: 115
      136: 34
      137: 58
      138: 91
      139: 93
      140: 44
      141: 34
      142: 118
      143: 101
      144: 114
      145: 100
      146: 105
      147: 99
      148: 116
      149: 115
      150: 34
      151: 58
      152: 91
      153: 93
      154: 44
      155: 34
      156: 117
      157: 110
      158: 104
      159: 111
      160: 108
      161: 100
      162: 115
      163: 34
      164: 58
      165: 91
      166: 93
      167: 125
  actual:
    0: 0
    1: ''
    2:
      0: 123
      1: 34
      2: 99
      3: 108
      4: 97
      5: 105
      6: 109
      7: 115
      8: 34
      9: 58
      10: 91
      11: 123
      12: 34
      13: 105
      14: 116
      15: 101
      16: 109
      17: 34
      18: 58
      19: 34
      20: 84
      21: 49
      22: 45
      23: 65
      24: 34
      25: 44
      26: 34
      27: 99
      28: 97
      29: 114
      30: 100
      31: 115
      32: 34
      33: 58
      34: 91
      35: 34
      36: 84
      37: 49
      38: 45
      39: 65
      40: 34
      41: 93
      42: 44
      43: 34
      44: 115
      45: 101
      46: 115
      47: 115
      48: 105
      49: 111
      50: 110
      51: 34
      52: 58
      53: 34
      54: 83
      55: 50
      56: 34
      57: 44
      58: 34
      59: 97
      60: 116
      61: 34
      62: 58
      63: 34
      64: 50
      65: 48
      66: 50
      67: 54
      68: 45
      69: 49
      70: 50
      71: 45
      72: 48
      73: 53
      74: 84
      75: 48
      76: 54
      77: 58
      78: 48
      79: 48
      80: 58
      81: 48
      82: 48
      83: 46
      84: 48
      85: 48
      86: 48
      87: 90
      88: 34
      89: 44
      90: 34
      91: 103
      92: 101
      93: 110
      94: 101
      95: 114
      96: 97
      97: 116
      98: 105
      99: 111
      100: 110
      101: 34
      102: 58
      103: 49
      104: 44
      105: 34
      106: 103
      107: 111
      108: 97
      109: 108
      110: 115
      111: 34
      112: 58
      113: 123
      114: 34
      115: 84
      116: 49
      117: 45
      118: 65
      119: 34
      120: 58
      121: 34
      122: 103
      123: 45
      124: 100
      125: 34
      126: 125
      127: 125
      128: 93
      129: 44
      130: 34
      131: 104
      132: 111
      133: 108
      134: 100
      135: 115
      136: 34
      137: 58
      138: 91
      139: 93
      140: 44
      141: 34
      142: 118
      143: 101
      144: 114
      145: 100
      146: 105
      147: 99
      148: 116
      149: 115
      150: 34
      151: 58
      152: 91
      153: 93
      154: 44
      155: 34
      156: 117
      157: 110
      158: 104
      159: 111
      160: 108
      161: 100
      162: 115
      163: 34
      164: 58
      165: 91
      166: 93
      167: 125
  operator: 'deepStrictEqual'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-DONE-GOAL-TERMINAL/tests/surface/orch-cli.test.ts:122:10)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..89
# tests 101
# suites 4
# pass 96
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 316289.3828
```
