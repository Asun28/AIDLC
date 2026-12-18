---
id: T0-EVAL-CASE-REPLAY
title: "evals run --case <id> with --trials replays the one case with that id, and its report says it is not a suite result and has no gate (issue 1135)"
status: todo
branch: T0-EVAL-CASE-REPLAY
worktree: D:\wt\AIDLC\T0-EVAL-CASE-REPLAY
allow_paths:
  - src/evals/runner.ts
  - src/cli/main.ts
  - tests/surface/evals.test.ts
  - tests/surface/evals-exit.test.ts
  - changelog.d/T0-EVAL-CASE-REPLAY.md
  - specs/tasks/T0-EVAL-CASE-REPLAY.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc evals run` gets `--case <id>` and `--trials <n>`, it shall load and check the case directory as on main, then run n times only the case whose id is the string `<id>`.
  - R2. IF `--case` comes without `--trials` or with `--variant`, or the number of cases with the id `<id>` is not 1, THEN `aidlc evals run` shall exit 1 with a message that names the reason, before any provider call or temporary checkout.
  - R3. The JSON report of a replay shall be the `--trials` report with the field `replay` set to `<id>` and no `gate`, `threshold` or `verdict` field. Its text report shall start with the line `replay of case <id>: not a suite result, no gate`.
  - R4. A replay shall exit 0 for any pass count and 1 when a temporary checkout cannot be created, as a `--trials` run on main. `--skip-model` and the quota stop of `runTrials` shall apply to it as on main.
  - R5. WHEN `aidlc evals run` gets no `--case`, it shall give the report and the exit code it gives on main, so the suite gate keeps its meaning.
  - R6. `changelog.d/T0-EVAL-CASE-REPLAY.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, new, T0-EVAL-CASE-REPLAY acceptance 1. Three cases `one`, `two` and `three` each pass on the answer `ok`. `runTrials` with 3 trials makes 9 MockProvider calls, and its report has no `replay` key. With `caseId: 'two'` it makes 3 calls. That report has `replay` `two`, the one case `two` with 3 of 3 passed, and no `gate`, `threshold`, `verdict` or `variant` key. The first line of `formatTrials` is `replay of case two: not a suite result, no gate`. RED on bcd3a65b: 9 calls where 3 are expected (`9 !== 3`). [R1] [R3] [dod arm 2]
  - 2. Same file, acceptance 2. Over the three cases, `caseId` `tw`, `TWO` and `two ` are each rejected with `--case "<id>" matches 0 cases, not 1`. Over a list that holds case `two` twice, `two` is rejected with `matches 2 cases, not 1`. `caseId: 'two'` with `variant: 'HEAD'` is rejected with `--case cannot be used with --variant`. The provider gets 0 calls. RED on bcd3a65b: `Missing expected rejection: tw`. [R2] [dod arm 2]
  - 3. `tests/surface/evals-exit.test.ts`, new, acceptance 3. A git repository holds the case files `one`, `two` and `three`. In process, `evals run --skip-model --case two --trials 3 --json` exits 0. Its JSON has `replay` `two`, the one case `two` with 3 of 3 passed, and no `gate`, `threshold` or `verdict` key. `--trials 1 --no-json` exits 0, and its first line is `replay of case two: not a suite result, no gate`. RED on bcd3a65b: exit 1 with `error: unknown option '--case'` (`1 !== 0`). [R1] [R3] [R4] [dod arm 2]
  - 4. Same file, acceptance 4. Four rows exit 1 with no stdout, and each stderr names its reason. `--case two` without `--trials`: `evals run: --case needs --trials: a replay of one case is not a suite run`. `--provider mock --case two --trials 3 --variant HEAD`: `evals run: --case cannot be used with --variant`. `--case tw --trials 1`: `evals run: --case "tw" matches 0 cases, not 1`. A fourth file `two-copy.json` with the id `two`: the T0-EVAL-DUPLICATE-ID message `both have the id "two"`. RED on bcd3a65b: the first row's stderr is `error: unknown option '--case'`. [R2] [R4] [dod arm 2]
  - 5. Existing tests. T0-EVALS-EXIT acceptance 1 and 3 keep the exit codes of the suite and of `--trials 1`. T1-EVAL-VARIANT acceptance 3 and 4 keep the option refusals and the exact `--skip-model` suite result. T0-EVAL-SUITE-QUOTA acceptance 1 and T1-EVAL-VARIANT acceptance 2 keep both quota stops. T0-EVAL-DUPLICATE-ID acceptance 3 keeps the load refusal. No existing line of a test file changes, and every existing test of the DoD files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R4] [R5] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 the list is not narrowed: items 1 and 3. M2 a prefix matches: items 2 and 4. M3 letter case is ignored: item 2. M4 the first of two matches is taken: item 2. M5 the id is trimmed: item 2. M6 `--variant` is allowed: items 2 and 4. M7 `--case` runs without `--trials`: item 4. M8 no `replay` field: items 1 and 3. M9 no replay line: items 1 and 3. [R1] [R2] [R3]
  - 7. Replay in the attempt evidence, on the candidate: `node bin/aidlc.js evals run --skip-model --dir evals/agent --case agent-continue-goal-runs-next --trials 1 --no-json` exits 0, makes no model call and prints the replay line first. [R1] [R3] [R4]
  - 8. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 108
tdd: true
diagnosis:
  root_cause: "`evals run` has no case selector (src/cli/main.ts:1803-1809). It loads every case of the directory (:1823) and passes the whole list to `runTrials` (:1835). `runTrials` runs every case `trials` times (src/evals/runner.ts:527-528). So three agent cases at 3 trials make 9 provider calls to revisit one failed case."
  same_class: "The reviewer bench already selects one case with `--case <id>` (src/cli/main.ts:1495) by exact id (src/review/bench.ts:230-231); this card uses its option name `caseId`. `runSuite` (src/evals/runner.ts:409) is the gated suite and gets no selector, so a focused run cannot stand in for the whole-suite keep decision (evals/README.md:93-98). `loadEvals` already refuses two files with one id (src/evals/runner.ts:123-124), so after a load no id matches twice; the `runTrials` check still counts the matches of any list a caller passes."
sweep: "Base: origin/main bcd3a65b; line numbers read with git grep -n on it. On the prototype the DoD passes, exit 0: check:tree 470 pass, the DoD files 65 pass. `aidlc cards impact` lists for src/evals/runner.ts tests/infra/exec-sync-tree, tests/surface/enum-once, review-bench and templates; for the two test files eval-test-temp, test-git-helper and test-temp; and about 60 CLI tests for src/cli/main.ts. The prototype ran the runner and test-file lists with command-lines (it pins the evals run help and the two README copies), doc-claims, cli-cwd-paths, mutants, providers, export-importers, layers, task-ps1-argv and tests/infra/dod-shell: 366 pass, 5 skipped for Windows, 0 fail. The main.ts change is inside the `evals run` action only. `runTrials` gains an option and `EvalTrialsReport` a field, and src/evals/runner.ts gains no export, so tests/surface/public-surface.txt (in the allow_paths of T0-RELEASE-TERMINAL-REPLAY) stays. No open card holds a path of this card: T0-USAGE-MODEL-STAGE, T0-PATH-OVERLAP-RULE, T0-REGISTRY-ID-INDEX, T0-PREPARE-MODULES-LINK, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY and T0-SHIP-MERGE-QUEUE were read, and T0-CI-RERUN-ATTEMPT is merged. T0-QUOTA-HEADER-DELAY, drafted with this card, shares no path. The doc_sync file docs/OPERATIONS.md is in the allow_paths of T0-PREPARE-MODULES-LINK, which changes another section."
forbid:
  - network
  - "a paid model call: every test uses MockProvider or `--skip-model`"
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a new export from src/evals/runner.ts: tests/surface/public-surface.txt stays as it is"
non_goals:
  - "`--case` in the gated suite or with `--variant`: R2 refuses both"
  - "more than one id, a prefix, a pattern or a letter-case match"
  - "the case text or the checkout of a past run: a replay runs the current case file on HEAD"
  - "a record of failed case ids, an automatic retry, or a CI change"
  - "`--threshold` with `--trials`: it is ignored as on main"
hygiene: "Issue 1135, its proposed change: an exact `--case` on the `--trials` path only, refused in the gated suite and with `--variant`. Prototype on bcd3a65b: 86 changed lines outside the card file (src/evals/runner.ts 15, src/cli/main.ts 6, tests/surface/evals.test.ts 26, tests/surface/evals-exit.test.ts 38, the fragment 1). Budget 108 is 125% of 86, rounded up. With the doc_sync lines, about 17, the change stays within the 110-line cap of the issue. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-EVAL-CASE-REPLAY tests/surface/evals.test.ts tests/surface/evals-exit.test.ts` exits 1, and all 4 tests fail. Item 1: `9 !== 3`. Item 2: `Missing expected rejection: tw`. Items 3 and 4: `error: unknown option '--case'`. Each mutant of item 6 failed its named tests on the prototype. The prototype replay of item 7 printed `replay of case agent-continue-goal-runs-next: not a suite result, no gate` and exited 0. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants of the slow files in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for runner.ts and main.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new CLI fixture commits through the `git` helper of evals-exit.test.ts, which passes user.name and user.email)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, Evals: the usage line (line 849) gains `[--case <id>]`, and a sentence after the variant paragraph (line 854) states R1 to R4. evals/README.md and templates/evals/README.md (kept identical, tests/surface/command-lines.test.ts:64), after the `--trials` without `--variant` sentence (lines 86-88): the replay command `aidlc evals run --dir evals/agent --case agent-continue-goal-runs-next --trials 3 --provider claude-code`, the `replay` field, the first line, the exit codes, and that a replay never stands in for the keep decision. docs/ARCHITECTURE.md, the `src/evals/runner.ts` line (line 32): `runTrials` can run one case by id. changelog.d/T0-EVAL-CASE-REPLAY.md."
---

# T0-EVAL-CASE-REPLAY

Issue: 1135

## Deliverable
`aidlc evals run --case <id> --trials <n>` runs only the case with that id, n times. Its JSON carries `replay: "<id>"` and no gate, and its text starts with `replay of case <id>: not a suite result, no gate`. `--case` without `--trials` or with `--variant` is refused.

## Context
To retest one failed agent case, a developer now reruns every case of the directory. Three cases at 3 trials make 9 model calls where 3 would do. The reviewer bench already has `--case`. This card adds an exact `--case` to the `--trials` path only. The suite run, its threshold gate and the variant keep decision stay as they are, so a replay cannot stand in for a suite result.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on bcd3a65b each fails as it states. Item 5 holds every existing test of the DoD files.

## PR summary

### What
`aidlc evals run --case <id> --trials <n>` runs only the case with that id, n times. Before, the command had no `--case` option and ran every case of the directory. Now `--case two --trials 3` makes 3 case runs instead of 9 over three cases. The report says on its first line that it is not a suite result and has no gate.

### Why / Intent
Issue 1135: to retest one failed agent case, a developer reran every case, which made extra model calls. The suite gate stays unchanged, so a replay cannot stand in for a suite result or the variant keep decision. A selector on the gated suite was not taken for that reason.

### How / Behaviour
`runTrials` in `src/evals/runner.ts` takes `caseId`. It refuses `caseId` with `variant`, and refuses an id that matches 0 or more than 1 case by exact string. It then runs only the matched case and sets `replay` on the report. `formatTrials` puts the replay line first. `src/cli/main.ts` adds `--case`, refuses it without `--trials`, and passes it on.

### System impact
Callers without `--case` see no change.
CLI/API/state compatibility: `evals run --case` is new. A replay exits 0 for any pass count and 1 when a temporary checkout fails, as `--trials` does. No configuration key or stored record changes.
Performance and resource lifetime: a replay starts fewer case runs than a full `--trials` run. Temporary checkouts are made and removed as before.
Concurrency and locking: Not applicable: no lock is added or changed.

### Security
Permissions and trust boundaries: the option runs cases that the directory already holds. It adds no new read, write or process start.
Untrusted input: the `--case` value is compared by exact string equality and printed as a JSON string in errors.
Secrets and personal data: Not applicable: the report holds the case id only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/evals.test.ts` acceptance 1 and 2 test `runTrials` and `formatTrials` with MockProvider. `tests/surface/evals-exit.test.ts` acceptance 3 and 4 test the CLI in process with `--skip-model`.
Failure cases: a prefix, another letter case, a trailing space, a duplicate id, `--variant`, and `--case` without `--trials` each have a refusal test. Nine mutants each fail their named tests.
Evidence and verification limits: the DoD passed on Windows, Node 22, exit 0. The full suite and the build run in CI only. No paid model call was made.

### Risk
Low: the change is inside the `--trials` path and adds one optional field.
Failure and detection: a wrong selection shows as an exit 1 with a message that names the `--case` value and the match count.
Rollback and state recovery: revert the commit. The change leaves no stored state.

### Ownership
Card T0-EVAL-CASE-REPLAY, goal g-20261218095749-3376a7, issue 1135.

### Docs
`changelog.d/T0-EVAL-CASE-REPLAY.md` holds the change. docs/OPERATIONS.md, docs/ARCHITECTURE.md and the two evals READMEs follow at CLOSE, as the card's `doc_sync` says.

## Attempt evidence

Base: origin/main 02af468e. The card premises hold on it after PR 1160: `runTrials` at src/evals/runner.ts:507 and the `evals run` action at src/cli/main.ts:1803 have the form the diagnosis states. RED commit 11e6045b: all 4 new tests fail, item 1 `9 !== 3`, item 2 `Missing expected rejection: tw`, items 3 and 4 `error: unknown option '--case'`. Changed lines outside the card file: 86 of budget 108.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/surface/evals.test.ts, T0-EVAL-CASE-REPLAY acceptance 1 | pass |
| 2 | tests/surface/evals.test.ts, T0-EVAL-CASE-REPLAY acceptance 2 | pass |
| 3 | tests/surface/evals-exit.test.ts, T0-EVAL-CASE-REPLAY acceptance 3 | pass |
| 4 | tests/surface/evals-exit.test.ts, T0-EVAL-CASE-REPLAY acceptance 4 | pass |
| 5 | the DoD: every existing test of evals.test.ts and evals-exit.test.ts passes; `git diff origin/main...HEAD -U0 -- tests/` adds lines only | pass |
| 6 | mutant sweep below, each mutant in its own copy with a node_modules junction | pass: each fails its named tests |
| 7 | `node bin/aidlc.js evals run --skip-model --dir evals/agent --case agent-continue-goal-runs-next --trials 1 --no-json` | exit 0; first line `replay of case agent-continue-goal-runs-next: not a suite result, no gate`; HEAD 0/1, 0 model errors |
| 8 | tests/surface/changelog-fragments.test.ts in the DoD | pass |
| 9 | `npm run typecheck` in the DoD, check:tree 470 pass | pass |

Guard sweep (mutant, loosened form, tests that failed):

| Mutant | Loosened form | Failed |
|---|---|---|
| M1 | `cases = hits` removed: the list is not narrowed | items 1 and 3 |
| M2 | `c.id.startsWith(caseId)`: a prefix matches | items 2 and 4 |
| M3 | `toLowerCase()` on both sides: letter case ignored | item 2 |
| M4 | `hits.length < 1`: the first of two matches is taken | item 2 |
| M5 | `caseId.trim()`: the id is trimmed | item 2 |
| M6 | the `--variant` refusal removed | items 2 and 4 |
| M7 | the CLI `--case needs --trials` refusal removed | item 4 |
| M8 | no `replay` field | items 1 and 3 |
| M9 | no replay line | items 1 and 3 |

Impact tests (`aidlc cards impact` lists and lessons T1-RUNNER-SPLIT-ATTEMPT, T0-CARD-DRIFT-REPORT-2): cli-cwd-paths, command-lines, doc-claims, enum-once, eval-test-temp, export-importers, layers, mutants, providers, public-surface, review-bench, task-ps1-argv, templates, test-git-helper, test-temp-cleanup, test-temp, tests/infra/dod-shell and exec-sync-tree: 385 tests, 379 pass, 6 skipped, 0 fail.
