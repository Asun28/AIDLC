---
id: T0-CONTINUE-AUTH-STOP
title: "aidlc card continue lifts a card run stopped for auth after the owner logs in, and re-admits the goal stopped for auth, so the reviewed candidate ships without a replacement card"
status: todo
branch: T0-CONTINUE-AUTH-STOP
worktree: D:\wt\AIDLC\T0-CONTINUE-AUTH-STOP
allow_paths:
  - src/core/continuation.ts
  - src/core/card-goal.ts
  - src/core/types.ts
  - src/loop/card-runner.ts
  - src/loop/controller.ts
  - src/audit/verifier.ts
  - src/cli/main.ts
  - tests/scenarios/card-continue-auth.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CONTINUE-AUTH-STOP.md
  - specs/tasks/T0-CONTINUE-AUTH-STOP.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/card-continue-auth.test.ts tests/core/continuation.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-amend-continue.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `continueAuthStop` (`src/core/continuation.ts`) shall return the continuation entry of a run in `STOP` whose stop reason is `auth`, with `at`, the trimmed `by` and `reason` and the lifted stop (`reason`, `detail`, `at`), and no `decisions` or `admits`. It shall throw, changing nothing, when the run is not in `STOP`, when the stop reason is not `auth`, when `decisions` is given, and when `by` or `reason` is blank (`requireActText`). It moves no counter, receipt, finding, candidate, effort episode or deadline.
  - R2. `CardRunner.continueStop` shall, for a run stopped for `auth`, write in one locked update the run with the continuation appended, no stop, no blocker, and every other field as it was (candidate, DoD receipt, RED receipt, review ledger, findings, CI ledger, effort episode, deadline), and owe one `CARD_STATE` event `{ from: 'STOP', to: 'readmitted', continuation: { by, reason, stop: 'auth' } }`. The next `aidlc card next <card>` decides the run's state from evidence (`selectCardState`): with an R3 pass on the current candidate it dispatches the ship of that candidate within the call, as `aidlc card next` does for every ship (one merge `OPERATION_INTENT` with the candidate digest of before the stop), and returns the directive of the ship's result, `close` with `mergeVerified` for a merged ship; no attempt is started or counted.
  - R3. `terminalGoalRefusal` with `'continue'` (`src/core/card-goal.ts`) shall admit a goal in `STOP` with stop reason `auth`, beside `review` and `ci`. `GoalController.continueCard` shall re-admit a goal in `STOP` for `auth` whose card's `auth` stop the act lifted, as it re-admits one for `ci`: one `GOAL_STATE` from `STOP` to `CARDS` whose `continuation` names the card and `by`, then the goal record with `terminal` false, no stop and state `CARDS`, with the rerun rule of a lift whose re-admission failed unchanged. A goal stopped for `auth` with no card run stopped for `auth` (a missing authority, `src/core/authorization.ts`) is refused by the runner and keeps its stop.
  - R4. `aidlc audit verify` (`src/audit/verifier.ts`) shall end the terminal span of a `GOAL_STOPPED` with reason `auth` at a `GOAL_STATE` from `STOP` to `CARDS` that carries a `continuation`, as it does for `review` and `ci`, so the ship after the re-admission is not `WORK_AFTER_TERMINAL`.
  - R5. The `nextAction` of the stop the `auth-failed` ship class makes (`src/loop/card-runner.ts`) shall name, after `gh auth login` for the configured personal account, `aidlc card continue <card> --by <who> --reason <text>` on the owner's instruction, and keep `never downgrade to local mode silently`. The description of `aidlc card continue` (`src/cli/main.ts`) and the doc comment of `Continuation` (`src/core/types.ts`) shall name `auth` beside `review` and `ci`, and the `next` of `aidlc card amend` for a run in `STOP` for `auth` shall name `aidlc card continue` as it does for `review` and `ci`.
  - R6. `docs/OPERATIONS.md` shall state R1 to R4: the `auth` row of the STOP reasons table names the continuation after the login and the re-admission of the goal stopped for `auth`; the Continuations paragraph names `auth`; and every sentence that says `aidlc card continue` runs on a goal stopped for `review` or `ci` names `auth` too. `changelog.d/T0-CONTINUE-AUTH-STOP.md` states the change in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/card-continue-auth.test.ts`, new file, built on `makeFixture` (`tests/scenarios/_harness.ts`) and the ship-path injection of `tests/scenarios/card-continue-ci.test.ts`. A card with an R3 pass whose ship returns the `auth-failed` class stops for `auth`, and `aidlc next` stops the goal for `auth`. Then `aidlc card continue <card> --by <who> --reason <text>` exits 0, reports `continued=true readmitted=true`, the card run holds the continuation and no stop, the goal is in `CARDS` with no stop, and the journal holds one `CARD_STATE` with `continuation.stop` `auth` and one `GOAL_STATE` from `STOP` to `CARDS` with `continuation`. The next `aidlc card next <card>` dispatches the ship of the same candidate within the call: the journal holds one merge `OPERATION_INTENT` with the candidate digest of before the stop, the call returns `close` and the run holds `mergeVerified`; the DoD receipt and the R3 pass are the ones before the stop, the effort episode has the same attempts, and no `ATTEMPT_STARTED` is added. RED on main at the continue step: exit 1 with the refusal of `terminalGoalRefusal` (`card commands do no card work on it`), and with that guard passed, the runner's `the stop reason auth is not review`. [R2] [R3] [dod arm 3]
  - 2. Same file. After the ship of item 1 succeeds, `aidlc audit verify --goal <id>` reports no `WORK_AFTER_TERMINAL`. RED on main once item 1 is green with R4 left out. [R4] [dod arm 3]
  - 3. Same file, refusals, one test each (never a loop over them in one test body), each asserting the exit code, the refusal text and every record and the journal as before: `--decisions 1` on an `auth` stop; a blank `--by`; a blank `--reason`; a run in `STOP` for `card`; a run not in `STOP`; a goal in `STOP` for `auth` whose card run is not stopped (the missing-authority case of R3). And `continueAuthStop` called directly, one test per refusal of R1 in the order R1 lists them (not in `STOP`, reason not `auth`, `decisions` given, blank `by`, blank `reason`), each input passing every earlier check so that the test shows the check it names fires and the ones before it do not. [R1] [R3] [dod arm 3]
  - 4. Same file, the rerun rule: with the goal write failing once after the runner's write (the fault of `tests/scenarios/card-continue-ci.test.ts`), the card's stop is lifted and the goal stays in `STOP` for `auth`; the command run again reports `continued=false readmitted=true`, appends one `GOAL_STATE` and no second continuation. [R3] [dod arm 3]
  - 5. Same file. The `nextAction` of the `auth` stop of item 1 holds `gh auth login`, `aidlc card continue` and `never downgrade to local mode silently`, and `aidlc card amend` on a run in `STOP` for `auth` prints a `next` that names `aidlc card continue`. [R5] [dod arm 3]
  - 6. The existing continuation test files named in the DoD and `tests/scenarios/fault-points.test.ts` pass with no line changed (`git diff origin/main...HEAD --stat -- tests/` lists only the new file). [R1] [R2] [R3] [dod arm 3]
  - 7. `docs/OPERATIONS.md` states R6 (reviewer-verified against the diff and `src/core/continuation.ts`), and `changelog.d/T0-CONTINUE-AUTH-STOP.md` holds one entry in the form of `changelog.d/README.md`. [R6] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Issue 655, owner decision of 2026-11-30 (option 1 of the comment on that issue): a login lifts an `auth` stop before card T0-SHIP-AUTH-HTTP-401 makes a rejected token an `auth` stop. Main at 82f6359e. A card run reaches `STOP` for `auth` only from the `auth-failed` ship class (`src/loop/card-runner.ts:3722-3723`, `makeStop('auth', ...)` with the default global scope; `src/core/stop.ts:9` lists `auth` in `GLOBAL_REASONS`). The other `auth` stop reason, a missing authority (`src/core/authorization.ts:80`), is a goal stop with no card run stopped for it. The stop is returned before any other state (`selectCardState`, `src/core/card-machine.ts`, terminal reasons recorded), so today `aidlc card next` returns it again after `gh auth login`; `aidlc card continue` lifts `review` and `ci` only (`src/core/continuation.ts:35-71`, `src/loop/card-runner.ts:721-745`, `src/core/card-goal.ts:58`, `src/cli/main.ts:752`); `aidlc goal resume` without `--replace` stops for `auth` again. `GoalController.continueCard` and `actAndReadmit` (`src/loop/controller.ts:1187-1237`) re-admit by the reason of the lifted stop and need no new branch, only the refusal of `terminalGoalRefusal`. `aidlc audit verify` ends a terminal span at a continuation for `review` and `ci` only (`src/audit/verifier.ts:125`). `git grep -n -E \"review. or .ci|'review' \\|\\| .*'ci'\" -- src` finds `src/cli/main.ts:752` and `:759`, `src/core/card-goal.ts:58` and `src/core/types.ts:914`. Docs: `docs/OPERATIONS.md:535`, `:538`, `:564`, `:834` (the `auth` row) and `:846` name the continuation of `review` or `ci`. No card of an open goal lists `src/core/continuation.ts`; T0-HOOK-EXIT-AFTER-LOOKUP and T1-WEB-DOCS list `docs/OPERATIONS.md`, and the second card to ship syncs its base."
forbid:
  - network
  - "a probe of the GitHub account inside `aidlc card continue`: the next ship's account check is the proof of the login"
  - "a change of `selectCardState` precedence or of the stop of any ship class"
  - "a change of an existing test file"
non_goals:
  - "reading `HTTP 401` in gh's stderr as `auth` (card T0-SHIP-AUTH-HTTP-401, held behind this card)"
  - "lifting an `auth` stop without the owner's act, such as on the next `aidlc card next` after a login"
  - "the `global` flag of a stop, which no decision reads"
  - "lifting a stop for `tool`, `card`, `time` or any reason other than `auth`, `review` and `ci`"
hygiene: "RED first in the new test file (items 1 to 5). `continueStop` is a card-run write and `continueCard` a goal write: run `.claude/skills/verify-card-run-writes/` and `tests/scenarios/fault-points.test.ts` before the first R3. Read each changed sentence of `docs/OPERATIONS.md` against `src/core/continuation.ts` and `src/loop/card-runner.ts`, clause by clause, and the `-U0` diff of the file before the first R3 (lessons of 2026-11-11 and 2026-11-29). Run `npm run check` once before the first R3, because more than 80 test files read `docs/OPERATIONS.md`."
doc_sync: docs/OPERATIONS.md
---

# T0-CONTINUE-AUTH-STOP

## Deliverable
Issue 655, owner decision option 1. After `gh auth login`, the owner's `aidlc card continue <card> --by <who> --reason <text>` lifts a card run stopped for `auth`, re-admits the goal stopped for `auth`, and the next `aidlc card next <card>` ships the reviewed candidate. Today the same recovery needs a replacement card and `aidlc goal resume --replace`, as for a `tool` stop. Card T0-SHIP-AUTH-HTTP-401 stays held until this card merges.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/card-continue-auth.test.ts tests/core/continuation.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-amend-continue.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc card continue` accepts a card run stopped for `auth`, beside `review` and `ci`.

### Why / Intent
Issue 655. A login does not lift an `auth` stop today, so a ship that failed the GitHub account check needs a replacement card. The owner chose to fix that before card T0-SHIP-AUTH-HTTP-401 maps a rejected token to `auth`.

### How / Behaviour
A new `continueAuthStop` records the continuation and removes the stop, with every receipt, the candidate and the effort episode kept. The goal stopped for `auth` is re-admitted through the existing `continueCard` path, and `aidlc audit verify` accepts that re-admission.

### System impact
Only a run stopped for `auth` and a goal stopped for it change. Other stop reasons behave as before.

### Security
The act is the owner's, recorded with `by` and `reason`. It does not check the GitHub account itself; the next ship runs the account check again and stops for `auth` if it still fails.

### Tests and review
New scenario tests cover the lift, the ship after it, the audit, the refusals and a failed goal write. Existing continuation tests pass unchanged.

### Risk
Medium-low: it widens a guarded owner command by one stop reason.

### Ownership
Card T0-CONTINUE-AUTH-STOP.

### Docs
`docs/OPERATIONS.md` (STOP reasons, Continuations) and a changelog fragment.

## Attempt evidence
