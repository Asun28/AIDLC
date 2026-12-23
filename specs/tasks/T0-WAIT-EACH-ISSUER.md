---
id: T0-WAIT-EACH-ISSUER
title: "A test checks that the `wait` of `aidlc card next` on several operations names each one, and gives each pid with the operation that its process issued (issue 1506)"
status: todo
branch: T0-WAIT-EACH-ISSUER
worktree: D:\wt\AIDLC\T0-WAIT-EACH-ISSUER
allow_paths:
  - tests/scenarios/journal-lock-refusal.test.ts
  - specs/tasks/T0-WAIT-EACH-ISSUER.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-lock-refusal.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test shall fail when the narration of a `wait` on one `UNKNOWN`, one `issued` and one `running` operation of a card leaves out one of them or its `aidlc ops reconcile` command.
  - R2. The test shall fail when that narration gives an ended issuer's pid with another operation, leaves such a pid out, or gives a pid for the operation whose issuer still runs.
acceptance:
  - "1. tests/scenarios/journal-lock-refusal.test.ts :: `T0-WAIT-EACH-ISSUER acceptance 1` (three operations of one card with three issuers, two of them ended; the journal holds the events in another order than the ledger holds the operations; the whole narration) [R1] [R2] [dod arm 2]"
  - "2. The other tests of the file pass with no line changed. [dod arm 2]"
  - "3. Attempt evidence: each mutant alone passes the other tests of this file, `ship-effect-unknown.test.ts` and `unresolved-narration.test.ts`, and fails acceptance 1. For R1: the sentence of the first operation only; of the last only; of the `UNKNOWN` one only, when there is one; the command of the first operation only. For R2: a pid with the first operation only; the issuer of the first operation, or the first event of the three, used for each operation; the events matched by their order in the journal; a pid for each operation once one issuer has ended. [R1] [R2]"
depends_on: []
budget: 30
tdd: false
forbid:
  - network
  - "a change under src/"
non_goals:
  - "a change of the narration or of the state selection: both are right for several operations"
  - "how a card gets several such operations: the test writes them to the ledger and the journal"
  - "a changelog line: only a test changes"
diagnosis:
  root_cause: "Each test of T0-ENDED-SHIP-WAITS has one unresolved operation, so a narration that names one operation, or one issuer for all, passes them."
  same_class: "The waits of `aidlc next` and `aidlc release next` also list several operations. Their present tests fail when the list is cut to its first operation (`unresolved-narration.test.ts`, `release-reissue.test.ts`)."
hygiene: "tdd false: the code is right, so the test passes on the base; the mutants of acceptance 3 are its RED."
doc_sync: none
---

# T0-WAIT-EACH-ISSUER

Issue: 1506

## Deliverable
One test covers a `wait` on several operations with different issuers, the case that the tests of T0-ENDED-SHIP-WAITS leave out.

## Order
This card changes one test file. No open card changes that file, so it can run beside each of them.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-WAIT-EACH-ISSUER acceptance 1` in `tests/scenarios/journal-lock-refusal.test.ts` | passes with no mutant |
| 2 | the DoD test arm; `git diff --numstat origin/main -- tests` gives 26 added, 0 deleted | passes, no line of another test changed |
| 3 | nine mutants, each alone, on `e4ddcc79` with only `src/loop/wait-text.ts` or `src/loop/card-assess.ts` changed | see the table below |

Each mutant left the 31 other tests of the three files of item 3 green and failed acceptance 1 on the comparison of the narration.

| Mutant | Requirement | Other tests | Acceptance 1 |
|---|---|---|---|
| the sentence of the first operation only | R1 | 31 pass | fails |
| the sentence of the last operation only | R1 | 31 pass | fails |
| the `UNKNOWN` operation only, when there is one | R1 | 31 pass | fails |
| the command of the first operation only | R1 | 31 pass | fails |
| a pid with the first operation only | R2 | 31 pass | fails |
| the issuer of the first operation for each one | R2 | 31 pass | fails |
| the first event of the three for each one | R2 | 31 pass | fails |
| the events matched by their order in the journal | R2 | 31 pass | fails |
| a pid for each operation once one issuer has ended | R2 | 31 pass | fails |

Guard sweep: the change adds no guard; it changes no file under `src/`.
