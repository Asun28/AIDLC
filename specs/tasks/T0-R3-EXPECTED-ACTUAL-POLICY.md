---
id: T0-R3-EXPECTED-ACTUAL-POLICY
title: "Both REVIEW.md copies ask a formal (R3) block reason for labelled expected and actual clauses, and reviewPolicyVersion moves to REVIEW.md@11 (issue 1390, card 2 of 2)"
status: todo
branch: T0-R3-EXPECTED-ACTUAL-POLICY
worktree: D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL-POLICY
allow_paths:
  - REVIEW.md
  - templates/REVIEW.md
  - aidlc.config.json
  - templates/aidlc.config.json
  - docs/OPERATIONS.md
  - tests/surface/templates.test.ts
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-R3-EXPECTED-ACTUAL-POLICY.md
  - specs/tasks/T0-R3-EXPECTED-ACTUAL-POLICY.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Both copies of `REVIEW.md` shall hold the line of section Line directly after the reason-format line of `## Output contract`, with every other line unchanged.
  - R2. `reviewPolicyVersion` shall be `REVIEW.md@11` in `aidlc.config.json` and `templates/aidlc.config.json`.
  - R3. The version sentence of `docs/OPERATIONS.md` shall open as section Version history gives, naming `REVIEW.md@11` as current with every earlier move kept.
  - R4. In `tests/surface/templates.test.ts`, each version pin and test title that names the current version, and the `HISTORY` list, shall match R2 and R3.
  - R5. The rows of `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md` shall carry the two test titles that R4 renames.
  - R6. `changelog.d/T0-R3-EXPECTED-ACTUAL-POLICY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts`, describe `the labelled clauses of a formal block reason in REVIEW.md (T0-R3-EXPECTED-ACTUAL-POLICY)`, test `acceptance 1` passes: in both copies the R1 line directly follows the reason-format line under `## Output contract`. [R1] [dod arm 2]
  - 2. `tests/surface/mirror.test.ts`, run by the typecheck through `check:tree`, passes unchanged, so the two copies stay identical. [R1] [dod arm 1]
  - 3. `tests/surface/templates.test.ts` passes with every pin at `REVIEW.md@11`, the `HISTORY` list holding this card's move and the `@10` move, and the title guard of T0-REVIEW-VERSION-TITLES passing. [R2] [R3] [R4] [dod arm 2]
  - 4. `tests/surface/test-audit.test.ts`, run through `check:tree`, passes with the two renamed rows. [R5] [dod arm 1]
  - 5. `tests/core/review-policy.test.ts`, `tests/surface/pre-review.test.ts` and `tests/surface/r2-pass-notes.test.ts` pass unchanged. [R1] [dod arm 2]
  - 6. Attempt evidence: with the test and audit changes and no other change, the tests of items 1 and 3 fail at an assertion, not at load; it holds the `not ok` line and the first error line of each, verbatim. [R1] [R2] [R3] [R4]
  - 7. Reviewer-verified against the diff: `docs/OPERATIONS.md` changes only the opening of the version sentence, and the fragment meets R6. [R3] [R6] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [R5] [dod arm 1]
depends_on: [T0-R3-EXPECTED-ACTUAL, T0-CARD-TEST-PROOF-FORM]
budget: 60
tdd: true
sweep: "Main 80c47c6f. `REVIEW.md@10` pins: both configs, line 13; the version sentence in `docs/OPERATIONS.md` line 607; `tests/surface/templates.test.ts` (5 titles, 7 assertions and `HISTORY`); two rows each of `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md`. Records of earlier cards and fragments stay as they are. Readers of the real REVIEW.md text: the DoD tests, `mirror` and `prose` in `check:tree`, and `tests/infra/init.test.ts` (existence only); the bench and mutant tests write their own REVIEW.md. aidlc cards impact: T0-CARD-COMPACT-EXAMPLE and T0-CARD-TEST-PROOF-FORM change other tests of `tests/surface/templates.test.ts`; T1-R3-PANEL-ON changes `aidlc.config.json`; 26 open cards change `docs/OPERATIONS.md`. The held T0-LOOP-COMMAND-VALIDATION and T0-PLAN-PROJECT-GUIDANCE (issue 1290) and the held issue 1342 cards keep their hold. No registered issue 1342 card names the version sentence. The orchestrator runs no two cards on a shared file at once."
forbid: [network, credentials]
non_goals:
  - "the prompts, `VERDICT_CONTRACT` and the verdict readers: card 1, T0-R3-EXPECTED-ACTUAL"
  - "the R2 reason format, the grading, the block policy and every other line of `REVIEW.md`"
  - "the `reviewer` agent (both copies), used only where `formalReview.command` is empty"
  - "records of earlier cards, earlier changelog fragments and the earlier moves of the version history"
hygiene: "On the prototype, each of 4 mutants, applied alone, fails a named test. RED first: the new test, the pins, the titles and the two audit rows, committed before the text. Both `REVIEW.md` copies and both configs change in one commit each pair; write the line once and copy it byte for byte. Before this card merges, finish or recover every formal review reservation of the other runs, and start no formal review of another card until the main checkout holds the merge: a recovered request keeps its reservation's version, but its decision is recorded with the configured version."
doc_sync: "docs/OPERATIONS.md line 607 (section Pre-review (R2)), the opening of the version sentence and no other line. The held issue 1342 cards move passages of this file; none names this sentence."
---

# T0-R3-EXPECTED-ACTUAL-POLICY

Issue: 1390

## Deliverable
Both `REVIEW.md` copies ask a formal (R3) block reason to state why it violates as labelled `expected` and `actual` clauses, and `reviewPolicyVersion` moves to `REVIEW.md@11`.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1390`, READY, order 8.
Codex's card agreement (round 1, option A) splits it in two: this card holds the policy text and its version move, and card 1 holds the prompts.
Each earlier rule change of the output contract moved `reviewPolicyVersion`: the class tag, the `[pre-existing]` tag and the severity section.
The orchestrator holds dispatch until the one-week observation baseline of issue 1388 ends, as for card 1.
The R3 gate, its fail-closed verdict handling, the grading and the block policy are unchanged.
Draft evidence: `_local/orch-2026-12-19/issue-1390/`, on card 1's prototype plus the prototypes of issues 1382 and 1389.

## Line
The line, verbatim, in both copies:

``In a formal (R3) block reason, `<why it violates>` is short labelled clauses, `expected <behavior>, actual <behavior>`, as in `[spec] [P1] 2 (class: empty-input) @ src/a.ts:9: expected rejection, actual success -> reject blank input`; an R2 block reason keeps the free-form text.``

## Version history
In `docs/OPERATIONS.md`, the version sentence opens as below; the clauses after `T0-REVIEW-DIM6-SPECIAL-CASE` stay as they are:

```text
`reviewPolicyVersion` is `REVIEW.md@11` in both configs (card T0-R3-EXPECTED-ACTUAL-POLICY asked formal block reasons for labelled expected and actual clauses; T0-REVIEW-DIM6-SPECIAL-CASE moved it to `REVIEW.md@10` with dimension 6 for code that returns a test's expected result; T0-REVIEW-AREAS moved it ...
```

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype changes 57 lines outside this file. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.
## PR summary
### What
The review policy asks a formal (R3) block for labelled `expected` and `actual` clauses. Before, the reason was free text. Now a reason reads `expected rejection, actual success -> reject blank input`.
### Why / Intent
A worker had to work out the two behaviours from free text (issue 1390). PR 1465 changed the prompt. This PR brings the policy into line, and changes no verdict schema.
### How / Behaviour
One line follows the reason-format line in both `REVIEW.md` copies. Read `REVIEW.md` first, then the two configs, then `tests/surface/templates.test.ts`.
### System impact
The formal reviewer receives the new line with the policy text.
CLI/API/state compatibility: `reviewPolicyVersion` moves to `REVIEW.md@11` in both configs. An earlier pass stays valid for its own candidate only. No command, option or record form changes.
Performance and resource lifetime: Each review prompt grows by one line. The change starts no process and opens no file.
Concurrency and locking: No lock changes. A review that is active during the merge can record the new version for a request made under the old one, so no other formal review may be active then.
### Security
Permissions and trust boundaries: Not applicable: the change adds no path and no permission.
Untrusted input: Not applicable: the change adds no input.
Secrets and personal data: Not applicable: the change handles no secret and no personal data.
Dependency changes: Not applicable: no package changes.
### Tests and review
A new test in `tests/surface/templates.test.ts` proves the line and its position in both copies. The version tests now expect `REVIEW.md@11`.
Failure cases: The new test fails when the line is absent, moved, repeated or in another section. The version tests fail on an old version.
Evidence and verification limits: The DoD tests passed on Windows. CI runs the full suite. Not verified: how often a reviewer model obeys the new line.
### Risk
Low. The change is policy text and one version string.
Failure and detection: A reviewer can ignore the form. The loop still reads the reason, and the reader sees free text.
Rollback and state recovery: Revert the merge commit. Recorded decisions keep the version they name.
### Ownership
Card T0-R3-EXPECTED-ACTUAL-POLICY, goal g-20261222231730-e2445c, issue 1390.
### Docs
`docs/OPERATIONS.md` (version sentence) and `changelog.d/T0-R3-EXPECTED-ACTUAL-POLICY.md`.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/templates.test.ts`, `acceptance 1` of the card's describe. Guard sweep: the line removed, moved to the section end, repeated, or moved with its format line under another heading | pass; each of the 4 mutants failed it |
| 2 | `tests/surface/mirror.test.ts` in `check:tree` | pass |
| 3 | `tests/surface/templates.test.ts`: pins, `HISTORY`, title guard. Sweep: one config or both at `@10`, the `@10` move dropped | pass; each of the 3 mutants failed a named test |
| 4 | `tests/surface/test-audit.test.ts` in `check:tree` | pass |
| 5 | `tests/core/review-policy.test.ts`, `tests/surface/pre-review.test.ts`, `tests/surface/r2-pass-notes.test.ts` | pass, unchanged |
| 6 | RED commit a779ca6d (tests and audit rows only), `node --test --test-reporter=tap tests/surface/templates.test.ts`: `not ok 24 - T1-REVIEW-INPUTS acceptance 4 and 5: REVIEW.md names the advisory tags, both configs carry the current policy version (REVIEW.md@11 since T0-R3-EXPECTED-ACTUAL-POLICY), and the docs record the cap refusal, the policy hash, the delta and the tags`: `D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL-POLICY\templates\aidlc.config.json policy version`<br>`not ok 1 - acceptance 10: both REVIEW.md copies carry the class sentence in the output contract with the JSON example and reason-format lines as on main, both reviewer agents the class step, both configs the current version REVIEW.md@11 [R12]`: `D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL-POLICY\templates\aidlc.config.json policy version`<br>`not ok 2 - acceptance 11: OPERATIONS.md carries the class paragraph whole and the current version REVIEW.md@11, ARCHITECTURE.md the finding class, and the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R21]`: `OPERATIONS.md carries the class paragraph and the policy version`<br>`not ok 1 - acceptance 11: both REVIEW.md copies carry the pre-existing line after the [question] and [suggestion] line of the output contract, and both configs REVIEW.md@11 [R12] [R13]`: `D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL-POLICY\templates\aidlc.config.json policy version`<br>`not ok 2 - acceptance 11: OPERATIONS.md carries the pre-review and statistics paragraphs whole, ARCHITECTURE.md the advisory notes per decision in the card-run row, the CHANGELOG Unreleased section the entry; removing any one sentence fails the check [R14]`: `OPERATIONS.md Pre-review carries the pre-existing paragraph and the policy version`<br>`not ok 2 - acceptance 3: OPERATIONS.md names REVIEW.md@11 as the current version with every move before it, and names no earlier version as current; removing a move fails [R2]`: `the current version and every move before it`<br>`not ok 1 - acceptance 1: both copies hold the labelled clauses line once, directly after the reason-format line of the output contract [R1]`: `D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL-POLICY\templates\REVIEW.md: the line after the reason-format line`<br>`not ok 1 - acceptance 1: every REVIEW.md version a test title in this file names is the version both configs carry [R1]`: `titles naming a version other than REVIEW.md@10` | 8 failed at an assertion, 101 passed |
| 7 | `git diff main -- docs/OPERATIONS.md changelog.d`; `tests/surface/changelog-fragments.test.ts` | one line in each file; pass |
| 8 | `npm run typecheck` | exit 0; `check:tree` 481 of 481 |
