---
id: T0-EVAL-PATTERN-PREFLIGHT
title: "`aidlc evals run` refuses an invalid check `pattern` when the cases load, before any checkout, model call or check (issue 1197)"
status: todo
branch: T0-EVAL-PATTERN-PREFLIGHT
worktree: D:\wt\AIDLC\T0-EVAL-PATTERN-PREFLIGHT
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - evals/README.md
  - templates/evals/README.md
  - changelog.d/T0-EVAL-PATTERN-PREFLIGHT.md
  - specs/tasks/T0-EVAL-PATTERN-PREFLIGHT.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a check of a case file that `loadEvals` reads has a `pattern` that `RegExp` refuses with the flags `runChecks` scores that check with, THEN `loadEvals` shall throw and return no case.
  - R2. The R1 error shall read `eval case file <file>, case <id>, check <n> (<type>): <reason>`, with `<file>` and `<id>` as JSON strings, `<n>` the check's position counted from 1 and `<reason>` the `RegExp` error message.
  - R3. WHEN `aidlc evals run` meets the R1 error, it shall exit 1 with the message on stderr and nothing on stdout, before any temporary checkout, provider call or check, also with `--skip-model` or `--trials`.
  - R4. `runChecks` shall score each pattern with the flags it uses on abc7afb2: `m` for `output-matches`, `ran-command` and `not-ran-command`; for `not-wrote-path`, `i` on Windows and none elsewhere.
  - R5. `evals/README.md` and `templates/evals/README.md` shall state (a) an invalid `pattern` is refused when the cases load; (b) before any case runs; (c) the message names the file, case id, check number and type.
  - R6. `changelog.d/T0-EVAL-PATTERN-PREFLIGHT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, test `T0-EVAL-PATTERN-PREFLIGHT acceptance 1`. One row per check type puts an invalid pattern in `b.json` after a valid `a.json`, at check 1, 2, 3 and 2. `loadEvals` throws the R2 message exactly, its reason taken from `RegExp` with that type's flags. A valid case with `^second$` and `^npm test$` passes both checks on multiline text and command. RED on abc7afb2: `Missing expected exception: output-matches`. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, acceptance 2. A valid `a.json` has a command check that writes a marker file, and `b.json` has the pattern `[`. `runSuite(loadEvals(dir))` rejects naming `b.json` after 0 provider calls. `aidlc evals run` with `--provider mock`, `--skip-model` and `--provider mock --trials 1` each exits 1 naming `b.json`, with empty stdout and no marker. RED on abc7afb2: the suite rejects with the bare `RegExp` error. [R1] [R3] [dod arm 2]
  - 3. Reviewer-verified against src/cli/main.ts, which the card does not change: `loadEvals` (:1827) runs before `runTrials` (:1839) and `runSuite` (:1846) in every mode. Only those two call `runEval` (src/evals/runner.ts:414, :540), and only `runEval` opens a temporary checkout (:163). So no checkout starts after the R1 error. [R3]
  - 4. Every existing test of the DoD files passes with no line changed. Among them are the `loadEvals` tests, T1-EVAL-TRANSCRIPT-2 acceptance 2, T0-EVAL-DUPLICATE-ID acceptance 3 and the agent cases of `eval-transcripts.test.ts`. [R1] [R4] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant alone fails item 1: no preflight; a preflight of `output-matches` alone, of the tool-call checks alone, of the first check alone or without the flags; a zero-based number; no file or no reason in the message; `patternOf` without `m`, or without `i` on Windows; `output-matches` or `ran-command` scored without `m`. No preflight also fails item 2. [R1] [R2] [R4]
  - 6. Reviewer-verified against the diff: the bullet meets R5 in both READMEs, and the fragment meets R6. [R5] [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-EVAL-TRIAL-HEAD-PIN]
budget: 60
tdd: true
diagnosis:
  root_cause: "`EvalCheck` types each `pattern` as a plain string (src/evals/runner.ts:24, :31, :33, :35 on abc7afb2). `loadEvals` (:104) does not compile it. `runChecks` compiles it only when it scores the case (:255, :284, :289), after the checkout and the provider call."
  same_class: "`git grep -n 'new RegExp(' abc7afb2 -- src`: src/delivery/ops.ts compiles its binding patterns when the file loads (:26-36). The other sites compile constants or escaped keys. `differsAt` (src/evals/runner.ts:477) only compares a variant copy."
sweep: "`aidlc cards impact --worktree` lists exec-sync-tree, enum-once, eval-transcripts, review-bench, templates, layers, eval-test-temp, test-git-helper, test-temp, command-lines and text-inventory. Those outside the DoD passed, 217 tests. The only open cards on these paths run first."
forbid:
  - network
  - "a paid model call: every test uses MockProvider, `--provider mock` or `--skip-model`"
  - "a change to src/cli/main.ts"
non_goals:
  - "a hand-built case array passed to `runSuite`, `runTrials` or `runEval`: its patterns compile when scored, as on abc7afb2"
  - "a variant copy that `differsAt` reads: it is only compared, never run"
  - "the case format, pattern rewriting, other flags or another regex engine"
hygiene: "Prototype at abc7afb2: 49 lines (runner.ts 16, evals.test.ts 28, each README 2, fragment 1). Budget 60 is about 120% of 49. RED on Windows, Node 22.23.1: both new tests fail as items 1 and 2 state. The issue reproduction makes 2 provider calls on abc7afb2 and 0 on the prototype. All 12 mutants of item 5 failed item 1; the Windows `i` mutant changes nothing elsewhere. Lessons checked: T0-CARD-SIZE-PATHS, T0-BASE-SYNC-CLEAN-MERGE."
doc_sync: "evals/README.md and templates/evals/README.md, kept identical: a `Case patterns` bullet after `Case paths`. docs/OPERATIONS.md lists no load refusal and stays. The runner.ts line of docs/ARCHITECTURE.md (:32) names example refusals only and stays."
---

# T0-EVAL-PATTERN-PREFLIGHT

Issue: 1197

## Deliverable
`aidlc evals run` refuses an invalid check `pattern` when it loads the cases, so no checkout, model call or check runs first.

## Design
A helper, `patternOf`, compiles a `pattern` with its scoring flags. `loadEvals` calls it for each check with a `pattern` and wraps a failure in the R2 message. `runChecks` uses the same helper, so the two cannot use different flags.

## Shared hunks
This card runs after T0-EVAL-INCOMPLETE-TOOL-EVIDENCE (issue 1196) and T0-EVAL-TRIAL-HEAD-PIN (issue 1204). The cards of issues 1205 and 1206 run after it. This card adds only:
- runner.ts: the 2-line `patternOf` and a blank line after `TOOL_CALL_CHECKS` (:82); in `loadEvals` one changed loop line (:118) and 5 lines after it; in `runChecks` one changed line each at :255, :284 and :289.
- evals.test.ts: two tests after `T0-EVAL-DUPLICATE-ID acceptance 3`. No import or helper changes.
- evals/README.md and templates/evals/README.md: a 2-line bullet after `Case paths`.

The 1196 `gap` lines (:287, :291) keep one or two unchanged lines from this card's :284 and :289. The 1204 hunk is in `runTrials` (:535-536). A three-way merge with both prototypes on abc7afb2 has no conflict. On the merge, `tests/surface/evals.test.ts` passes 55 of 55.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 49 lines outside the card file. The card is registered on main first, so the PR changes the card file by its run records only. The run records and any R3 repair share the other 50 lines. Recent card PRs wrote 35 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 7 pass.

## PR summary
### What
`aidlc evals run` refuses a check `pattern` that does not compile when it loads the cases. Before, the run checked out, called the model and ran checks first.
### Why / Intent
Issue 1197: a bad `pattern` failed only when its case was scored, after paid model calls. A load check that used other flags could pass a pattern the scorer refuses.
### How / Behaviour
`patternOf` compiles a `pattern` with its scoring flags. `loadEvals` calls it for each check and names the file, case, check number and type. `runChecks` scores with the same helper.
### System impact
CLI/API/state compatibility: a case file with an invalid `pattern` now fails at load, exit 1. Valid cases score as before.
Performance and resource lifetime: one regex compile for each pattern at load.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new path. Untrusted input: the case file `pattern`, compiled once more at load.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
Two tests in `tests/surface/evals.test.ts`: the message for each check type, multiline scoring, and a CLI run with no provider call or check.
Failure cases: an invalid pattern at check 1, 2 and 3, under `--provider mock`, `--skip-model` and `--trials`.
Evidence and verification limits: DoD exit 0 on Windows 11, Node 22.23.1. CI runs the full suite on Linux.
### Risk
Low: a load check and one shared helper in `src/evals/runner.ts`.
Failure and detection: a wrong flag or message fails the two new tests.
Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-EVAL-PATTERN-PREFLIGHT, goal g-20261219155011-24f26f, issue 1197.
### Docs
`evals/README.md` and its template copy: a Case patterns bullet. Changelog fragment.

## Attempt evidence
RED on 143d4dbc (tests only, on 59e7f993): `Missing expected exception: output-matches`; the suite rejected with the bare `RegExp` error. Mutants: `_local/lanes/T0-EVAL-PATTERN-PREFLIGHT/mutants.txt`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-EVAL-PATTERN-PREFLIGHT acceptance 1` | pass |
| 2 | `T0-EVAL-PATTERN-PREFLIGHT acceptance 2` | pass |
| 3 | src/cli/main.ts unchanged; `loadEvals` runs before `runTrials` and `runSuite` | for R3 |
| 4 | DoD: every test of the four DoD files passes; no existing line changed | pass |
| 5 | Guard sweep: the preflight (M1-M5), the message parts (M6-M8) and the `patternOf` flags (M9-M12) each fail item 1 when loosened; M1 also fails item 2. M10 is Windows-only | 12 of 12 killed |
| 6 | both README bullets identical; changelog fragment | for R3 |
| 7 | `npm run typecheck` exit 0, check:tree included | pass |
