---
id: T0-ADOPT-MERGE-STOPPED-GOAL
title: "aidlc card adopt-merge records a merge made by hand on a goal in STOP whose stop names the card and re-admits the goal, so the goal reaches VERIFY_ARC with no hand edit of the card file"
status: merged
branch: T0-ADOPT-MERGE-STOPPED-GOAL
worktree: D:\wt\AIDLC\T0-ADOPT-MERGE-STOPPED-GOAL
allow_paths:
  - src/core/types.ts
  - src/core/card-goal.ts
  - src/loop/controller.ts
  - src/loop/card-runner.ts
  - src/audit/verifier.ts
  - src/cli/main.ts
  - tests/scenarios/adopt-merge-stopped-goal.test.ts
  - tests/scenarios/ship-failure-text.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ADOPT-MERGE-STOPPED-GOAL.md
  - specs/tasks/T0-ADOPT-MERGE-STOPPED-GOAL.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/adopt-merge.test.ts tests/core/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/review-rule-goal.test.ts tests/surface/continue-act-checks.test.ts tests/surface/verifier.test.ts tests/scenarios/audit.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/ownership-wait.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The zod `StopRecord` (`src/core/types.ts`) shall declare `cards: z.array(CardId).optional()`, so `Goal.parse` and a reload from the goal store keep it (main strips an unknown `cards`, `src/state/goal-store.ts:74`), a value that is not an array of card ids is refused, and a record without `cards` parses. When `aidlc next` stops a goal because its arc has no admissible work and one or more projected card runs are in `STOP` (`GoalController.nextInRun`, `src/loop/controller.ts`), the goal's stop record shall hold `cards` with the ids of those runs, in the order its next action names them after `resolve`, and the `GOAL_STOPPED` event that stop owes shall carry the same `cards` in its data. Every other stop, of a goal or of a card run, is written without `cards`, as on main, and the reason, detail, next action, `global` and `at` of the arc stop are as on main.
  - R2. `terminalGoalRefusal` (`src/core/card-goal.ts`) shall take the adoption of a card C in the place of its ruling flag and return no refusal for it on a goal in `STOP` whose stop's `cards` holds C, whatever the stop reason; on any other goal (in `STOP` with no `cards` or with `cards` that does not hold C, `DONE`, or terminal and not in `STOP`) it shall return the refusal it returns on main with no flag. A goal stopped for `time` whose stop's `cards` holds C qualifies like any other: the adoption moves no deadline, and the goal's deadline gate still applies at the next `aidlc next`. For `true`, `false`, `continue` and no flag it shall answer as on main, whatever `cards` the stop holds. `aidlc card adopt-merge` (`src/cli/main.ts`) shall check its goal with the adoption of its card in the place of the plain check; the check of every other command is as on main.
  - R3. `aidlc card adopt-merge <card> --pr <n>` shall adopt through one `GoalController` method (its name is the implementer's). On a goal in `STOP` whose stop's `cards` holds the card, the method shall run `CardRunner.adoptMerge` and the re-admission in one section of the goal lock, as `continueCard` does through `actAndReadmit` (`src/loop/controller.ts`): the goal read under the lock and refused with `GOAL_STALE` when another command wrote it after the method read it; then, when the run is out of `STOP` and the goal is still in `STOP`, terminal, with a stop whose `cards` holds the card, one `GOAL_STATE` event from `STOP` to `CARDS` whose data carries `adoption` with `cardId` and the `pr` number (appended only when no `GOAL_STATE` from `STOP` to `CARDS` with `adoption` follows the goal's last `GOAL_STOPPED`), then the goal record with `terminal` false, no `stop` and state `CARDS`. No deadline moves. A refusal of `adoptMerge`, each of which comes before its write, shall leave the goal record, the card-run record and the journal as they were. So the method shall not append the goal's owed events before the runner, as `appendMissing` does at the start of `actAndReadmit` (`src/loop/controller.ts:1226`); instead, on such a goal whose record still owes an event to the journal (`missingOwed(current)` is nonempty, such as a `GOAL_STOPPED` whose append failed; merely retaining delivered entries in `journalOwed` does not qualify), it shall refuse before it reads the card run, naming `aidlc next`, which appends the owed event, with nothing written and no gh or git call. On a goal that is not in `STOP` the command shall call `CardRunner.adoptMerge` as on main, outside the goal lock, and write no goal record.
  - R4. On a goal in `STOP` whose stop's `cards` holds the card, when the stored run is out of `STOP`, has `mergeVerified` and a `pr.number` equal to `--pr`, and either the journal holds a `MERGE_ADOPTED` of the card after the goal's last `GOAL_STOPPED` or the run's `journalOwed` holds a `MERGE_ADOPTED` entry whose event the journal does not hold, the method shall call no runner (no gh or git call, no card-run write) and complete the re-admission of R3. An owed entry whose event the journal already holds does not count, because delivered entries stay in `journalOwed` (`deliverOwed`, `src/loop/card-runner.ts:1055-1063`). Any other run with `mergeVerified` shall keep the runner's refusal `the merge is already verified`, with nothing written. A failure after the runner's write shall be thrown with its cause and undo nothing: the run keeps state `CLOSE` and `mergeVerified`, and the goal stays in `STOP`. A failed `MERGE_ADOPTED` append leaves that event owed in the card run; after re-admission, `aidlc card next` delivers it once. A failed `GOAL_STATE` append is retried by `card adopt-merge`, not by `card next`. If `GOAL_STATE` landed but the goal write failed, the adoption rerun reuses that event and completes the goal write.
  - R5. `aidlc audit verify` (`src/audit/verifier.ts`) shall end the terminal span of a `GOAL_STOPPED` at a `GOAL_STATE` from `STOP` to `CARDS` of the same generation whose data carries `adoption` with a string `cardId` that the `GOAL_STOPPED` data's `cards` holds and a `pr` that is a positive integer, whatever the stop reason, so work journaled after the re-admission is not `WORK_AFTER_TERMINAL`. An `adoption` whose `cardId` is not in that `cards`, one after a `GOAL_STOPPED` with no `cards`, one whose `pr` is not a positive integer, and one in another generation are malformed or unassociated adoption records and shall not qualify under this adoption rule. The rule shall not require a `MERGE_ADOPTED` before the `GOAL_STATE`, because a failed append leaves that event owed until a later `aidlc card next`. The existing re-admission rules stay as on main: a same-generation `GOAL_STATE` from `STOP` to `CARDS` still ends a stop for `time` (`src/audit/verifier.ts:125`), and `ruling` and `continuation` end the stops they end on main.
  - R6. The `nextAction` of the `tool` stop that a `merge-failed` ship result with no conflict diagnostic makes (`src/loop/card-runner.ts`) shall be its text on main followed by this clause, the command between backticks: ``; when the card's PR was merged outside the loop, run `aidlc card adopt-merge <card> --pr <n>` in place of the replacement card``, with `<card>` the card id and `<n>` the result's `prNumber` when it has one, else the literal `<n>`. The `tool` stop of every other ship outcome shall keep its text.
  - R7. `docs/OPERATIONS.md` shall state R1 to R6 where each applies. The `aidlc card adopt-merge` paragraph (the one that begins `A card merged by a PR the loop did not ship`) states the `cards` record of R1; the admission of R2, a `time` stop that names the card included, and its refusals, with this rule for stops without the record: goals whose stop records lack `cards`, including records written before this change, retain their existing recovery command: `aidlc goal extend` for time stops and `aidlc goal resume` for other terminal stops; the re-admission of R3 and its refusal of a goal that still owes a journal event; that the gh and git checks then run inside the goal-lock section, where a competing command that needs the goal-record lock waits for it and receives `LOCKED` if it cannot acquire it within the default 2 s, and, if it acquires the lock after the goal changed, its stale-record check can instead return `GOAL_STALE`; that the next `aidlc next` applies the goal's own gates and arc selection: another stopped card stops the goal again when the arc has no admissible or in-progress work, and an adopted card still in `CLOSE` can make the goal wait; the rerun and the failure cases of R4, including which failed append `aidlc card next` delivers and which the adoption rerun retries; and that `aidlc card next` and `aidlc card close`, `--metadata` included, then run on the re-admitted goal. The Rulings sentence that names the card commands that run on a goal in `STOP` names `aidlc card adopt-merge` and its condition. The paragraph under STOP reasons that begins `A goal that is terminal, or in STOP or DONE, takes no card work` names `card adopt-merge` and its exception. The `tool` row of the STOP reasons table states R6. The Audit paragraph states R5. The `CardRunner.adoptMerge` item of `docs/ARCHITECTURE.md` names the controller method and states R2 to R4. `changelog.d/T0-ADOPT-MERGE-STOPPED-GOAL.md` states the change in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/adopt-merge-stopped-goal.test.ts`, new, cases 1a to 1c of the card's Test cases section: the refused-merge stop without and with a PR number, and an unclassified stop unchanged. RED on main for 1a and 1b: the `nextAction` ends at the replacement-card text. [R6] [dod arm 3]
  - 2. Same file, cases 2a to 2f: the goal stop of `aidlc next` and its `GOAL_STOPPED` hold `cards`, the goal-deadline stop holds none, and the schema keeps, refuses and omits `cards`. RED on main for 2a and 2c to 2e: `cards` is stripped, so it is absent from the stop record and the event, and the malformed stops parse. [R1] [dod arm 3]
  - 3. Same file, cases 3a to 3o: the CLI goal check on a goal whose stop names the card, on a card the stop does not name, on a stop without `cards` and on a time stop, then `terminalGoalRefusal` row by row. RED on main for 3a: exit 1 with `card commands do no card work on it`; for 3e to 3g: a refusal is returned. [R2] [dod arm 3]
  - 4. Same file, cases 4a and 4b: the journey of issue 652 from the adoption to `verify-arc` with no hand edit of the card file, and a runner refusal on the stopped goal. RED on main: `GoalController` has no adoption method. [R3] [dod arm 3]
  - 5. Same file, cases 5a to 5i: a failed goal write, `GOAL_STATE` append and `MERGE_ADOPTED` append with their reruns, a rerun with another PR, a verified run with no adoption since the stop, an old delivered `MERGE_ADOPTED` still in `journalOwed`, `GOAL_STALE`, a held lock, and a goal that owes its `GOAL_STOPPED`. RED on main for each: `GoalController` has no adoption method. [R3] [R4] [dod arm 3]
  - 6. Same file, cases 6a to 6i: `verifyAudit` over a journal the test writes, with two adoptions that qualify and seven that do not. RED on main for 6a and 6b: `1 mutation event(s) after terminal disposition`. [R5] [dod arm 3]
  - 7. Same file, case 7a: the audit of the journal the commands write on the two-card goal of 3b. RED once items 1 to 5 are green with R5 left out: `1 mutation event(s) after terminal disposition`. [R5] [dod arm 3]
  - 8. The test files named in the DoD pass. `git diff origin/main...HEAD --stat -- tests/` lists the new file, `tests/scenarios/ship-failure-text.test.ts` and `tests/scenarios/t0-flow.test.ts`; the `-U0` diff of the last two, pasted whole into Attempt evidence with the command and the commit, changes exactly the three lines of cases 8a to 8c. [R6] [R7] [dod arm 3]
  - 9. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` state R7 (reviewer-verified against the diff, `src/loop/controller.ts`, `src/core/card-goal.ts` and `src/audit/verifier.ts`), and `changelog.d/T0-ADOPT-MERGE-STOPPED-GOAL.md` holds one entry in the form of `changelog.d/README.md`. [R7] [dod arm 3]
  - 10. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Issue 652 and goal g-20261130095818-90e701; owner delegation of 2026-11-30 (design 1 of the issue plus the nextAction change, agreed with Codex). Main at 4bf79ad6. The refusal path: `aidlc card adopt-merge` checks its goal with `checkedGoal(c, cardId, o.goal)` (`src/cli/main.ts:817`, guard true), and `terminalGoalRefusal` (`src/core/card-goal.ts:55-63`) refuses every goal in STOP except `review rule` on a `review` stop and `card continue` on a `review`, `ci` or `auth` stop; `card close` checks the same way (`src/cli/main.ts:880`). A goal-level `aidlc next` after a card stop puts the goal in STOP with the reason of the first stopped run and names the stopped cards only in the text `resolve <ids> (...)` of its next action (`src/loop/controller.ts:437`); the goal stop record and its `GOAL_STOPPED` (`:1012`) carry no card id, and `StopRecord` (`src/core/types.ts:133`) has no field for one. `aidlc goal resume` re-dispatches and stops the goal again on the card's final `tool` stop (`src/loop/card-runner.ts:3770`, `finalFor`), whose next action names only the replacement card. `adoptMerge` refuses a verified merge (`src/loop/card-runner.ts:3865`, `:3868`), so a rerun after a failed goal write needs its own path. Closure needs a non-terminal goal (`assertLiveGoal`, `:3951-3953`) and a CLOSE run with `mergeVerified` (`:3958`), which the adoption and the re-admission give. `aidlc audit verify` ends a terminal span only at a resume takeover, a time extension, a `ruling` or a `continuation` (`src/audit/verifier.ts:125`, `:133`). The model of the re-admission: `GoalController.continueCard` and `actAndReadmit` (`src/loop/controller.ts:1190-1241`). Pins: `terminalGoalRefusal` in tests/core/card-goal.test.ts, tests/scenarios/card-continue-command.test.ts, card-continue-goal.test.ts, card-terminal-goal.test.ts, review-rule-goal.test.ts and tests/surface/continue-act-checks.test.ts; the refused-merge `nextAction` in tests/scenarios/ship-failure-text.test.ts:106 and tests/scenarios/t0-flow.test.ts:4882, whose fixtures name PR 7 (ship-failure-text.test.ts:14, t0-flow.test.ts:4846), which `classifyShipOutput` reads as `prNumber` (`src/delivery/ship.ts:269`), and the docs `tool` row in t0-flow.test.ts:4900 (the other `tool` stop pins, ship-failure-text.test.ts:126, t0-flow.test.ts:4937 and :4960, r2-fallback.test.ts:530 and tests/core/stop.test.ts:31-34, are not merge-failed and stay); the adoption refusals and `adoptMergeReport` in tests/scenarios/adopt-merge.test.ts:150, :167 and :291; `WORK_AFTER_TERMINAL` in tests/surface/verifier.test.ts, tests/scenarios/audit.test.ts, review-rule-goal, card-continue-goal, -ci, -auth, card-amend-continue, goal-owed, journal-owed, ownership-wait and side-write-faults; the goal-lock refusals of re-admission (`GOAL_STALE`, `LOCKED`) in tests/scenarios/goal-update.test.ts. `actAndReadmit` appends owed goal events before its act (`src/loop/controller.ts:1226`), and delivered card-run owed entries stay in `journalOwed` (`src/loop/card-runner.ts:1055-1063`). No test compares a goal stop record or `GOAL_STOPPED` data whole, so `cards` changes no other assertion. Docs: `docs/OPERATIONS.md:161` (adopt-merge), `:536` (Rulings), `:774` (Audit), `:834` (`tool` row), `:848` (terminal goals); `docs/ARCHITECTURE.md:248`. The adoption owes `MERGE_ADOPTED`, which the audit does not count as work, so no work event lands before the re-admission (lesson 2026-11-22 T1-CONTINUE-CI). Open goals: T0-HOOK-EXIT-AFTER-LOOKUP, T1-WEB-DOCS and T1-WEB-SKILL-DEVTOOLS list `docs/OPERATIONS.md`; the second card to ship syncs its base."
forbid:
  - network
  - "parsing the text of a goal stop's detail or next action, or of a journal event, to find the cards the stop names"
  - "admitting `aidlc card adopt-merge` on a goal by its stop reason alone"
  - "a change of `selectCardState` precedence, of the checks and refusals of `CardRunner.adoptMerge`, or of the stop of any ship outcome other than the `nextAction` of R6"
  - "a goal lock or a goal-record write added to any command other than `aidlc card adopt-merge` on a goal in STOP"
  - "a change of an existing test line other than the three literals of acceptance item 8"
non_goals:
  - "design 2 of issue 652: `aidlc goal resume` taking the adoption in the same act"
  - "an exception for `aidlc card close --metadata` or any other closure flag on a goal in STOP: the adoption leaves the run in CLOSE with `mergeVerified` (`src/loop/card-runner.ts:3958`) and the re-admission leaves the goal not terminal, which the live-goal check of `markClosure` requires (`:3951-3953`)"
  - "the adoption on a goal whose stop record lacks `cards` (a record written before this change, the stop for the goal's own deadline, a checkpoint or any other goal stop): it retains its existing recovery command, `aidlc goal extend` for time stops and `aidlc goal resume` for other terminal stops"
  - "the next action of the `merge-unconfirmed` reconcile stop (a PR at another head) and of any stop other than the refused-merge `tool` stop of R6"
  - "a `--by` option for `aidlc card adopt-merge`, or a change of its output (`adoptMergeReport`)"
hygiene: "RED first in the new test file (items 1 to 7; item 7 with R5 left out). `CardRunner.adoptMerge` is a card-run write and the new controller method a goal write: run `.claude/skills/verify-card-run-writes/` (Keeping in sync; the expected outcome is in sync, because no covered command gains, loses or reorders a write and the change in `src/loop/card-runner.ts` is the text of one stop; the sync commit stays, `.claude/` being outside allow_paths) and `tests/scenarios/fault-points.test.ts` before the first R3. The fault-point check is regression coverage for its existing commands, not coverage of adoption or goal-record writes: it drives no adoption, its rename fault covers only card-run files, and the skill lists `CardRunner.adoptMerge` as not covered (`references/not-covered.md`). Adoption's existing card-write tests (`tests/scenarios/adopt-merge.test.ts`) and the controller fault tests of acceptance 5 provide that coverage. Read each changed sentence of `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` against `src/loop/controller.ts`, `src/core/card-goal.ts` and `src/audit/verifier.ts`, clause by clause, and the `-U0` diff of `docs/OPERATIONS.md`, before the first R3 (lessons of 2026-11-11 T0-RELEASE-REPORT-STEP and 2026-11-28 T0-LESSON-ACTIVE-VIEW). Paste the whole `git diff origin/main...HEAD -U0 -- tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts` into Attempt evidence with the command and the commit (lessons of 2026-11-29 T0-CLOSE-LEFTOVER-DIR and T0-RECLAIM-LEFTOVER-DIR). Run `npm run check` once before the first R3, because 83 test files read `docs/OPERATIONS.md`; no sentence goes in the Sessions section, which `tests/surface/prose.test.ts` caps. The change adds no module; if it adds an import reachable from the CLI start, run `npm run build` and `npm run bench -- --check` before the first R3."
doc_sync: docs/OPERATIONS.md
---

# T0-ADOPT-MERGE-STOPPED-GOAL

## Deliverable
Issue 652, design 1 and the `nextAction` change, by the owner's delegation of 2026-11-30. On a goal that `aidlc next` stopped for a card's final stop, `aidlc card adopt-merge <card> --pr <n>` records a merge made outside the loop and re-admits the goal, so `aidlc card next`, `aidlc card close --metadata` and `aidlc next` take the goal to VERIFY_ARC with no hand edit of the card file. Today the same recovery needs `status: merged` written into the card file by hand and committed, then `aidlc goal resume`, then the adoption (lesson 2026-11-29 T0-AGENT-TEXT-AUDIT).

## Acceptance
The DoD is `dod_command` in the front matter, with exit code `dod_exit`.

## Test cases
The cases the acceptance items name, by label. Cases 1a to 7a are in `tests/scenarios/adopt-merge-stopped-goal.test.ts`, built on `makeFixture` (`tests/scenarios/_harness.ts`), one test per case.

Item 1 (R6):
- 1a. Card A is built and shipped as `shipped()` of `tests/scenarios/ship-failure-text.test.ts` does, through a ship path whose output the real `classifyShipOutput` reads as `merge-failed` from a `[SHIP-MERGE-FAIL]` line that names no PR number and has no conflict diagnostic: the run is in `STOP` for `tool` and its stop's `nextAction` is the text main gives followed by the R6 clause with `--pr <n>`.
- 1b. The same, with the `REFUSED` line of `tests/scenarios/ship-failure-text.test.ts` as the output, which names PR 7 and which `classifyShipOutput` reads as `prNumber` 7 (`src/delivery/ship.ts:269`): the clause has `--pr 7`.
- 1c. An unclassified ship outcome that is not `merge-failed` keeps the `nextAction` main gives, compared whole.

Item 2 (R1):
- 2a. After the stop of 1a, `aidlc next`, run as `GoalController.next` on the fixture clock (the code the CLI runs; the CLI reads the real clock, which is past the fixture goal's deadline), returns `stop` with reason `tool`; the goal record is in `STOP`, terminal, and its stop holds `cards` equal to `[A]`; the one `GOAL_STOPPED` holds `cards` equal to `[A]`; the stop's `nextAction` holds `aidlc card adopt-merge A --pr <n>`.
- 2b. With the fixture clock past the goal's deadline and A stopped as in 1a, `aidlc next` stops the goal for `time` with no `cards`.
- 2c. A goal record whose stop holds `cards` equal to `[T0-A]` keeps it through `Goal.parse` and through a save and a reload by `GoalStore`.
- 2d. `StopRecord.parse` refuses a stop whose `cards` is a string.
- 2e. `StopRecord.parse` refuses a stop whose `cards` holds `bogus`, which is not a card id.
- 2f. A stop without `cards` parses with none.

Item 3 (R2). Each CLI case (3a to 3d) asserts the exit code, the message, and the goal file, the card-run file and the journal byte-identical.
- 3a. On the goal of 2a, `aidlc card adopt-merge A --pr 41` through the CLI (`src/cli/main.ts` under the fixture actor's session and host, with an `aidlc.config.json` that sets no `repository`, as `tests/scenarios/card-continue-auth.test.ts` runs it) exits 1 with `no repository is configured`, the runner's refusal, so the goal check admitted the call.
- 3b. A two-card goal whose card B depends on A, stopped by `aidlc next` with `cards` equal to `[A]`: `aidlc card adopt-merge B --pr 41` exits 1 with the refusal of `terminalGoalRefusal` naming `aidlc goal resume`.
- 3c. The goal of 2a with `cards` removed from its stop record, as a stop written before this card: exit 1 with that refusal.
- 3d. The `time` stop of 2b: exit 1 with the refusal naming `aidlc goal extend`.
- 3e, 3f, 3g. `terminalGoalRefusal` called directly with the adoption of C returns nothing on a goal in `STOP` for `tool` (3e), in `STOP` for `review` (3f) and in `STOP` for `time` (3g), each with `cards` equal to `[C]`.
- 3h, 3i, 3j, 3k. With the adoption of C it returns the refusal main returns with no flag on a goal in `STOP` with `cards` equal to `[D]` (3h), in `STOP` with no `cards` (3i), `DONE` with a stop holding `cards` equal to `[C]` (3j), and terminal and not in `STOP` (3k).
- 3l, 3m, 3n, 3o. `true` (3l), `false` (3m), `continue` (3n) and no flag (3o) on a goal in `STOP` for `tool` with `cards` equal to `[C]` return the refusal main returns.

Item 4 (R3):
- 4a. After 2a, the adoption through the `GoalController` method that `aidlc card adopt-merge` calls, with a `CardRunner` whose gh and git calls are scripted as `probes()` of `tests/scenarios/adopt-merge.test.ts` answers them (PR 41 merged into main; no network), leaves the run in `CLOSE` with `mergeVerified`, no stop and `pr.number` 41, and the goal in `CARDS` with `terminal` false and no stop; the journal holds one `MERGE_ADOPTED` with `priorStop` `tool` and one `GOAL_STATE` from `STOP` to `CARDS` whose `adoption` is `cardId` A and `pr` 41. Then, through the CLI, `aidlc card next A` exits 0 with the directive `close`, and `aidlc card close A --metadata` exits 0, after which the card file of the main checkout reads `status: merged` (the test writes that file only at setup); then `aidlc next` (`GoalController.next`) returns `verify-arc`.
- 4b. With gh's `pr list` failing, the method throws the runner's message, and the goal file, the card-run file and the journal are byte-identical, the goal still in `STOP`.

Item 5 (R3, R4):
- 5a. With the goal write failing once after the runner's write (the goal-file fault of `tests/scenarios/card-continue-auth.test.ts`), the call throws `EIO`, the run is in `CLOSE` with `mergeVerified`, and the goal is in `STOP` with `cards` equal to `[A]`; the call made again re-admits the goal and makes no gh or git call (the scripted runner records none), and the journal then holds one `MERGE_ADOPTED` and one `GOAL_STATE` with `adoption`.
- 5b. The same with the `GOAL_STATE` append failing once: the call made again, `card adopt-merge` and not `card next`, appends it.
- 5c. With the `MERGE_ADOPTED` append failing once, the call throws, the run owes `MERGE_ADOPTED`, and the goal is in `STOP` with no `GOAL_STATE` with `adoption`; the call made again re-admits the goal with no gh or git call, and the next `aidlc card next A` appends `MERGE_ADOPTED` once.
- 5d. After the failed goal write of 5a and before the call made again, the call with `--pr 42` is refused with `the merge is already verified` and writes nothing.
- 5e. On the goal of 2a, a run seeded with `mergeVerified`, state `CLOSE`, no stop and `pr.number` 41, with no `MERGE_ADOPTED` after the goal's stop and none owed, is refused with `the merge is already verified`, the goal still in `STOP` and nothing written.
- 5f. A run whose `journalOwed` still holds the entry of a `MERGE_ADOPTED` that the journal holds before the goal's `GOAL_STOPPED` (an adoption made before the stop, the run then seeded to `STOP` for `tool` so that `aidlc next` names it, then seeded out of `STOP`) is refused with `the merge is already verified` and nothing written.
- 5g. A goal write that lands after the method read the goal (the injection at the goal lock of `tests/scenarios/goal-update.test.ts`): `GOAL_STALE`, no gh or git call, the card-run record and the journal unchanged.
- 5h. The goal-file lock held by another writer, under a `GoalStore` with a short lock timeout as in that file: `LOCKED`, no gh or git call, nothing written.
- 5i. A goal whose `GOAL_STOPPED` append failed once under `aidlc next`, so its record owes that event: the adoption is refused naming `aidlc next`, with no gh or git call and the goal file, the card-run file and the journal byte-identical; after `aidlc next` appends the event, the adoption re-admits the goal.

Item 6 (R5). `verifyAudit` (`src/audit/verifier.ts`) over a journal the test writes: a `GOAL_STOPPED`, a `GOAL_STATE` from `STOP` to `CARDS`, then a `CARD_DISPATCHED` of the same generation.
- 6a. An `adoption` with `cardId` `T0-A` and `pr` 41 after a `GOAL_STOPPED` for `tool` with `cards` equal to `[T0-A]` reports no `WORK_AFTER_TERMINAL`.
- 6b. The same after a `GOAL_STOPPED` for `review` reports no `WORK_AFTER_TERMINAL`.
- 6c to 6i. Each uses a `GOAL_STOPPED` for `tool` and a `GOAL_STATE` with no `ruling` or `continuation`, so no other re-admission rule applies, and each reports `1 mutation event(s) after terminal disposition`: an `adoption` whose `cardId` the stop's `cards` does not hold (6c), one after a `GOAL_STOPPED` with no `cards` (6d), one with `pr` absent (6e), one with `pr` 0 (6f), one with `pr` the string 41 (6g), one whose `cardId` is not a string (6h), and one in another generation (6i).

Item 7 (R5):
- 7a. On the two-card goal of 3b, after the adoption of A, `aidlc card next A`, `aidlc card close A --metadata` and `aidlc next`, which returns `run-card` for B, the `aidlc card next B` that starts the run of B journals `CARD_DISPATCHED`, and `aidlc audit verify --goal <id>` (or `verifyAudit` over the goal journal) reports no `WORK_AFTER_TERMINAL`.

Item 8 (R6, R7), the only existing test lines that change:
- 8a. The expected `nextAction` of the test `a refused merge stops STOP/tool with the failure text in the detail, the narration and the next action` (`tests/scenarios/ship-failure-text.test.ts:106` on main), to the text main gives followed by the R6 clause with `--pr 7`.
- 8b. The expected `nextAction` of the test that begins `T0-TOOL-STOP-TEXT (issue 85 item 2)` (`tests/scenarios/t0-flow.test.ts:4882`), to the text main gives followed by the R6 clause with `--pr 7`.
- 8c. The `tool` row literal of the test `T0-TOOL-STOP-TEXT: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the tool stop text [R4]` (`tests/scenarios/t0-flow.test.ts:4900`), to the row that R7 writes.

## PR summary

### What
`aidlc card adopt-merge` now runs on a goal in STOP whose stop names the card. It also re-admits that goal.

### Why / Intent
Issue 652. After a refused merge and a goal-level `aidlc next`, the CLI could not record a merge made by hand. `card adopt-merge` and `card close` were refused on the stopped goal. `goal resume` stopped the goal again on the final stop of the card.

### How / Behaviour
A goal stop of `aidlc next` for stopped cards records their ids in a new `cards` field. `GoalController.adoptMerge` runs the adoption and the re-admission in one goal-lock section. A rerun after a failed write completes the re-admission and makes no gh or git call.

### System impact
The change affects `card adopt-merge` on a stopped goal, one stop record field, one audit rule and one stop text. Goals whose stop records lack `cards` keep `aidlc goal extend` for time stops and `aidlc goal resume` for other stops.

### Security
The adoption keeps every gh and git check of `CardRunner.adoptMerge`. The goal is re-admitted only after the merge is verified.

### Tests and review
New scenario tests cover the issue journey to VERIFY_ARC, the goal check, refusals, failed writes and the audit. Three literals of existing tests change with the stop text and its docs row.

### Risk
Medium-low. One guarded command now runs on the goals whose stop names its card.

### Ownership
Card T0-ADOPT-MERGE-STOPPED-GOAL.

### Docs
`docs/OPERATIONS.md` (adopt-merge, Rulings, terminal goals, Audit, `tool` row), `docs/ARCHITECTURE.md` and a changelog fragment.

## Attempt evidence

RED commit `45e6e65efdeaefaab85508f5c05a589e0d4e4d39` (tests only), run on main code: 22 of 30 tests failed, each for its stated reason (log reasons below). After RED, the GREEN commit changes the new test file in three places only: an unused type import removed (typecheck), the CLI fixture `shipPath` set to `github` because `card close --metadata` writes no status under `dry-run` (`writeMergedStatus`), 7a drives `card next A` and `card close A --metadata` through the CLI for the same reason, and three guard tests added by the sweep.

Runs on the GREEN commit `17230896ea045b2d4219acd214f68acbccc866b5`: `dod_command` exit 0 (typecheck clean; `check:tree` 102 tests, 102 pass; the node --test files 390 tests, 390 pass, 0 fail). `npm run check` exit 0: 6567 tests, 6525 pass, 0 fail, 42 skipped (run on the tree just before two final edits: the CLI writes the board from the goal the adoption returns, and one comment). verify-card-run-writes, Keeping in sync: `git diff --name-only 4ed4d2f7 -- <record files>` lists only `src/loop/card-runner.ts`, whose change is the text of one stop and no write or write order; `tests/scenarios/fault-points.test.ts` passes inside the DoD; outcome in sync (the sync commit stays, `.claude/` being outside allow_paths). No module or import reachable from the CLI start was added, so no build or bench run.

| Item | Evidence |
| --- | --- |
| 1 [R6] | 1a, 1b RED on main: `nextAction` ended at `...--replace '{"T1-AM":"<replacement>"}'\``. 1c green on main and after (compared whole). All green after. |
| 2 [R1] | 2a, 2c, 2d, 2e RED on main: `cards` absent from the goal stop and from `GOAL_STOPPED`; malformed `cards` parsed. 2b, 2f green on main. All green after. |
| 3 [R2] | 3a RED on main: exit 1 with `card commands do no card work on it`. 3e to 3g RED: a refusal returned. 3b also failed on main, at its premise `stop.cards` equal to `[A]` (R1). 3c, 3d, 3h to 3o green on main. All green after. |
| 4 [R3] | 4a, 4b RED on main: `controller.adoptMerge is not a function`. Green after; 4a reaches `verify-arc` after `card next` (close) and `card close --metadata` through the CLI, card file `status: merged`. |
| 5 [R3] [R4] | 5a to 5i RED on main: `controller.adoptMerge is not a function`. All green after. |
| 6 [R5] | 6a, 6b RED on main: `1 mutation event(s) after terminal disposition`. 6c to 6i green on main and after. |
| 7 [R5] | With items 1 to 5 green and `src/audit/verifier.ts` at the RED commit: 7a fails with `detail: '1 mutation event(s) after terminal disposition'`. Green with R5. |
| 8 [R6] [R7] | `git diff origin/main...HEAD --stat -- tests/` lists the new file, `tests/scenarios/ship-failure-text.test.ts` and `tests/scenarios/t0-flow.test.ts`. The `-U0` diff below changes exactly the lines of 8a, 8b, 8c. |
| 9 [R7] | `docs/OPERATIONS.md`: adopt-merge paragraph (R1 to R4, R7 rule for stops without `cards`, lock, `GOAL_STALE`, next `aidlc next`), Rulings sentence, terminal-goal paragraph, `tool` row (R6), Audit paragraph (R5). `docs/ARCHITECTURE.md`: `CardRunner.adoptMerge` item names `GoalController.adoptMerge`. `changelog.d/T0-ADOPT-MERGE-STOPPED-GOAL.md`: one line. Each sentence read against `src/loop/controller.ts`, `src/core/card-goal.ts` and `src/audit/verifier.ts`. |
| 10 | `npm run typecheck` clean; `npm run check:tree` passes (DoD receipt). |

Command `git diff origin/main...HEAD -U0 -- tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts`, commit `45e6e65efdeaefaab85508f5c05a589e0d4e4d39` (unchanged at the candidate):

```
diff --git a/tests/scenarios/ship-failure-text.test.ts b/tests/scenarios/ship-failure-text.test.ts
index 539bad26..5228c12b 100644
--- a/tests/scenarios/ship-failure-text.test.ts
+++ b/tests/scenarios/ship-failure-text.test.ts
@@ -106 +106 @@ test('a refused merge stops STOP/tool with the failure text in the detail, the n
-    assert.equal(stop.nextAction, `read the ship failure text in this stop's detail; this stop is final for card T1-FT: fix the cause, register a replacement card that carries the candidate, then run \`aidlc goal resume ${s.goalId} --reason "..." --replace '{"T1-FT":"<replacement>"}'\``);
+    assert.equal(stop.nextAction, `read the ship failure text in this stop's detail; this stop is final for card T1-FT: fix the cause, register a replacement card that carries the candidate, then run \`aidlc goal resume ${s.goalId} --reason "..." --replace '{"T1-FT":"<replacement>"}'\`; when the card's PR was merged outside the loop, run \`aidlc card adopt-merge T1-FT --pr 7\` in place of the replacement card`);
diff --git a/tests/scenarios/t0-flow.test.ts b/tests/scenarios/t0-flow.test.ts
index b15f16f4..46f6e5f1 100644
--- a/tests/scenarios/t0-flow.test.ts
+++ b/tests/scenarios/t0-flow.test.ts
@@ -4882 +4882 @@ test('T0-TOOL-STOP-TEXT (issue 85 item 2): an unclassified ship outcome stops wi
-    assert.equal(stop.nextAction, `read the ship failure text in this stop's detail; this stop is final for card T1-TOOLSHIP: fix the cause, register a replacement card that carries the candidate, then run \`aidlc goal resume ${goal.id} --reason "..." --replace '{"T1-TOOLSHIP":"<replacement>"}'\``);
+    assert.equal(stop.nextAction, `read the ship failure text in this stop's detail; this stop is final for card T1-TOOLSHIP: fix the cause, register a replacement card that carries the candidate, then run \`aidlc goal resume ${goal.id} --reason "..." --replace '{"T1-TOOLSHIP":"<replacement>"}'\`; when the card's PR was merged outside the loop, run \`aidlc card adopt-merge T1-TOOLSHIP --pr 7\` in place of the replacement card`);
@@ -4900 +4900 @@ test('T0-TOOL-STOP-TEXT: docs/OPERATIONS.md and the CHANGELOG Unreleased section
-    "| `tool` | unclassified ship outcome, no usable pre-review verdict twice in one cycle, or a worktree probe that failed at PREPARE | final for the card: fix the cause, register a replacement card (carrying the candidate when one was built), then `aidlc goal resume <goal> --reason \"...\" --replace '{\"<card>\":\"<replacement>\"}'`; `card next` returns the same stop, and a `[SAGA-RESUME]` command in the detail is a diagnostic only (a recorded card resume is issue 109) |",
+    "| `tool` | unclassified ship outcome, no usable pre-review verdict twice in one cycle, or a worktree probe that failed at PREPARE | final for the card: fix the cause, register a replacement card (carrying the candidate when one was built), then `aidlc goal resume <goal> --reason \"...\" --replace '{\"<card>\":\"<replacement>\"}'`; `card next` returns the same stop, and a `[SAGA-RESUME]` command in the detail is a diagnostic only (a recorded card resume is issue 109); a refused merge (`merge-failed` with no conflict diagnostic) adds: when the card's PR was merged outside the loop, run `aidlc card adopt-merge <card> --pr <n>` in place of the replacement card, with the PR number the ship output names, else the literal `<n>` |",
```

Guard sweep (each guard loosened in turn, `tests/scenarios/adopt-merge-stopped-goal.test.ts` run, then restored):

| Guard | Loosened form | Test that failed |
| --- | --- | --- |
| `terminalGoalRefusal`: adoption needs `goal.state === 'STOP'` | dropped | 3h to 3k (3j, DONE with `cards` [C]) |
| `terminalGoalRefusal`: `stop.cards` includes the adopted card | any `cards` | 3b, 3h to 3k |
| arc stop: `cards` only when a projected run is in STOP | always `cards` | R1 guard (open prerequisite outside the goal) |
| `GOAL_STOPPED` data: `cards` only when the stop has it | `cards: stop.cards` always | equivalent: the journal and the goal record are JSON, which drops a key whose value is undefined, so no reader can tell them apart |
| R6: clause only for `outcome === 'merge-failed'` | always | 1c |
| verifier: `pr > 0` | `pr >= 0` | 6c to 6i (6f) |
| verifier: `Number.isInteger(pr)` | dropped | 6c to 6i (6e, 6g) |
| verifier: string `cardId` in the stop's `cards` | only `cards` is an array | 6c to 6i (6c, 6h) |
| controller: goal not in STOP runs the runner outside the lock | early return dropped | R3 guard (held goal lock on a goal not in STOP) |
| controller: refuse a goal that owes a journal event | never | 5i |
| rerun: same `pr` number | dropped | 5d |
| rerun: `MERGE_ADOPTED` after the goal's last stop | anywhere in the journal | 5f |
| rerun: owed `MERGE_ADOPTED` not held by the journal | `||` in place of `&&` | 5e, 5f |
| rerun: run out of STOP | dropped | R4 guard (run seeded back to STOP) |
| rerun: run has `mergeVerified` | dropped | R4 guard (run seeded without `mergeVerified`) |
| re-admission `admits`: stop's `cards` holds the card | always true | equivalent: `refuseStale` makes the record in the section the one whose `writes` the method read, and `terminalGoalRefusal` already required its stop's `cards` to hold the card |

### Attempt 2: repair of R3 decision 1 (F1, F2)

RED commit `08cf965a994fea6a321cc78ab25b4c4ad9e047dd` (test only): `5i, R3 order through the CLI` failed on the attempt-1 candidate with `aidlc: MALFORMED_JSON ... T1-AM.json`, the read of the corrupt card-run record, in place of the refusal naming `aidlc next`.

- F1 (class card-read-before-owed-refusal). Every read the CLI `adopt-merge` path made before the controller's checks: `checkedGoal` reads the goal records only (its `holdsRun` reads a card run only for an explicit goal that does not project the card, which a stop's `cards` never names); the card-run lookup and `cardOf` (the card file and registry) ran before the controller. Removing the CLI lookup alone was not enough, because the controller took the parsed card and the run as arguments. `GoalController.adoptMerge` now takes the card id with a `read` of the card file and reads, in this order: the goal, `terminalGoalRefusal`, the owed-event refusal (goal in STOP only), the stored run (refused when none, with the CLI's message), the card file, then the runner. The CLI passes no run and no parsed card. Hunks read again: on a goal not in STOP the order of main is kept (run lookup, card file, runner); `cardOf` exits before the goal lock is taken; the no-run refusal of `tests/scenarios/adopt-merge.test.ts` still passes.
- F2 (class adoption-recovery-docs-incomplete). `docs/ARCHITECTURE.md` now states each R4 failure state with its recovery command: the run keeps `CLOSE` and `mergeVerified` with the goal in STOP; a failed `MERGE_ADOPTED` append is delivered once by `aidlc card next` after the re-admission; a failed `GOAL_STATE` append is retried by `aidlc card adopt-merge`, not `aidlc card next`; a landed `GOAL_STATE` with a failed goal write is reused by `aidlc card adopt-merge`. `docs/OPERATIONS.md` already stated the four (checked clause by clause in the `-U0` diff); both now say the owed-event refusal comes before the card run or the card file is read.
- verify-card-run-writes: the repair changes no card-run write (`src/loop/card-runner.ts` untouched since attempt 1); `tests/scenarios/fault-points.test.ts` runs in the DoD.

Guard sweep of the repair (`adopt-merge-stopped-goal.test.ts` and `adopt-merge.test.ts` run per loosened form, then restored):

| Guard | Loosened form | Test that failed |
| --- | --- | --- |
| owed-event check only on a goal in STOP | on every goal | R3 guard (goal not in STOP that owes an event) |
| owed-event refusal | never | 5i; 5i, R3 order through the CLI |
| card file read after the goal checks | read first | 5i, R3 order through the CLI |
| card run read after the goal checks | read first | 5i, R3 order through the CLI |
| rerun: run out of STOP | dropped | R4 guard |
| rerun: `mergeVerified` | dropped | R4 guard |
| rerun: same PR number | dropped | 5d |
| goal not in STOP runs outside the lock | early return dropped | R3 guard (held goal lock) |
