---
id: T0-CI-FACTS-TEST
title: "A surface test checks that the workflows produce each required check, the three push path lists agree and the docs test files exist"
status: merged
branch: T0-CI-FACTS-TEST
worktree: D:\wt\AIDLC\T0-CI-FACTS-TEST
allow_paths:
  - tests/surface/ci-facts.test.ts
  - changelog.d/T0-CI-FACTS-TEST.md
  - specs/tasks/T0-CI-FACTS-TEST.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/ci-facts.test.ts tests/surface/ci-shard.test.ts tests/core/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. New `tests/surface/ci-facts.test.ts` shall hold `ciFactProblems(dir)`, which reads `<dir>/aidlc.config.json` through `ProjectConfig` (`src/config.ts:118`) and each `.yml` or `.yaml` file under `<dir>/.github/workflows` with `yaml` (`package.json:44`), and returns a problem for each `github.requiredChecks` name (`aidlc.config.json:20-25`) that no job produces. `checkNames(id, job)` gives what a job produces: its `name`, else its id; with a `strategy.matrix`, that text followed by each combination of the matrix values, in key order, joined by `, ` in parentheses. On main: `check (ubuntu-latest, 22)` (`ci.yml:25-31`), `check-windows-shard (1)` to `(4)` (`:48-53`), `check (windows-latest, 22)` (`:70-71`), `build-test` (`aidlc-ci.yml:18`), `Gitleaks (committed history)` (`security-scanners.yml:18-19`).
  - R2. It shall return a problem for `on.push.paths-ignore` of `aidlc-ci.yml` (`:6-12`) and for `on.push.paths` of `docs-check.yml` (`:9-15`) when that list, sorted, differs from `on.push.paths-ignore` of `ci.yml` (`:6-12`), sorted. The `ci.yml` list stays pinned by `tests/surface/ci-shard.test.ts:67-70`.
  - R3. It shall return a problem for each word ending in `.test.ts` of a `run` of `docs-check.yml` (`:34`, three files on main) that names no file under `<dir>`, and one when no such word exists.
  - R4. The problem texts shall be, exactly: `required check "<name>" is produced by no job`; `<file> on.push.<key> differs from ci.yml on.push.paths-ignore`; `docs-check.yml runs <path>, which does not exist`; `docs-check.yml runs no test file`.
  - R5. The card shall change no workflow, `aidlc.config.json`, `package.json`, `src/` file or other test file; `tests/core/config.test.ts:10` stays as on main (it pins the intended list; this test checks that the workflows supply it).
  - R6. `changelog.d/T0-CI-FACTS-TEST.md` shall state R1 to R3 in the form of `changelog.d/README.md`, qualifier `tests`.
acceptance:
  - 1. `ciFactProblems` of the repository root is `[]`. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file: a helper copies `.github/workflows`, `aidlc.config.json` and the docs test files into a `tmpDir` (`tests/infra/helpers.ts:18`), replaces one text in one workflow and asserts the text changed. Each row gives exactly its one R4 problem: `build-test:` renamed in aidlc-ci.yml; `node: [22]` made `[24]` in ci.yml (`check (ubuntu-latest, 22)`); `specs/**` dropped from aidlc-ci.yml; the same from docs-check.yml; `t1-plan.test.ts` renamed to a missing file; every test path removed from the docs-check `run`. [R1] [R2] [R3] [R4] [dod arm 3]
  - 3. Same file: `checkNames` of job `j` with matrix `{ os: [a, b], node: [1, 2] }` gives `j (a, 1)`, `j (a, 2)`, `j (b, 1)`, `j (b, 2)` in that order. [R1] [dod arm 3]
  - 4. Guard sweep in the attempt evidence, each change alone in the test file, then restored, failing a test: no matrix expansion; only the first value of each matrix key; `name` ignored; the aidlc-ci comparison dropped; the docs-check comparison dropped; the no-test-file problem dropped; the existence check dropped; `requiredChecks` not read. The issue's three mutants (`build-test` renamed, `specs/**` dropped, a missing test file), each on a copy of the repository files, fail item 1. [R1] [R2] [R3]
  - 5. On the committed candidate, `git diff origin/main...HEAD --stat` lists only the test file, the changelog fragment and this card, and `git status --short --untracked-files=all` in the worktree is empty (reviewer-verified). [R5]
  - 6. The fragment states R6 (reviewer-verified) and `changelog-fragments.test.ts` passes. [R6] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes (`test-temp.test.ts` holds the copies to `tmpDir`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: false
sweep: "Main 83bdc9e6; every cited file is unchanged at c462850b. `git grep -l -E '\\.github/workflows|requiredChecks|docs-check' -- tests`: 15 files. `ci-shard.test.ts`, `bench.test.ts`, `workflow-permissions.test.ts` and `command-lines.test.ts` read workflows; `tests/core/config.test.ts:37-39` compares the configured list with its literal. None compares a required name with a job, the aidlc-ci or docs-check list with ci.yml, or checks that the docs test files exist."
forbid: [network, "a change of a workflow, aidlc.config.json or package.json", a change under src/, removing or weakening an assertion]
non_goals:
  - "the events and path filters under which a job runs (a required check produced only on push, or only for some paths)"
  - "a matrix with `include` or `exclude`, a non-list matrix value, or a matrix job with a `name` (none on main; the GitHub name of the last is Not established)"
  - "the GitHub ruleset of `docs/OPERATIONS.md:802` and the workflows under `templates/`"
hygiene: "Issue 576, the design agreed with Codex (D1 of the wave 7 consult). tdd is false: the test checks files that already agree on main and the card changes none of them, so no commit of the branch fails it for the right reason without a broken workflow, which R5 forbids; the proof is the item 2 and 3 rows and the item 4 sweep (precedents T0-LOCK-REFUSAL-FAST, T0-BENCH-EXPORT-REPO-COPY). Fragment: the suite now fails on a broken CI fact, recorded as tests (precedents T1-TEST-INPROC-REST, T1-TEST-INPROC-B-2). A non-list matrix value throws on any job. An `include` or `exclude` key expands as a matrix key (names with `[object Object]`): on a job that produces a required check the test fails; on another job it can pass (the shard matrix is pinned by `ci-shard.test.ts:36`). Budget, added plus deleted lines of the run's diff, the card registered on main before it: a drafting prototype outside the repository, 80 lines for the test file, 1 for the fragment, about 25 of attempt evidence. Prototype on main 83bdc9e6, Windows 11, Node 22.23.1: 3 of 3 pass, typecheck clean, each item 4 change failed a test and each mutant failed item 1. DoD on main without the new file: exit 0 in 35.7 s (check:tree 102 tests, the three files 15)."
doc_sync: none
---

# T0-CI-FACTS-TEST

## Deliverable
Issue 576, Proposed work: one surface test that reads both sides of three CI facts written in several files.

## Acceptance
The `dod_command` above; expected exit code 0.

## Attempt evidence

Attempt 1, base d0505e92, Windows 11. tdd: false (card hygiene), so no RED receipt.

| Item | Proof | Result |
|---|---|---|
| 1 | `ci-facts.test.ts` acceptance 1 | ok |
| 2 | `ci-facts.test.ts` acceptance 2, six rows | ok |
| 3 | `ci-facts.test.ts` acceptance 3 | ok |
| 4 | sweep output below | each change failed a test; each mutant failed acceptance 1 |
| 5 | `git diff origin/main...HEAD --stat`, `git status --short --untracked-files=all` | reviewer-verified |
| 6 | `changelog-fragments.test.ts` in the DoD | ok |
| 7 | DoD: typecheck, `check:tree` | ok |

DoD (`dod_command`): exit 0 in 77 s; `check:tree` tests 102 pass 102 fail 0; the four files tests 18 pass 18 fail 0; typecheck no errors.

Guard sweep, each change alone in `tests/surface/ci-facts.test.ts`, then restored (raw output):
```
no matrix expansion: exit 1; not ok 1 (acceptance 1), not ok 2 (acceptance 2), not ok 3 (acceptance 3)
only the first value of each matrix key: exit 1; ok 1 (acceptance 1), ok 2 (acceptance 2), not ok 3 (acceptance 3)
name ignored: exit 1; not ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
aidlc-ci comparison dropped: exit 1; ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
docs-check comparison dropped: exit 1; ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
no-test-file problem dropped: exit 1; ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
existence check dropped: exit 1; ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
requiredChecks not read: exit 1; ok 1 (acceptance 1), not ok 2 (acceptance 2), ok 3 (acceptance 3)
```
Issue mutants, each on a copy of the repository files, `--test-name-pattern "acceptance 1"` (raw output):
```
MUTANT rename-build-test: exit 1 not ok 1 - T0-CI-FACTS-TEST acceptance 1
MUTANT drop-specs-docs: exit 1 not ok 1 - T0-CI-FACTS-TEST acceptance 1
MUTANT drop-specs-aidlc: exit 1 not ok 1 - T0-CI-FACTS-TEST acceptance 1
MUTANT missing-test-file: exit 1 not ok 1 - T0-CI-FACTS-TEST acceptance 1
```

## PR summary

### What
`tests/surface/ci-facts.test.ts` fails when a required check of `aidlc.config.json` is the name of no check a workflow job produces, when the push path lists of `ci.yml`, `aidlc-ci.yml` and `docs-check.yml` hold different entries, or when a test file `docs-check.yml` runs does not exist.

### Why / Intent
Issue 576: a renamed job left a required check pending until the CI timeout, and a path ignored by `ci.yml` but missing from `docs-check.yml` ran no check. No test read both sides.

### How / Behaviour
`ciFactProblems(dir)` parses the workflows with `yaml` and derives each job's check names (its `name`, else its id, with matrix combinations). Rows on `tmpDir` copies each break one fact and expect exactly that problem.

### System impact
Tests only; no workflow, configuration or source file changes.

### Security
No new input, network use or command.

### Tests and review
The new file; the attempt evidence holds the guard sweep.

### Risk
Low. Unsupported matrix forms are outside scope and are not guaranteed to fail this checker.

### Ownership
Card T0-CI-FACTS-TEST.

### Docs
`changelog.d/T0-CI-FACTS-TEST.md`.
