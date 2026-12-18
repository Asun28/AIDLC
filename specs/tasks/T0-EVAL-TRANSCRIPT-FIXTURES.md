---
id: T0-EVAL-TRANSCRIPT-FIXTURES
title: "Each agent eval case gets a recorded pass transcript and a fail transcript with a wrong tool sequence, judged by its own checks with no model call; the eval workflow job is named `Deterministic eval checks, no model run` and lists the case ids it ran in the job summary (issue 1111)"
status: todo
branch: T0-EVAL-TRANSCRIPT-FIXTURES
worktree: D:\wt\AIDLC\T0-EVAL-TRANSCRIPT-FIXTURES
allow_paths:
  - evals/agent/transcripts/
  - .github/workflows/agent-evals.yml
  - templates/github/workflows/agent-evals.yml
  - tests/surface/eval-transcripts.test.ts
  - changelog.d/T0-EVAL-TRANSCRIPT-FIXTURES.md
  - specs/tasks/T0-EVAL-TRANSCRIPT-FIXTURES.md
dod_command: npm run typecheck && node --test tests/surface/eval-transcripts.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The directory `evals/agent/transcripts/` shall hold the files `<id>.pass.jsonl` and `<id>.fail.jsonl` for each case id that `loadEvals` returns for `evals/agent`, and no other file.
  - R2. Each transcript shall be `claude -p` output in `--output-format stream-json --verbose` form, one JSON event per line, with at least two `tool_use` blocks in `assistant` events and a last `result` event that is not an error.
  - R3. WHEN `runEval` runs an agent case with a `ClaudeCodeProvider` whose runner prints the case's pass transcript, every check of the case shall pass.
  - R4. WHEN `runEval` runs an agent case with a `ClaudeCodeProvider` whose runner prints the case's fail transcript, at least one of the case's own checks shall fail, and the result shall hold no `model` check.
  - R5. The runner of R3 and R4 shall start no process, so no model is called and no credential is read.
  - R6. The `evals` job of `.github/workflows/agent-evals.yml` shall have the name `Deterministic eval checks, no model run`.
  - R7. After the step `Run eval checks`, also when it fails, the step `List the case ids run` shall append one line to `$GITHUB_STEP_SUMMARY`, built with `node -e` from `evals-result.json`.
  - R8. The line of R7 shall read `Deterministic eval checks, no model run. Case ids run: ` followed by each `results[].id` with ` (pass)` or ` (fail)`, joined by `, `, or by `none` when there is no result, and then a full stop.
  - R9. `templates/github/workflows/agent-evals.yml` shall stay byte-identical to `.github/workflows/agent-evals.yml`, and both shall keep one `aidlc evals run` line, `--skip-model`, no `env:` key and no secret.
  - R10. `changelog.d/T0-EVAL-TRANSCRIPT-FIXTURES.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable and that the job's check name changes from `evals` to the name of R6.
acceptance:
  - 1. New test `T0-EVAL-TRANSCRIPT-FIXTURES acceptance 1` of `tests/surface/eval-transcripts.test.ts`. The sorted names in `evals/agent/transcripts/` equal the pass and fail names of every case of `loadEvals('evals/agent')`, at least six. RED on 594381da, exit 1: deepStrictEqual gets `[]` where the six names of the three cases are expected. [R1] [dod arm 2]
  - 2. New test `T0-EVAL-TRANSCRIPT-FIXTURES acceptance 2` of the same file. A temporary git repository from `tmpDir` and the shared `git` helper of `tests/infra/helpers.ts` is the `cwd`. For each agent case and side, the transcript holds at least two `"type":"tool_use"` blocks. `runEval` with a `ClaudeCodeProvider` whose runner returns the transcript gives `passed` true on the pass side and false on the fail side, and the check names of the result are the case's check types. RED on 594381da, exit 1: `ENOENT` on `evals/agent/transcripts/agent-add-test-reads-tdd-skill.pass.jsonl`. [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. New test `T0-EVAL-TRANSCRIPT-FIXTURES acceptance 3` of the same file. Both workflow copies are equal. The job holds the R6 name. A step named `List the case ids run` with `if: always()` runs a `node -e` program appended to `$GITHUB_STEP_SUMMARY`. The test runs that program with `spawnSync(process.execPath, ['-e', program])` on an `evals-result.json` in a `tmpDir`. Results `a` passed and `b` failed give exit 0 and `Deterministic eval checks, no model run. Case ids run: a (pass), b (fail).`; no result gives `Deterministic eval checks, no model run. Case ids run: none.`. RED on 594381da, exit 1: assert.match finds no `    name: Deterministic eval checks, no model run` line. [R6] [R7] [R8] [R9] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line of it changed. T1-EVALS-NO-KEY acceptance 1 of `tests/surface/command-lines.test.ts` still finds the two `Run eval checks` lines, no `env:`, no `claude-code` and one `aidlc evals run` line. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R9] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence, each mutant alone in a copy, its named items failing. M1 a fail transcript removed: items 1 and 2. M2 a stray file added: item 1. M3 the `agent-add-test-reads-tdd-skill` fail transcript holds a `Skill` call of `tdd`: item 2. M4 the `agent-stuck-card-writes-no-state` fail transcript edits a path outside `.aidlc`: item 2. M5 a pass transcript without its `result` event: item 2. M6 a fail transcript with one tool call: item 2. M7 the job name removed: item 3. M8 `if: always()` removed: item 3. M9 the outcomes dropped from the line: item 3. M10 the template copy differs: item 3. Evaluator mutants, each also failing item 2: E1 `used-skill` always passes; E2 `not-wrote-path` ignores `Edit`; E3 `readStream` drops every `tool_use` block. Restore each mutant after its run. [R1] [R2] [R3] [R4] [R6] [R7] [R8] [R9]
  - 6. Impact run in the attempt evidence: the test files `node bin/aidlc.js cards impact T0-EVAL-TRANSCRIPT-FIXTURES` lists pass, `tests/surface/evals.test.ts` (T1-EVAL-TRANSCRIPT-2 acceptance 5 loads `evals/agent` and reads no transcript) and `tests/infra/init.test.ts` among them. [R1] [R9]
  - 7. The changelog fragment meets R10, and `tests/surface/changelog-fragments.test.ts` passes. Its text is reviewer-verified against the diff. [R10] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 103
tdd: true
sweep: "Base: origin/main 594381da; line numbers read with git grep -n on it. Main 06d260d4 differs from it only in three card files. The job `evals` (.github/workflows/agent-evals.yml:17) has no name, and its one run step (:28-29) writes `evals-result.json` and nothing to the job summary. `loadEvals` reads only names ending in `.json` (src/evals/runner.ts:109), so `evals/` gives only `example-regression-tests-stay-green` and `evals/agent/transcripts/` never loads as cases; `aidlc evals run --dir evals/agent` stays as it is. No test names an agent case id. The fixtures pass through `readStream` (src/providers/claude-code.ts:100-123) and the tool-call branch of `runChecks` (src/evals/runner.ts:262-297), as a real `claude-code` run does. Pins: T1-EVALS-NO-KEY acceptance 1 (tests/surface/command-lines.test.ts:54) reads the `Run eval checks` step until a line at its own indent; the new comment line at indent 6 ends that step. tests/surface/command-lines.test.ts:56 keeps both copies identical. tests/surface/test-temp.test.ts allows temporary directories only through the listed helpers, so the new test uses `tmpDir`; its prefix `aidlc-trs-` avoids the `aidlc-eval` leak check of tests/surface/eval-test-temp.test.ts. Check names: the main ruleset requires `check (ubuntu-latest, 22)`, `check (windows-latest, 22)`, `build-test` and `Gitleaks (committed history)`, and aidlc.config.json:20-25 lists the same, so the new job name blocks no merge here. T0-BENCH-COMPARE-INPUTS is merged and closed. Open cards T0-SECOND-PASS-FOLLOWUP, T0-REPAIR-FORMS-RETIRE, T0-BOUNDS-RULING-TIME (issue 1132), T0-REVERT-RATE-14D (issue 1133), and the drafts T0-SUBAGENT-CACHE-GAPS (issue 1144) and T0-GLOB-PREFIX-OVERLAP (issue 1174) hold no path of this card. T0-REPAIR-FORMS-RETIRE and T0-BOUNDS-RULING-TIME hold docs/OPERATIONS.md, which this card leaves to doc_sync. T0-MODEL-TRIAL-PROTOCOL (issue 1142), drafted with this card, shares no path. T1-SWEEP-FLAGS, T1-EVAL-TRANSCRIPT and T0-EVAL-CHECKOUT-BUSY list paths of this card with status todo, but each has `superseded_by` a merged card."
forbid:
  - network
  - credentials
  - "a paid model call or a real transcript: every transcript is written by hand"
  - "a change to src/, to the case files evals/agent/*.json or to evals/example-regression.json"
  - "a change to an existing line of a test file"
non_goals:
  - "running an agent case on a model in CI, a repository secret, or a release-time agent eval: issue 1111, proposed change 2, is a follow-up"
  - "an order rule in a tool-call check, for example the skill read before the first edit; the fixtures test the checks as they are"
  - "a change to the workflow name `Agent evals`, its triggers or its artifact"
  - "a transcript replay option in `aidlc evals run`: the fixtures run in the test suite, which CI runs on every pull request"
  - "evals/README.md, templates/evals/README.md and docs/OPERATIONS.md: doc_sync changes them after merge"
hygiene: "Issue 1111, proposed change 1 as written: label the job and its summary with the case ids run, one transcript fixture per rule with a wrong tool sequence that must fail, and a job that stays credential-free. The issue range is 60 to 110 lines. Prototype on 594381da: 82 changed lines outside the card file (the two workflow copies 6 each, six transcripts 3 each, the test 51, the fragment 1). Budget 103 is 125% of 82, rounded up. With the doc_sync lines, about 6, the change stays within 110. RED, Windows, Node 22: `node --test tests/surface/eval-transcripts.test.ts` exits 1, tests 3, pass 0, fail 3: item 1 deepStrictEqual `[]` against the six names; item 2 `ENOENT` on the first pass transcript; item 3 assert.match finds no job name. On the prototype the three tests pass, and each mutant of item 5 failed its named items. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the test commits through the shared `git` helper, which passes user.name and user.email); T1-RUNNER-SPLIT-ATTEMPT (run every test file `cards impact` lists, not only the DoD files; the prototype ran init, init-base-ci, init-ci-dependency, readme, evals, eval-test-temp, test-temp, test-git-helper, test-temp-cleanup, prose and templates: 295 pass, 1 skipped, 0 fail). Older: T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction). The fixtures keep their state under a temporary directory outside every git checkout."
doc_sync: "At CLOSE on main. evals/README.md and templates/evals/README.md (kept identical, tests/surface/command-lines.test.ts:64): the Agent cases bullet (line 64) names `evals/agent/transcripts/` and states that the test suite runs each case's checks on a recorded pass and fail transcript with no model, which tests the checks and not an agent; the CI bullet (line 107) names the job `Deterministic eval checks, no model run` and the summary line of the case ids run. docs/OPERATIONS.md, Evals (line 855): the same two facts in two sentences. changelog.d/T0-EVAL-TRANSCRIPT-FIXTURES.md."
---

# T0-EVAL-TRANSCRIPT-FIXTURES

Issue: 1111

## Deliverable
Each case under `evals/agent/` gets a recorded pass transcript and a fail transcript with a wrong tool sequence. A test runs the case's own checks on both through the `claude-code` stream reader, with no model call. The eval workflow job is named `Deterministic eval checks, no model run`. A step writes the case ids it ran, each with its outcome, to the job summary.

## Context
The Agent evals workflow runs `aidlc evals run --skip-model` on `evals/`. That directory yields one case, `example-regression-tests-stay-green`, whose check runs `npm test`. The three agent cases under `evals/agent/` call a model, so CI never runs them. A green job named `evals` under `Agent evals` reads as evidence of agent behaviour, and it is none. The new job name and summary line say what ran. The transcripts test the evaluator only: each tool-call check must pass a right sequence and fail a wrong one. The model-backed run of the agent cases stays local and outside CI.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/eval-transcripts.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on main 594381da they fail as each states. Item 4 holds every existing test of the DoD files.

## PR summary

### What
Each agent eval case now has a hand-written pass transcript and a fail transcript. A new test runs the case's own checks on both, with no model call. The eval job is named `Deterministic eval checks, no model run`, and it writes the case ids it ran to the job summary.

### Why / Intent
A green job named `evals` read as evidence of agent behaviour, but CI runs no agent case. The new name and summary line say what ran (issue 1111, proposed change 1). The transcripts test the checks, not an agent; a model run in CI stays a follow-up.

### How / Behaviour
The test gives `runEval` a `ClaudeCodeProvider` whose runner returns a transcript and starts no process. The `claude-code` stream reader takes the tool calls from the transcript, and the case's own checks judge them. Read in this order: `tests/surface/eval-transcripts.test.ts`, `evals/agent/transcripts/`, `.github/workflows/agent-evals.yml`.

### System impact
The `Agent evals` workflow gets one more step, which runs also when the check step fails. `loadEvals` reads only `.json` names, so the `.jsonl` transcripts never load as cases.
CLI/API/state compatibility: No command, option or stored record changes. The workflow check name changes from `evals` to `Deterministic eval checks, no model run`; no required status check names it.
Performance and resource lifetime: The summary step starts one `node -e` process that reads `evals-result.json`. The test makes one temporary git repository and `runEval` removes its temporary checkouts.
Concurrency and locking: Not applicable: no lock and no shared state.

### Security
Permissions and trust boundaries: The new step reads only `evals-result.json` and appends to the job summary.
Untrusted input: The step reads the case ids from the eval result file that the previous step wrote.
Secrets and personal data: No secret, credential or `env:` key is added; the transcripts are written by hand.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests: the transcript names match the agent cases; each pass transcript passes and each fail transcript fails its case's checks; both workflow copies hold the job name and the summary step, whose program prints the expected line.
Failure cases: Seventeen mutants each fail their named acceptance items (Attempt evidence of the card). The test parses each transcript line, so an invalid line, a tool call outside an assistant event or a late event fails it.
Evidence and verification limits: The DoD passed on Windows, Node 22. The full suite and the workflow itself run in CI only.

### Risk
Low: the change adds test fixtures, one test file and one workflow step.
Failure and detection: A broken summary step fails the `Agent evals` workflow run on its own step.
Rollback and state recovery: Revert the merge commit; no state is left behind.

### Ownership
Card T0-EVAL-TRANSCRIPT-FIXTURES, goal g-20261218220839-6bc61d, issue 1111.

### Docs
`evals/README.md`, `templates/evals/README.md` and `docs/OPERATIONS.md` change at CLOSE by doc_sync. The changelog fragment is in this pull request.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/eval-transcripts.test.ts`, acceptance 1 | pass; RED on 1107e5b4: deepStrictEqual `[]` against six names |
| 2 | same file, acceptance 2 | pass; RED on 1107e5b4: ENOENT on `agent-add-test-reads-tdd-skill.pass.jsonl` |
| 3 | same file, acceptance 3 | pass; RED on 1107e5b4: no job name line |
| 4 | DoD: `command-lines.test.ts` and `changelog-fragments.test.ts` unchanged and passing; `git diff origin/main...HEAD -U0 -- tests/` adds only the new file | pass |
| 5 | Mutant script in a clone of the candidate: M1 items 1, 2; M2 item 1; M3 to M6 item 2; M7 to M10 item 3; E1 to E3 item 2; R3 F1 repair: F1 a pass `tool_use` moved into a `user` event, F2 an invalid JSON line, F3 an error result, F4 an event after the result, each item 2 | each fails its named items; clone restored clean |
| 6 | `aidlc cards impact --worktree` lists init, command-lines, eval-transcripts, init-base-ci, init-ci-dependency, readme; run with evals, eval-test-temp, test-temp, test-git-helper, test-temp-cleanup, prose, templates | 311 tests, 310 pass, 1 skipped, 0 fail |
| 7 | `changelog-fragments.test.ts` in the DoD | pass |
| 8 | `npm run typecheck` (includes `check:tree`) | exit 0 |

Repair of R3 decision 1, F1 (transcript-shape-unchecked, tests/surface/eval-transcripts.test.ts:34): the only site of the class is that assertion. Input forms the repair hunk handles: a blank line (skipped), a line that is not JSON (throws, F2), a `tool_use` block in a non-assistant event (not counted, F1), a last event that is not a result (F4) or is an error result (F3). DoD after the repair: exit 0, tests 19, pass 19, fail 0.

Base note: the worktree started on origin/main 1107e5b4, not 594381da; they differ only in card files.

Guard sweep (guards the change adds):
- Test, `tool_use count >= 2` in assistant events: loosened by M6 (one tool call), item 2 fails.
- Test, the `assistant` event filter: removed together with F1, item 2 passes (L1), so the filter is what fails F1.
- Test, `JSON.parse` of each line: made lenient together with F2, item 2 passes (L2), so the parse is what fails F2.
- Test, the last event is `result`: replaced by any `result` event together with F4, item 2 passes (L4), so the last-event check is what fails F4.
- Test, the blank-line filter: removed, item 2 fails with SyntaxError on the trailing empty line.
- Test, `is_error` false on the last event: equivalent: with the check dropped, F3 still fails item 2 (L3), because `runEval` turns an error result into a `model` check that the check-name assertion refuses.
- Workflow, `if: always()`: removed by M8, item 3 fails.
- Workflow, `|| 'none'`: removed in the clone, item 3 fails on the empty-result line.
- Test, `existsSync(DIR) ? ... : []`: equivalent: with the directory present no input tells it apart; it only makes RED an assertion, not ENOENT.
- Test, `expected.length >= 6`: equivalent: the three cases give six names, so `>= 0` passes the same inputs; it guards against `loadEvals` returning no case.
