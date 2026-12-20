---
id: T0-CLI-LIMIT-HOURS-VALIDATION
title: "`aidlc goal new` refuses a `--limit-hours` that is blank or below 1 ms or not finite, before it writes a goal (issue 1298)"
status: todo
branch: T0-CLI-LIMIT-HOURS-VALIDATION
worktree: D:\wt\AIDLC\T0-CLI-LIMIT-HOURS-VALIDATION
allow_paths:
  - src/cli/main.ts
  - tests/surface/goal-limit-hours.test.ts
  - README.md
  - changelog.d/T0-CLI-LIMIT-HOURS-VALIDATION.md
  - specs/tasks/T0-CLI-LIMIT-HOURS-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/goal-limit-hours.test.ts tests/scenarios/goal-card-reason.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `aidlc goal new` gets a `--limit-hours` that is blank, or whose value in milliseconds is below 1 or not finite, THEN it shall exit 1 before it writes a goal, lease or journal record, printing `goal new: --limit-hours must be a positive number of hours, at least 1 ms, not <JSON value>`.
  - R2. WHEN `aidlc goal new` gets no `--limit-hours`, or one whose value in milliseconds is finite and at least 1, it shall pass the limit to `createGoal` as on d60e6be9.
  - R3. The Limits section of `README.md` shall state (a) `--limit-hours` takes a positive number of hours of at least 1 ms; (b) `aidlc goal new` refuses any other value, a blank one included; (c) a refused value writes no goal.
  - R4. `changelog.d/T0-CLI-LIMIT-HOURS-VALIDATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New file `tests/surface/goal-limit-hours.test.ts`, test `T0-CLI-LIMIT-HOURS-VALIDATION acceptance 1`: each refused row of the Test cases table exits 1 with the R1 text, empty stdout and an empty state directory. RED: row `""` exits 0 and writes `board`, `goals`, `journal` and `leases`. [R1] [dod arm 2]
  - 2. Same file, acceptance 2: each control row of the table exits 0 with its goal limit; it passes on the base too. [R2] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed. [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2]
  - 5. Reviewer-verified against the diff: the check runs before `ctx`, and `createGoal` receives the checked number; R3 and R4 hold. [R1] [R3] [R4] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-EVAL-THRESHOLD-VALIDATION]
budget: 55
tdd: true
diagnosis:
  root_cause: "`goal new` passes `o.limitHours ? Number(o.limitHours) * 3600 * 1000 : undefined` to `createGoal` unchecked (src/cli/main.ts:518 on d60e6be9). A blank value reads as absent. `computeGoalDeadlines` (src/core/deadlines.ts:33) ignores NaN and nonpositive limits, so `oops`, `0` and `-1` get the built-in limit. A limit below 1 ms gives a goal whose deadline is its start."
  same_class: "`git grep -n userLimitMs d60e6be9 -- src`: main.ts:518 is the only conversion of a CLI value. The project `userLimitMs` is a positive integer by its zod schema (src/config.ts:149). Issue 1303 (T0-EVAL-THRESHOLD-VALIDATION) checks `evals run --threshold`, and issue 1300 checks `init --ship-path`."
forbid: [network]
non_goals:
  - "the precedence of the request limit and the project `userLimitMs`: issue 1295 (T0-GOAL-LIMIT-PRECEDENCE) changes it in `src/loop/controller.ts`"
  - "limit checks in `createGoal` or `computeGoalDeadlines`: the library still ignores a NaN, zero or negative limit"
  - "a numeric-option parser shared with `--threshold` (issue 1303), `--trials` or another option"
hygiene: "Prototype on d60e6be9 with the T0-EVAL-THRESHOLD-VALIDATION prototype: 44 lines (main.ts 5, goal-limit-hours.test.ts 36, README.md 2, fragment 1, counted as added plus deleted). Budget 55 is 125% of 44."
doc_sync: "README.md line 105, Limits: two sentences at the end of the paragraph. README.md is the only document that names `--limit-hours`. The intake paragraphs of docs/OPERATIONS.md (lines 158 and 160) do not name it and stay."
---

# T0-CLI-LIMIT-HOURS-VALIDATION

Issue: 1298

## Deliverable
`aidlc goal new` refuses a `--limit-hours` that is blank, or whose value in milliseconds is below 1 or not finite. It exits 1 before it writes a goal, lease or journal record.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1298 was filed at 09:25Z under the owner's account by another session, so it is a new issue under that delegation. The orchestrator asked Codex for a solution, and Codex's solution is the decision: class READY, this card, 80-99 lines, dispatch 5. Codex checks a given `--limit-hours` with `!== undefined` before the controller and `createGoal`. It refuses blank, nonnumeric, nonfinite, nonpositive and sub-millisecond values, and names `--limit-hours` in the error. It adds `tests/surface/goal-limit-hours.test.ts` on the existing CLI harness. It leaves the library and the precedence of issue 1295 alone. Codex found no owner question.

## Design
The action of `goal new` computes `Number(o.limitHours) * 3600 * 1000` before `ctx(g())`. It fails when the option is given and `!(ms >= 1 && ms < Infinity)`. That one condition refuses `Number('')` and `Number(' ')`, which are 0, and NaN, both infinities and an overflow such as `1e308` hours. `createGoal` receives the checked number, or `undefined` without the option. Unlike T0-EVAL-THRESHOLD-VALIDATION, no blank check is needed, since a blank reads as 0. Any text whose milliseconds are finite and at least 1 is accepted, such as ` 0.5 ` and `5e-1`. A value of at least 1 ms is passed unrounded, as on d60e6be9.

## Test cases
Each row runs `goal new "write release notes" --size T1 --json` through `runCliInProcess`. Each row has a new repository and state directory. `aidlc.config.json` sets `userLimitMs` to 1 h, and the built-in arc limit is 12 h. The goal limit is `goalDeadline` minus `createdAt` in the goal record. `\t\n` is a tab and a line feed.

| Item | `--limit-hours` | Exit | Goal limit | State | Base |
|---|---|---|---|---|---|
| 1 | `""` | 1, R1 text | none | empty | exit 0, 1 h |
| 1 | `" "` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `"\t\n"` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `oops` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `0` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `-1` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `NaN` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `Infinity` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `-Infinity` | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `1e308` (Infinity ms) | 1, R1 text | none | empty | exit 0, 12 h |
| 1 | `2.5e-7` (0.9 ms) | 1, R1 text | none | empty | exit 0, 0 ms |
| 2 | absent | 0 | 1 h | written | same |
| 2 | `0.5` | 0 | 30 min | written | same |
| 2 | `" 0.5 "` | 0 | 30 min | written | same |
| 2 | `5e-1` | 0 | 30 min | written | same |
| 2 | `2.777777777777778e-7` (exactly 1 ms) | 0 | 1 ms | written | same |

Each control limit is at most the project limit, so item 2 holds before and after T0-GOAL-LIMIT-PRECEDENCE.

## RED
The new test calls the existing `src/cli/main.ts` through `runCliInProcess` (`tests/infra/cli-inprocess.ts`), as `tests/scenarios/goal-card-reason.test.ts` does. It imports no new module, so no stand-in is needed. On the base, d60e6be9 with or without the T0-EVAL-THRESHOLD-VALIDATION change, the CLI creates the goal. Item 1 then fails at its `deepEqual` on the first row: exit 0, a written state directory and a goal on stdout. Item 2 passes on the base.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | presence read by truthiness, as on the base | item 1, row `""` |
| M2 | `ms > 0` for `ms >= 1` | item 1, row `2.5e-7` |
| M3 | no `ms < Infinity` | item 1, row `Infinity` |
| M4 | positive hours only | item 1, row `Infinity` |
| M5 | the bounds as `ms < 1` or `ms === Infinity`, which let NaN through | item 1, row `oops` |
| M6 | the check moved after `createGoal` | item 1, row `""` (state written) |
| M7 | NaN passed to `createGoal` without the option | item 2, row absent (12 h) |
| M8 | at least 1 h | item 2, row `0.5` |
| M9 | at least 1 s | item 2, row `2.777777777777778e-7` |
| M10 | `ms > 1` for `ms >= 1` | item 2, row `2.777777777777778e-7` |

## Order with other cards
This card depends on T0-EVAL-THRESHOLD-VALIDATION (issue 1303): both change `src/cli/main.ts`, in different actions. T0-INIT-SHIP-PATH-VALIDATION (issue 1300) changes the same file and runs after both. This card shares no file with T0-GOAL-LIMIT-PRECEDENCE (issue 1295), which changes `src/loop/controller.ts`, its scenario test, `docs/ARCHITECTURE.md` and `docs/OPERATIONS.md`. Each defect survives a fix of the other, as Codex found.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 44 lines. That leaves 55 lines for run records and R3 repairs, or 44 at the budget of 55. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/goal-limit-hours.test.ts tests/scenarios/goal-card-reason.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on the base item 1 fails at its first row.

## Draft evidence
In `_local/orch-2026-12-19/issue-1298/`, on d60e6be9 with the T0-EVAL-THRESHOLD-VALIDATION prototype staged: `red.txt` (item 1 fails at row `""`, item 2 passes), `green.txt`, `dod.txt`, `mutants.txt` (M1 to M10, run by `scripts/mutants.mjs` from `mutants.json`), `rows.txt` (every row on the base and on the prototype, by `scripts/rows.mjs`), `validate.txt`, `impact.txt` and `proto.diff` (this card's change alone).

## PR summary
### What
`aidlc goal new` now refuses a blank, nonnumeric, nonpositive, infinite or sub-millisecond `--limit-hours`. Before: `--limit-hours oops` created a goal with the 12 h default. Now it exits 1 and writes no goal.
### Why / Intent
Issue 1298: an invalid limit was ignored without a message, so a goal ran with a time budget the user did not ask for.
### How / Behaviour
The `goal new` action in `src/cli/main.ts` converts the hours to milliseconds before `ctx`. A given value outside 1 ms to finite fails with the R1 message. `createGoal` gets the checked number.
### System impact
CLI/API/state compatibility: an invalid `--limit-hours` now exits 1. Values such as ` 0.5 ` and `5e-1` stay accepted.
Performance and resource lifetime: Not applicable: one comparison before intake.
Concurrency and locking: Not applicable: the check runs before any state or lease.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: the `--limit-hours` text, now checked; the message prints it as JSON.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/goal-limit-hours.test.ts` acceptance 1 runs eleven refused rows in process and checks the state directory stays empty. Acceptance 2 runs five control rows. Mutants M1 to M10 each fail the item the card names.
Failure cases: blank, whitespace, `oops`, `0`, `-1`, `NaN`, both infinities, `1e308` and 0.9 ms.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: a script that passed a bad limit now fails instead of getting the default limit.
Failure and detection: exit 1 and the R1 message on stderr.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-CLI-LIMIT-HOURS-VALIDATION, goal g-20261220133516-3fe972, issue 1298.
### Docs
`README.md`, Limits, and `changelog.d/T0-CLI-LIMIT-HOURS-VALIDATION.md`.

## Attempt evidence
RED on 6bedfbad (tests only, base 4575cddc): acceptance 1 fails at its `deepEqual` on row `""`: exit 0, state `board`, `goals`, `journal`, `leases`. Acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CLI-LIMIT-HOURS-VALIDATION acceptance 1`, eleven rows | pass |
| 2 | `T0-CLI-LIMIT-HOURS-VALIDATION acceptance 2`, five rows | pass |
| 3 | DoD files pass; the RED commit adds test lines only | pass |
| 4 | M1-M10 applied alone each fail the named item and row | pass |
| 5 | check before `ctx(g())`; `createGoal` gets `limitMs`; R3, R4 | reviewer |
| 6 | `npm run typecheck` in the DoD | pass |

Guard sweep: presence check (M1, M7), lower bound (M2, M8, M9, M10), finite bound (M3, M4), NaN refusal (M5), place (M6). No equivalent mutant.
