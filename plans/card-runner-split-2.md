---
slug: card-runner-split-2
title: Split the class that stage 1 left in src/loop/card-runner.ts into four more files by four token-exact move cards
spec: specs/card-runner-split-2.md
size: T1
status: approved
created: 2026-12-11T00:00:00Z
---

# Plan: split the class in src/loop/card-runner.ts, stage 2 (from intent/card-runner-split-2.md)

Agreed by Claude Fable 5.2 and Codex gpt-6-astra on 2026-12-11, in consensus round 3 of stage 2. The owner approved the budgets of the four move cards on 2026-12-11 (decision D1 of `intent/card-runner-split.md`); commit c6115f32 records it.

Revision after the owner's ruling of 2026-12-11 on issue 1040: card T0-FINDING-EVENTS-OWED merges before N1, and N1 adds its line to the coverage record of the verify skill. Claude Fable 5.2 and Codex gpt-6-astra agreed it on 2026-12-11, in consensus round 4 of stage 2.

## 1. Goal and boundaries
- `src/loop/card-runner.ts` falls from 1480 lines and 115901 bytes to 588 lines and 35235 bytes. Its code moves to four new files.
- One call of the Read tool returns each of the thirteen family files whole.
- No behaviour changes. A move card changes no token of a moved method but the rewrites of the spec's rules of a move.
- The class `CardRunner` keeps its 19 public methods, its 11 exports and its constructor arguments. It keeps the run store, owed-event delivery, the per-dispatch state and the dispatch entry.
- The line numbers, the counts and the trial are from main cb84c5e4.

Facts of the base: the class has 52 methods, 19 public and 33 private, and 18 fields. The file has 16 top-level declarations beside the class. The plan moves 23 methods and 8 top-level declarations. The class then has 38 methods: the 29 it keeps and 9 new delegates.

## 2. Minimal acceptable loop
The four move cards are the chosen decomposition: they meet outcomes 1 and 2 of the intent. In the trial, one read returned `src/loop/card-runner.ts` whole after N3 and after N4; outcome 1 for every family file remains to be checked at closure. After N2 one read returned lines 1 to 708 of the 995 lines of the file (73888 bytes, 29860 tokens against a cap of 25000). After N3 one read returned the file whole (846 lines, 57995 bytes). N4 gives the fourth group its file (outcome 2) and leaves 35235 bytes. Each move card is useful alone: it leaves a working tree, and it shortens the file.

## Files that change
- src/loop/card-runner.ts
- src/loop/card-host.ts
- src/loop/card-findings.ts (new)
- src/loop/card-assess.ts (new)
- src/loop/card-attempt.ts (new)
- src/loop/card-act.ts (new)
- tests/surface/card-runner-family.test.ts
- tests/surface/lease-ttl-once.test.ts
- docs/ARCHITECTURE.md
- docs/REQUIREMENTS-TRACEABILITY.md
- .claude/skills/verify-card-run-writes/SKILL.md
- changelog.d/T1-RUNNER-SPLIT-FINDINGS.md (new)
- changelog.d/T1-RUNNER-SPLIT-ASSESS.md (new)
- changelog.d/T1-RUNNER-SPLIT-ATTEMPT.md (new)
- changelog.d/T1-RUNNER-SPLIT-ACT.md (new)

## Order of work
1. Planning commit. It holds this plan, the spec, the intent and the four move cards in `specs/tasks/_staged/`. The registry does not read `_staged/`. The commit records the date of the planners' agreement in the spec and in this plan.
2. The owner approves the budgets of section 7. A session then registers each move card: it moves the file from `specs/tasks/_staged/` to `specs/tasks/`, adds the `size_exception` that records the approval, and runs `aidlc cards validate`. The same commit sets the status of this plan to `approved`.
3. N1, T1-RUNNER-SPLIT-FINDINGS, to `src/loop/card-findings.ts` (new): `guardFindingsMutation`, `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `amendmentRefusal`, `changeFinding`, `findRun`. Delegates: `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun`.
4. N2, T1-RUNNER-SPLIT-ASSESS, to `src/loop/card-assess.ts` (new): `reusableReceipt`, `selectionFacts`, `assess`, `ciWaitStop`, `takeover`, `foreignDispatch`; and `ForeignLeaseError`, `pathKind`, `SelectionFacts`. Host entries: `saveRun`, `deliverState`. Delegate: `takeover`.
5. N3, T1-RUNNER-SPLIT-ATTEMPT, to `src/loop/card-attempt.ts` (new): `recordAttempt`, `withdrawCandidate`, `withdrawalRefusal`; and `clearsPendingRepair`, which `card-runner.ts` re-exports. Host entry: `loopDod`. Delegates: `recordAttempt`, `withdrawCandidate`.
6. N4, T1-RUNNER-SPLIT-ACT, to `src/loop/card-act.ts` (new): `act`, `prepare`, `startNarration`, `staleRegistration`, `build`; and `ACCEPTANCE_TABLE`, `PR_SUMMARY_ASK`, `REPAIR_CHECK`, `attemptLabel`. No delegate: the five methods are private.
7. Closure. A session calls the Read tool once for each of the thirteen family files, without `offset` or `limit`, and records that each call returned the whole file (spec acceptance 9). A planning commit then sets the intent to `closed`.

Each move card merges before the next starts (decision D4 of `intent/card-runner-split.md`). After each merge a session confirms the fault-point check on the merge commit; the closure commit on main then moves the sync commit of the verify skill to it. No move calls a function of a later move.

Card T0-FINDING-EVENTS-OWED (issue 1040) merges before N1, by the owner's ruling of 2026-12-11. R3 blocked N1 twice on two findings in `disputeFinding` and `acceptFinding`, lines that N1 moves and does not change. In `src/loop/card-runner.ts` that card changes only the bodies and comments of `disputeFinding`, `acceptFinding` and `changeFinding`. It adds `CardRunner.disputeFinding` and `CardRunner.acceptFinding` to the coverage record of the verify skill. N1 then moves the changed bodies and names the two functions in that record on a line for `src/loop/card-findings.ts`.

The host grows from 29 entries to 32: N2 adds 2 and N3 adds 1. The card of each move lists its entries.

## Risks
- A reviewer finds a defect in a moved line. Under `REVIEW.md` a finding on a line of a changed hunk blocks, though the line is old. A move card does not fix it. The lessons of 2026-12-10 state the two paths: the author disputes the finding with the line range on main, the non-goal of the card and a filed issue; or the owner rules on it. On 2026-12-11 R3 blocked N1 twice on findings F1 and F2 (issue 1040), and the owner chose a third path: the fix merges first, as card T0-FINDING-EVENTS-OWED.
- Another card changes `src/loop/card-runner.ts` while a move card is open. Decision D4 applies: one of them finishes first. Cards T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN list the file and name no unit of this plan. Each move card reruns `aidlc cards impact` before dispatch.
- Main changes a family file between this plan and a move card. A card's manifest names units, not lines, and the move check compares each unit with the merge base of the candidate. The line numbers of a card are those of main cb84c5e4 and serve to find a unit.
- A new file raises two bench counts. `bin/resolve-entry.js` stats every file under `src/`, so each new file adds 1 to `startFsCalls` of each journey. Each new file also adds 1 to `modules` of journey `cli.start`. Main counts 272 modules against a limit of 277 and 152 calls against a limit of 168. Four files give 276 and 156. Another card that adds two modules to `cli.start` before N4 merges makes the bench check of N4 fail; the owner then decides on the ceiling.
- The verify skill file has a cap of 8000 bytes (`tests/surface/templates.test.ts`) and holds 7694 on main 1a917a3a. Card T0-FINDING-EVENTS-OWED adds 57 bytes of names and one sentence. N1 adds a line of 65 bytes and N3 a line of 46. With those 168 bytes the file stays within the cap after N3 only when that sentence holds at most 138 bytes, line breaks counted. The orchestrator gives the lane of that card the limit as a note.
- N2 changes about 770 lines. Splitting it would put `assess` and the lease takeover, which calls `assess`, on two sides of a card boundary. The owner approves each budget (decision D1).
- The DoD of a move card runs `tests/scenarios/fault-points.test.ts`, the longest test of its list.
- A moved function that no test executes: none. The move check compares each of them token by token, and the reviewer reads them.
- The receiver of an injected function or a subclass override changes without a type error. Rules F3, F6 and F7 keep both, and `tests/scenarios/card-runner-host.test.ts` records both. The three new host entries forward to methods of the class by member call.

## Proof
- Each move card: `npm run typecheck`, which runs the family test, the module-map test and the lease test; the move check against the merge base with the card's manifest; the fault-point test, the host test and the scenario tests of its card, with no line changed; `npm run build && npm run bench -- --check`. CI runs the full suite and the build on each candidate.
- Each move card has one test that fails on its base: the family test with the card's file and names in its lists.
- The trial. A codemod applied the four moves in this order to a clone of main cb84c5e4, with each card registered. Section Trial results states what ran at each step.
- Coverage. 32 test files ran alone with V8 coverage on main cb84c5e4. Of the 23 moved methods, the fault-point test executes 9 and the scenario tests of the cards the other 14. Each move card names a test for each function it moves.
- Tests that read the source. `tests/surface/lease-ttl-once.test.ts` counts two comparisons in `src/loop/card-runner.ts`; N2 moves both and changes the key. The other tests that read the card runner's source read every `src/loop/card-*.ts` since card T1-RUNNER-SPLIT-PINS.
- Docs that follow moved code: the Module map of `docs/ARCHITECTURE.md`; rows R14-R16, R17-R19, R20-R21, MS2, MA2 and Q23 of `docs/REQUIREMENTS-TRACEABILITY.md`, which name `prepare`, the RED receipt and the `tdd` flag, `capabilityBlocker`, `takeover`, `build` and `recordAttempt`; the coverage record of the verify skill, which names `CardRunner.recordAttempt` and, after card T0-FINDING-EVENTS-OWED, `CardRunner.disputeFinding` and `CardRunner.acceptFinding`. Each move card lists its lines.
- Docs that stay. Each `CardRunner.<name>` in `docs/ARCHITECTURE.md` and `docs/OPERATIONS.md` names a public method, which the class keeps, as it is or as a delegate. `docs/ARCHITECTURE.md:215` names `loop/card-runner.ts` as the writer of the card run record: the run store stays in the class. Line 251 records why card T1-CONTINUE-REVIEW-2 set a bench ceiling by hand, with the counts of that time, and names the import of `src/core/continuation.ts` by `src/loop/card-runner.ts`; the file still imports it after N2, for a type. Rows MS4, Q1 and Q13 of the traceability file, and its note on scenario tests, name `src/loop/card-runner.ts` with no unit, for the card runner as a whole, as they did after stage 1. Intents, plans, `CHANGELOG.md` and `docs/LESSONS.md` are records.
- The coverage record names no function of `card-assess.ts` or `card-act.ts`: the record on main names none of their functions. After card T0-FINDING-EVENTS-OWED it names `CardRunner.disputeFinding` and `CardRunner.acceptFinding`, so N1 names both functions on a line for `src/loop/card-findings.ts` (spec R14). The sync command of the skill reads every `src/loop/card-*.ts`.

## Trial results
Rehearsal R4 ran on 2026-12-11 on a clone of main cb84c5e4. It committed the intent, the spec, this plan and the four staged cards, and `aidlc intent validate`, `aidlc spec validate`, `aidlc plan check` and `aidlc cards validate` passed. It registered the four cards with a rehearsal `size_exception`, and `aidlc cards validate` passed on 832 cards. For each move a codemod cut the methods and wrote the new file, and a script edited the test lists, the docs and the changelog fragment. The card's `dod_command` then ran as the card states it, with the commit before the step as the base of the move check.

| Step | `dod_command` | Tree tests of the typecheck | Test files of the DoD | Lines changed outside the card file | `modules` of `cli.start` | `startFsCalls` of each journey |
|---|---|---|---|---|---|---|
| N1 | exit 0 | 466 pass | 8 files, 82 tests pass | 362 | 273 | 153 |
| N2 | exit 0 | 466 pass | 7 files, 136 tests pass | 785 | 274 | 154 |
| N3 | exit 0 | 466 pass | 9 files, 261 tests pass, 1 skipped on Windows | 372 | 275 | 155 |
| N4 | exit 0 | 466 pass | 9 files, 85 tests pass | 572 | 276 | 156 |

The base counts 272 modules and 152 calls. The module count of each hook journey stayed as on the base.

Earlier rehearsals. R1 ran the four steps on main ef3fbd27, R2 on main ef3fbd27 with the changes of four fix cards, and R3 on main ba92557a. In each rehearsal the `dod_command` of each step exited 0. R3 ran N3 without `tests/scenarios/success-candidate.test.ts`, which main ba92557a does not hold. Cards T0-PRE-REVIEW-OWED and T0-SUCCESS-NO-CANDIDATE then merged, and R4 ran on the main that holds them.

Rehearsal R5 ran on 2026-12-11 on a clone of main 1a917a3a with the prototype of card T0-FINDING-EVENTS-OWED, whose sentence in the verify skill file was cut to 128 bytes. It tried the revision of N1. The `dod_command` of N1 ran as the revised card states it, with the commit before the step as the base of the move check, and exited 0. 466 tree tests passed, and the 9 test files of the DoD ran 183 tests: 183 passed. The step changed 369 lines outside the card file; under `src/` it added 205 and deleted 155. `cli.start` loaded 273 modules. For N2, N3 and N4, R5 ran the typecheck, the move check and the test files of each `dod_command` under `tests/surface/`; each exited 0. R5 did not rerun the scenario tests, the build or the bench check of those three cards. After each step `src/loop/card-runner.ts` was byte for byte the file of R4 at that step. The verify skill file held 7879 bytes on the base of R5, 7944 after N1 and 7990 after N3.

The full suite. `npm test` ran at the end state of R1: of 8416 tests, 8370 passed, none failed and 46 were skipped. It ran twice at the end state of R3, with 8428 tests and 46 skipped in each run. In the first run 1 test failed, and in the second 2 failed. Each failure is a row of `tests/surface/evals-exit.test.ts` whose child process reached the 10 s limit of that test. Alone, that file passed in 11 of 11 runs at the end state of R3. It passed in 11 of 11 runs on main ba92557a with the planning files. In those 22 runs each of the two rows took 1.8 to 5.5 s. At the end state of R4 the full suite ran once: of 8434 tests, 8388 passed, none failed and 46 were skipped. CI runs the full suite on each candidate.

One-read check. On 2026-12-11 one call of the Read tool, without `offset` or `limit`, returned each of these files whole: `src/loop/card-ship-result.ts` (48053 bytes), `src/loop/card-formal-review.ts` (47899), `src/loop/card-review-common.ts` (38994), the `src/loop/card-runner.ts` of the trial's end state (35235) and `src/loop/card-pre-review.ts` (34319). Each other family file of the end state holds fewer bytes.

## 7. Task split (dependencies and parallel windows)
Budgets count added plus deleted lines outside the card file. Each move card needs a `size_exception` (decision D1). Its budget is the lines the trial added and deleted under `src/` for that step, plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10.

| Card | Depends on | Parallel window | Budget | Changed in the trial under `src/` | `card-runner.ts` after |
|---|---|---|---|---|---|
| T1-RUNNER-SPLIT-FINDINGS | T0-FINDING-EVENTS-OWED | none: one move at a time | 420 | 202 added, 152 deleted | 1344 |
| T1-RUNNER-SPLIT-ASSESS | T1-RUNNER-SPLIT-FINDINGS | none: one move at a time | 850 | 400 added, 367 deleted | 995 |
| T1-RUNNER-SPLIT-ATTEMPT | T1-RUNNER-SPLIT-ASSESS | none: one move at a time | 420 | 197 added, 162 deleted | 846 |
| T1-RUNNER-SPLIT-ACT | T1-RUNNER-SPLIT-ATTEMPT | none: one move at a time | 630 | 293 added, 267 deleted | 588 |

The counts of the table are those of R4. In R5 the step of N1 added 205 and deleted 155 lines under `src/`, and the formula gives 420 for them too.

End state of the trial:

| File | Lines | Bytes |
|---|---|---|
| `src/loop/card-act.ts` | 284 | 23890 |
| `src/loop/card-assess.ts` | 380 | 31802 |
| `src/loop/card-attempt.ts` | 183 | 17769 |
| `src/loop/card-closure.ts` | 458 | 32331 |
| `src/loop/card-findings.ts` | 186 | 14270 |
| `src/loop/card-formal-gate.ts` | 276 | 21849 |
| `src/loop/card-formal-review.ts` | 577 | 47899 |
| `src/loop/card-host.ts` | 75 | 4624 |
| `src/loop/card-pre-review.ts` | 341 | 34319 |
| `src/loop/card-review-common.ts` | 572 | 38994 |
| `src/loop/card-runner.ts` | 588 | 35235 |
| `src/loop/card-ship-result.ts` | 484 | 48053 |
| `src/loop/card-ship.ts` | 286 | 20912 |
