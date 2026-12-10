---
id: T1-AMBITION-PLAN-REPORT
title: "A plan-produced report of an enrolled goal is refused without a valid ambition assessment, and aidlc report reads the assessment from --assessment <file>"
status: merged
branch: T1-AMBITION-PLAN-REPORT
worktree: D:\wt\AIDLC\T1-AMBITION-PLAN-REPORT
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/scenarios/ambition-plan-report.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T1-AMBITION-PLAN-REPORT.md
  - specs/tasks/T1-AMBITION-PLAN-REPORT.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-plan-report.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc report` shall accept `--assessment <file>`, read that file as JSON and pass the value to the controller as `data.assessment`.
  - R2. IF the `--assessment` file is absent, is a directory or does not hold JSON, THEN `aidlc report` shall exit 1 with a message that names the file, before the controller is called.
  - R3. WHEN `decideReport` handles `plan-produced` for an enrolled goal, it shall validate `data.assessment` with `validateAmbitionAssessment` against the goal id, generation, revision and the request text of the last revision.
  - R4. IF that validation fails, THEN the report shall throw `plan-produced needs a valid ambition assessment (--assessment <file>; form in docs/OPERATIONS.md, Ambition assessment)` followed by `: ` and the problems joined by `; `, and shall write nothing.
  - R5. The R4 refusal shall come after the refusals that `plan-produced` has on main, so a report that main refuses keeps its message.
  - R6. WHEN the validation passes, the `PLAN_INVOKED` event of the report shall hold the validated assessment under `assessment`.
  - R7. WHEN the goal is not enrolled, a `plan-produced` report shall behave as on main, and its `PLAN_INVOKED` event shall hold no `assessment` key.
  - R8. `docs/OPERATIONS.md` shall gain a section `Ambition assessment` that states (a) which goals are enrolled, (b) that `plan-produced` of an enrolled goal needs `--assessment <file>`, (c) each field of the form, (d) rules V1 to V11 in one line each, (e) that the check is structural and what it does not prove, (f) the refusal and that it writes nothing, (g) that `PLAN_INVOKED` holds the accepted assessment.
  - R9. `docs/ARCHITECTURE.md` shall state that `decideReport` validates the assessment of an enrolled goal before any mutation, in both of its passes.
  - R10. `changelog.d/T1-AMBITION-PLAN-REPORT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/scenarios/ambition-plan-report.test.ts`, `makeFixture` with a window that holds the fixture clock, a T1 goal in PLAN. `plan-produced` with a `planRef` and no assessment throws the R4 text with a `V1` problem; the stored goal record deep-equals the record before, and `fx.events` has no new event. Fails on main, where the report passes. [R3] [R4]
  - 2. Same file. With a valid assessment (empty `types`, a `noneReason`, one `preserved` quote of the request), the goal is in CARDS, and the `PLAN_INVOKED` event holds `assessment` deep-equal to the input beside `planRef` and `invocation`. Fails on main. [R6]
  - 3. Same file, one test per row, each refused with the named rule and no write; the valid assessment with `revision` plus 1 (`V2`), with the hash of another text (`V2`), with four targets (`V6`). After `aidlc goal amend` gives the goal a new request text, the assessment that was valid before is refused with `V2`, and one bound to the new revision and text passes. [R3] [R4]
  - 4. Same file. An enrolled goal that reports `plan-produced` without `planRef` and without an assessment gets `plan-produced requires data.planRef`, and a report with a stale generation gets the stale-report message, both as on main. [R5]
  - 5. Same file, one test per fixture; no window, a window whose `until` equals the fixture clock, a window whose `from` is one millisecond after it. `plan-produced` without an assessment passes, and with a valid or an invalid `data.assessment` it passes too; no `PLAN_INVOKED` event has an `assessment` key. [R7]
  - 6. Same file, through `runCliInProcess` on an enrolled goal. `--assessment` that names a missing file, a directory, and a file holding `{` each exit 1 with the file name on stderr and leave the goal in PLAN; a file with the valid assessment moves the goal to CARDS. A relative path resolves against the invocation directory. Fails on main, which refuses the unknown option. [R1] [R2]
  - 7. Reviewer-verified against the diff. The validation is inside `decideReport`, so it runs before the goal update and on the record read inside it; `plan-failed` and every other result are unchanged; the docs state R8 (a) to (g) and R9; the fragment states the deliverable in one line. [R3] [R8] [R9] [R10]
depends_on: [T1-AMBITION-ASSESSMENT-RULES, T0-AMBITION-EXPERIMENT-CONFIG]
budget: 150
tdd: true
sweep: "Main c48dc4d7. `decideReport` (`src/loop/controller.ts:705`) has two callers, `:667` before the goal update and `:671` inside it, so a check placed in it runs in both. `plan-produced` (`:726`) refuses a missing `planRef` first; generation and terminal refusals come before the switch (`:718` to `:720`). `git grep -l plan-produced -- tests` lists eleven files, including `_harness.ts`; none contains an `ambitionExperiment` configuration. The existing unenrolled paths must pass unchanged, and `goal-owed.test.ts` and `goal-update.test.ts` are in the DoD. The report adds no write and reorders none, so the fault-point coverage record does not change. `src/cli/main.ts:655` to `:687` holds the `report` command; `parseData` (`:258`) is the pattern for a JSON refusal. Other open cards on these files (`aidlc cards impact`, 2026-12-09), none ordered with this card: T0-RELEASE-DEADLINE-EXTEND changes `src/loop/controller.ts`, `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`; T1-R3-PANEL changes the two documents; T0-AGENT-GIT-READONLY, T0-AUTHORIZE-OWNER-ONLY, T0-REVIEW-DIM6-SPECIAL-CASE, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON and T1-REVIEW-POLICY-PIN change `docs/OPERATIONS.md`."
forbid: [network, credentials]
non_goals:
  - "`cards-projected`; card T1-AMBITION-PROJECTION-REPORT adds its check and the acceptance references"
  - "`plan-failed`, `intent-accepted`, `revision`, `resume` and the goal commands `amend`, `repair` and `resume`; none takes an assessment"
  - "the instruction text in directives; card T0-AMBITION-PLANNING-TEXT"
  - "a `--assessment` value given with a report of another result; the value travels in `data` and no other result reads it"
  - "a size limit on the assessment file; the validator bounds the targets, and the file is read whole"
  - "a field on the goal record; the journal event is the only place that holds the accepted assessment"
hygiene: "Estimate. controller.ts 16 lines, main.ts 10, test 85, OPERATIONS.md 26, ARCHITECTURE.md 2, changelog 1; total 140. Budget 150. Lesson 2026-11-30 T0-EXEC-CMD-ARGV asks for a new refusal before every earlier return where its requirement names that order; here R5 names the opposite order, and item 4 tests the combination. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T1-AMBITION-PLAN-REPORT

## Deliverable
A goal created inside the experiment window cannot report `plan-produced` without a valid ambition assessment, and the accepted assessment is in the journal.

## Context
Plan `plans/ambition-step.md`, section 6. The owner's brief: "Where the step must run every time, a code check enforces it at intake or plan, not on a card run." The check is in `decideReport`, which a report runs twice: once before the goal update and once on the record read inside it. A revision that lands between the two therefore meets rule V2 on the second pass.

The binding of an assessment: `goalId` is `goal.id`, `generation` is `goal.generation`, `revision` is `goal.revision`, and `requestHash` is the lowercase hex SHA-256 of `goal.revisions[last].request.text`.

Enrollment: `ambitionEnrolled(this.config, goal.createdAt)` (card T0-AMBITION-EXPERIMENT-CONFIG).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ambition-plan-report.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass; the two existing scenario files pass unchanged.

## PR summary
### What
`plan-produced` of an enrolled goal needs a valid ambition assessment. `aidlc report` gains `--assessment <file>`.

### Why / Intent
The ambition step is enforced by code at plan acceptance, in place of a prose rule.

### How / Behaviour
`decideReport` validates before any mutation and puts the accepted assessment into `PLAN_INVOKED`. An unenrolled goal behaves as before.

### System impact
None while no configuration holds the window.

### Security
The assessment is data. It changes no budget, allowance, deadline or permission.

### Tests and review
`tests/scenarios/ambition-plan-report.test.ts`.

### Risk
Medium. The change is on the report path of every goal; item 5 covers the unenrolled path.

### Ownership
Loop controller and CLI.

### Docs
`docs/OPERATIONS.md`, Ambition assessment. `docs/ARCHITECTURE.md`.

## Attempt evidence
Base d51840fb (main after T0-RESUME-GATES), Node 22, Windows 11. RED commit ccab5235 (test only): 7 of 11 tests fail; acceptance 6 fails with `unknown option '--assessment'`.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/scenarios/ambition-plan-report.test.ts` | RED at ccab5235: no exception. GREEN: ok |
| 2 | `acceptance 2` of the same file | RED at ccab5235: no `assessment` in `PLAN_INVOKED`. GREEN: ok |
| 3 | the four `acceptance 3` tests of the same file (revision plus 1, another hash, four targets, after `aidlc goal amend` through `runCliInProcess`) | RED at ccab5235: no exception. GREEN: ok |
| 4 | `acceptance 4` of the same file | pass on main and after the change |
| 5 | the three `acceptance 5` tests of the same file, each with no, a valid and an invalid assessment | pass on main and after the change |
| 6 | `acceptance 6` of the same file, through `runCliInProcess` from a subdirectory of a git checkout, and from the checkout root with `-C` that subdirectory | RED at ccab5235: unknown option. GREEN: ok |
| 7 | `decideReport` in `src/loop/controller.ts`; `docs/OPERATIONS.md` Ambition assessment; `docs/ARCHITECTURE.md` report results paragraph; `changelog.d/T1-AMBITION-PLAN-REPORT.md`, one line; `changelog-fragments.test.ts` | reviewer item; fragment test pass |

R3 decision 1 (block, F1): acceptance 3 called the controller's `revision` report, not `aidlc goal amend`. Repair: the test runs `goal amend` through `runCliInProcess` and reads the stored goal.
R3 decision 2 passed on 5ae83474; its second pass blocked (F1): `--assessment` ignored `-C`. Repair: the CLI resolves the file with `fileArg`, and acceptance 6 adds a `-C` row whose file exists only in the caller's directory.

DoD at d2a296b1: exit 0; typecheck and check:tree 459 pass, 0 fail; card tests 55 pass, 0 fail.
The 12 test files that report `plan-produced` (`git grep -l plan-produced -- tests`): 171 pass, 0 fail. `tests/surface/*.test.ts` at the first candidate: 2,861 pass; the one failure (real clock read in the test) is fixed.

Size: 148 lines added plus deleted outside this card file (test 107, OPERATIONS.md 21, controller.ts 12, main.ts 5, ARCHITECTURE.md 2, changelog 1); budget 150.

Guard sweep (each loosened form applied alone; `ambition-plan-report.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| enrolled-only scope: `if (ambitionEnrolled(...))` | `if (true)` | the three acceptance 5 tests fail |
| refusal: `if (!checked.ok) throw` | never throws | acceptance 1 and the four acceptance 3 tests fail |
| binding revision `goal.revision` | `0` | acceptance 3 (after `goal amend`) fails |
| request text of the last revision | text of the first revision | acceptance 3 (after `goal amend`) fails |
| `PLAN_INVOKED` holds `assessment` only when enrolled | `assessment: d['assessment']` always | the three acceptance 5 tests fail |
| refusal order: after the stale-generation refusal | check before it | acceptance 4 fails (and acceptance 3 rows) |
| refusal order: after the planRef refusal | check before it | acceptance 4 fails (and acceptance 3 rows) |
| plan-produced-only scope | the same check also for every other result | acceptance 3 (after `goal amend`) fails: the `revision` report is refused |
| CLI refusal: `fail(...)` on a read or parse error | error passes, `data.assessment` undefined | acceptance 6 fails (stderr does not name the file) |
| CLI path: `fileArg(o.assessment, '--assessment')`, against the `-C` directory when given | `path.resolve(o.assessment)`, which ignores `-C` | acceptance 6 fails (the `-C` row reads the caller's file) |
| the same | resolved against the parent of the process directory | acceptance 6 fails |
| CLI `o.assessment !== undefined` | `if (o.assessment)` | equivalent: only `--assessment ""` differs, and both forms exit 1 and write nothing; the original refuses the directory, the loosened form gets the controller's V1 refusal |
