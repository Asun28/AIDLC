---
slug: card-runner-split-2
title: The class that stage 1 left in src/loop/card-runner.ts is split into four more files, so one read returns each file of the card runner whole
author: asun28 (owner); drafted by the planning session
status: accepted
created: 2026-12-11T00:00:00Z
source: human
---

# Intent: The class that stage 1 left in src/loop/card-runner.ts is split into four more files, so one read returns each file of the card runner whole
Author: asun28 (owner); drafted by the planning session. Status: accepted.

## Problem
Stage 1 (`intent/card-runner-split.md`, closed on 2026-12-11) brought `src/loop/card-runner.ts`
from 4258 to 1477 lines. The file is within the 2000-line limit of that intent. Card
T0-SUCCESS-NO-CANDIDATE then added three lines. The file holds 1480 lines and 115901 bytes on
main cb84c5e4.

The Read tool returns at most 25000 tokens for one call. On 2026-12-10 it counted 45844 tokens
for the file of 1477 lines and returned lines 1 to 685. So an agent needs at least two reads to
see the class, and often acts on part of it. That is the problem stage 1 set out to remove.

The owner decided in the planning session on 2026-12-10: "split the remaining class (about
1,477 lines) in a second stage." The status `accepted` records that decision.

Facts from main cb84c5e4:

- The class `CardRunner` covers lines 153 to 1454. It holds 52 methods, 19 public and 33
  private, and 18 fields.
- The eight other files of the card runner (`src/loop/card-*.ts`) hold 72 to 577 lines and 4325
  to 48053 bytes. On 2026-12-11 one read returned each of the four largest whole.
- The method groups that the class still holds, with their lines:
  - the dispute, ruling, continuation and amendment commands: 9 methods, 158 lines
  - the assessment, the answer under another session's lease and the takeover: 6 methods, 310
    lines, and 3 top-level declarations, 37 lines
  - the attempt record and the candidate withdrawal: 3 methods, 151 lines, and 1 top-level
    function, 6 lines
  - the action of the selected state, with PREPARE and BUILD: 5 methods, 228 lines, and 4
    top-level declarations, 15 lines
  - the run store and owed-event delivery: 13 methods and the 2 fields of the per-dispatch
    state, 183 lines
  - the dispatch entry (`next`, `dispatchWriter`, `dispatch`): 86 lines
- Three todo cards that are not superseded list the file in `allow_paths`: T1-R3-PANEL,
  T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN. They name no method of the first four groups.
- The four paths of the fault-point test that stage 1 named as not covered still apply:
  disputes, amendments, takeover and adopt merge
  (`.claude/skills/verify-card-run-writes/references/not-covered.md`).

## Proposed outcome
1. One call of the Read tool, without `offset` or `limit`, returns each file of the card runner
   whole.
2. The first four groups above each live in a file of their own. The class keeps its
   constructor and host object, the run store with the per-dispatch state, the dispatch entry
   and one delegate for each public method that moved.
3. `CardRunner`, its exports and its behaviour stay as they are. Every behavioural assertion
   passes unchanged, and the fault-point test passes with no line changed. A test or a doc line
   that pins a source location follows the moved code and keeps what it checks.

## Affected users and systems
`src/loop/card-runner.ts`, `src/loop/card-host.ts` and four new files under `src/loop/`;
`tests/surface/card-runner-family.test.ts` (its lists) and `tests/surface/lease-ttl-once.test.ts`
(one file name); `docs/ARCHITECTURE.md`, Module map; six rows of
`docs/REQUIREMENTS-TRACEABILITY.md`; the coverage record of `verify-card-run-writes`; any card
written later that lists the file.

## Constraints
- The decisions D1 to D4 of `intent/card-runner-split.md` apply. D1: each move card records its
  own `size_exception` and budget, and the owner approves each. D2: a group becomes functions
  that take a typed deps object, and `CardRunner` stays the public entry point and keeps the
  shared per-dispatch state. D4: moves run one at a time.
- The rules of `specs/card-runner-split.md` apply as stage 1 left them on main: the rules of a
  move, the move check (`scripts/move-check.ts`) and the family test
  (`tests/surface/card-runner-family.test.ts`).
- No behaviour change. A card moves code; it does not fix or rename what it moves.
- The run store, owed-event delivery and the per-dispatch state do not move. The host holds no
  entry for `stateOwed`, `storedState` or `dodTimeoutMs`.
- Each move card names the existing tests that cover the methods it moves. For a method on a
  path the fault-point test does not cover, it names the scenario test that does.

## Decisions (owner, 2026-12-11)
The owner answered "yes, yes, yes" in the planning session to three questions. The first two
add work to this intent. The third filed issue 1046, on the 10 s limit of
`tests/surface/evals-exit.test.ts`.

- D5. "raise the `cli.start` modules ceiling after the ACT move (276 against a limit of 277)":
  yes. After the fourth move a card sets the `modules` ceiling of journey `cli.start` in
  `bench/baseline.json` to the count on main.
- D6. "add a guard test for the size of each card-runner file": yes. After the fourth move a
  card adds a size limit for each file of the card runner to the family test
  (`tests/infra/card-family.ts`). The limit guards against file growth after closure; it does
  not guarantee outcome 1 for every token density.
- D7. "approve the ceiling raise at 277 if T0-CLOSE-RUN-RECORDS merges before the ACT move":
  yes, in the same session after the answers above. That card adds one module to the CLI
  start. With it on main, the count of D5 is 277 and not 276.

The constraint on the rules of stage 1 holds for the four moves. D6 adds one rule to the family
test after them.

## Open questions
none
