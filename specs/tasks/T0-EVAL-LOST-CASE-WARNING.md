---
id: T0-EVAL-LOST-CASE-WARNING
title: "`aidlc evals run --variant` with the verdict `better` or `no-measurable-difference` ends its reason with a warning that names the cases which passed every ref trial and failed every HEAD trial (issue 1205)"
status: todo
branch: T0-EVAL-LOST-CASE-WARNING
worktree: D:\wt\AIDLC\T0-EVAL-LOST-CASE-WARNING
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-EVAL-LOST-CASE-WARNING.md
  - specs/tasks/T0-EVAL-LOST-CASE-WARNING.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/core/trial-compare.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a variant run gives the verdict `better` or `no-measurable-difference`, `runTrials` shall append to its `reason` the warning that `lostCaseWarning` returns for its cases and ref.
  - R2. `lostCaseWarning`, exported from `src/index.ts`, shall return, for the case figures of a complete comparison, the count and the first three ids of the cases that passed every ref trial and failed every HEAD trial, else an empty string.
  - R3. The R2 warning shall give the ids as JSON strings in the order of the report's `cases`, followed by the count of the ids it leaves out.
  - R4. Apart from the R1 warning, `runTrials` shall return the report it returns without this card.
  - R5. `docs/OPERATIONS.md` shall state (a) the two verdicts that warn; (b) the cases named; (c) count, at most three ids, case order; (d) verdict, notes, fields and exit code kept; (e) no gate; (f) this card.
  - R6. `changelog.d/T0-EVAL-LOST-CASE-WARNING.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, test `T0-EVAL-LOST-CASE-WARNING acceptance 1`, with `--variant HEAD~1` and 3 trials. The issue's two examples give `better` and `no-measurable-difference`, each reason ending with the warning for `"retained"`, and so does the text report. A model error and 2 trials give their `compareTrials` reasons with no warning. A replay has no verdict or reason. RED on 87231fb3 with the helper but no call: the first example has no warning. [R1] [R4] [dod arm 2]
  - 2. Same file, acceptance 2, on built case figures. Four lost cases `b`, `a`, `d`, `c` among a partial loss each way and a gain give `4 cases` and `"b", "a", "d" and 1 more`. The partial losses, the gain and a case with no ref figures give an empty string. RED on 87231fb3: the file does not load, as runner.ts exports no `lostCaseWarning`. [R2] [R3] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed. Among them are T1-EVAL-VARIANT acceptance 1 (a gain, and the mirror: `worse` with a lost case keeps its reason), T0-EVAL-PARTIAL-TRIAL acceptance 1, the T0-EVAL-CASE-REPLAY and T0-EVALS-EXIT tests and the `compareTrials` tests. Reviewer-verified: the exit code reads only `checkoutError` (src/cli/main.ts:1844), so it stays. [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant alone fails a named test. No call, the warning replacing the reason, and `better` alone: item 1. A warning on `worse` too: the mirror of item 3. No gate: item 1 and the mirror. Partial losses counted, sides swapped, ids sorted or unquoted, no cap, a capped count, no count of the ids left out, and no guard for a case without ref figures: item 2. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: the paragraph meets R5, the fragment meets R6, and `tests/surface/public-surface.txt` gains the one name `lostCaseWarning`. [R2] [R5] [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included, so `tests/surface/public-surface.test.ts` passes. [R2] [dod arm 1]
depends_on: [T0-EVAL-PATTERN-PREFLIGHT]
budget: 56
tdd: true
sweep: "`aidlc cards impact --worktree` on the prototype: the tests that import runner.ts (exec-sync-tree, enum-once, eval-transcripts, review-bench, templates), layers, eval-test-temp, test-git-helper, test-temp, bug-properties, public-surface, command-lines, doc-claims, budget-doc, card-phase-doc, loop-evidence-docs, card-impact, prose and readme passed (341 tests). The open cards on runner.ts and evals.test.ts run first. T0-CARD-CONTEXT-MINIMUM and T0-PROVIDER-CACHE-USAGE add other public-surface.txt lines. The open cards that change OPERATIONS.md change other sections, except T0-EVAL-TRIAL-HEAD-PIN."
forbid:
  - network
  - "a paid model call: every test uses MockProvider or built figures"
non_goals:
  - "a warning on `worse` or `inconclusive`: the issue scopes the warning to a verdict that improves or stays flat, and `worse` already reports the loss"
  - "a statistical claim, a new report field, a new gate or a new exit code: the warning is text in the existing `reason`"
  - "the reviewer bench and `compareTrials`: issue 1191 covers reviewer recall, and the bench reason is unchanged"
hygiene: "Prototype at 87231fb3: 47 lines (runner.ts 8, evals.test.ts 35, public-surface.txt 1, OPERATIONS.md 2, fragment 1). Budget 56 is about 120% of 47. RED as items 1 and 2 state. All 14 mutants of item 4 failed their named tests. The new tests take about 16 s for 43 temporary checkouts. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n on 87231fb3), T0-BASE-SYNC-CLEAN-MERGE (the tests commit only through `twoCommits`, which passes a git identity)."
doc_sync: "docs/OPERATIONS.md, Evals: a new paragraph between the Variant runs paragraph (line 865) and the Case replay paragraph (line 867). evals/README.md and templates/evals/README.md name the verdicts but not the reason text. That stays true, so they stay as they are."
---

# T0-EVAL-LOST-CASE-WARNING

Issue: 1205

## Deliverable
A variant run with a better or flat verdict warns in its reason of the cases that passed every ref trial and failed every HEAD trial.

## Design
An exported helper, `lostCaseWarning`, builds the warning. `runTrials` calls it after the checkout override. `compareTrials` gives `better` or `no-measurable-difference` only with at least 3 trials per side and no model error or quota hold. The override turns a checkout stop into `inconclusive`. So the verdict is the only condition. The export lets a test check the count, cap and order on built figures, without 48 temporary checkouts.

## Shared hunks
This card runs after T0-EVAL-INCOMPLETE-TOOL-EVIDENCE (issue 1196, merged), T0-EVAL-TRIAL-HEAD-PIN (issue 1204) and T0-EVAL-PATTERN-PREFLIGHT (issue 1197). The card of issue 1206 runs after it. This card changes only these hunks:
- runner.ts: the 5-line `lostCaseWarning` and a blank line after `DIFFERS_NOTE` (:466); in `runTrials` 2 lines after the checkout override (:573).
- evals.test.ts: the name `lostCaseWarning` in the import line (:9); the `Row` type, the `lostRun` helper and two tests after `T0-EVAL-PARTIAL-TRIAL acceptance 1` (:771-803), before `tenCases` (:805).
- public-surface.txt: one line after `lookupOperation` (:351).
- OPERATIONS.md: one paragraph and a blank line after the Variant runs paragraph (:865). No existing line changes.

The 1204 hunks (runner.ts after :543 and the loop line :544, evals.test.ts after `T1-EVAL-VARIANT R5`, OPERATIONS.md after the Case replay paragraph) and the 1197 hunks (runner.ts :82, :118, :261, :290 and :296, evals.test.ts before `T0-EVAL-PARTIAL-TRIAL acceptance 1`) are not near them. A three-way merge with both prototypes on 87231fb3 has no conflict. On the merge, the typecheck is clean and `tests/surface/evals.test.ts` passes 57 of 57. The public-surface.txt line also merges cleanly with the lines that T0-CARD-CONTEXT-MINIMUM and T0-PROVIDER-CACHE-USAGE add.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 47 lines outside the card file. The card is registered on main first, so the PR changes the card file by its run records only. The run records and any R3 repair share the other 52 lines. Recent card PRs wrote 35 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/core/trial-compare.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass.

## PR summary
### What
A variant eval run with the verdict `better` or `no-measurable-difference` now warns in its reason of lost cases. A lost case passed every ref trial and failed every HEAD trial.
### Why / Intent
Issue 1205: a flat or better total could hide a case that HEAD lost completely.
### How / Behaviour
The exported `lostCaseWarning` gives the count and at most three ids in case order. `runTrials` appends it to the reason after the checkout override.
### System impact
CLI/API/state compatibility: the reason text grows only for those two verdicts with a lost case. Verdicts, report fields and exit codes stay.
Performance and resource lifetime: one filter over the cases.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new input or path. Untrusted input: case ids, quoted as JSON strings.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
Two tests in `tests/surface/evals.test.ts`: MockProvider variant runs and built case figures.
Failure cases: a model error, 2 trials, a replay, partial losses, a gain and a case with no ref figures give no warning.
Evidence and verification limits: DoD exit 0 on Windows 11. CI runs the full suite on Linux.
### Risk
Low: text appended to an existing reason; no gate reads it.
Failure and detection: a wrong count, order or verdict fails the two new tests.
Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-EVAL-LOST-CASE-WARNING, goal g-20261219170130-a5a8a1, issue 1205.
### Docs
`docs/OPERATIONS.md`, Evals: a Lost cases paragraph. Changelog fragment.

## Attempt evidence
RED on 50ce4e64 (tests and helper, no call): acceptance 1 got the reason without the warning. Tests alone: the file did not load, no export `lostCaseWarning`. Mutants: `_local/lanes/T0-EVAL-LOST-CASE-WARNING/mutants.txt`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-EVAL-LOST-CASE-WARNING acceptance 1` | pass |
| 2 | `T0-EVAL-LOST-CASE-WARNING acceptance 2` | pass |
| 3 | DoD: every test of the four DoD files passes; no existing line changed; main.ts:1844 reads only `checkoutError` | pass |
| 4 | Guard sweep: M1-M5 (call and verdict gate) fail item 1 or the T1-EVAL-VARIANT mirror; M6-M14 fail item 2 | 14 of 14 killed |
| 5 | OPERATIONS.md paragraph, fragment, one public-surface line | for R3 |
| 6 | `npm run typecheck` exit 0, check:tree included | pass |
