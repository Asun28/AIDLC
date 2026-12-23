---
id: T0-R3-EXAMPLE-DIMENSION
title: "Two block reason examples in both REVIEW.md copies agree with the policy: the formal (R3) example names dimension 9 on the [standards] axis, the Untrusted content example carries [P0], and reviewPolicyVersion moves to REVIEW.md@12 (issue 1475)"
status: todo
branch: T0-R3-EXAMPLE-DIMENSION
worktree: D:\wt\AIDLC\T0-R3-EXAMPLE-DIMENSION
allow_paths:
  - REVIEW.md
  - templates/REVIEW.md
  - aidlc.config.json
  - templates/aidlc.config.json
  - docs/OPERATIONS.md
  - tests/surface/templates.test.ts
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-R3-EXAMPLE-DIMENSION.md
  - specs/tasks/T0-R3-EXAMPLE-DIMENSION.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The labelled clauses line of `## Output contract` in both copies of `REVIEW.md` shall hold the example of section Example in place of the `[spec] [P1] 2` example.
  - R2. `reviewPolicyVersion` shall be `REVIEW.md@12` in `aidlc.config.json` and `templates/aidlc.config.json`.
  - R3. The version sentence of `docs/OPERATIONS.md` shall open as section Version history gives, with each move before `REVIEW.md@11` unchanged.
  - R4. In `tests/surface/templates.test.ts`, the pinned line, each pin and test title that names the current version, and the `HISTORY` list shall match R1, R2 and R3.
  - R5. The rows of `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md` shall carry the two test titles that R4 renames.
  - R6. `changelog.d/T0-R3-EXAMPLE-DIMENSION.md` shall hold one line that states the deliverable.
  - R7. The block reason example of `## Untrusted content` in both copies of `REVIEW.md` shall read `[standards] [P0] 2 hard boundaries @ <file:line>`.
acceptance:
  - 1. `tests/surface/templates.test.ts` :: `acceptance 1: both copies hold the labelled clauses line once, directly after the reason-format line of the output contract [R1]` passes with the new example. [R1] [R4] [dod arm 2]
  - 2. The other tests of `tests/surface/templates.test.ts` pass with every current-version pin and title at `REVIEW.md@12` and the `HISTORY` list holding the moves to 12 and 11. [R2] [R3] [R4] [dod arm 2]
  - 3. Addition of the orchestrator, found during the drafting of issue 1475: `tests/surface/templates.test.ts` :: `T0-R3-EXAMPLE-DIMENSION acceptance 2` passes: the Untrusted content example carries `[P0]` in both copies. [R7] [dod arm 2]
  - 4. `mirror.test.ts` and `test-audit.test.ts`, run by the typecheck through `check:tree`, pass unchanged. [R1] [R5] [R7] [dod arm 1]
  - 5. Review proof: with only the test and audit changes, the tests of items 1 and 3 and the version tests of item 2 fail at an assertion, not at load. [R1] [R2] [R3] [R7]
  - 6. Reviewer-verified against the diff: each `REVIEW.md` copy changes only the two examples, `docs/OPERATIONS.md` changes only the opening of the version sentence, and the fragment meets R6. [R1] [R3] [R6] [R7]
depends_on: []
budget: 60
tdd: true
sweep: "Main ccbd4576. `git grep -F '[spec] [P1] 2'` outside specs/: both REVIEW.md copies line 113 and templates.test.ts:1084 state the example and change; pre-review.test.ts:908-909 and review-bench-rounds.test.ts:82-88 are parser and bench input and stay. No prompt in src/ holds it. `git grep -F '[standards] 2 hard boundaries'` outside specs/: both REVIEW.md copies line 92 change; recorded findings under evals/ stay; no test, prompt or parser reads that line. `REVIEW.md@11` pins: both configs, the OPERATIONS version sentence, templates.test.ts, two rows in each audit file."
forbid: [network, credentials]
non_goals:
  - "the review prompts, `VERDICT_CONTRACT`, the verdict readers and the test data that uses the same characters"
  - "every other rule, line and example of `REVIEW.md`, and the records of earlier cards"
hygiene: "Each of 13 prototype mutants, applied alone, fails a named test. Before this card merges, finish or recover every formal review reservation of the other runs, and start no formal review of another card until the main checkout holds the merge: a decision is recorded with the configured version."
doc_sync: "docs/OPERATIONS.md, section Pre-review (R2): the opening of the version sentence and no other line."
---

# T0-R3-EXAMPLE-DIMENSION

Issue: 1475

## Deliverable
Two block reason examples in both `REVIEW.md` copies agree with the policy. The formal example names dimension 9 on the `[standards]` axis with `[P1]`. The Untrusted content example carries `[P0]`. `reviewPolicyVersion` moves to `REVIEW.md@12`.

## Example
The example, verbatim, in the unchanged labelled clauses line:

``[standards] [P1] 9 error handling (class: empty-input) @ src/a.ts:9: expected rejection of a blank name the user enters, actual success and a nameless record saved -> reject a blank name``

## Decision
Dimension 2 is Hard boundaries, and a blank input accepted as success breaks no hard boundary. So the suggested `[standards] [P0] 2` would still name the wrong dimension. Dimension 9 names "empty as success". It is outside dimensions 1, 6 and 14, so its axis is `[standards]`. It is a Bugs finding on a path a normal run reaches, so its severity is `[P1]`. As the Impact bar asks, the clauses name who supplies the input and what breaks.

The Untrusted content example is a Security finding under dimension 2. The Severity section gives each of the two `[P0]`, and every block reason opens with its severity.

The version moves because `plans/review-verification.md` section 6 raises it with each card that changes the output contract of `REVIEW.md`. Without a move, two policy texts share one review admission key.

## Version history
In `docs/OPERATIONS.md`, the version sentence opens as below. The clauses from `T0-REVIEW-DIM6-SPECIAL-CASE` on stay as they are:

```text
`reviewPolicyVersion` is `REVIEW.md@12` in both configs (card T0-R3-EXAMPLE-DIMENSION corrected two block reason examples; T0-R3-EXPECTED-ACTUAL-POLICY moved it to `REVIEW.md@11` with labelled expected and actual clauses in formal block reasons; T0-REVIEW-DIM6-SPECIAL-CASE moved it ...
```

## Size
The prototype changes 59 lines outside this file. IF the card PR, this file included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## PR summary
### What
Two example block reasons in the review policy now follow the policy. The policy version moves from `REVIEW.md@11` to `REVIEW.md@12`.

### Why / Intent
Issue 1475: the formal example gave a blank-input defect to dimension 2 on the `[spec]` axis. The option `[standards] [P0] 2` was not taken, because a blank input breaks no hard boundary.

### How / Behaviour
The formal example names dimension 9 on the `[standards]` axis with `[P1]`. The Untrusted content example now carries `[P0]`. Read `REVIEW.md` first, then `docs/OPERATIONS.md` and `tests/surface/templates.test.ts`.

### System impact
Reviewers read the corrected examples. No rule, dimension or severity changes.
CLI/API/state compatibility: only the value of `reviewPolicyVersion` changes. Stored reviews keep the version they recorded.
Performance and resource lifetime: Not applicable: no code that runs changes.
Concurrency and locking: a formal review that is open across the merge can record the other version. Merge when no other formal review is open.

### Security
Permissions and trust boundaries: Not applicable: no permission changes.
Untrusted input: the example for an instruction inside reviewed content now shows its `[P0]` severity.
Secrets and personal data: Not applicable: the change holds none.
Dependency changes: Not applicable: no package changes.

### Tests and review
The policy tests pin both examples, both configurations and the version history. One test is new, for the Untrusted content example.
Failure cases: the tests fail on an old example, a wrong axis or severity, an old version, or a missing history entry.
Evidence and verification limits: the card's DoD ran on Windows. CI runs the full suite. Not verified: the effect on reviewer output.

### Risk
Low: only policy text, a version value and tests change.
Failure and detection: a copy or version that differs fails the policy or mirror tests in CI.
Rollback and state recovery: revert the commit and move the version again. No stored state needs repair.

### Ownership
Card T0-R3-EXAMPLE-DIMENSION, goal g-20261223003703-b8d965, issue 1475.

### Docs
`docs/OPERATIONS.md` names the new version and the move before it.
