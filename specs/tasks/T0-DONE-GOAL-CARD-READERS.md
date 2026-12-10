---
id: T0-DONE-GOAL-CARD-READERS
title: "The card-goal resolution, the planning claims and the worktree sweep read a goal in state DONE as ended, whatever its `terminal` field holds, through one `goalEnded` in src/core/types.ts (issue 796)"
status: merged
branch: T0-DONE-GOAL-CARD-READERS
worktree: D:\wt\AIDLC\T0-DONE-GOAL-CARD-READERS
allow_paths:
  - src/core/types.ts
  - src/cli/main.ts
  - src/core/card-goal.ts
  - src/state/claims.ts
  - src/loop/worktree-reclaim.ts
  - tests/core/done-goal-readers.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DONE-GOAL-CARD-READERS.md
  - specs/tasks/T0-DONE-GOAL-CARD-READERS.md
dod_command: npm run typecheck && node --test tests/core/done-goal-readers.test.ts tests/core/card-goal.test.ts tests/infra/claims.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/status.test.ts tests/surface/orch-cli.test.ts tests/scenarios/worktree-reclaim.test.ts tests/core/goal-finished.test.ts tests/surface/export-importers.test.ts tests/surface/doc-claims.test.ts tests/surface/hooks.test.ts tests/scenarios/finding-repro.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `goalEnded(goal)`, true when `goal.terminal` is true or `goal.state` is `DONE`, and `terminal` alone when the argument has no `state`; `src/cli/main.ts` shall import it in place of its local `goalEnded`, with every use unchanged.
  - R2. WHEN `resolveCardGoal` chooses among the goals that project a card, it shall count a goal for which `goalEnded` is true with the terminal goals, and every other goal as active; a candidate without `state` is read by `terminal` alone, as on main.
  - R3. WHEN `planningClaims` derives the files of a goal for which `goalEnded` is true, that goal shall claim no file.
  - R4. WHEN `aidlc worktree reclaim` decides on a card worktree, a goal for which `goalEnded` is true shall not keep the worktree as a goal that is not terminal.
  - R5. For a goal whose state is not `DONE`, and for a `resolveCardGoal` candidate without `state`, each reader of R2 to R4 shall decide as on main.
  - R6. `docs/OPERATIONS.md` shall state that a goal in state `DONE` counts as terminal whatever its `terminal` field holds (a) for a command that names a card, (b) for the planning claims, and (c) for the worktree sweep; and `docs/ARCHITECTURE.md` shall describe `claims.ts` as deriving the claims of goals neither terminal nor `DONE`. To keep the Sessions section within the byte limit `tests/surface/prose.test.ts` asserts, the card may shorten unpinned Sessions prose, and keeps every sentence a test pins.
  - R7. `changelog.d/T0-DONE-GOAL-CARD-READERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/core/done-goal-readers.test.ts`. `goalEnded` with `terminal` false is true for `DONE` only among the nine goal states, and with `terminal` true is true for each. RED on main: no export. [R1] [dod arm 2]
  - 2. Same file. With goal `g-done` (state `DONE`, `terminal` false, card `T0-X`) and goal `g-run` (state `RUN`, card `T0-X`), `resolveCardGoal` returns `g-run` for both list orders. RED on main: refused as projected by 2 active goals. [R2] [dod arm 2]
  - 3. Same file. `resolveCardGoal([g-done])` returns `g-done`; with `g-done` and a terminal STOP goal that projects `T0-X`, it refuses with `is projected by no active goal and by 2 terminal goals (g-done, g-stop)`. The second row is RED on main, which returns `g-done`. [R2] [R5] [dod arm 2]
  - 4. Same file. `planningClaims` of `g-done` (with `intentRef` `intent/x.md`) and an open goal with card `T0-Y` returns only `specs/tasks/T0-Y.md` for the open goal. RED on main: `g-done` claims its intent, spec, plan and card file. [R3] [dod arm 2]
  - 5. `tests/scenarios/worktree-reclaim.test.ts`, one new row of T0-WORKTREE-RECLAIM-2 acceptance 2: a DONE run in a DONE goal whose `terminal` field is false; the sweep removes the worktree. RED on main: skipped with `goal <id> is not terminal`. [R4] [dod arm 2]
  - 6. Every other test of the DoD files passes with no line changed, among them the state-less resolver rows of `tests/core/card-goal.test.ts`, the T0-CARD-GOAL-RESOLVE rows and doc pins, the claims rows, the Stop hook planning rows of `tests/surface/hooks.test.ts`, the `review dispute` resolution rows of `tests/scenarios/finding-repro.test.ts`, the T0-WORKTREE-RECLAIM-2 rows, the T0-DONE-GOAL-TERMINAL and T0-DONE-GOAL-OPEN-READERS rows, the Sessions byte limit and pinned sentences of `tests/surface/prose.test.ts`, and T0-GOAL-READMIT-FINISHED acceptance 2. `tests/surface/public-surface.txt` gains the one line `goalEnded`. [R1] [R5] [R6] [dod arm 2]
  - 7. Reviewer-verified against the diff. `docs/OPERATIONS.md` makes statements (a) to (c) of R6 and `docs/ARCHITECTURE.md` the `claims.ts` statement, without changing a sentence a test pins; any shortened Sessions text loses no fact the guide states nowhere else; the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7]
  - 8. The typecheck and `npm run check:tree` pass. [R1] [dod arm 1]
depends_on: []
budget: 95
tdd: true
diagnosis:
  root_cause: "A `goal resume` before card T0-DONE-GOAL-TERMINAL left goal g-20261128230702-68a916 in state DONE with `terminal` false (issue 592). PRs 804 and 907 made the orch readers, `aidlc status` and `latestActiveGoalId` read DONE as ended through `goalEnded`, a local of `src/cli/main.ts:97`. Three readers still read `terminal` alone on main 45d0704b: `resolveCardGoal` (`src/core/card-goal.ts:31`) counts the goal as active for its card, `planningArtifactsOf` (`src/state/claims.ts:94`) gives it planning claims, and the worktree sweep (`src/loop/worktree-reclaim.ts:138`) skips its card's worktree with `goal <id> is not terminal`."
  same_class: "The Stop hook (`src/hooks/index.ts:671`) passes goals with `terminal` false to two checks. Its planning check reads the claims of R3, so this card fixes it there. Its DoD check lists only runs in BUILD, SHIP or REVIEW_FIX; the record's one run is in CLOSE, and no new record of this shape arises, because T0-DONE-GOAL-TERMINAL R2 refuses a resume with no revision on a DONE goal and a resume with one moves the goal to CARDS (`src/loop/controller.ts:874-896`). `release next` (`src/cli/main.ts:1709`) reads `terminal` of a goal with a release attempt; the record has target development. The intake holder check (`src/loop/controller.ts:204`) lists a goal with `terminal` false that projects a card named by `goal new`; for the record's card, which is merged, intake refuses first as a merged card (`:196-197`), and a card-text amendment reads no holder. `goalFinished` (`src/core/types.ts:92`) also counts STOP and stays for the dispatch guard."
sweep: "Main 45d0704b. `git grep -n -E '!g\\.terminal|goal\\.terminal\\)|\\.terminal &&|!goal\\.terminal|goalRec\\.terminal'` in src outside src/loop/card-*.ts and src/loop/card-runner.ts: src/cli/main.ts:97 and :1709, src/core/card-goal.ts:31 and :65 (refusal text, reads STOP), src/core/goal-machine.ts:50, src/hooks/index.ts:671, src/loop/controller.ts:204, :720, :721, :876 and :1181 (the goal machine's own transitions), src/loop/worktree-reclaim.ts:138, src/state/claims.ts:94. `resolveCardGoal` callers: src/cli/main.ts:248, :797, :1013 and src/review/repro.ts:115, each with goal records that hold `state`. The live state holds one goal in DONE with `terminal` false (`g-20261128230702-68a916`, card T0-CARD-SIZE-150, no intentRef or planRef). Docs pinned by tests: docs/OPERATIONS.md:346 up to `naming the candidates.` (tests/scenarios/card-goal.test.ts:113), the sweep sentence of :973 (tests/scenarios/worktree-reclaim.test.ts:773); the Sessions section is 13,699 bytes on main against the strict limit 13,701 (tests/surface/prose.test.ts:349). Main c6717f9c (T1-RUNNER-SPLIT-COMMON-PURE) changes none of the card's files."
forbid: [network, credentials, a change to src/loop/card-runner.ts or src/loop/card-*.ts]
non_goals:
  - "the Stop hook's own goal list (`src/hooks/index.ts:671`): its planning check gets R3 through the claims; its DoD check has no run to list for a DONE goal"
  - "a command that sets `terminal` on the existing record: after this card, the readers that still read `terminal` alone (the Stop hook DoD list, the intake holder check, `release next`) change nothing for that record"
  - "the intake holder check (`src/loop/controller.ts:204`): unchanged; for the record's merged card the merged-card refusal comes first"
  - "`goalFinished` and the dispatch guard: unchanged; a STOP goal with `terminal` false stays open for these readers"
  - "the DONE refusal text of card commands and a lesson after DONE: issue 592"
  - "`release next` (`src/cli/main.ts:1709`): unchanged"
hygiene: "Prototype on a scratch worktree at 45d0704b, `git diff --numstat`: src/cli/main.ts 1 added 3 deleted, src/core/card-goal.ts 4 and 2, src/core/types.ts 5 and 0, src/loop/worktree-reclaim.ts 2 and 2, src/state/claims.ts 2 and 2, new test 34, worktree-reclaim.test.ts 8, public-surface.txt 1, docs/OPERATIONS.md 4 and 4, docs/ARCHITECTURE.md 1 and 1, fragment 1: 77 lines; budget 95 adds 23%. The prototype's Sessions section is 13,690 bytes: it adds `, here and for card commands` to the sentence that defines Active and `or \\`DONE\\`` to the claims sentence, and shortens the goal status line to `\\`aidlc goal status\\`, \\`aidlc goal list\\` and \\`aidlc board [goalId]\\` show state (Watching a goal).`; Watching a goal states that `--watch` writes nothing. Mutants the prototype tests catch, each applied alone and restored: `resolveCardGoal` on `terminal` alone (acceptance 2 and 3), claims on `terminal` alone (acceptance 4), the sweep on `terminal` alone (acceptance 5), `goalEnded` also true for STOP (acceptance 1). Lessons checked: T0-DONE-GOAL-TERMINAL, T0-DONE-GOAL-OPEN-READERS (its non_goals name these readers)."
---

# T0-DONE-GOAL-CARD-READERS

Issue: 796

## Deliverable
`resolveCardGoal`, the planning claims and `aidlc worktree reclaim` read a goal in state DONE as ended, whatever its `terminal` field holds, through one exported `goalEnded`; for every other goal they decide as on main.

## Context
Issue 796 stays open for the readers that T0-DONE-GOAL-OPEN-READERS left as non-goals. For the one existing record, a DONE goal with `terminal` false, they read the goal as open for its card T0-CARD-SIZE-150 and its planning files. The orch readers, `aidlc status` and `latestActiveGoalId` already use `goalEnded`; this card moves that predicate to `src/core/types.ts` and uses it in the three remaining readers. The readers that still read `terminal` alone after this card change nothing for that record (see `same_class`), so it needs no repair command.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/done-goal-readers.test.ts tests/core/card-goal.test.ts tests/infra/claims.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/status.test.ts tests/surface/orch-cli.test.ts tests/scenarios/worktree-reclaim.test.ts tests/core/goal-finished.test.ts tests/surface/export-importers.test.ts tests/surface/doc-claims.test.ts tests/surface/hooks.test.ts tests/scenarios/finding-repro.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test file on the tree at 45d0704b | exit 1: `does not provide an export named 'goalEnded'` |
| Same file without acceptance 1 and the import, on 45d0704b | exit 1; tests 3, pass 0, fail 3 (acceptance 2, 3, 4) |
| The new reclaim row on 45d0704b | exit 1; `skipped` in place of `removed` |
| Prototype with the prototype change | new file 4 of 4 pass; the reclaim row passes |
| Prototype (with the doc and fragment lines), `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail (public-surface included) |
| Prototype, the 16 DoD test files | exit 0; tests 369, pass 361, fail 0, skipped 8 |
| Prototype diff | `_local/issue-cards-2026-12-10/proto-796.diff` |

## Attempt evidence
| Check | Result |
|---|---|
| RED, commit f1649765: `tests/core/done-goal-readers.test.ts` | exit 1: `does not provide an export named 'goalEnded'` |
| RED, commit f1649765: the new reclaim row of acceptance 2 | exit 1: actual `skipped`, expected `removed` |
| GREEN: `tests/core/done-goal-readers.test.ts` | pass 4, fail 0 |
| GREEN: the four rows of `worktree-reclaim.test.ts` whose name ends `whose terminal field is false` | pass 4, fail 0 |
| Size outside the card file, `git diff --numstat` against origin/main | 88 lines (budget 95) |
| Sessions section of `docs/OPERATIONS.md` | 13,690 bytes (limit 13,701) |
| DoD command | exit 0; tests 372, pass 364, fail 0, skipped 8 |
| `npm run check:tree` | exit 0; tests 459, pass 459, fail 0 |

R5 rows beyond the prototype: acceptance 2 and 4 also check a RUN, CARDS and STOP goal with `terminal` false. Three reclaim rows of T0-WORKTREE-RECLAIM-2 acceptance 3 show that such a goal keeps a merged card's worktree. The board-view fact the shortened Sessions bullet drops now stands in Watching a goal.

Guard sweep. Each mutant was applied alone, its test file run, and the source restored.
| Guard | Loosened form | Result |
|---|---|---|
| `goalEnded`: `goal.state === 'DONE'` | `['DONE', 'STOP'].includes(goal.state)` | acceptance 1, 2, 4 fail (3 of 4) |
| `goalEnded`: `goal.terminal \|\|` | dropped | acceptance 1, 3 fail (2 of 4) |
| `goalEnded`: no `state` reads `terminal` alone | `\|\| goal.state === undefined` | `tests/core/card-goal.test.ts`: 2 of 16 fail |
| `resolveCardGoal` active filter | `!g.terminal` | acceptance 2, 3 fail |
| `resolveCardGoal` active filter | also drops STOP, or CARDS | acceptance 2 fails |
| `planningArtifactsOf` early return | `goal.terminal` | acceptance 4 fails |
| `planningArtifactsOf` early return | also returns for STOP, or CARDS | acceptance 4 fails |
| sweep `live` goal | `!g.terminal` | the DONE goal row of acceptance 2 fails |
| sweep `live` goal | also skips RUN, CARDS or STOP | the matching keep row fails (1 of 4 each) |
