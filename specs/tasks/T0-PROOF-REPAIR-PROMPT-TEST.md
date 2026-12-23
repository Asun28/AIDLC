---
id: T0-PROOF-REPAIR-PROMPT-TEST
title: "The repair test of T0-ATTEMPT-PROOF-REPAIR requires each R3 prompt to quote its own complete proof and to hold no text of the other proof (issue 1472)"
status: todo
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

## PR summary

### What
One test assertion is stricter. It now requires each formal review prompt to quote the complete proof of its own candidate.

### Why / Intent
Issue 1472 reported that the second prompt check accepted a cut or unquoted proof. It also did not detect the raw text of the earlier proof. A separate new test was not used, because the existing test already builds both prompts.

### How / Behaviour
The assertion looks for four strings in each of the two prompts. The strings are the first proof quoted and raw, the second proof quoted, and `pass after repair`. Each prompt must hold only the strings of its own proof.

### System impact
Only a test changes.
CLI/API/state compatibility: Not applicable: no source file changes.
Performance and resource lifetime: Not applicable: the test starts no new process and writes no new file.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no source file changes.
Untrusted input: Not applicable: the test uses fixed strings.
Secrets and personal data: Not applicable: the test holds none.
Dependency changes: Not applicable: no package changes.

### Tests and review
The test `T0-ATTEMPT-PROOF-REPAIR acceptance 1` proves the content of both prompts.
Failure cases: the test fails when the second prompt holds the proof unquoted or without its last two characters. It also fails when the prompt joins the earlier proof before the latest proof. The previous assertion passed in these three cases.
Evidence and verification limits: the card's DoD runs the typecheck and this test file on Windows with Node 22. CI runs the full suite.

### Risk
Low: only a test changes.
Failure and detection: a later change to the form of the quoted proof makes this test fail in CI.
Rollback and state recovery: revert the commit. It leaves no state.

### Ownership
Card T0-PROOF-REPAIR-PROMPT-TEST, goal g-20261223000407-13ce8d, issue 1472.

### Docs
Not applicable: no behaviour changes.
