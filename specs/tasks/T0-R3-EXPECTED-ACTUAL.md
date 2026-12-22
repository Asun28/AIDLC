---
id: T0-R3-EXPECTED-ACTUAL
title: "The formal (R3) review prompt asks each block reason to state the expected and the actual behaviour as labelled clauses before the fix (issue 1390, card 1 of 2)"
status: todo
branch: T0-R3-EXPECTED-ACTUAL
worktree: D:\wt\AIDLC\T0-R3-EXPECTED-ACTUAL
allow_paths:
  - src/review/pre-review.ts
  - tests/surface/pre-review.test.ts
  - tests/surface/review-bench-order-pre.test.ts
  - changelog.d/T0-R3-EXPECTED-ACTUAL.md
  - specs/tasks/T0-R3-EXPECTED-ACTUAL.md
dod_command: npm run typecheck && node --test tests/surface/pre-review.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/r3-sandbox-note.test.ts tests/surface/r2-pass-notes.test.ts tests/core/review-policy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `buildReviewPrompt` builds a `formal` prompt, its contract line shall be `VERDICT_CONTRACT` with `<why>` replaced by `expected <behavior>, actual <behavior>`, in both verdict orders.
  - R2. WHEN `buildReviewPrompt` builds a `formal` prompt, its first line shall ask a block reason to state why it fails as short labelled clauses `expected <behavior>, actual <behavior>` before `-> <fix>`.
  - R3. The `pre` prompt, `VERDICT_CONTRACT`, `VERDICT_SCHEMA`, the class line and every other line of a `formal` prompt shall stay as before the change.
  - R4. The reason readers shall read a reason that holds both clauses as they read a reason without them: its verdict, location, class, severity, re-raise and advisory tag.
  - R5. `withoutAddedSentences` shall reverse exactly the R1 pattern and R2 sentence changes while preserving all six historical hash values in `tests/surface/pre-review.test.ts`.
  - R6. `changelog.d/T0-R3-EXPECTED-ACTUAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/pre-review.test.ts` test `T0-R3-EXPECTED-ACTUAL acceptance 1` passes for a single pass and each perspective: the formal contract line and instruction carry both clauses, and the pre prompt is unchanged. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, test `T0-R3-EXPECTED-ACTUAL acceptance 2` passes on the base and after: a reason with both clauses and one without them read as `src/a.ts`, line `9`, class `empty-input`, `P1` and `F2`, and both block; a `[question]` with both clauses stays advisory. [R4] [dod arm 2]
  - 3. `tests/surface/review-bench-order-pre.test.ts` test `T1-BENCH-ORDER-PRE acceptance 1` passes with its two formal contract assertions changed through one helper, `formal`, and its pre assertion unchanged. [R1] [R3] [dod arm 2]
  - 4. `tests/surface/pre-review.test.ts`: `T1-REVIEW-COVERAGE acceptance 2` passes with the formal contract line for the formal stage; `T1-REVIEW-COVERAGE R3 decision 1 (F2)` passes with its six hashes unchanged and `withoutAddedSentences` extended through `EXPECTED_ACTUAL`. [R3] [R5] [dod arm 2]
  - 5. Every other test of the DoD files passes unchanged. [R3] [R4] [dod arm 2]
  - 6. Attempt evidence: on the base, the tests of items 1 and 3 and `T1-REVIEW-COVERAGE acceptance 2` fail at an assertion, not at load; it holds the `not ok` line and the first error line of each, verbatim. [R1] [R2]
  - 7. Replaced code, reviewer-verified against the diff: `verdictContract` gains a `formal` parameter, which the call in `buildReviewPrompt` sets for the `formal` stage. The formal sentence `Every finding needs file:line, why it fails and a concrete fix.` changes in place. `VERDICT_CONTRACT`, `CLASS_LINE` and the pre first line are unchanged. [R1] [R2] [R3]
  - 8. Reviewer-verified against the diff: the fragment meets R6. [R6] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [R1] [dod arm 1]
depends_on: [T0-CARD-ITEM-SENTENCE-REPORT, T0-REVIEW-ATTEMPT-EVIDENCE]
budget: 60
tdd: true
sweep: "Main 80c47c6f. `VERDICT_CONTRACT` is pinned by `tests/surface/pre-review.test.ts` (`T1-REVIEW-COVERAGE acceptance 2`) and `tests/surface/review-bench-order-pre.test.ts`; `tests/surface/review-exports.test.ts` checks only its type. No other test, doc or eval pins the contract line or the sentence `Every finding needs file:line, why it fails and a concrete fix.`. Callers of `buildReviewPrompt`: the card runner (R2 and R3) and `src/review/bench.ts`. The 26 test files that `aidlc cards impact` lists for `src/review/pre-review.ts` pass on the prototype. The `reviewer` agent and `templates/claude/skills/secure-api-review/SKILL.md` keep their own `<why> -> <fix>` lines. aidlc cards impact: T0-REVIEW-ATTEMPT-EVIDENCE (a dependency; other lines) and T1-R3-PANEL also change `src/review/pre-review.ts`; the held T0-OPS-ARCHIVE-REMAINDER-02 (issue 1342) also changes `tests/surface/pre-review.test.ts`. T1-R3-PANEL and T0-OPS-ARCHIVE-REMAINDER-02 are not ordered with this card: the orchestrator runs no two cards on a shared file at once."
forbid: [network, credentials]
non_goals:
  - "the R2 prompt, `VERDICT_CONTRACT`, `VERDICT_SCHEMA` and the example of the class line: R2 keeps the free-form `<why>`"
  - "a check that a reason holds the clauses: the readers, the citation rule, the grading and the block policy are unchanged, and a reason without the clauses still blocks"
  - "both `REVIEW.md` copies and `reviewPolicyVersion`: card 2, T0-R3-EXPECTED-ACTUAL-POLICY"
  - "the `reviewer` agent (both copies), used only where `formalReview.command` is empty"
  - "the historical hash pins and their comparisons in `tests/surface/pre-review.test.ts`"
hygiene: "On the prototype, each of 6 mutants of `src/review/pre-review.ts`, applied alone, fails a named test."
doc_sync: "None in this card. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` quote neither the formal contract line nor the changed sentence. Both `REVIEW.md` copies: card 2."
---

# T0-R3-EXPECTED-ACTUAL

Issue: 1390

## Deliverable
The formal (R3) review prompt asks each block reason to state the expected and the actual behaviour as short labelled clauses before the fix.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1390`, READY, order 8.
Codex orders it after the one-week observation baseline of issue 1388 and after issue 1376. The orchestrator holds dispatch until that baseline window ends.
The issue text is unchanged since it was filed, and it has no comment.
Codex's card agreement (round 1, option A) splits the decision in two. Both `REVIEW.md` copies and the move to `REVIEW.md@11` go to card 2, T0-R3-EXPECTED-ACTUAL-POLICY.
The R3 gate, its fail-closed verdict handling, the citation rule and the block policy are unchanged. A reason without the clauses still blocks.
The new `src/` comments name no card or requirement id.
Draft evidence: `_local/orch-2026-12-19/issue-1390/`, on 80c47c6f plus the `src/review/pre-review.ts` part of the issue 1376 prototype `proto-c2.diff`.

## Prompt delta
In each formal prompt, exactly two lines change. The contract line reads `... @ <file:line>: expected <behavior>, actual <behavior> -> <fix>"] ...`.
The finding sentence of the first line reads ``Every finding needs file:line, why it fails and a concrete fix; a block reason states why it fails as short labelled clauses, `expected <behavior>, actual <behavior>`, before `-> <fix>`.``
The pin test proves the delta: undoing these two changes gives the six pre-change hashes.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype changes 57 lines outside this file. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.
## PR summary
### What
The formal (R3) review prompt asks each block reason to state the expected and the actual behaviour before the fix. Example: `expected rejection, actual success -> reject blank input`.
### Why / Intent
Issue 1390: a person who repairs a finding had to work out both behaviours from one free-form sentence. A check that refuses a reason without the clauses was not added, because such a reason must still block.
### How / Behaviour
`verdictContract` takes a `formal` flag and puts the clauses in place of `<why>`. `buildReviewPrompt` sets the flag for the formal stage and adds the request to the finding sentence.
### System impact
CLI/API/state compatibility: no command, option, schema or stored record changes. The readers accept a reason with or without the clauses.
Performance and resource lifetime: each formal prompt grows by less than 200 bytes.
Concurrency and locking: Not applicable: only prompt text changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or access.
Untrusted input: Not applicable: the added text is constant.
Secrets and personal data: Not applicable: the added text holds none.
Dependency changes: Not applicable: no package changes.
### Tests and review
Acceptance 1 proves the text of both stages. Acceptance 2 proves that the readers treat both reason forms the same.
Failure cases: a dropped flag, a flag on both stages, a lost label and a dropped sentence each fail a test.
Evidence and verification limits: the DoD ran on Windows. No live reviewer received the new prompt.
### Risk
Low: a reviewer can ignore the request, and its verdict is then read as before.
Failure and detection: block reasons without the two labels show that a reviewer ignores the request.
Rollback and state recovery: revert the commit; no state stays behind.
### Ownership
Card T0-R3-EXPECTED-ACTUAL, goal g-20261222203025-319031, issue 1390 (card 1 of 2).
### Docs
The changelog fragment. Card 2 changes both `REVIEW.md` copies.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-R3-EXPECTED-ACTUAL acceptance 1`; mutants M1, M2, M4, M5 and M6 each fail it | pass |
| 2 | `T0-R3-EXPECTED-ACTUAL acceptance 2` | pass on the RED commit 28cb2d47 and after |
| 3 | `T1-BENCH-ORDER-PRE acceptance 1`; mutant M3 (analysis-first keeps `<why>`) fails it alone | pass |
| 4 | `T1-REVIEW-COVERAGE acceptance 2` and `T1-REVIEW-COVERAGE R3 decision 1 (F2)`, the six hashes unchanged | pass |
| 5 | the DoD files; the other tests of `aidlc cards impact` for `src/review/pre-review.ts` | pass |
| 6 | RED at 28cb2d47: `not ok 27 - T1-REVIEW-COVERAGE acceptance 2: in shadow the ac-coverage angle is asked for one entry per acceptance item; every other prompt is byte-equal to the one built with coverage off`: `the contract line of its stage is the one the reviewer receives`; `not ok 33 - T0-R3-EXPECTED-ACTUAL acceptance 1: each formal prompt asks for labelled expected and actual clauses before the fix in its contract line and instruction; each pre prompt keeps the shared contract [R1] [R2] [R3]`: `formal/single: the contract line asks for both clauses`; `not ok 72 - T1-BENCH-ORDER-PRE acceptance 1: analysis-first writes the schema and contract with reasons before verdict, and the default writes them as on main`: `The expression evaluated to a falsy value:` | 3 fail at an assertion |
| 7 | the diff of `verdictContract` and `buildReviewPrompt`. Guard sweep: the one new guard is the `formal` flag (M1 never set, M2 always set) | both killed |
| 8 | the diff of the fragment; `changelog-fragments.test.ts` | pass |
| 9 | `npm run typecheck` | exit 0 |
