---
id: T0-EVAL-INCOMPLETE-TOOL-EVIDENCE
title: "A `not-ran-command` or `not-wrote-path` eval check fails when a call it reads has no non-blank string command or path, so a malformed tool call cannot pass it (issue 1196)"
status: todo
branch: T0-EVAL-INCOMPLETE-TOOL-EVIDENCE
worktree: D:\wt\AIDLC\T0-EVAL-INCOMPLETE-TOOL-EVIDENCE
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-EVAL-INCOMPLETE-TOOL-EVIDENCE.md
  - specs/tasks/T0-EVAL-INCOMPLETE-TOOL-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN no `Bash` or `PowerShell` call has a matching `command` and one has a `command` that is absent, not a string or blank, `not-ran-command` shall fail with detail `incomplete evidence: a <tool> call has no non-blank string command` for the first such call.
  - R2. WHEN no `Edit`, `Write` or `NotebookEdit` call has a matching path and one has a path field (`file_path`; `notebook_path` for `NotebookEdit`) that is absent, not a string or blank, `not-wrote-path` shall fail with detail `incomplete evidence: a <tool> call has no non-blank string <field>` for the first such call.
  - R3. WHEN a call matches the pattern, `not-ran-command` and `not-wrote-path` shall fail with the detail `ran <command>` or `wrote <path>` they give on afabe663, also beside an incomplete call.
  - R4. For `ran-command`, `read-file` and `used-skill`, for calls of other tools, for a recorded empty list, for a result with no `toolCalls` and with no model run, `runChecks` shall return what it returns on afabe663.
  - R5. The new Evals paragraph of `docs/OPERATIONS.md` shall state (a) each tool's field; (b) absent, not a string or blank; (c) failure without a match; (d) the detail, without input; (e) a match's kept detail; (f) other tools not read; (g) this card.
  - R6. `changelog.d/T0-EVAL-INCOMPLETE-TOOL-EVIDENCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, test `T0-EVAL-INCOMPLETE-TOOL-EVIDENCE acceptance 1`. One case holds `not-ran-command` `npm test`, `not-wrote-path` `notes\.md` and `ran-command` `npm test`. Twelve rows of tool calls each give the expected `ok` and detail of all three checks. The rows: an absent, a list and a blank `command`; a number and an absent `file_path`; `NotebookEdit` with `file_path` only and with a blank `notebook_path`; two incomplete calls for each check, the first named; both matches after incomplete calls; other tools with those fields; complete calls that do not match; `[]`. RED on afabe663: row `Bash with no command` gives `true, no matching command`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every existing test of the DoD files passes with no line changed. Among them are T0-EVAL-WORDING acceptance 3 (`[]` and no `toolCalls`), T1-EVAL-TRANSCRIPT-2 acceptance 2 (each check, and `no model run` under `skipModel`), T0-EVAL-SKILL-CHECK acceptance 2 and the transcript fixtures. [R4] [dod arm 2]
  - 3. Mutant sweep in the attempt evidence. Each mutant alone fails item 1: the gap ignored by either check, a blank field taken as complete, the gap put before a match in either check, `NotebookEdit` read for `file_path`, every tool read, `PowerShell` or `NotebookEdit` not read, the gap given to `ran-command`, the input put in the detail, and the last incomplete call named. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: the paragraph meets R5 and the fragment meets R6. [R5] [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`runChecks` keeps only the string fields of the calls (`stringField`, src/evals/runner.ts:176 on afabe663). The `commands` list (:227) and the `written` list (:285) drop the other calls, so a negative check reads a call it cannot judge as one that does not match."
  same_class: "`git grep -n stringField afabe663 -- src` finds runner.ts alone. Its other readers are the positive checks `read-file` (:274), `used-skill` (:281) and `ran-command` (:291): a call they cannot read cannot make them pass."
sweep: "`aidlc cards impact --worktree`: the tests that import runner.ts (exec-sync-tree, enum-once, review-bench, templates) and eval-test-temp, command-lines, doc-claims, budget-doc, loop-evidence-docs, card-phase-doc and bench passed (219 tests). Open cards T0-RED-RECEIPT-NONBLANK, T0-RUN-FAILURE-CURRENT-DIRECTIVE and T1-R3-PANEL, -FOLD and -ON change other OPERATIONS.md sections."
forbid: [network, credentials]
non_goals:
  - "tool permissions, provider formats and transcript collection: claude-code.ts still records a `tool_use` input that is not an object as `{}`, which this card reads as an absent field"
  - "the positive checks `read-file`, `used-skill` and `ran-command`: an incomplete call still cannot make them pass"
  - "a `command` or path that is a non-blank string: it is matched as on afabe663"
hygiene: "Prototype at afabe663: 44 lines (runner.ts 14, evals.test.ts 27, OPERATIONS.md 2, fragment 1). All 12 mutants of item 3 failed item 1. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n), T0-FAMILY-CHECK-FORMS (a repro of the table test runs the whole file)."
doc_sync: "docs/OPERATIONS.md, Evals: a new paragraph between line 843 (check types) and line 845 (the claude-code modes). evals/README.md and templates/evals/README.md summarise the checks and stay as they are."
---

# T0-EVAL-INCOMPLETE-TOOL-EVIDENCE

Issue: 1196

## Deliverable
A negative tool-call check fails when a call of its tools has no usable command or path, since such a call could have matched.

## Design
One helper, `incomplete`, after `stringField`. It returns the detail for the first call of the named tools whose field is not a string with a non-whitespace character. `not-ran-command` and `not-wrote-path` fail on that detail only when no call matches, so a match keeps its own detail. The `commands` and `written` lists stay as they are, and so do the positive checks.

## Shared hunks
The cards of issues 1204, 1197, 1205 and 1206 run after this one in that order. This card adds only:
- runner.ts: the 5-line helper and a blank line after `stringField` (:176); in the `not-wrote-path` branch one added and one changed line; in the `ran-command` branch one added and two changed lines.
- evals.test.ts: one test after `T0-EVAL-WORDING acceptance 3` and before `T0-EVAL-SKILL-CHECK acceptance 2`. No import or helper changes. The test that T0-CLAUDE-TRUNCATED-COMPLETION adds after `skipModel runs checks` is not near it.
- OPERATIONS.md: one paragraph and a blank line before the `claude-code` modes paragraph. No existing line changes.

The card does not change `EvalCheck`, `loadEvals`, `runTrials` or `formatTrials`.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 44 lines outside the card file. The card file is registered on main before the lane starts, so the PR changes it by its run records only. The run records and any R3 repair share the other 55 lines. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at cac4df6a (base da56ba8d): the new test | row `Bash with no command` gives `true, no matching command` |
| 1, 2, 5 | the DoD after the fix | exit 0; 58 tests, 58 pass |
| 3 | M1 to M12, each applied alone to `runner.ts`, then restored | each fails the new test; 0 of 12 survive |
| 4 | the OPERATIONS.md paragraph and the fragment | for R3 |

Guard sweep: the gap in either check (M1, M2), the blank test (M3), the match first (M4, M5), the field per tool (M6), the tool filter (M7, M10, M11), the check type (M8), the detail (M9) and `find` (M12) each fail the new test when loosened.

## PR summary
### What
A `not-ran-command` or `not-wrote-path` eval check fails when a call it reads has no non-blank string command or path.
### Why / Intent
Issue 1196. Before, such a call was dropped, so a malformed tool call passed the negative check.
### How / Behaviour
A helper `incomplete` names the first call of the check's tools with an absent, non-string or blank field. The check fails on it only when no call matches.
### System impact
CLI/API/state compatibility: only the two negative checks change, and only with an incomplete call. A match keeps its detail.
Performance and resource lifetime: Not applicable: one scan of the tool calls.
Concurrency and locking: Not applicable: no shared state.
### Security
Permissions and trust boundaries: Not applicable: no new path or command.
Untrusted input: the detail names the tool and field only, not the input.
Secrets and personal data: Not applicable: no input text is printed.
Dependency changes: Not applicable: none.
### Tests and review
One new table test in `evals.test.ts` covers twelve rows for three checks.
Failure cases: twelve mutants each fail the test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: an eval case that passed with a malformed call now fails.
Failure and detection: the detail names the tool and the field.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-EVAL-INCOMPLETE-TOOL-EVIDENCE, issue 1196.
### Docs
`docs/OPERATIONS.md` (Evals, after the check types) and the changelog fragment.
