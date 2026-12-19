---
id: T0-INIT-PRESERVE-EVAL-SUITE
title: "`aidlc init` skips the sample eval case when `evals/` holds a top-level `.json` file (issue 1213)"
status: todo
branch: T0-INIT-PRESERVE-EVAL-SUITE
worktree: D:\wt\AIDLC\T0-INIT-PRESERVE-EVAL-SUITE
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-ci-dependency.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-PRESERVE-EVAL-SUITE.md
  - specs/tasks/T0-INIT-PRESERVE-EVAL-SUITE.md
dod_command: npm run typecheck && node --test tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the target's `evals/` is a directory holding a top-level name that ends `.json`, `aidlc init` shall skip `evals/example-regression.json` and no other file, also with `--force`.
  - R2. WHEN R1 applies, `aidlc init` shall list `evals/example-regression.json (an eval suite exists)` in `skipped`, also on a dry run.
  - R3. WHEN R1 applies to a suite that `loadEvals` loads, `aidlc evals run --skip-model --threshold 0.9` shall give the same case ids, failed ids and gate before and after `aidlc init`.
  - R4. WHEN `evals/` is absent, or is a directory with no top-level `.json` name, `aidlc init` shall write the sample as before.
  - R5. IF the stat or the listing of `evals` fails with a code other than ENOENT, THEN `aidlc init` shall throw that error before its first write.
  - R6. docs/OPERATIONS.md (Setup) shall state (a) that init skips `evals/example-regression.json` when `evals/` holds a top-level `.json` file; (b) that `--force` does not change this; (c) that the sample can change that suite's verdict; (d) this card.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/init-ci-dependency.test.ts` test `T0-INIT-PRESERVE-EVAL-SUITE 1`, each option set: nine cases with c1 failing, and one passing case with `npm test` failing. RED on db0acecf. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, test `T0-INIT-PRESERVE-EVAL-SUITE 2`: a customized non-JSON sample stays, with and without `--force` (RED on db0acecf). An empty target and one with only `evals/README.md` and `evals/review/a.json` get it. [R1] [R2] [R4] [dod arm 2]
  - 3. Same test: with `evals` a link to itself, init throws ELOOP and writes no file. [R5] [dod arm 2]
  - 4. The typecheck and every other DoD test pass, `check:tree` (`mirror.test.ts`, `readme.test.ts`) included. [dod arm 1] [dod arm 2]
  - 5. Attempt evidence: each mutant fails item 1, 2 or 3: no suite check, a suite always found, no `.json` filter, no directory check, no sample-name check, `existsSync` for the stat, `throwIfNoEntry: true`. [R1] [R4] [R5]
  - 6. Reviewer-verified against the diff: R6, R7, and that no catch wraps the listing of R5. [R5] [R6] [R7]
budget: 53
tdd: true
diagnosis:
  root_cause: "On db0acecf init.ts:218 copies `templates/evals/` unconditionally. `loadEvals` (runner.ts:108-109) reads each top-level `.json` of `evals/` as a case, and `runSuite` (:428-432) scores them together."
  same_class: "No other file init writes is read as an eval case."
forbid: [network]
non_goals:
  - "editing `src/evals/runner.ts`, which four registered eval cards change; init repeats the loader's name test"
  - "parsing case files: any top-level `.json` name counts"
  - "an `evalsDir` other than `evals/`: init reads only `evals/`, where it writes the sample"
  - "an `evals` file: as on db0acecf, a dry run lists the sample (test 2) and an actual init fails writing under it"
  - "changes to scoring, thresholds, workflows, or the settings and hook merge"
hygiene: "No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 19: two sentences after the paragraph text that readme.test.ts pins."
---

# T0-INIT-PRESERVE-EVAL-SUITE

Issue: 1213

## Deliverable
`aidlc init` leaves an existing eval suite and its verdict as they are: it skips and reports the sample case.

## Shared hunks
Issue 1214 (T0-INIT-SCANNER-BASE) follows in init.ts and its tests. Hunks on db0acecf:
- src/scaffold/init.ts: three lines after line 165; one `copyTree` line after line 185.
- tests/surface/init-ci-dependency.test.ts: line 4, three imports after line 6, two tests at the end.
- docs/OPERATIONS.md line 19: two sentences at the end.

## Size estimate
The prototype changes 51 lines. `budget: 53` leaves 46 lines for run records under the issue's 99-line cap. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on db0acecf items 1 and 2 fail.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED at e85e6365 (base bdb2112d): tests 1 and 2 | `no option: verdict` and `force false` |
| 1 to 4 | the DoD after the fix | exit 0; `check:tree` 470 pass; the DoD tests 27 pass |
| 5 | M1 to M7 of item 5, each applied alone to `init.ts`, then restored | each fails test 1 or 2; M6 at `a write before the stat` |
| 6 | the diff of `init.ts`, the doc and the fragment | for R3 |

Guard sweep: the suite check (M1, M2), the `.json` filter (M3), the directory check (M4), the sample name (M5) and the stat form (M6, M7) each fail a new test when loosened.

## PR summary
### What
`aidlc init` no longer adds `evals/example-regression.json` when `evals/` holds a top-level `.json` file, also with `--force`. It lists the sample in `skipped` as `(an eval suite exists)`.
### Why / Intent
Issue 1213. The sample became one more case of an existing suite, so it could change that suite's gate. The eval loader stays unchanged.
### How / Behaviour
Before its first write, `initProject` stats `evals/` and lists it. `copyTree` skips the sample when the listing holds a `.json` name. A stat or listing error other than ENOENT stops init.
### System impact
CLI/API/state compatibility: one new `skipped` entry; no option, exit code or record changes.
Performance and resource lifetime: Not applicable: one stat and one directory listing.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: init reads only the target's `evals/`.
Untrusted input: file names under `evals/` are only tested for a `.json` ending.
Secrets and personal data: Not applicable: the report names a template path only.
Dependency changes: Not applicable: none.
### Tests and review
Two new tests in `init-ci-dependency.test.ts` compare the eval verdict before and after init, and cover force, an empty target and a self-linked `evals`.
Failure cases: seven mutants each fail a new test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: one skip condition in the template copy.
Failure and detection: a wrong skip shows in the `skipped` list of the init report.
Rollback and state recovery: revert the commit; init stores no state.
### Ownership
Card T0-INIT-PRESERVE-EVAL-SUITE, issue 1213.
### Docs
`docs/OPERATIONS.md` (Setup) and the changelog fragment.
