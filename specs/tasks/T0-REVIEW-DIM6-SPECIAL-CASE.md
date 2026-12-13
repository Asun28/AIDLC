---
id: T0-REVIEW-DIM6-SPECIAL-CASE
title: "REVIEW.md dimension 6 blocks production code that recognizes a test input and returns its expected result in place of the required behaviour"
status: merged
branch: T0-REVIEW-DIM6-SPECIAL-CASE
worktree: D:\wt\AIDLC\T0-REVIEW-DIM6-SPECIAL-CASE
allow_paths:
  - REVIEW.md
  - templates/REVIEW.md
  - aidlc.config.json
  - templates/aidlc.config.json
  - tests/surface/templates.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-DIM6-SPECIAL-CASE.md
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - specs/tasks/T0-REVIEW-DIM6-SPECIAL-CASE.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Both copies of `REVIEW.md` shall hold the line of section Dimension 6 in place of the current dimension 6 line, with every other line unchanged.
  - R2. `reviewPolicyVersion` shall be `REVIEW.md@10` in `aidlc.config.json` and `templates/aidlc.config.json`.
  - R3. The version sentence of `docs/OPERATIONS.md` shall read as in section Version history, naming `REVIEW.md@10` as current with every earlier move kept.
  - R4. In `tests/surface/templates.test.ts`, each version pin of section Version pins, the `HISTORY` list included, shall match the configured `REVIEW.md@10` and the R3 sentence.
  - R5. `changelog.d/T0-REVIEW-DIM6-SPECIAL-CASE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts`, a new test: both copies hold the line of section Dimension 6 under `## Must-block dimensions (any hit blocks)`, and neither holds the old line. It fails on main. [R1] [dod arm 2]
  - 2. `tests/surface/mirror.test.ts`, run by the typecheck through `check:tree`, passes unchanged, so the two copies stay identical. [R1] [dod arm 1]
  - 3. `tests/surface/templates.test.ts` passes with the pins of section Version pins at `REVIEW.md@10`, the `HISTORY` list holding this card's move and the move to `@9`, and the title guard of T0-REVIEW-VERSION-TITLES passing. [R2] [R3] [R4] [dod arm 2]
  - 4. `tests/core/review-policy.test.ts`, `tests/surface/pre-review.test.ts` and `tests/surface/r2-pass-notes.test.ts` pass unchanged: the review areas still hold dimensions 1 to 19, and the real policy text still carries the output contract. [R1] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the new fragment. [R5] [dod arm 2]
depends_on: [T1-ORCH-SKILL]
budget: 60
tdd: true
sweep: "Main 9fc11545. Dimension 6 reads `6. Tests missing or fake: no behavioral RED, weakened or deleted tests. [spec]` at `REVIEW.md:27`, identical in `templates/REVIEW.md`; no test pins its text. Live `REVIEW.md@9` pins: both configs, line 13; `docs/OPERATIONS.md:505`; `tests/surface/templates.test.ts` per section Version pins. Records of earlier cards and changelog fragments stay as they are. Readers of the real REVIEW.md text: `tests/core/review-policy.test.ts`, `tests/surface/pre-review.test.ts`, `tests/surface/r2-pass-notes.test.ts` and `tests/surface/templates.test.ts` (in the DoD), `mirror` and `prose` (in `check:tree`), and `tests/infra/init.test.ts` (existence only); the review-bench and mutants tests write their own REVIEW.md. The other tests that name `reviewPolicyVersion` set their own value. `src/loop/card-runner.ts:485` reads REVIEW.md from the main checkout for every review, so the text change changes the policy hash of every later round and decision; a pass recorded under `@9` stays valid for its candidate only. Source: the owner ruled 2026-12-05 to add the block, on the Codex recommendation from the T0-PROMPT-QUALITY-BAR agreement round."
forbid: [network, credentials]
non_goals:
  - "any other dimension, section, the Review areas list or the output contract"
  - "a deterministic check for test-input special cases: the reviewer judges it from the diff"
  - "the implementer agent text: T0-PROMPT-QUALITY-BAR R1 states the same rule to the author"
  - "a branch that implements the requirement for a domain value a test also uses: the line blocks only a match that supplies the expected result in place of the required behaviour, with the branch, the input and the bypassed requirement cited"
  - "changing records of earlier cards, earlier changelog fragments or the `@9` move in the version history"
hygiene: "RED first: the new test and the changed pins and titles, committed before the text. Both `REVIEW.md` copies and both configs change in one commit each pair. Write the line once and copy it byte for byte. Before this card merges, finish or recover every formal review reservation of the other runs, and start no formal review of another card until the main checkout holds the merge: a recovered request keeps its reservation's version (`src/loop/card-runner.ts:2885`), but its decision is recorded with the configured version (`:3030`), so a `@9` review recovered after the merge would be recorded as `@10` beside its old policy hash (the safeguard of T0-REVIEW-AREAS). If todo card T1-REVIEW-POLICY-PIN merges first, runs read REVIEW.md from their base commit: recheck which runs receive the new text before relying on this safeguard. Overlap, main 9fc11545: `docs/OPERATIONS.md` and `tests/surface/templates.test.ts` are in the allow_paths of T1-ORCH-SKILL and other todo cards; this card runs in no parallel lane beside them. The owner holds new T0 cards until the T1-ORCH cards land, so this card depends on T1-ORCH-SKILL. Owner amendment of 2026-12-13 (session 462b5ede): the two version titles that R4 renames are also rows of `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md` (card T1-TEST-AUDIT-LIST-2), so `tests/surface/test-audit.test.ts` in `check:tree` fails until those rows carry the new titles. Both files join `allow_paths`; about 4 lines, budget unchanged."
doc_sync: "docs/OPERATIONS.md, the review policy version sentence"
---

# T0-REVIEW-DIM6-SPECIAL-CASE

## Deliverable
REVIEW.md dimension 6 blocks production code that recognizes a test input and returns its expected result in place of the required behaviour.

## Why
Dimension 6 blocks a missing RED and a weakened or deleted test. It does not name the other way to fake a pass: code that recognizes the test's input. The Opus 5.5 and Fable 5.2 guides name this failure ("solve the general problem instead of special-casing the tests"). T0-PROMPT-QUALITY-BAR tells the author; this card lets the reviewer block it. The line asks for the branch, the input and the bypassed requirement, so a matched test value alone is not a finding.

## Dimension 6
The line, verbatim, in both copies:

`6. Tests missing or fake: no behavioral RED, weakened or deleted tests, or production code that recognizes a test input and returns its expected result in place of the required behaviour (cite the branch, the test input and the requirement it bypasses). [spec]`

## Version history
In `docs/OPERATIONS.md`, the version sentence opens as below; the clauses after `T0-REVIEW-REPORT-SCRIPTS` stay as they are:

```text
`reviewPolicyVersion` is `REVIEW.md@10` in both configs (card T0-REVIEW-DIM6-SPECIAL-CASE widened dimension 6 to code that returns a test's expected result; T0-REVIEW-AREAS moved it to `REVIEW.md@9` with the review areas section and dimensions 18 and 19; T0-REVIEW-REPORT-SCRIPTS moved it to `REVIEW.md@8` ...
```

## Version pins
`tests/surface/templates.test.ts` on main 9fc11545:
- Config assertions: `:241`, `:646`, `:758`.
- Document checks: `:654`, `:766`, `:777`, `:831`.
- Test titles: `:235`, `:632`, `:650`, `:749`, `:821`, which the title guard at `:860` requires to name the configured version.
- `HISTORY` at `:823`: its first entry becomes this card's clause and the `@9` clause of section Version history.

## PR summary

### What
`REVIEW.md` dimension 6 now also blocks production code that recognises a test input and returns its expected result. `reviewPolicyVersion` moves to `REVIEW.md@10` in both configs.

### Why / Intent
Dimension 6 named a missing RED and a weakened test, but not code that special-cases a test input. The owner ruled on 2026-12-05 to add this block. A deterministic check was not taken: the reviewer judges it from the diff.

### How / Behaviour
The line asks the reviewer to cite the branch, the test input and the bypassed requirement. A matched test value alone is not a finding. Read `REVIEW.md`, then the configs, then `docs/OPERATIONS.md`.
CLI/API/state compatibility: No command or record changes. Every later review round records a new policy hash.
Performance and resource lifetime: Not applicable: text and configuration only.
Concurrency and locking: Not applicable: no lock changes. The lane fence holds other formal reviews until the merge lands.

### System impact
Reviewers get one wider must-block line. A pass recorded under `REVIEW.md@9` stays valid for its candidate only.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test in `tests/surface/templates.test.ts` checks the line in both copies under the must-block heading, and the absence of the old line. The version pins and titles move to `REVIEW.md@10`.
Failure cases: The line moved out of the section fails the test. The old line added back fails the test.
Evidence and verification limits: The card DoD ran in the worktree on Windows. The full suite runs in CI.

### Risk
Low. The change is review text and one version string.
Failure and detection: A stale pin fails `tests/surface/templates.test.ts` with the pin name.
Rollback and state recovery: Revert the merge commit. Recorded decisions keep their own policy hash.

### Ownership
Card T0-REVIEW-DIM6-SPECIAL-CASE, goal g-20261213032114-416082.

### Docs
`docs/OPERATIONS.md` version sentence and `changelog.d/T0-REVIEW-DIM6-SPECIAL-CASE.md`. The two renamed test titles also change in the rows of `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md`.

## Attempt evidence

RED commit 695c08e5: 8 failures in `tests/surface/templates.test.ts`, the new test and the version pins.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/templates.test.ts`, dimension 6 of REVIEW.md, acceptance 1 | pass; failed on RED |
| 2 | `tests/surface/mirror.test.ts` via `npm run typecheck` (`check:tree`) | pass |
| 3 | `tests/surface/templates.test.ts`, version pins, HISTORY and title guard | pass |
| 4 | `tests/core/review-policy.test.ts`, `tests/surface/pre-review.test.ts`, `tests/surface/r2-pass-notes.test.ts` | pass |
| 5 | `tests/surface/changelog-fragments.test.ts` | pass |

Guard sweep of the new test: the line moved to the end of `REVIEW.md` (outside the section) failed it; the old line appended to `templates/REVIEW.md` failed it. Both files were restored with `git checkout`.

After the owner amendment of 2026-12-13, the rows of the two renamed version titles in `docs/reliability/test-audit.json` and `docs/reliability/test-audit.md` carry the new titles. DoD exit 0: `check:tree` 466 of 466 pass; the card tests 250 of 250 pass.
