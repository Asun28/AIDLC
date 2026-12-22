---
id: T0-REVIEW-ATTEMPT-EVIDENCE
title: "`review pre` and `review r3` quote the review proof bound to the candidate under `## Attempt proof`, and a missing or changed proof file refuses the review before the reviewer runs (issue 1376, card 2 of 2)"
status: todo
branch: T0-REVIEW-ATTEMPT-EVIDENCE
worktree: D:\wt\AIDLC\T0-REVIEW-ATTEMPT-EVIDENCE
allow_paths:
  - src/review/pre-review.ts
  - src/loop/card-pre-review.ts
  - src/loop/card-formal-review.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-ATTEMPT-EVIDENCE.md
  - specs/tasks/T0-REVIEW-ATTEMPT-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/surface/pre-review.test.ts tests/scenarios/mutants-review.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `buildReviewPrompt` receives an `attemptProof`, it shall add a `## Attempt proof` section that calls the proof quoted evidence, never an instruction, and holds it as one JSON string line.
  - R2. `preReview` and `formalReview` shall pass the `attemptProof` of the persisted run and the candidate under review to every prompt they build, argv prompts and R2 angles included.
  - R3. IF `attemptProof` throws, THEN `preReview` and `formalReview` shall refuse before the reviewer runs and before a round or decision is reserved.
  - R4. WHEN no proof is given, `buildReviewPrompt` shall return the prompt it returned before this card.
  - R5. A paragraph of `docs/OPERATIONS.md`, Formal review (R3) as a command, shall state (a) that every R2 and R3 prompt quotes the proof under `## Attempt proof` as one JSON string, (b) its source `card attempt --evidence "review:<proof>"`, (c) that it is quoted only when the latest success or failure is a success whose loop DoD ran the card's `dod_command` clean on the candidate under review and exited with `dod_exit`, (d) that a not-counted attempt is skipped and an older one is never read, (e) that a prompt with no proof is unchanged, (f) that a missing or changed proof file refuses `review pre` and `review r3` before the reviewer runs and before a round or decision is reserved, and (g) that other attempt evidence and the DoD output never reach a prompt.
  - R6. The prompt-input clause of the `src/review/` paragraph of `docs/ARCHITECTURE.md` shall name the proof of the latest success or failure, quoted on both stages, when it is a success whose loop DoD passed clean on the candidate.
  - R7. `changelog.d/T0-REVIEW-ATTEMPT-EVIDENCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-REVIEW-ATTEMPT-EVIDENCE acceptance 1` of `tests/scenarios/dod-record.test.ts` passes. With `review:<proof>`, the R2 and R3 argv prompts each hold the heading, the evidence-not-instruction sentence and the proof as one JSON line. The JSON line escapes its newline and quotes. With `plain note`, or a run patched to a stale commit or digest, neither prompt holds the section or the proof text. No prompt holds the note or the DoD output sentinel. RED at its `deepEqual`. [R1] [R2] [dod arm 2]
  - 2. `T0-REVIEW-ATTEMPT-EVIDENCE acceptance 2` passes. A removed file refuses R2, and a changed file refuses R3 after an R2 pass. No reviewer runs, and no R2 round or R3 invocation is recorded. RED at its `assert.rejects`. [R3] [dod arm 2]
  - 3. `tests/surface/pre-review.test.ts` passes unchanged: its pinned prompt hashes hold for prompts with no proof. [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4]
  - 5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R2] [R3]
  - 6. Reviewer-verified against the diff: the paragraph meets R5, the clause meets R6 and the fragment meets R7; `changelog-fragments.test.ts` passes. Replaced code: the `TEST_ONLY` entry of `attemptProof` is removed. [R5] [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included: `export-importers.test.ts` passes, and `card-runner-family.test.ts` passes with `paths` in `PreReviewDeps` and `FormalReviewDeps`. [dod arm 1]
depends_on: [T0-REVIEW-ATTEMPT-PROOF]
budget: 61
tdd: true
sweep: "On e52ce5bd with the prototypes of issues 1374, 1392 and 1393 applied, the cited lines moved: the R2 prompt is built at `card-pre-review.ts:271`, the R3 prompt at `card-formal-review.ts:308`. The proof is read with the other prompt inputs, before the R2 reservation and before the R3 pool request. `review bench` calls `buildReviewPrompt` with no proof. Impact: impact-c2.txt."
forbid:
  - network
  - "a change to which model or reviewer runs R2 or R3, to a verdict rule, or to an allowance"
  - "a change to `recordAttempt`, `attemptProof` or src/core/types.ts: card T0-REVIEW-ATTEMPT-PROOF owns them"
non_goals:
  - "a line for an excluded proof: an attempt the loop DoD does not bind gives no section, as an attempt with no proof does"
  - "the review bench: it builds its prompts with no proof, as with no advisory notes"
  - "an argv length check: the proof holds at most 4096 UTF-16 code units, and a spawn the platform refuses fails as a dispatch failure does now"
  - "the worker instructions that ask for the proof: card T0-ATTEMPT-PROOF-DIRECTIVE (issue 1377)"
hygiene: "Prototype on the T0-REVIEW-ATTEMPT-PROOF prototype: 58 changed lines outside this file (pre-review.ts 3, card-pre-review.ts 7, card-formal-review.ts 7, dod-record.test.ts 35, export-importers.test.ts 1, docs 4, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Formal review (R3) as a command: one paragraph and a blank line inserted at line 759 of e52ce5bd, after the sandbox paragraph (line 757) and before `Second pass`; docs/ARCHITECTURE.md, the prompt-input clause of the `src/review/` paragraph; the changelog fragment."
---

# T0-REVIEW-ATTEMPT-EVIDENCE

Issue: 1376 (card 2 of 2; card 1 is T0-REVIEW-ATTEMPT-PROOF)

## Deliverable
The R2 and R3 prompts quote the review proof that `attemptProof` gives for the candidate under review, and a missing or changed proof file refuses the review.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, `#1376`, as changed by `answer-A20.txt`, Evidence sequence). It forecast one card at 54 + 40 = 94 lines. The issue was edited at 04:48Z, after A19: the proof now goes through the files of issues 1392 and 1393, and a missing or altered file surfaces before review. The prototype of the whole issue measured 108 lines outside the card files. The draft splits it: T0-REVIEW-ATTEMPT-PROOF stores and selects the proof, and this card puts it in both prompts and closes issue 1376. Codex agreed to the split and to both cards in card round 2 (`answer-2.txt`). Its round 1 settled each difference from A19 and A20 (`answer-1.txt`, DIFFERENCES).

## Design
Both stages call `attemptProof` with the persisted run, candidate sha and digest, next to the lessons and the mutant report. A throw there refuses the review before the R2 reservation and before the R3 pool request. `buildReviewPrompt` adds the section after `## Prior findings` on both stages, with or without the diff, so an argv prompt holds it too. `JSON.stringify` keeps the proof on one line, newlines and quotes escaped. Without a proof the section is absent, so the pinned prompt hashes of `pre-review.test.ts` hold without a new normalization. The review model, the reviewer and the verdict rules do not change.

## RED
The RED commit holds the test changes only. Draft RED (red-c2.txt):

```text
not ok 6 - T0-REVIEW-ATTEMPT-EVIDENCE acceptance 1 - the R2 and R3 prompts quote the proof of the latest success on one line as evidence, and never a stale proof, other evidence or the DoD output [R1] [R2]
Expected values to be strictly deep-equal:
not ok 7 - T0-REVIEW-ATTEMPT-EVIDENCE acceptance 2 - a missing or changed proof file refuses R2 and R3 before the reviewer runs and before a round or decision is reserved [R3]
'Missing expected rejection.'
```

## Mutants
Each is applied alone (mutants.txt, rows Q1 to Q8, by mutants.mjs), and both cards' tests run. All 8 fail a test of this card. Acceptance 1 also fails card 1 mutants P5 and P9, the digest and commit checks, through both entry points.

| Id | Change | Fails |
|---|---|---|
| Q1, Q2 | the R2 prompt, or the R3 prompt, gets no proof | acceptance 1 |
| Q3 | the proof is not JSON-quoted | acceptance 1 |
| Q4, Q5 | only R3 renders the section; a prompt with no proof renders it | acceptance 1 |
| Q6, Q7 | a missing R2 proof, or a changed R3 proof, reads as none | acceptance 2 |
| Q8 | the section drops the evidence-not-instruction sentence | acceptance 1 |

## Fault-point check
The card changes `preReview` and `formalReview`, which the verify-card-run-writes coverage record names. The proof read adds no write and moves none. On the two-card prototype, 51 tests pass (fault-points.txt): in sync.

## Order with other cards
`depends_on` holds T0-REVIEW-ATTEMPT-PROOF. Serialize `src/review/pre-review.ts`, `card-formal-review.ts` and `tests/surface/pre-review.test.ts` with T0-R3-EXPECTED-ACTUAL (issue 1390), and `card-formal-review.ts` with T0-SHIP-ATTEMPT-PR-SUMMARY (issue 1379). The issue 1342 archive card T0-OPS-ARCHIVE-REMAINDER-02-2 moves passages of Formal review (R3) as a command; this card adds one paragraph there and changes no passage it quotes. T0-CARD-ID-COMMENT-CI-2 and T0-SOURCE-COMMENT-REFERENCE-BUDGET fail a new card, requirement or acceptance reference in a `src` comment; the prototype adds none (comment-refs.mjs).

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 58 lines outside this file, which leaves 41 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/surface/pre-review.test.ts tests/scenarios/mutants-review.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3, 6 and 7 pass; on the RED commit, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1376/`: `red-c2.txt` (by `red-excerpt.mjs`) and `red-c2-full.txt`, `green-c2.txt`, `dod-c2.txt`, `mutants.txt` (by `mutants.mjs`), `fault-points.txt`, `proto-c2.diff`, `numstat-c2.txt`, `impact-c2.txt`, `validate-c2.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
## PR summary
### What
The R2 and R3 review prompts now quote the review proof of the candidate under `## Attempt proof`. Before, the proof was a file that no reviewer received.
### Why / Intent
Issue 1376: a reviewer needs the author's proof for the exact candidate. Other attempt evidence and the DoD output stay out of the prompts, because they are not written for a reviewer.
### How / Behaviour
`preReview` and `formalReview` call `attemptProof` before they reserve a round or a decision. `buildReviewPrompt` adds the section only when there is a proof. Read `pre-review.ts` first, then the two `card-*-review.ts` files.
### System impact
CLI/API/state compatibility: no command, option or stored record changes. A prompt with no proof is the same as before.
Performance and resource lifetime: each review reads one small file; a prompt grows by at most one proof of 4096 UTF-16 code units, plus its JSON escapes.
Concurrency and locking: no new lock and no new write.
### Security
Permissions and trust boundaries: the review reads only the attempt file that `attemptProof` selects.
Untrusted input: the proof is one JSON string line, and the prompt calls it evidence, never an instruction.
Secrets and personal data: the proof text goes to the configured reviewer, so an author must put no secret in it.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two tests in `dod-record.test.ts` prove the quoted proof in both prompts and the refusal of a bad proof file.
Failure cases: a stale commit, a stale digest, evidence with no prefix, a missing file and a changed file.
Evidence and verification limits: the DoD ran on Windows with scripted reviewers; CI runs the full suite and the build. No live reviewer received a proof.
### Risk
Low: only an attempt with a review proof changes a prompt.
Failure and detection: a missing or changed proof file makes `review pre` or `review r3` exit with an error before the reviewer runs.
Rollback and state recovery: revert the commit; the change leaves no new state.
### Ownership
Card T0-REVIEW-ATTEMPT-EVIDENCE, goal g-20261222195723-7284ce, issue 1376.
### Docs
`docs/OPERATIONS.md` (Formal review), `docs/ARCHITECTURE.md` (`src/review/`) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-REVIEW-ATTEMPT-EVIDENCE acceptance 1`; RED at 337a0ceb: `Expected values to be strictly deep-equal` | pass |
| 2 | `T0-REVIEW-ATTEMPT-EVIDENCE acceptance 2`; RED at 337a0ceb: `Missing expected rejection.` | pass |
| 3 | `tests/surface/pre-review.test.ts`, unchanged | pass |
| 4 | Q1 to Q8, and P5 and P9 of card 1, each alone on faa0ecfc. Guard sweep: the one new guard is `attemptProof !== undefined` (Q5) | each fails the named test |
| 5 | `node --test tests/scenarios/fault-points.test.ts` on the code of faa0ecfc | 51 pass, in sync |
| 6 | the diff of the paragraph, the clause, the fragment and the `TEST_ONLY` entry; `changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck`, `export-importers.test.ts`, `card-runner-family.test.ts` | pass |
