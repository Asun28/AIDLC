---
id: T0-R3-RUN-PHASES
title: "Say for each formal review of a card run why it ran (issue 1821)"
status: merged
branch: T0-R3-RUN-PHASES
worktree: D:\wt\AIDLC\T0-R3-RUN-PHASES
allow_paths:
  - bench/outcome/r3-phases.ts
  - tests/surface/r3-phases.test.ts
  - changelog.d/T0-R3-RUN-PHASES.md
  - specs/tasks/T0-R3-RUN-PHASES.md
dod_command: npm run typecheck && node --test tests/surface/r3-phases.test.ts tests/surface/changelog-fragments.test.ts tests/surface/ops-archive-inventory.test.ts tests/surface/text-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `r3Phases` in bench/outcome/r3-phases.ts shall read the formal invocations of one parsed CardRun in ledger order and give each invocation id exactly one phase, the first that applies in table 1 below. It shall trust the marks that the record holds and infer none from a time, a branch or a commit.
  - R2. The result shall name the goal, the card, the outcome of the entry with the phase `first` (null when no entry has it), one entry for each id, and for each phase the number of passes, blocks and undecided entries. These numbers shall add up to the number of entries.
  - R3. An equal copy of a record with the same id shall count once, at its first place. IF two records of one id differ, THEN the function shall throw an error that names the id, and return nothing. An id is compared and returned as it is stored.
  - R4. `blockedFrom3` and `blockedFrom4` shall be true when a merge-blocking block of any phase has a decision number from 3 or 4, null when no such block exists and a block without its number or its flag could be one, and false otherwise.
  - R5. The function shall change no input, read no file, call no process, and return no verdict path, advisory text or stop text.
acceptance:
  - 1. tests/surface/r3-phases.test.ts :: a wait, a first pass, a block of the second pass and a repair get `undecided`, `first`, `second-pass` and `repair`, the first decision stays a pass, and the numbers of all eight phases are compared. [R1] [R2] [dod arm 2]
  - 2. tests/surface/r3-phases.test.ts :: each of the ten `phases:` rows gives the phases that its row names, among them no review, three undecided records with marks, a base sync that blocks, a ruling and a pass again on a passed candidate. [R1] [dod arm 2]
  - 3. tests/surface/r3-phases.test.ts :: a run whose only decision is a ruling has `first` null. The runs of two goals for one card give two results. [R2] [dod arm 2]
  - 4. tests/surface/r3-phases.test.ts :: an equal copy counts once and two different records of one id are refused, for the ids `__proto__`, one with a tab, one with a line feed, one with outer spaces and one emoji. [R3] [dod arm 2]
  - 5. tests/surface/r3-phases.test.ts :: the rows of R4 give yes, no and unknown, also for no block, a block that is not merge-blocking, and a pass with number 3. [R4] [dod arm 2]
  - 6. tests/surface/r3-phases.test.ts :: a ledger written by `recordReviewOutcome` gives `first`, `repair`, `second-pass`, `after-pass` and `repeat`. The input is unchanged, and the result holds none of the marked texts. [R1] [R5] [dod arm 2]
  - 7. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
sweep: "git grep -n -E 'secondPass|baseSync' -- bench src/review/stats.ts: bench/outcome/views/10-cards.sql and 50-cohort.sql leave second passes and base syncs out of the decisions, and 40-history.sql counts second passes by their mark. No place separates a first decision from a repair. The views are unchanged."
forbid: ["Paid calls", "A write to .aidlc", "Weaker existing assertions", "Exceeding 120 changed lines"]
non_goals:
  - "A command, a report or a SQL view that calls the function, and a sum over several runs. They are later parts of issue 1819."
  - "The place of an amendment or a continuation in the run."
  - "A check that a mark is true. The function takes the marks that aidlc stored."
  - "A change of a gate, an allowance, a counter or a stored record."
diagnosis:
  root_cause: "The reports count the decisions of a run by number. No function tells a first decision, a repair and a second pass apart, so the blocks that follow a repair cannot be counted from the ledger."
doc_sync: "None. Nothing calls the function yet, so no command, no report and no step of the loop changes. changelog.d/T0-R3-RUN-PHASES.md names it."
---

# T0-R3-RUN-PHASES

## Deliverable

`r3Phases` says for each formal review of one card run why it ran. Related to #1821 (part of #1819).

## Table 1: the phase of a record, first match wins

"Decided" means outcome `pass` or `block`. "Before" means an earlier place in the ledger.

| Phase | Condition |
|---|---|
| `undecided` | the record is not decided (`pending`, `no-verdict`, `quota-hold`) |
| `ruling` | `ruled` is true |
| `base-sync` | `baseSync` is true |
| `second-pass` | `secondPass` is true |
| `repeat` | a pass, and a pass for the same candidate digest stands before it |
| `first` | no decided record stands before it |
| `repair` | the last decided record before it, of any phase, is a block |
| `after-pass` | the last decided record before it, of any phase, is a pass |

## Decisions

Decision D53 of 2027-01-02, under the owner's delegation of 2027-01-01T19:25Z. Option A of issue 1821, for one run.

- `repeat` follows the rule of `recordReviewOutcome` in src/core/review-policy.ts: a pass on a digest that passed before is no new decision.
- A ruling is stored as a pass and settles the block before it, so the next decision is no repair of that block.
- The issue asks that a second pass is paired with the pass of the same digest and policy. aidlc sets the mark only after such a pass (`secondPassDue`), so the function reads the mark.
- The issue asks that an amendment divides the run. The phases do not need it, and each entry holds the candidate digest and the policy hash for a later part.

## Use

Measured with this function on the 1,212 stored runs of this repository, read only, 2027-01-02: 3,041 records, each in one phase, and in each run the counted decisions equal `substantiveDecisions`. First decisions: 707 passes and 460 blocks. Repairs: 406 passes and 381 blocks. This is the number that T0-BLOCK-CAUSE wants to lower.
