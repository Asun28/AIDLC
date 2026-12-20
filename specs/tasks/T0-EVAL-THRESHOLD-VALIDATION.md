---
id: T0-EVAL-THRESHOLD-VALIDATION
title: "A gated `aidlc evals run` refuses a `--threshold` that is blank or not a number from 0 to 1 before any case runs (issue 1303)"
status: todo
branch: T0-EVAL-THRESHOLD-VALIDATION
worktree: D:\wt\AIDLC\T0-EVAL-THRESHOLD-VALIDATION
allow_paths:
  - src/cli/main.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-EVAL-THRESHOLD-VALIDATION.md
  - specs/tasks/T0-EVAL-THRESHOLD-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a run without `--trials` and `--variant` gets a `--threshold` that is blank or not a number from 0 to 1, THEN `aidlc evals run` shall exit 1 before it reads a case, printing `evals run: --threshold must be a number from 0 to 1, not <JSON value>`.
  - R2. WHEN a run without `--trials` and `--variant` gets no `--threshold`, or a nonblank one whose `Number` value is from 0 to 1, `aidlc evals run` shall gate the suite on that value as on d60e6be9.
  - R3. WHEN a run has `--trials` or `--variant`, `aidlc evals run` shall ignore `--threshold`, as on d60e6be9.
  - R4. The Evals section of `docs/OPERATIONS.md` shall state (a) without `--trials` or `--variant`, `--threshold` takes a number from 0 to 1; (b) any other value, a blank one included, exits 1 before a case is read; (c) the message names `--threshold` and the range; (d) this card.
  - R5. `changelog.d/T0-EVAL-THRESHOLD-VALIDATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, new test `T0-EVAL-THRESHOLD-VALIDATION acceptance 1`: each refused row of the Test cases table exits 1 with the R1 text, empty stdout, no marker and no `MockProvider` call. RED on d60e6be9: row `""` exits 0 with gate `pass`. [R1] [dod arm 2]
  - 2. Same file, acceptance 2: each control row of the table gets its exit code, JSON `threshold` and marker, and the `--variant` row 4 `MockProvider` calls; it passes on d60e6be9 too. [R2] [R3] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed, T1-EVAL-VARIANT acceptance 3 and 4 included. [R2] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the check runs before `ctx`, and `runSuite` receives the checked number; R4 and R5 hold. [R1] [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 55
tdd: true
diagnosis:
  root_cause: "`evals run` passes `Number(o.threshold)` to `runSuite` unchecked (src/cli/main.ts:1846 on d60e6be9). `Number('')` and `Number(' ')` are 0, so `passRate >= threshold` (src/evals/runner.ts:446) passes any suite with a case. A negative value passes it too."
  same_class: "`git grep -n Number(o\\. d60e6be9 -- src/cli/main.ts`: `evals run --trials` is checked before `ctx` (:1816), and `review bench run` checks `--trials` and `--rounds` (:1502-1503). Issue 1298 owns `goal new --limit-hours` (:518), and issue 1300 owns `init --ship-path`."
forbid: [network]
non_goals:
  - "a check of `--threshold` on a `--trials` or `--variant` run: those runs have no gate and ignore the value, as before"
  - "input checks in `runSuite`: the library gates on the number it is given, as before"
  - "a numeric-option parser shared with `--trials`, `--limit-hours` (issue 1298) or another option"
hygiene: "Prototype on d60e6be9: 42 lines (main.ts 5, evals.test.ts 34, OPERATIONS.md 2, fragment 1, counted as added plus deleted). Budget 55 is about 130% of 42. `command-lines.test.ts`, which runs `evals run` lines, passed (12 tests)."
doc_sync: "docs/OPERATIONS.md line 884, Evals: three sentences after `The gate fails (exit 1) below the threshold.` README.md, templates/evals/README.md and templates/CLAUDE.aidlc.md show `--threshold 0.9`, which stays valid."
---

# T0-EVAL-THRESHOLD-VALIDATION

Issue: 1303

## Deliverable
A gated `aidlc evals run` refuses a `--threshold` that is blank or not a number from 0 to 1. It exits 1 before any case runs. A run is gated when it has neither `--trials` nor `--variant`.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1303 was filed at 09:28Z under the owner's account by another session, so it is a new issue under that delegation. The orchestrator asked Codex for a solution, and Codex's solution is the decision: class READY, this card, 60-85 lines, dispatch 1. Codex checks the threshold of a gated run before `ctx`, case loading and provider creation. It refuses whitespace-only, nonfinite and out-of-range values and passes the checked number to `runSuite`. It leaves `--trials` and `--variant` runs alone and shares no numeric parser with issues 1298 and 1300. Codex found no owner question.

## Design
The action of `evals run` computes `Number(o.threshold)` after the existing option checks and before `ctx(g())`. The check applies only when neither `--trials` nor `--variant` is given. It then fails when the text has no non-space character, or when the number is not from 0 to 1. `!(n >= 0 && n <= 1)` also refuses NaN and both infinities. `runSuite` receives the checked number. Any nonblank text that `Number` reads as a number from 0 to 1 is accepted, such as ` 0.5 `, `1e-1` and `0x1`. `src/evals/runner.ts` does not change.

## Test cases
Each row runs `evals run --json` through `runCliInProcess` in a new fixture from `setup()`. `mock.method` counts calls of `MockProvider.prototype.complete`. Case `ran` has one `command` check that writes a marker file outside the fixture and passes. Case `missing` has one `contains` check that fails. The pass rate is 0.5. The marker path is absolute, so a run in a temporary checkout writes it too. `\t\n` is a tab and a line feed.

| Item | Options | Exit | JSON `threshold` | Marker | Calls | d60e6be9 |
|---|---|---|---|---|---|---|
| 1 | `--skip-model --threshold ""` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 1 | `--skip-model --threshold " "` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 1 | `--skip-model --threshold "\t\n"` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 1 | `--skip-model --threshold -1` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 1 | `--skip-model --threshold 1.5` | 1, R1 text | none | no | 0 | exit 1, gate fail |
| 1 | `--skip-model --threshold wrong` | 1, R1 text | none | no | 0 | exit 1, `threshold` null |
| 1 | `--skip-model --threshold Infinity` | 1, R1 text | none | no | 0 | exit 1, `threshold` null |
| 1 | `--skip-model --threshold -Infinity` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 1 | `--provider=mock --threshold ""` | 1, R1 text | none | no | 0 | exit 0, gate pass |
| 2 | `--skip-model --threshold 0` | 0 | 0 | yes | not read | same |
| 2 | `--skip-model --threshold 0.5` | 0 | 0.5 | yes | not read | same |
| 2 | `--skip-model --threshold " 0.5 "` | 0 | 0.5 | yes | not read | same |
| 2 | `--skip-model --threshold 1e-1` | 0 | 0.1 | yes | not read | same |
| 2 | `--skip-model --threshold 0x1` | 1 | 1 | yes | not read | same |
| 2 | `--skip-model --threshold 1` | 1 | 1 | yes | not read | same |
| 2 | `--skip-model` | 1 | 0.9 | yes | not read | same |
| 2 | `--skip-model --trials 1 --threshold -1` | 0 | none | yes | not read | same |
| 2 | `--provider=mock --variant HEAD --threshold -1` | 0 | not read | yes | 4 | same |

Item 2 asserts the calls of the `--variant` row only. The four calls of that row show that the counter sees a provider call.

## RED
Both tests call the existing `src/cli/main.ts` through `runCliInProcess` (`tests/infra/cli-inprocess.ts`), as `tests/surface/evals-exit.test.ts` does. They import no new module, so no stand-in is needed. On d60e6be9 the CLI runs, and item 1 fails at its `deepEqual` on the first row: exit 0, gate `pass`, marker written. Item 2 passes on d60e6be9, since its rows keep the behaviour of the base.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | no blank check | item 1, row `""` |
| M2 | blank means empty only (`length === 0`) | item 1, row `" "` |
| M3 | no lower bound | item 1, row `-1` |
| M4 | no upper bound | item 1, row `1.5` |
| M5 | the bounds as `n < 0` or `n > 1`, which let NaN through | item 1, row `wrong` |
| M6 | `> 0` for `>= 0` | item 2, row `0` |
| M7 | `< 1` for `<= 1` | item 2, row `0x1` |
| M8 | `--trials` runs checked too | item 2, row `--trials 1` |
| M9 | `--variant` runs checked too | item 2, row `--variant HEAD` |
| M10 | the check moved after `runSuite` | item 1, row `""` (marker written) |
| M11 | model-backed runs not checked | item 1, row `--provider=mock ""` (2 calls) |

## Order with other cards
Codex's order puts this card first among the issue 1300-1306 cards. T0-CLI-LIMIT-HOURS-VALIDATION (issue 1298) and T0-INIT-SHIP-PATH-VALIDATION (issue 1300) also change `src/cli/main.ts`, so they run after this card. The hunks differ: this card changes the `evals run` action only. T0-GOAL-LIMIT-PRECEDENCE (issue 1295) and the issue 1116 cards change other sections of `docs/OPERATIONS.md`, so the orchestrator serializes them on that file.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 42 lines. That leaves 57 lines for run records and R3 repairs, or 44 at the budget of 55. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on d60e6be9 item 1 fails at its first row.

## Draft evidence
In `_local/orch-2026-12-19/issue-1303/` on d60e6be9: `red.txt` (item 1 fails at row `""`, item 2 passes), `green.txt`, `dod.txt`, `mutants.txt` (M1 to M11, run by `scripts/mutants.mjs` from `mutants.json`), `rows.txt` (every row on d60e6be9 and on the prototype, by `scripts/rows.mjs`, without call counts), `validate.txt`, `impact.txt` and `proto.diff`.

## PR summary
### What
A gated `aidlc evals run` now refuses a blank, nonnumeric, infinite or out-of-range `--threshold`. Before: `--skip-model --threshold ""` on a half-failing suite exited 0 with gate `pass`. Now it exits 1 with `evals run: --threshold must be a number from 0 to 1, not ""`.
### Why / Intent
Issue 1303: `Number('')` is 0, so a blank or negative threshold passed any suite. A numeric parser shared with other options was not taken; issues 1298 and 1300 own those options.
### How / Behaviour
The `evals run` action in `src/cli/main.ts` checks the value before `ctx`, so no case, context or provider runs. It applies only without `--trials` and `--variant`, and `runSuite` gets the checked number.
### System impact
CLI/API/state compatibility: a gated run with a threshold outside 0 to 1 now exits 1. Values such as ` 0.5 `, `1e-1` and `0x1` stay accepted.
Performance and resource lifetime: Not applicable: one comparison before the run.
Concurrency and locking: Not applicable: no lock or state.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: the `--threshold` text, now checked; the message prints it as JSON.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/evals.test.ts` acceptance 1 runs nine refused rows in process and counts provider calls. Acceptance 2 runs nine control rows. Mutants M1 to M11 each fail the item the card names.
Failure cases: blank, whitespace, negative, above 1, `wrong`, both infinities and a model-backed blank value.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: a script that passed a bad threshold now fails instead of passing a failing suite.
Failure and detection: exit 1 and the R1 message on stderr.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-EVAL-THRESHOLD-VALIDATION, goal g-20261220124429-7125f4, issue 1303.
### Docs
`docs/OPERATIONS.md`, Evals, and `changelog.d/T0-EVAL-THRESHOLD-VALIDATION.md`.

## Attempt evidence
RED on 0ae2786b (tests only, base 34c1f497): acceptance 1 fails at its `deepEqual` on row `--skip-model ""`: exit 0, marker written. Acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-EVAL-THRESHOLD-VALIDATION acceptance 1`, nine rows | pass |
| 2 | `T0-EVAL-THRESHOLD-VALIDATION acceptance 2`, nine rows | pass |
| 3 | DoD 91 of 91; the RED commit adds test lines only | pass |
| 4 | M1-M11 applied alone each fail the named item and row | pass |
| 5 | check before `ctx(g())`; `runSuite` gets `threshold`; R4, R5 | reviewer |
| 6 | `npm run typecheck` in the DoD | pass |

Guard sweep: blank check (M1, M2), lower and upper bound (M3, M4, M6, M7), NaN refusal (M5), `--trials` and `--variant` scope (M8, M9), place (M10), model runs (M11). No equivalent mutant.
