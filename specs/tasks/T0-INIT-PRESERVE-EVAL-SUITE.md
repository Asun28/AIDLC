---
id: T0-INIT-PRESERVE-EVAL-SUITE
title: "`aidlc init` skips the sample eval case when `evals/` holds a top-level `.json` file (issue 1213)"
status: merged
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
