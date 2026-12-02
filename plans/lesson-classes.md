---
slug: lesson-classes
title: The largest class of repeated lessons gets a check that every card's typecheck runs
spec: specs/lesson-classes.md
size: T1
status: draft
created: 2026-12-02T01:10:00Z
---

# Plan: The largest class of repeated lessons gets a check that every card's typecheck runs (from specs/lesson-classes.md)

## 1. Goal and boundaries
One card chains `npm run check:tree` to `npm run typecheck` and extends the list, so a
card's DoD that runs the typecheck runs the tests that most often fail CI after an R3 pass.
Cut: any gate in the loop, the full suite before review, lesson retirement, a `/correct`
skill. Success: the card merged, and its keep rule counted after 100 card runs.

## 2. Minimal acceptable loop
T0-TYPECHECK-TREE alone.

## 3. Tech stack
none this version

## 4. Directory structure
- `docs/reliability/lesson-classes.md` (new, committed with this plan): the study record.
- `docs/reliability/lesson-classes.json` (new, committed with this plan): both readers'
  assignments.

## 4.5 Module design
- `package.json`: the `typecheck` and `check:tree` scripts.
- `specs/tasks/_TEMPLATE.md`: the `dod_command` line and the comment after it.
- `tests/surface/check-tree.test.ts`: the two scripts, the template lines and the guard.

## 5. Data model and state machine
none this version

## 6. Contracts and core interfaces
`npm run typecheck` exits non-zero when the compiler or a test of the list fails.

## Files that change
- package.json
- specs/tasks/_TEMPLATE.md
- tests/surface/check-tree.test.ts

## Order of work
1. T0-TYPECHECK-TREE.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T0-TYPECHECK-TREE | MUST | `npm run typecheck` also runs `npm run check:tree`, the list gains twelve files, and a test names a test file with the whole-tree call form outside the list | - | - | - |

Budget: 70 changed lines.

## Risks
- A card in flight that breaks a test of the list fails its next DoD after the merge. That
  is the purpose; the session then repairs the pin or asks for an amendment before R3.
- Each typecheck takes 6 to 11 s more, also for each mutant of `aidlc card mutants`.
- The guard reads one call form. A whole-tree test that reads its directory another way is
  not found, and a card must still add it to the list by hand.
- `tests/infra/goal-update.test.ts` starts two child processes and
  `tests/infra/update-json.test.ts` holds a wall-clock assertion. Neither has a flake on
  record; a flake in the list would fail a DoD.
- The loop does not read its own DoD run until T1-DOD-GATE merges, so a session that
  reports a success after a failed DoD is not stopped.
- The list was chosen after the failures were read. The keep rule of the card counts the
  effect on new cards.

## Proof
- The card's DoD, R3 and CI.
- Arc: on main, `npm run typecheck` prints the `# tests` line of the twenty files and exits 0.
- Arc: `node --test tests/surface/check-tree.test.ts` passes.

## 10. After merge
Take the first 100 distinct card runs that start after the merge and whose reviewed
candidate holds the change. After they end, count the runs whose CI failed after an R3 pass
on a file of the twenty, and report how many reached R3 and CI (the card's keep rule). The
owner decides on T1-DOD-GATE and on plan `execution-gate` separately (intent, Cut or
deferred).
