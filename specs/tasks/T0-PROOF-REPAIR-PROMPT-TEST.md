---
id: T0-PROOF-REPAIR-PROMPT-TEST
title: "The repair test of T0-ATTEMPT-PROOF-REPAIR requires each R3 prompt to quote its own complete proof and to hold no text of the other proof (issue 1472)"
status: merged
branch: T0-PROOF-REPAIR-PROMPT-TEST
worktree: D:\wt\AIDLC\T0-PROOF-REPAIR-PROMPT-TEST
allow_paths:
  - tests/scenarios/accept-table.test.ts
  - specs/tasks/T0-PROOF-REPAIR-PROMPT-TEST.md
dod_command: npm run typecheck && node --test tests/scenarios/accept-table.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `T0-ATTEMPT-PROOF-REPAIR acceptance 1` shall assert that each of its two R3 prompts holds the complete JSON-quoted proof of its own candidate.
  - R2. The same test shall assert that the first R3 prompt holds no `pass after repair`, as it does today, and that the second holds the first proof neither raw nor JSON-quoted.
acceptance:
  - 1. `tests/scenarios/accept-table.test.ts` :: `T0-ATTEMPT-PROOF-REPAIR acceptance 1` passes with the stronger assertion, and every other test of the file passes unchanged. [R1] [R2] [dod arm 2]
  - 2. Review proof: the test of item 1 fails at its `deepEqual` for each source mutant alone: the second prompt holds the proof unquoted; the second prompt holds the proof without its last two characters; the prompt quotes the earlier proof joined before the latest. [R1] [R2]
  - 3. Reviewer-verified against the diff: the assertion of this one test is the only change outside this card file. [R1] [R2]
depends_on: []
budget: 10
tdd: false
sweep: "Main ccbd4576. The second prompt check at accept-table.test.ts:125 is `p.includes('pass after repair')`; the stale check is the quoted first proof only. `git grep -l 'Attempt proof' -- tests`: dod-record.test.ts alone, which records one proof per run and so has no earlier proof."
forbid: ["a change to src/ or docs/", "a weaker or removed assertion"]
non_goals:
  - "the R2 prompt and the single-proof cases, which `dod-record.test.ts` covers"
hygiene: "tdd false: the source is correct, so the stronger assertion passes on main and no RED exists; the mutants show that it can fail. No behaviour changes, so no changelog fragment."
doc_sync: none
---

# T0-PROOF-REPAIR-PROMPT-TEST

Issue: 1472

## Deliverable
The repair test proves that each R3 prompt quotes the complete proof of its own candidate and holds no text of the other proof.

## Why
On main, each mutant of acceptance 2 passes `accept-table.test.ts` and `dod-record.test.ts`, the two files that read the quoted proof. The first two change the `## Attempt proof` line of `src/review/pre-review.ts`. The third changes `attemptProof` in `src/loop/card-review-common.ts`.
