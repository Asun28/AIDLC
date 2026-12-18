---
id: T0-EVAL-DUPLICATE-ID
title: "loadEvals refuses a case file whose id an earlier file of the directory already has, naming both files and the id, so a copied case cannot raise the pass rate (issue 1126)"
status: todo
branch: T0-EVAL-DUPLICATE-ID
worktree: D:\wt\AIDLC\T0-EVAL-DUPLICATE-ID
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - changelog.d/T0-EVAL-DUPLICATE-ID.md
  - specs/tasks/T0-EVAL-DUPLICATE-ID.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a case file that `loadEvals` reads has the same id, code unit for code unit, as a file before it in file-name order, THEN `loadEvals` shall throw `eval case files <first> and <second> both have the id <id>`, each value a JSON string and each file its path, and return no case.
  - R2. `loadEvals` shall load cases whose ids differ, also only in letter case, as separate cases, and shall keep its other refusals and the empty list for a missing directory.
  - R3. WHEN `aidlc evals run` meets the R1 refusal, it shall exit 1 with the message on stderr, print nothing on stdout, and run no check, provider call or temporary checkout, with or without `--trials`.
  - R4. `changelog.d/T0-EVAL-DUPLICATE-ID.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, new, T0-EVAL-DUPLICATE-ID acceptance 1. A case directory holds `a.json` (id `a`, passes) and `b.json` (id `b`, fails). Row 1 adds eight identical copies of `a.json`, `a0.json` to `a7.json`. Row 2 adds `c.json` with the id `b` and other checks. `loadEvals` throws the R1 message, naming `a.json` and `a0.json` with `a` in row 1, and `b.json` and `c.json` with `b` in row 2. RED on 05bcaac9: `Missing expected exception: eight identical copies of a.json`. [R1] [dod arm 2]
  - 2. Same file, new, T0-EVAL-DUPLICATE-ID acceptance 2. A file with the id `A` beside `a.json` and `b.json` loads three cases `a`, `b`, `A`. Ten files with ten unique ids, nine passing, give `total` 10, `passed` 9 and the gate `pass` at threshold 0.9 under `skipModel`. It passes on the base and guards R2. [R2] [dod arm 2]
  - 3. Same file, new, T0-EVAL-DUPLICATE-ID acceptance 3. The directory adds `w1.json` and `w2.json`, both with the id `w` and a command check that writes `ran.txt`. `aidlc evals run --skip-model`, and the same with `--trials 1`, each exit 1. Stderr names the path of `w2.json` and the id `w`. Stdout is empty, and `ran.txt` does not exist. RED on 05bcaac9: the stderr assertion fails with an empty stderr; the base exits 1 from the gate after it ran every case. [R3] [dod arm 2]
  - 4. Existing tests. The `loadEvals` tests, T1-EVAL-TRANSCRIPT-2 acceptance 5, 8 and 9 (other refusals), the empty suite of `runSuite evaluates every check type`, and the T1-EVAL-VARIANT tests (trial repetition) pass unchanged. No existing line of a test file changes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 no duplicate check: items 1 and 3. M2 ids compared in lower case: item 2. M3 the map keyed by file contents in place of the id: item 1 (row 2). M4 the message names only the second file: item 1. [R1] [R2]
  - 6. The changelog fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 64
tdd: true
diagnosis:
  root_cause: "`loadEvals` (src/evals/runner.ts:102) parses each `*.json` file of the directory into a case (:112) and returns them all, with no check of the ids. `runSuite` counts each result once (:394-396). Eight copies of one passing file turn 1 of 2 into 9 of 10, and the 0.9 gate passes with the same two ids."
  same_class: "Every loader of case files by id. The reviewer bench requires each case id to equal its file name (src/review/bench.ts:175), so two files cannot share an id. `differsAt` (src/evals/runner.ts:442) reads the copies at the variant ref only to note a changed prompt or checks; a ref with two files of one id keeps the last (:450), and the run still uses the HEAD cases that `loadEvals` loaded. The CLI calls `loadEvals` before either mode runs (src/cli/main.ts:1818), and its error reaches `main().catch` (:2072) as `aidlc: <message>` with exit 1. The checked-in `evals/*.json` and `evals/agent/*.json` have no repeated id."
sweep: "Base: main 828b45cf. The prototype ran on 05bcaac9; src/evals/runner.ts, src/cli/main.ts and tests/surface/evals.test.ts are the same on both. Lines read with `grep -n` on the base. The DoD passed in the prototype, exit 0. `aidlc cards impact` lists only T0-EVAL-SUITE-QUOTA (issue 1121) and T0-EVAL-PARTIAL-TRIAL (issue 1122), drafted with this card, on these paths: both also change src/evals/runner.ts and tests/surface/evals.test.ts, so `aidlc orch` runs the three one after another. Each was prototyped alone on 05bcaac9; the first to merge moves the line numbers the others cite. The prototype also ran the tests `cards impact` lists for the two files: tests/infra/exec-sync-tree, tests/surface/enum-once, templates, eval-test-temp and evals-exit, 144 pass; layers, test-git-helper and test-temp pass in `check:tree`. The running lanes T1-TEXT-PILOT-HARNESS, T0-ARC-VERIFIED-EVIDENCE and T0-ASYNC-DEPLOY-NO-ID and the registered T0-ARC-REPAIR-CARDS, T0-HEALTH-SAMPLE-WINDOW and T0-RELEASE-TERMINAL-REPLAY share no path with this card. The doc_sync files stay out of allow_paths; docs/OPERATIONS.md is in the allow_paths of T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a change to src/cli/main.ts: the CLI already loads the cases before it runs any"
non_goals:
  - "weights, thresholds, provider behaviour and a direct `runSuite` or `runTrials` call with a hand-built case array"
  - "ids that differ only in letter case: they stay two cases (R2)"
  - "a duplicate id across two directories: `loadEvals` reads one directory per run"
hygiene: "Issue 1126, fix cap 90 changed lines. Prototype on 05bcaac9: 51 changed lines outside the card file (src/evals/runner.ts 5, tests/surface/evals.test.ts 45, the fragment 1). Budget 64 is 125% of 51, rounded up, within the cap of 90. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-EVAL-DUPLICATE-ID tests/surface/evals.test.ts` exits 1, 2 of 3 tests fail. Item 1: `Missing expected exception: eight identical copies of a.json`. Item 3: `--skip-model: ` (empty stderr), `expected: true, actual: false`. Item 2 passes. The issue reproduction gives 1/2 `fail`, then 9/10 `pass` with ids a and b, on the base. Each mutant of item 5 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for src/evals/runner.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the tests commit through `setup()`, whose git helper passes user.name and user.email)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, Evals, after the measurement-word refusal of `loadEvals`: `loadEvals` refuses a case file whose id an earlier file has, naming both files and the id; use `--trials` to repeat a case. evals/README.md and templates/evals/README.md (kept identical): the same rule as a new bullet. docs/ARCHITECTURE.md, the `src/evals/runner.ts` line: `refusing a prompt that names the measurement` gains `or an id an earlier case file has`. changelog.d/T0-EVAL-DUPLICATE-ID.md."
---

# T0-EVAL-DUPLICATE-ID

Issue: 1126

## Deliverable
`aidlc evals run` refuses a case directory in which two files share an id. It names both files and the id and exits 1 before any case runs, so a copied case file cannot raise the pass rate.

## Context
`loadEvals` returns one case per file and checks no id. A copy of a passing file under a new name counts as one more pass. Eight copies turn a failing 1 of 2 into a passing 9 of 10 at the CI threshold of 0.9. The issue asks for a refusal at load, with both file names and the id, also for an identical copy. Repetition stays the job of `--trials`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 pass; on main 05bcaac9 they fail as each states. Item 2 passes. Item 4 holds every existing test of the DoD files.

## Attempt evidence

RED on 2cf00b89 (base 9419952c), Windows: `node --test --test-name-pattern T0-EVAL-DUPLICATE-ID tests/surface/evals.test.ts` exits 1, 2 of 3 fail. Item 1: `Missing expected exception: eight identical copies of a.json`. Item 3: the stderr assertion fails with stderr `--skip-model: ` (empty). Item 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-EVAL-DUPLICATE-ID acceptance 1` in tests/surface/evals.test.ts | pass |
| 2 | `T0-EVAL-DUPLICATE-ID acceptance 2` in the same file | pass (also on the base) |
| 3 | `T0-EVAL-DUPLICATE-ID acceptance 3` in the same file | pass |
| 4 | the DoD runs every existing test of tests/surface/evals.test.ts; `git diff origin/main...HEAD -U0 -- tests/` shows added lines only | pass |
| 5 | mutants below, each alone in a `git archive` copy with a node_modules junction | each failed its named tests |
| 6 | changelog.d/T0-EVAL-DUPLICATE-ID.md; tests/surface/changelog-fragments.test.ts in the DoD | pass |
| 7 | `npm run typecheck` (includes `check:tree`) in the DoD | pass |

Mutant sweep (item 5) and guard sweep. The change adds one guard: the `first !== undefined` refusal on a repeated id.
- M1, guard removed (`if (false) throw`): items 1 and 3 fail.
- M2, ids compared in lower case: item 2 fails with the R1 message for `a` and `A`.
- M3, map keyed by file contents: item 1 row 2 fails (`Missing expected exception: c.json with the id of b.json`).
- M4, message names only the second file: item 1 fails.

The tests that `cards impact` lists for the two files ran on the candidate: exec-sync-tree, enum-once, eval-test-temp, evals-exit and templates, 144 pass, 0 fail.
The sweep cites runner.ts lines of 05bcaac9; on base 9419952c `loadEvals` is at :102 and `runSuite` at :391. The statements still hold.

## PR summary

### What
`loadEvals` refuses a case file whose id an earlier file of the directory already has. The error names both files and the id.

### Why / Intent
A copy of a passing case under a new file name counted as one more pass. Eight copies turned 1 of 2 into 9 of 10 and passed the 0.9 gate (issue 1126).

### How / Behaviour
`loadEvals` keeps a map from case id to file path in file-name order. A second file with a known id throws `eval case files <first> and <second> both have the id <id>`. Ids that differ only in letter case stay separate cases.

### System impact
`aidlc evals run` loads the cases before it runs any. A repeated id now exits 1 with the message on stderr, also with `--trials`. No check, provider call or temporary checkout runs.

### Security
No new input, secret or network access. The refusal closes a way to raise the eval pass rate without a real pass.

### Tests and review
Three new tests in tests/surface/evals.test.ts cover the refusal, letter case and the CLI exit. Four mutants each failed their named tests. R3 reviews the candidate.

### Risk
Low. A case directory with a repeated id now fails to load. The checked-in `evals/*.json` and `evals/agent/*.json` have no repeated id.

### Ownership
The aidlc maintainers own `src/evals/runner.ts` and the eval tests.

### Docs
The changelog fragment states the change. The doc_sync text for docs/OPERATIONS.md, docs/ARCHITECTURE.md and the evals READMEs is written at CLOSE on main.
