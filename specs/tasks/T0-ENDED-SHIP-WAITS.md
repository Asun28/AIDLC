---
id: T0-ENDED-SHIP-WAITS
title: "The waits of `aidlc card next` on an operation with no recorded outcome and on a held review slot name the command that ends each, and the process that has ended (issue 1496)"
status: todo
branch: T0-ENDED-SHIP-WAITS
worktree: D:\wt\AIDLC\T0-ENDED-SHIP-WAITS
allow_paths:
  - src/loop/wait-text.ts
  - src/loop/card-act.ts
  - src/loop/card-assess.ts
  - src/loop/card-ship.ts
  - src/loop/controller.ts
  - src/core/card-machine.ts
  - tests/scenarios/journal-lock-refusal.test.ts
  - tests/scenarios/ship-effect-unknown.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ENDED-SHIP-WAITS.md
  - specs/tasks/T0-ENDED-SHIP-WAITS.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/unresolved-narration.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc card next` waits on operations, its narration shall give the present reason, then for each `issued`, `running` or `UNKNOWN` operation of the state selection the sentence of `aidlc next` with its `aidlc ops reconcile` command.
  - R2. WHERE the `OPERATION_ISSUED` event of such an operation names a process that has ended by R3, the narration shall also give the pid of that process and state that waiting records no outcome.
  - R3. A process shall count as ended only when it is on this host, its pid is from 1 to 2147483647 and signal 0 to it answers `ESRCH`.
  - R4. IF the `OPERATION_ISSUED` event is absent or cannot be read, THEN the directive shall stay the `wait` of R1 and name no process.
  - R5. WHEN a ship finds a running review request whose slot holder has ended by R3, the narration of its `wait` shall give the holder's pid and the `aidlc review release` command with the request key.
  - R6. The `on` key and poll time of both waits, every state decision, every admission check, and the narration of R5 for any other holder shall stay as they are.
  - R7. `docs/OPERATIONS.md` shall state what both waits name, when they name a process, that the card deadline does not end the `wait` on an `issued` or `running` operation, and when an `UNKNOWN` operation stops the card.
  - R8. The `src/loop/` paragraph of `docs/ARCHITECTURE.md` shall state what `wait-text.ts` holds.
  - R9. `changelog.d/T0-ENDED-SHIP-WAITS.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/journal-lock-refusal.test.ts :: `T0-ENDED-SHIP-WAITS acceptance 1` (no event, an event of another operation, six owners for each wait, a failed read, a request with and without a stage; one ship after the named commands) [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]"
  - "2. tests/scenarios/ship-effect-unknown.test.ts :: `after a reconcile the card ships again without a second effect` (its `running` and `UNKNOWN` rows also require the operation and its command) [R1] [dod arm 2]"
  - "3. The other tests of both files and of `unresolved-narration.test.ts` pass unchanged. Replaced code: the body of `unresolvedNarration` in `controller.ts` moves to `unresolvedSentence`; its text stays. [R1] [R6] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 or 2: no operation named; only `UNKNOWN` ones named; a failed read thrown; an event of another operation or another type used; another host, a running process, pid 0, a pid above the range or an inconclusive probe counted as ended; no process named; the `on` key of either wait changed; the present text kept for a ship request or for a formal one. [R1] [R2] [R3] [R4] [R5] [R6]"
  - "5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R6]"
  - "6. reviewer-verified against the diff: the texts of R7, R8 and R9. [R7] [R8] [R9]"
depends_on: []
budget: 119
tdd: true
sweep: "`git grep -n 'attached to running operation\\|join it instead of launching'` on 618a34da: `src/` has the three sites this card changes, and the tests that match the first text still pass. `git grep -n unresolvedNarration`: controller.ts only."
forbid:
  - network
  - "a change to `releaseRefusal`, `selectCardState`, the review queue or the operation ledger"
non_goals:
  - "a reconcile or a release by the loop itself: a person or a session runs both commands"
  - "the `review-pool:<pool>:busy` wait of another card, and the `operation:<id>` wait of two ships at once: their text stays"
  - "`aidlc review r3` after a review process that ended between its admission and its reservation: its refusal stays"
diagnosis:
  root_cause: "Both waits were written for a process that still runs. Neither checks that, although the ledger, the journal and the pool request hold the operation, its actor and the slot owner."
  same_class: "The waits on a busy pool and on `operation:<id>`, and the join refusal of `aidlc review r3`: see non_goals."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since the change adds no card-run write and no journal append."
---

# T0-ENDED-SHIP-WAITS

Issue: 1496

## Deliverable
Both waits name the way on: the first `aidlc ops reconcile <id> --status <...>`, the second `aidlc review release "<key>" --reason "<why>"` once the holder has ended.

## RED
On 618a34da both tests fail at their first new assertion. The narration is only `attached to running operation <id>`.

## Order
T0-REPORT-COMMAND-FORM also changes `controller.ts` and `docs/OPERATIONS.md`, in other hunks. It goes first. T0-CI-STOP-RED-CHECKS and T0-ORCH-CLAIM-CONFLICT share only the two docs.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/scenarios/journal-lock-refusal.test.ts` | RED at a93cba4c (`no event names the process`) and, for F1, at e2c15fb3 (the owner on `unknown-host`); pass at 9f332a4c |
| 2 | `node --test tests/scenarios/ship-effect-unknown.test.ts` | RED at a93cba4c (row `running`), pass at 9f332a4c |
| 3 | The `dod_command` | typecheck exit 0; 35 tests pass, 0 fail |
| 4 | 18 mutants, each on its own copy, run against the two files of items 1 and 2 | Each fails a test; the table below names the test |
| 5 | `node --test tests/scenarios/fault-points.test.ts` at 9f332a4c | exit 0, 51 tests pass, in 128 s; no write is added, removed or moved |
| 6 | The diff of the two docs and the changelog line | For the reviewer |

| Mutant | Failing item |
|---|---|
| no operation named | 1, 2 |
| only `UNKNOWN` operations named | 1, 2 |
| `UNKNOWN` operations not named | 2 |
| a failed read thrown | 1 |
| an event of another operation used | 1 |
| an event of another type used | 1 |
| another host counted as ended | 1 |
| an owner on `unknown-host` counted as ended when the host lookup fails | 1 |
| a running process counted as ended (also a pid that another program uses again) | 1 |
| pid 0 counted as ended | 1 |
| a pid above the range counted as ended | 1 |
| an inconclusive probe counted as ended | 1 |
| no process named | 1 |
| no guard for an absent event or owner | 1, and test (b) of the same file |
| another `on` key for the operation wait | 1 |
| another `on` key for the review wait | 1 |
| the present text kept for a ship request | 1 |
| the present text kept for a formal request | 1 |
