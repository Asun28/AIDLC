---
id: T0-CONTINUE-AUTH-STOP
title: "aidlc card continue lifts a card run stopped for auth after the owner logs in, and re-admits the goal stopped for auth, so the reviewed candidate ships without a replacement card"
status: merged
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

Attempt 1 (BUILD, effort medium; Windows, Node v22.23.1). Base 7c0cfd3c. RED commit 5290a42f (the new test file alone), run against the unchanged source: 18 of 19 tests fail for the stated reasons. Acceptance 1 at the continue step: exit 1 with `card commands do no card work on it` (the refusal of `terminalGoalRefusal`), and the runner test `acceptance 1, the runner: continueStop on a run stopped for auth ...` with `the stop reason auth is not review: this continuation lifts a stop for review`. The `continueAuthStop` rows fail on `continuation.continueAuthStop is not a function`. `acceptance 5: aidlc card amend ... names aidlc card continue` already passes on main: `aidlc card amend` names the command for a run in STOP for any reason (`src/cli/main.ts`, `run.stop ? ...`), so that part of R5 needed no change.

| Item | Proof | Result |
|---|---|---|
| 1 | card-continue-auth.test.ts: `acceptance 1: card continue on an auth stop exits 0 ...`, `acceptance 1: the card next after the continuation ships the same candidate ...`, `acceptance 1, the runner: continueStop ...` | pass (RED at 5290a42f) |
| 2 | same file `acceptance 2: ... no WORK_AFTER_TERMINAL`; RED with R4 alone left out (guard sweep G6) | pass |
| 3 | same file, six CLI refusal tests (one each) and five `continueAuthStop refusal 1..5` tests in R1 order, each input failing its check and every later one, plus the entry test | pass (RED at 5290a42f) |
| 4 | same file `acceptance 4: with the goal write failing once ...` (RED at 5290a42f) and `acceptance 4: card continue --decisions 1 on the rerun ...` (RED at d90cbfec) | pass |
| 5 | same file `acceptance 5: the nextAction ...` (RED at 5290a42f) and `acceptance 5: aidlc card amend ...` (green on main, see above) | pass |
| 6 | the existing DoD files and fault-points.test.ts pass; `git diff origin/main...HEAD --stat -- tests/` lists only the new file (below) | pass, no line changed |
| 7 | docs/OPERATIONS.md (STOP table `auth` row, Continuations paragraph, goal check, refusals, the new auth bullet, rerun, amend output, the two "review or ci" sentences of Rulings and the terminal-goal paragraph, the audit sentence) and docs/ARCHITECTURE.md; changelog.d/T0-CONTINUE-AUTH-STOP.md; changelog-fragments.test.ts | pass; reviewer to verify |
| 8 | `npm run typecheck`, `npm run check:tree` in the DoD | pass |

Acceptance 1, the ship: the `aidlc card next` after the continuation dispatches the ship of the same candidate within the call. The test asserts the one merge `OPERATION_INTENT` that this `card next` journals, whose `candidateDigest` is the digest before the stop, the `close` directive the call returns, `mergeVerified` on the run, and no ATTEMPT_STARTED added.

Attempt 2 (REVIEW_FIX of R3 F1, effort medium). R3 F1 named the test's `close` against the earlier wording of R2 and acceptance 1, which asked for a ship directive. No path returns one before the dispatch (`ship()` in `src/loop/card-runner.ts`; docs/LESSONS.md, 2026-09-25 T0-SHIP-QUOTA-WAIT-3). The owner's amendment at revision 1 (commit 6f13101a) rewords R2 and acceptance 1 to the dispatch the test checks. Base merged from origin/main at 8ffea057 (merge, no rebase, no conflict). No test or source line changed in this attempt, so there is no RED commit; the guard sweep above stands.

Rerun with `--decisions` (coordinator's correction after the first candidate a601044d): the first candidate left `GoalController.continueCard` refusing a given `--decisions` on the rerun of a `ci` re-admission only, so the rerun of an `auth` re-admission accepted it, against R1's refusal of `decisions` on an auth stop. Now `refuseAuthDecisions` (`src/core/continuation.ts`) is shared by `continueAuthStop` and the rerun branch of `continueCard`, as `refuseCiDecisions` is for `ci`, and docs/OPERATIONS.md (Continuations, Rerun) states it. RED f0c8716f failed on the exit code (0, expected 1); its last assertion expected no `GOAL_STATE` with `continuation` at all, which is wrong, because the failed act appends that event before its goal write throws. d90cbfec corrects the test, which is new in this card, to compare the count before and after the refused call, and was shown RED again on the code before the fix (`refused`, card-continue-auth.test.ts:105: exit 0, expected 1). Fix cab8725c.

Guard sweep (each loosened alone, card-continue-auth.test.ts run, restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 `continueAuthStop` state check | `!stop` only | continueAuthStop refusal 1 |
| G2 reason `!== 'auth'` | `=== ''` | continueAuthStop refusal 2 |
| G3 `decisions !== undefined` | `=== -1` | acceptance 3 --decisions 1; continueAuthStop refusal 3 |
| G4 runner branch `state === 'STOP' &&` | dropped | equivalent: a run that holds an auth stop outside STOP then reaches `continueAuthStop`, which throws the same `the card run is in <state>, not in STOP` as `continueReviewStop` does without the branch, so no input can tell the two forms apart |
| G5 `terminalGoalRefusal` admits `auth` | dropped | 10 tests (acceptance 1, 2, 3 CLI rows, 4) |
| G6 verifier `ends` admits `auth` | dropped | acceptance 2 |
| G7 `continueCard` rerun refuses `decisions` for `auth` | dropped (the code of d90cbfec) | `acceptance 4: card continue --decisions 1 on the rerun ...` |

Hygiene: `npm run check` at the candidate: typecheck clean; 4783 tests, 4743 pass, 39 skipped, 1 fail: `tests/surface/hook-entry-fail-closed.test.ts` acceptance 4, EBUSY from `rmSync` of its temp dir (`withDir`, line 31), a file this card does not touch. Run alone 3 times afterwards: 5 pass, 0 fail each time. `tests/scenarios/fault-points.test.ts` is in the DoD and passes. No build or bench run: the change adds no import reachable from the CLI start (`continueAuthStop` is in a module card-runner already imports).

```text
$ git diff origin/main...HEAD --stat -- tests/
 tests/scenarios/card-continue-auth.test.ts | 258 +++++++++++++++++++++++++++++
 1 file changed, 258 insertions(+)
```

RED run at 5290a42f (`node --test tests/scenarios/card-continue-auth.test.ts`, exit 1), top-level lines:

```text
not ok 1 - acceptance 1: card continue on an auth stop exits 0 with continued=true readmitted=true, lifts the stop with every receipt kept and re-admits the goal; one CARD_STATE and one GOAL_STATE carry the continuation [R2] [R3]
not ok 2 - acceptance 1: the card next after the continuation ships the same candidate with the DoD receipt, the R3 pass and the effort attempts of before the stop, and starts no attempt [R2]
not ok 3 - acceptance 1, the runner: continueStop on a run stopped for auth clears the stop and keeps every other field, owing one CARD_STATE with the continuation [R2]
not ok 4 - acceptance 2: after the ship that follows the continuation, aidlc audit verify reports no WORK_AFTER_TERMINAL [R4]
not ok 5 - acceptance 3: --decisions 1 on an auth stop is refused with its cause and no byte changed [R1]
not ok 6 - acceptance 3: a blank --by on an auth stop is refused with its cause and no byte changed [R1]
not ok 7 - acceptance 3: a blank --reason on an auth stop is refused with its cause and no byte changed [R1]
not ok 8 - acceptance 3: a run in STOP for card on a goal stopped for auth is refused by the runner and no byte changed [R1]
not ok 9 - acceptance 3: a run not in STOP on a goal stopped for auth is refused by the runner and no byte changed [R1]
not ok 10 - acceptance 3: a goal in STOP for auth (a missing authority) whose card run is not stopped is refused by the runner and keeps its stop [R3]
not ok 11 - continueAuthStop refusal 1: a run not in STOP is refused first, before the reason, decisions and blank checks [R1]
not ok 12 - continueAuthStop refusal 2: a stop reason other than auth is refused after the state check, before decisions and blank checks [R1]
not ok 13 - continueAuthStop refusal 3: decisions given is refused after the state and reason checks, before the blank checks [R1]
not ok 14 - continueAuthStop refusal 4: a blank by is refused after the state, reason and decisions checks, before the blank reason [R1]
not ok 15 - continueAuthStop refusal 5: a blank reason is refused after every other check [R1]
not ok 16 - continueAuthStop: the entry holds at, the trimmed by and reason and the lifted stop, and no decisions or admits [R1]
not ok 17 - acceptance 4: with the goal write failing once after the runner's write, the card stop is lifted and the goal stays in STOP for auth; the rerun reports continued=false readmitted=true with one GOAL_STATE and no second continuation [R3]
not ok 18 - acceptance 5: the nextAction of the auth stop names gh auth login, aidlc card continue and never downgrade to local mode silently [R5]
ok 19 - acceptance 5: aidlc card amend on a run in STOP for auth prints a next that names aidlc card continue [R5]
# tests 19
# pass 1
# fail 18
```

DoD (the card's `dod_command`), exit 0, Node v22.23.1, on the candidate working tree; the top-level TAP lines of its output (subtest lines omitted):

```text
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit
> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/update-json.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/prose.test.ts tests/surface/test-audit.test.ts tests/surface/test-temp.test.ts
ok 1 - nulList (T1-PARSE-GUARD acceptance 3)
ok 2 - quotaOutput
ok 3 - detectQuotaHold: a numeric status first, else the word rule (T1-PARSE-GUARD acceptance 4)
ok 4 - the six items of issue \#45, decided (T1-PARSE-GUARD acceptance 7)
ok 5 - the merged word rule against the rules it replaces (T1-PARSE-GUARD hygiene)
ok 6 - one module owns every quota matcher (T1-PARSE-GUARD acceptance 8)
ok 7 - a billing state holds (T0-R2-BILLING-HOLD, issue \#92)
ok 8 - the Claude CLI model-limit message holds (T0-CLI-LIMIT-HOLD, issue 385)
ok 9 - state/store updateJson (T1-STORE-CAS-2 acceptance 1)
ok 10 - one lock primitive in src (T1-STORE-CAS-2 acceptance 2)
ok 11 - state/store updateJson lock ownership (T1-STORE-CAS-2)
ok 12 - state/store updateJson: a lock being deleted (T1-STORE-CAS-2 sweep)
ok 13 - state/store updateJson: the refusal and the EPERM scope (T1-STORE-CAS-2 sweep)
ok 14 - state/store updateJson: the absent-path EPERM retry (T0-LOCK-EPERM-RETRY)
ok 15 - layers of src/ (T0-LAYER-ORDER-TEST)
ok 16 - layer contract guards (T0-LAYER-CONTRACT-GUARDS)
ok 17 - mirror (templates/claude == .claude)
ok 18 - mirror (aidlc init output == repository) (T0-TEMPLATE-MIRROR-ALL)
ok 19 - docs/ARCHITECTURE.md module map (T0-AUDIT-DOC-TRUTH)
ok 20 - prose (writing density)
ok 21 - Opus 5 and 5.5 guide changes (T1-OPUS55-PROMPTS)
ok 22 - one lock primitive in the docs (T1-STORE-CAS-2)
ok 23 - the takeover revalidates before its run update (T1-STORE-CAS R3 decisions 1 and 4, T1-STORE-CAS-2)
ok 24 - goal lease and unresolved operations in the documents (T0-UNRESOLVED-NARRATION)
ok 25 - T1-XHIGH-PROSE-GUARD
ok 26 - T1-TEST-AUDIT-LIST-2 acceptance 1: the JSON rows are valid and each names an existing test with a valid class and action
ok 27 - T1-TEST-AUDIT-LIST-2 acceptance 2: no row proposes remove without a covering test
ok 28 - T1-TEST-AUDIT-LIST-2 acceptance 3: the Markdown table is exactly the rendering of the JSON rows
ok 29 - T0-TEST-TEMP-SWEEP acceptance 1: no mkdtemp call of tests/ lies outside a helper that registers its removal [R1] [R2]
ok 30 - T0-TEST-TEMP-SWEEP acceptance 2: the scan reports every occurrence of the three names [R2]
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
ok 1 - continueReviewStop (card T1-CONTINUE-CORE)
ok 2 - continueCiStop (card T1-CONTINUE-CI)
ok 3 - continuations on CardRun and admittedDecisions (card T1-CONTINUE-CORE)
ok 4 - T0-AMEND-CONTINUE-TEST: amend at a review stop, continue, the same blocked commit: the loop asks for decision 5 on the amended candidate; a pass ships; audit clean
ok 5 - T0-AMEND-CONTINUE-TEST: amend at a review stop, continue, the amended card needs a code change: withdraw, build, decision 5 on the new commit passes, ships; audit clean
ok 6 - acceptance 1: card continue on an auth stop exits 0 with continued=true readmitted=true, lifts the stop with every receipt kept and re-admits the goal; one CARD_STATE and one GOAL_STATE carry the continuation [R2] [R3]
ok 7 - acceptance 1: the card next after the continuation ships the same candidate with the DoD receipt, the R3 pass and the effort attempts of before the stop, and starts no attempt [R2]
ok 8 - acceptance 1, the runner: continueStop on a run stopped for auth clears the stop and keeps every other field, owing one CARD_STATE with the continuation [R2]
ok 9 - acceptance 2: after the ship that follows the continuation, aidlc audit verify reports no WORK_AFTER_TERMINAL [R4]
ok 10 - acceptance 3: --decisions 1 on an auth stop is refused with its cause and no byte changed [R1]
ok 11 - acceptance 3: a blank --by on an auth stop is refused with its cause and no byte changed [R1]
ok 12 - acceptance 3: a blank --reason on an auth stop is refused with its cause and no byte changed [R1]
ok 13 - acceptance 3: a run in STOP for card on a goal stopped for auth is refused by the runner and no byte changed [R1]
ok 14 - acceptance 3: a run not in STOP on a goal stopped for auth is refused by the runner and no byte changed [R1]
ok 15 - acceptance 3: a goal in STOP for auth (a missing authority) whose card run is not stopped is refused by the runner and keeps its stop [R3]
ok 16 - continueAuthStop refusal 1: a run not in STOP is refused first, before the reason, decisions and blank checks [R1]
ok 17 - continueAuthStop refusal 2: a stop reason other than auth is refused after the state check, before decisions and blank checks [R1]
ok 18 - continueAuthStop refusal 3: decisions given is refused after the state and reason checks, before the blank checks [R1]
ok 19 - continueAuthStop refusal 4: a blank by is refused after the state, reason and decisions checks, before the blank reason [R1]
ok 20 - continueAuthStop refusal 5: a blank reason is refused after every other check [R1]
ok 21 - continueAuthStop: the entry holds at, the trimmed by and reason and the lifted stop, and no decisions or admits [R1]
ok 22 - acceptance 4: with the goal write failing once after the runner's write, the card stop is lifted and the goal stays in STOP for auth; the rerun reports continued=false readmitted=true with one GOAL_STATE and no second continuation [R3]
ok 23 - acceptance 5: the nextAction of the auth stop names gh auth login, aidlc card continue and never downgrade to local mode silently [R5]
ok 24 - acceptance 5: aidlc card amend on a run in STOP for auth prints a next that names aidlc card continue [R5]
ok 25 - acceptance 1, 2, 3 and 5: card continue on a ci stop counts the bound success as a failed attempt with the act as its cause, keeps every R2 field, re-admits the goal; card next builds attempt 2, the repair is reviewed, and a second unclassified failure stops for ci with the rerun ledger kept [R1] [R2] [R4]
ok 26 - acceptance 4: a ladder that admits no attempt, --decisions 1 and a run with no effort episode are each refused with their cause, the goal file, the card-run file and the journal byte-identical [R3]
ok 27 - acceptance 5, fault rows: a failed card-run write changes no byte; a failed journal append keeps the continuation and the next card next appends each owed event once [R4]
ok 28 - guard rows: inside the deadline the ladder escalates the repair, and a run whose last settled attempt failed owes no ATTEMPT_FINISHED [R1] [R4]
ok 29 - R3 decision 1, F1 and F2: a running repair the ladder promotes is owed its ATTEMPT_STARTED by the act and appended once by the next card next, after the GOAL_STATE re-admission, also when that append failed once; the audit is clean [R4]
ok 30 - acceptance 8: the JSON output and the human line hold the state, the continuation with no decisions or admits, continued, readmitted and the next command; --help names review and ci [R6]
ok 31 - T0-SMALL-ISSUES-410-411-465 acceptance 3: card continue --decisions 1 after a ci continuation whose re-admission failed is refused with the runner's message and no byte changed; without --decisions the call completes the re-admission [R3]
ok 32 - acceptance 1: on a goal aidlc next stopped for the card's review stop, card continue exits 0 with the run's state, the continuation admitting 5, continued and readmitted; the goal is in CARDS, card next returns build and no other run exists [R1] [R2] [R4]
ok 33 - acceptance 2: each refusal exits non-zero with its cause and leaves the goal file, the card-run file and the journal byte-identical [R2] [R3]
ok 34 - acceptance 3: past the run's deadline the output names aidlc goal extend; with the deadline far ahead it names aidlc card next and not aidlc goal extend [R4]
ok 35 - acceptance 4: card continue run again on the continued run, with the goal in progress, exits non-zero with the runner's cause and records no second continuation [R3]
ok 36 - R3 decision 1, F1: the human line states the run's state, the whole continuation, continued and readmitted as true or false, and the next command, on a re-admitted goal and on a two-card goal that is not stopped [R4]
ok 37 - acceptance 1 and 2: on a goal aidlc next stopped for the card's review stop, continueCard lifts the stop and re-admits the goal with one GOAL_STATE carrying the continuation; aidlc next waits on the card, card next returns build, the repair attempt is no work after terminal, and a second stop gets a second continuation [R2] [R4] [R7]
ok 38 - acceptance 3: a failed GOAL_STATE append or goal write after the card's stop was lifted throws with the cause and leaves the goal in STOP; the next call records no second continuation, leaves one GOAL_STATE with continuation and re-admits the goal [R5] [R6]
ok 39 - acceptance 4: a failed append of the continuation's CARD_STATE throws with the cause and leaves the event owed and the goal in STOP; the next call re-admits the goal with no second continuation, and one aidlc card next leaves exactly one such event [R5] [R6]
ok 40 - acceptance 5: each refusal throws with its cause and leaves the goal file, the card-run file and the journal byte-identical, on a stopped goal and on a goal a failed re-admission left in STOP [R1] [R3]
ok 41 - acceptance 6: a two-card goal that is not stopped gets the card's stop lifted and no GOAL_STATE; a goal stopped for review whose run was continued for ci, and a goal stopped for ci whose card's review stop is lifted, are not re-admitted [R4] [R5]
ok 42 - T0-SMALL-ISSUES-410-411-465 acceptance 1: after card A was continued, shipped and closed and aidlc next stopped the goal again for card B, continuing A is refused with no byte changed; a lift one millisecond before the goal's stop is refused and one at the same instant completes the re-admission [R1]
ok 43 - acceptance 1, 2, 3 and 6: a run stopped on R3 decision 4 is continued, keeps every R2 field, owes one CARD_STATE event and takes decision 5 of the admitted count: at 5 of 5 a pass ships with no second pass and a block stops it, at 5 of 8 a pass gets the second pass [R1] [R2] [R3] [R4] [R5]
ok 44 - acceptance 4: a run stopped on decision 2 by a re-raise and continued with one decision is admitted decision 3 and no more: a block stops it and decision 4 is refused, a pass ships with no second pass and no further decision [R4] [R5]
ok 45 - acceptance 5: a run the gate stopped with no decision left is continued and gets decision 3 of 3; after a further CI code defect the gate stop names the continuation [R4] [R5]
ok 46 - acceptance 6, fault rows: a failed card-run write changes no byte; a failed CARD_STATE append keeps the continuation and the next card next appends the event once [R3]
ok 47 - acceptance 7: a run under a ship-path reviewer, a run in BUILD, a run stopped for ci and a card with no run each throw with their cause and write nothing [R6]
ok 48 - fault-point check: each card-run write and journal append of six commands fails in turn (T1-VERIFY-FAULT-POINTS)
ok 49 - fault-point check: the pending record of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 11)
ok 50 - T1-CHANGELOG-FRAGMENTS acceptance 1 - every file in changelog.d is the README or a well-formed fragment of a registered card
ok 51 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses each malformed name and text and passes the two entry forms
ok 52 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses a nested or empty qualifier and blank text, and reports a text problem after the registry problem
ok 53 - T1-CHANGELOG-FRAGMENTS acceptance 3 - the fragment of this card holds its entry
ok 54 - the messages of a continuation act (card T0-CONTINUE-ACT-CHECKS)
ok 55 - the order of the checks at each call site (card T0-CONTINUE-ACT-CHECKS)
ok 56 - requireActText and requireDecisionRange (card T0-CONTINUE-ACT-CHECKS)
# tests 120
# suites 8
# pass 120
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

Base sync: `git fetch origin`, then `git merge origin/main` (no rebase) at merge commit c9b171ab, which brings in 5a27efa0, fb40a034, 837d16f5 and 30e82f16 with no conflict (git auto-merged `src/loop/card-runner.ts`). DoD at c9b171ab, exit 0, Node v22.23.1: check:tree 102 tests, 102 pass; the card tests 121 tests, 121 pass, 0 fail, 0 skipped. Top-level TAP lines (full output in the scratchpad receipt dod.txt):

```text
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit
> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/update-json.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/prose.test.ts tests/surface/test-audit.test.ts tests/surface/test-temp.test.ts
ok 1 - nulList (T1-PARSE-GUARD acceptance 3)
ok 2 - quotaOutput
ok 3 - detectQuotaHold: a numeric status first, else the word rule (T1-PARSE-GUARD acceptance 4)
ok 4 - the six items of issue \#45, decided (T1-PARSE-GUARD acceptance 7)
ok 5 - the merged word rule against the rules it replaces (T1-PARSE-GUARD hygiene)
ok 6 - one module owns every quota matcher (T1-PARSE-GUARD acceptance 8)
ok 7 - a billing state holds (T0-R2-BILLING-HOLD, issue \#92)
ok 8 - the Claude CLI model-limit message holds (T0-CLI-LIMIT-HOLD, issue 385)
ok 9 - state/store updateJson (T1-STORE-CAS-2 acceptance 1)
ok 10 - one lock primitive in src (T1-STORE-CAS-2 acceptance 2)
ok 11 - state/store updateJson lock ownership (T1-STORE-CAS-2)
ok 12 - state/store updateJson: a lock being deleted (T1-STORE-CAS-2 sweep)
ok 13 - state/store updateJson: the refusal and the EPERM scope (T1-STORE-CAS-2 sweep)
ok 14 - state/store updateJson: the absent-path EPERM retry (T0-LOCK-EPERM-RETRY)
ok 15 - layers of src/ (T0-LAYER-ORDER-TEST)
ok 16 - layer contract guards (T0-LAYER-CONTRACT-GUARDS)
ok 17 - mirror (templates/claude == .claude)
ok 18 - mirror (aidlc init output == repository) (T0-TEMPLATE-MIRROR-ALL)
ok 19 - docs/ARCHITECTURE.md module map (T0-AUDIT-DOC-TRUTH)
ok 20 - prose (writing density)
ok 21 - Opus 5 and 5.5 guide changes (T1-OPUS55-PROMPTS)
ok 22 - one lock primitive in the docs (T1-STORE-CAS-2)
ok 23 - the takeover revalidates before its run update (T1-STORE-CAS R3 decisions 1 and 4, T1-STORE-CAS-2)
ok 24 - goal lease and unresolved operations in the documents (T0-UNRESOLVED-NARRATION)
ok 25 - T1-XHIGH-PROSE-GUARD
ok 26 - T1-TEST-AUDIT-LIST-2 acceptance 1: the JSON rows are valid and each names an existing test with a valid class and action
ok 27 - T1-TEST-AUDIT-LIST-2 acceptance 2: no row proposes remove without a covering test
ok 28 - T1-TEST-AUDIT-LIST-2 acceptance 3: the Markdown table is exactly the rendering of the JSON rows
ok 29 - T0-TEST-TEMP-SWEEP acceptance 1: no mkdtemp call of tests/ lies outside a helper that registers its removal [R1] [R2]
ok 30 - T0-TEST-TEMP-SWEEP acceptance 2: the scan reports every occurrence of the three names [R2]
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
ok 1 - continueReviewStop (card T1-CONTINUE-CORE)
ok 2 - continueCiStop (card T1-CONTINUE-CI)
ok 3 - continuations on CardRun and admittedDecisions (card T1-CONTINUE-CORE)
ok 4 - T0-AMEND-CONTINUE-TEST: amend at a review stop, continue, the same blocked commit: the loop asks for decision 5 on the amended candidate; a pass ships; audit clean
ok 5 - T0-AMEND-CONTINUE-TEST: amend at a review stop, continue, the amended card needs a code change: withdraw, build, decision 5 on the new commit passes, ships; audit clean
ok 6 - acceptance 1: card continue on an auth stop exits 0 with continued=true readmitted=true, lifts the stop with every receipt kept and re-admits the goal; one CARD_STATE and one GOAL_STATE carry the continuation [R2] [R3]
ok 7 - acceptance 1: the card next after the continuation ships the same candidate with the DoD receipt, the R3 pass and the effort attempts of before the stop, and starts no attempt [R2]
ok 8 - acceptance 1, the runner: continueStop on a run stopped for auth clears the stop and keeps every other field, owing one CARD_STATE with the continuation [R2]
ok 9 - acceptance 2: after the ship that follows the continuation, aidlc audit verify reports no WORK_AFTER_TERMINAL [R4]
ok 10 - acceptance 3: --decisions 1 on an auth stop is refused with its cause and no byte changed [R1]
ok 11 - acceptance 3: a blank --by on an auth stop is refused with its cause and no byte changed [R1]
ok 12 - acceptance 3: a blank --reason on an auth stop is refused with its cause and no byte changed [R1]
ok 13 - acceptance 3: a run in STOP for card on a goal stopped for auth is refused by the runner and no byte changed [R1]
ok 14 - acceptance 3: a run not in STOP on a goal stopped for auth is refused by the runner and no byte changed [R1]
ok 15 - acceptance 3: a goal in STOP for auth (a missing authority) whose card run is not stopped is refused by the runner and keeps its stop [R3]
ok 16 - continueAuthStop refusal 1: a run not in STOP is refused first, before the reason, decisions and blank checks [R1]
ok 17 - continueAuthStop refusal 2: a stop reason other than auth is refused after the state check, before decisions and blank checks [R1]
ok 18 - continueAuthStop refusal 3: decisions given is refused after the state and reason checks, before the blank checks [R1]
ok 19 - continueAuthStop refusal 4: a blank by is refused after the state, reason and decisions checks, before the blank reason [R1]
ok 20 - continueAuthStop refusal 5: a blank reason is refused after every other check [R1]
ok 21 - continueAuthStop: the entry holds at, the trimmed by and reason and the lifted stop, and no decisions or admits [R1]
ok 22 - acceptance 4: with the goal write failing once after the runner's write, the card stop is lifted and the goal stays in STOP for auth; the rerun reports continued=false readmitted=true with one GOAL_STATE and no second continuation [R3]
ok 23 - acceptance 4: card continue --decisions 1 on the rerun after an auth continuation whose re-admission failed is refused with a message that names auth, no GOAL_STATE appended and no byte changed [R1] [R3]
ok 24 - acceptance 5: the nextAction of the auth stop names gh auth login, aidlc card continue and never downgrade to local mode silently [R5]
ok 25 - acceptance 5: aidlc card amend on a run in STOP for auth prints a next that names aidlc card continue [R5]
ok 26 - acceptance 1, 2, 3 and 5: card continue on a ci stop counts the bound success as a failed attempt with the act as its cause, keeps every R2 field, re-admits the goal; card next builds attempt 2, the repair is reviewed, and a second unclassified failure stops for ci with the rerun ledger kept [R1] [R2] [R4]
ok 27 - acceptance 4: a ladder that admits no attempt, --decisions 1 and a run with no effort episode are each refused with their cause, the goal file, the card-run file and the journal byte-identical [R3]
ok 28 - acceptance 5, fault rows: a failed card-run write changes no byte; a failed journal append keeps the continuation and the next card next appends each owed event once [R4]
ok 29 - guard rows: inside the deadline the ladder escalates the repair, and a run whose last settled attempt failed owes no ATTEMPT_FINISHED [R1] [R4]
ok 30 - R3 decision 1, F1 and F2: a running repair the ladder promotes is owed its ATTEMPT_STARTED by the act and appended once by the next card next, after the GOAL_STATE re-admission, also when that append failed once; the audit is clean [R4]
ok 31 - acceptance 8: the JSON output and the human line hold the state, the continuation with no decisions or admits, continued, readmitted and the next command; --help names review and ci [R6]
ok 32 - T0-SMALL-ISSUES-410-411-465 acceptance 3: card continue --decisions 1 after a ci continuation whose re-admission failed is refused with the runner's message and no byte changed; without --decisions the call completes the re-admission [R3]
ok 33 - acceptance 1: on a goal aidlc next stopped for the card's review stop, card continue exits 0 with the run's state, the continuation admitting 5, continued and readmitted; the goal is in CARDS, card next returns build and no other run exists [R1] [R2] [R4]
ok 34 - acceptance 2: each refusal exits non-zero with its cause and leaves the goal file, the card-run file and the journal byte-identical [R2] [R3]
ok 35 - acceptance 3: past the run's deadline the output names aidlc goal extend; with the deadline far ahead it names aidlc card next and not aidlc goal extend [R4]
ok 36 - acceptance 4: card continue run again on the continued run, with the goal in progress, exits non-zero with the runner's cause and records no second continuation [R3]
ok 37 - R3 decision 1, F1: the human line states the run's state, the whole continuation, continued and readmitted as true or false, and the next command, on a re-admitted goal and on a two-card goal that is not stopped [R4]
ok 38 - acceptance 1 and 2: on a goal aidlc next stopped for the card's review stop, continueCard lifts the stop and re-admits the goal with one GOAL_STATE carrying the continuation; aidlc next waits on the card, card next returns build, the repair attempt is no work after terminal, and a second stop gets a second continuation [R2] [R4] [R7]
ok 39 - acceptance 3: a failed GOAL_STATE append or goal write after the card's stop was lifted throws with the cause and leaves the goal in STOP; the next call records no second continuation, leaves one GOAL_STATE with continuation and re-admits the goal [R5] [R6]
ok 40 - acceptance 4: a failed append of the continuation's CARD_STATE throws with the cause and leaves the event owed and the goal in STOP; the next call re-admits the goal with no second continuation, and one aidlc card next leaves exactly one such event [R5] [R6]
ok 41 - acceptance 5: each refusal throws with its cause and leaves the goal file, the card-run file and the journal byte-identical, on a stopped goal and on a goal a failed re-admission left in STOP [R1] [R3]
ok 42 - acceptance 6: a two-card goal that is not stopped gets the card's stop lifted and no GOAL_STATE; a goal stopped for review whose run was continued for ci, and a goal stopped for ci whose card's review stop is lifted, are not re-admitted [R4] [R5]
ok 43 - T0-SMALL-ISSUES-410-411-465 acceptance 1: after card A was continued, shipped and closed and aidlc next stopped the goal again for card B, continuing A is refused with no byte changed; a lift one millisecond before the goal's stop is refused and one at the same instant completes the re-admission [R1]
ok 44 - acceptance 1, 2, 3 and 6: a run stopped on R3 decision 4 is continued, keeps every R2 field, owes one CARD_STATE event and takes decision 5 of the admitted count: at 5 of 5 a pass ships with no second pass and a block stops it, at 5 of 8 a pass gets the second pass [R1] [R2] [R3] [R4] [R5]
ok 45 - acceptance 4: a run stopped on decision 2 by a re-raise and continued with one decision is admitted decision 3 and no more: a block stops it and decision 4 is refused, a pass ships with no second pass and no further decision [R4] [R5]
ok 46 - acceptance 5: a run the gate stopped with no decision left is continued and gets decision 3 of 3; after a further CI code defect the gate stop names the continuation [R4] [R5]
ok 47 - acceptance 6, fault rows: a failed card-run write changes no byte; a failed CARD_STATE append keeps the continuation and the next card next appends the event once [R3]
ok 48 - acceptance 7: a run under a ship-path reviewer, a run in BUILD, a run stopped for ci and a card with no run each throw with their cause and write nothing [R6]
ok 49 - fault-point check: each card-run write and journal append of six commands fails in turn (T1-VERIFY-FAULT-POINTS)
ok 50 - fault-point check: the pending record of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 11)
ok 51 - T1-CHANGELOG-FRAGMENTS acceptance 1 - every file in changelog.d is the README or a well-formed fragment of a registered card
ok 52 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses each malformed name and text and passes the two entry forms
ok 53 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses a nested or empty qualifier and blank text, and reports a text problem after the registry problem
ok 54 - T1-CHANGELOG-FRAGMENTS acceptance 3 - the fragment of this card holds its entry
ok 55 - the messages of a continuation act (card T0-CONTINUE-ACT-CHECKS)
ok 56 - the order of the checks at each call site (card T0-CONTINUE-ACT-CHECKS)
ok 57 - requireActText and requireDecisionRange (card T0-CONTINUE-ACT-CHECKS)
# tests 121
# suites 8
# pass 121
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

At c9b171ab the tests diff still lists only the new file:

```text
$ git diff origin/main...HEAD --stat -- tests/
 tests/scenarios/card-continue-auth.test.ts | 268 +++++++++++++++++++++++++++++
 1 file changed, 268 insertions(+)
```
