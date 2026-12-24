---
id: T0-ORCH-READY-CAUSE
title: "A `ready` refusal of `aidlc orch claim` names the first card of the item that is not ready and its cause, or the ready item that holds the first card when all are ready (issue 1536)"
status: todo
branch: T0-ORCH-READY-CAUSE
worktree: D:\wt\AIDLC\T0-ORCH-READY-CAUSE
allow_paths:
  - src/core/orch.ts
  - src/cli/main.ts
  - tests/core/orch-groups.test.ts
  - tests/surface/orch-cli.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-READY-CAUSE.md
  - specs/tasks/T0-ORCH-READY-CAUSE.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch.test.ts tests/core/glob-prefix-overlap.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the `ready` check of `aidlc orch claim` fails and a card of the item is not ready, THEN the command shall exit 1 with `aidlc: ready: <card> <cause>` for the first card of the item, in the order of its id, that is not ready.
  - R2. The cause shall be the first that applies of an id that the card registry does not hold, a status other than `todo`, a card that supersedes it, a dependency that is not merged, a hold, a live claim and a non-terminal goal.
  - R3. The cause shall name the status, the superseding card, the first dependency that is not merged, the reason of the hold, the item and generation of the claim, or the goal id.
  - R4. An unknown id, a superseding card and a reason shall be written by `quotedText` of `src/core/quoted-text.ts`.
  - R5. IF the `ready` check fails and each card of the item is ready, THEN the text shall be `aidlc: ready: <card> is ready in the item <id>` for the first card and the ready item that holds it.
  - R6. Every admission decision, the `disjoint` refusal, the ledger file after a refusal and the output of `aidlc orch` shall stay as they are.
  - R7. `docs/OPERATIONS.md` shall state R1, R2 and R5, and `changelog.d/T0-ORCH-READY-CAUSE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/core/orch-groups.test.ts :: `T0-ORCH-READY-CAUSE acceptance 1` (each cause; for each neighbouring pair of causes a card with both, except that a card with an unknown id has no other cause; two dependencies that are not merged after a merged one; a second goal; the second card of a group; an unknown id and a reason with a control character; a card that is ready in a group, and two ready cards that are no item). [R1] [R2] [R3] [R4] [R5] [dod arm 2]"
  - "2. tests/surface/orch-cli.test.ts :: `claim T1-D refuses ready: ...`, `claim T1-H refuses ready: ...` and `claim T1-TYPO refuses ready: ...` (exit 1, the text, the ledger file byte-equal), `claim reads goals in the section` and `two claim processes` with the new text. [R1] [R3] [R6] [dod arm 2]"
  - "3. The rows A2, A3 and S of tests/core/orch-groups.test.ts expect the new detail. The other tests of the DoD pass with no line changed. [R1] [R6] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: each of the six rules of a known card left out; each neighbouring pair of them in the other order; the last dependency; the first dependency, merged or not; the first goal, whatever it holds; a raw reason, successor or unknown id; no generation; only the first card judged; the refused item, or the first ready item, named as the ready one; the bare word in the CLI. [R1] [R2] [R3] [R4] [R5]"
  - "5. reviewer-verified against the diff: `readyItems` and the refusal use one function for the rules of a ready card; the texts of R7. [R6] [R7]"
depends_on: []
budget: 110
tdd: true
sweep: "`git grep -nE \"admitClaim|readyItems|'ready'|aidlc: ready\" -- src tests docs .claude templates` on 2d9982b0: `orch.ts` holds both functions, `main.ts` prints the refusal, docs/OPERATIONS.md:1173 has the bare text as its example. The `orch` skill reads the exit code only."
forbid:
  - network
  - "a change to which claims are admitted"
non_goals:
  - "every cause of a card, and every card of an item that is not ready: only the first is named"
  - "a list of the cards that are not ready in the output of `aidlc orch`"
  - "a dependency that the card registry does not hold: the text says `is not merged`, which is true, and `aidlc cards validate` reports the id"
  - "the bare words of the other refusals, such as `aidlc: generation`"
diagnosis:
  root_cause: "`readyItems` drops a card that fails any of six conditions in one filter, and `admitClaim` returned `ready` with no detail."
  repro: "On a temporary root and state directory, a claim of a card in an open goal, with an unmerged dependency, with a hold, in a live claim, merged, superseded, unknown or in a group prints `aidlc: ready` and exits 1 each time."
  same_class: "The `disjoint` refusal names its conflict since T0-ORCH-CLAIM-CONFLICT."
doc_sync: none
---

# T0-ORCH-READY-CAUSE

Issue: 1536

## Deliverable
A refused claim says why: `aidlc: ready: T1-D depends on T1-A, which is not merged`.

## Contract change
T0-ORCH-CLAIM-CONFLICT R3 kept the bare `ready` refusal. This card adds the cause after that word, so the failed check that T1-ORCH-CLAIM-CLI R3 asks for still comes first.

## Decisions
- `notReady` holds the rules of a ready card, and `readyItems` calls it, so the refusal cannot name a rule that the admission does not have.
- A live claim comes before a goal. A text that names a goal then says that no live claim holds the card, as with the goal of a stopped lane.
- The CLI took the cards of an item id by a function of its own. `itemCards` in `orch.ts` replaces it.

## RED
On the base the new test, the rows A2 and S, the three claim rows, `claim reads goals in the section` and `two claim processes` fail on the expected text. Row A3 stands in the test of row A2.

## Order
T0-REVIEWER-ENV-NAMES changes the same files, at other lines: `src/cli/main.ts`, tests/surface/orch-cli.test.ts and docs/OPERATIONS.md. The one that merges second takes in the other. T0-MUTANT-MARKER-FIRST-WRITE changes other lines of docs/OPERATIONS.md, so the two run one after the other, in any order.

## Attempt evidence
RED commit 11cdd2e1 holds the tests only: 3 of the 9 tests of `orch-groups.test.ts` and 5 of the 85 tests of `orch-cli.test.ts` failed on the expected text. The mutants ran on commit e3b21ac4: 27 mutants, each killed, and the run without a mutant was green.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ORCH-READY-CAUSE acceptance 1` | RED at 11cdd2e1, green at e3b21ac4 |
| 2 | `claim T1-D refuses ready: ...`, `claim T1-H refuses ready: ...`, `claim T1-TYPO refuses ready: ...`, `claim reads goals in the section`, `two claim processes` | RED at 11cdd2e1, green at e3b21ac4 |
| 3 | rows A2 and A3 in `rows A1 to A4`, and `row S` | RED at 11cdd2e1 (A2 fails first, so A3 did not run), green at e3b21ac4 |
| 4 | the 22 mutants of the item, each applied alone | 18 fail `acceptance 1`; no claim rule, no generation and only the first card judged fail `rows A1 to A4`; the bare word in the CLI fails `claim T1-D refuses ready` |
| 4, guard sweep | 5 more mutants: no unknown-id rule, any hold, any claim, a group id read as one card id, the prefix `group:` kept | `acceptance 1` fails the first, `row R` the second, `rows A1 to A4` the other three |
| 5 | `readyItems` and `readyCause` both call `notReady`; docs/OPERATIONS.md, Claims (the sentence that a refused change writes nothing stays as on the base); `changelog.d/T0-ORCH-READY-CAUSE.md` | for the reviewer |
