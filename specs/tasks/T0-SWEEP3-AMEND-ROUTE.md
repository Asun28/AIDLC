---
id: T0-SWEEP3-AMEND-ROUTE
title: "`routeAmendment` and its two types are removed: only its unit tests called it, and the Q5 row says that no command selects among all five amendment routes"
status: merged
branch: T0-SWEEP3-AMEND-ROUTE
worktree: D:\wt\AIDLC\T0-SWEEP3-AMEND-ROUTE
allow_paths:
  - src/core/amendments.ts
  - tests/core/amendments.test.ts
  - tests/surface/removed-surface.test.ts
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-SWEEP3-AMEND-ROUTE.md
  - specs/tasks/T0-SWEEP3-AMEND-ROUTE.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/core/amendments.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/amendments.ts` shall hold no `routeAmendment`, no `AmendmentRoute`, no `AmendmentRequest` and no amendment route name.
  - R2. `mapRevision` and `droppedCards` shall keep the behaviour of the base.
  - R3. The header comment of `src/core/amendments.ts` shall describe the goal revision mapping only.
  - R4. The Q5 row of `docs/REQUIREMENTS-TRACEABILITY.md` shall equal the row of `## Row text`.
  - R5. `changelog.d/T0-SWEEP3-AMEND-ROUTE.md` shall equal the line of `## Changelog line`.
  - R6. The test `T1-SWEEP2-TEST-ONLY acceptance 4` shall keep every assertion except its `Q5` entry.
  - R7. The status legend of `docs/REQUIREMENTS-TRACEABILITY.md` shall define `partial` with the words of `## Legend text`, which add a part that needs implementation.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, new test `T0-SWEEP3-AMEND-ROUTE acceptance 1`. `routeAmendment` is not in `lib`; `mapRevision` and `droppedCards` are. The text of `src/core/amendments.ts` holds none of `routeAmendment`, `AmendmentRoute`, `AmendmentRequest`, `amend-in-place`, `reconcile-then-amend`, `successor`, `text-only` and `revalidate`. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-SWEEP3-AMEND-ROUTE acceptance 2`. The line of the matrix that starts `| Q5 ` equals the row of `## Row text`. The matrix holds the definition of `## Legend text` and not the definition of the base. `fragmentEntry(root, 'T0-SWEEP3-AMEND-ROUTE')` equals the line of `## Changelog line`. Fails on the base. [R4] [R5] [R7] [dod arm 2]
  - 3. Same file, the test `T1-SWEEP2-TEST-ONLY acceptance 4`. Its `rows` array has no `Q5` entry. Its entries MA3, LC9 and LC4, its loop, and its assertions on row R25-R27, on `src/delivery/ship.ts` and on the CHANGELOG entry have no changed line. [R6] [dod arm 2]
  - 4. `tests/core/amendments.test.ts` keeps the test `Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence` with no changed line. The six tests that call `routeAmendment`, the constant `base` and the fixtures import leave. [R1] [R2] [dod arm 2]
  - 5. RED receipt, raw TAP lines. On the base, items 1 and 2 fail and every other test of the two changed test files passes. [R1] [R4] [R5]
  - 6. Reviewer-verified against the diff. `mapRevision`, `droppedCards` and `RevisionMapping` have no changed line. The type import of `src/core/amendments.ts` names `Goal` alone. The header comment states R3. [R2] [R3]
  - 7. Reviewer-verified against the diff. Each removed test called `routeAmendment` and nothing else of `src/`. No other test assertion changes except the `Q5` entry of item 3. [R1] [R6]
  - 8. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. `tests/surface/doc-claims.test.ts` and `tests/surface/changelog-fragments.test.ts` pass. [R1] [R5] [dod arm 1] [dod arm 2]
depends_on: [T0-SWEEP3-METHODS]
budget: 150
tdd: true
sweep: "Main ea5bc3a8. `routeAmendment` is `src/core/amendments.ts:29-49`; its types `AmendmentRoute` (`:11-16`) and `AmendmentRequest` (`:18-27`) have no other use. `git grep -n -w -E 'routeAmendment|AmendmentRoute|AmendmentRequest' -- src tests templates .claude bin scripts bench evals README.md docs` finds those lines, `tests/core/amendments.test.ts:3` and `:10-42`, `tests/surface/removed-surface.test.ts:104`, `:124`, `docs/REQUIREMENTS-TRACEABILITY.md:72` and `docs/LESSONS.md:23` only. The CHANGELOG assertion at `:124` and the lesson are records and stay unchanged. The five route discriminants are declared and returned at `src/core/amendments.ts:12-48`. Their words also occur elsewhere, for example `text-only` at `src/core/router.ts:28`, `successor` at `src/loop/controller.ts:187` and `revalidate` at `src/core/card-machine.ts:81`. A stale ownership generation is refused at `src/core/card-machine.ts:81` and `src/loop/controller.ts:666`, so that refusal does not depend on the function. The header comment (`:1-8`) describes the routes. The import at `:9` names `Card`, `CardRun` and `Goal`; `droppedCards` (`:61`) uses `Goal`, and only `AmendmentRequest` (`:19-20`) uses `Card` and `CardRun`. Callers of what stays: `src/loop/controller.ts:1061` calls `mapRevision`, and `src/hooks/index.ts:760` calls `droppedCards`. The keep this card reverses: `specs/dead-code-sweep-2.md` R6 and its non-goal on wiring the pure checks, decided by an agent on 2026-10-14 while the owner was away (`intent/dead-code-sweep-2.md`), carried out by card T1-SWEEP2-TEST-ONLY, whose `forbid` names the check and whose test `T1-SWEEP2-TEST-ONLY acceptance 4` (`tests/surface/removed-surface.test.ts:99-126`) pins the Q5 row. Plan text of Q5: `docs/plans/PLAN-aidlc-loop.md:480`. Production records an amendment through `aidlc goal amend` and `aidlc card amend` (`src/cli/main.ts:568`, `:917`); neither calls `routeAmendment`. The router tells a card amendment from a card execution at `src/core/router.ts:126`, and `amendmentRefusal` (`src/loop/card-runner.ts:797-809`) decides on its own whether a card run admits an amendment. The legend at `docs/REQUIREMENTS-TRACEABILITY.md:3` defines `partial` as code that covers part while the rest needs live qualification or a project binding; no test reads that sentence. Besides T1-SWEEP2-TEST-ONLY, two other cards name the function: T1-CARD-CONTRACT-2 (merged, a non-goal) and T1-CARD-CONTRACT (superseded). `routeAmendment` is a runtime export of `src/index.ts`: if card T0-PUBLIC-SURFACE-LIST merges first, `tests/surface/public-surface.txt` lists the name, and this card then needs that file through an owner amendment. Records that name it and stay: `CHANGELOG.md`, `intent/card-continuation.md:62`, `intent/dead-code-sweep-2.md:44`, `specs/dead-code-sweep-2.md:19`, `:80-81`. Tests that read the matrix: `tests/surface/removed-surface.test.ts` and `tests/surface/doc-claims.test.ts:30`. Overlap with active cards: `tests/surface/removed-surface.test.ts` is in T0-SMALL-ISSUES-542-564, T0-SWEEP3-METHODS and T0-SWEEP3-PURE-CHECKS, and `docs/REQUIREMENTS-TRACEABILITY.md` in T0-SWEEP3-PURE-CHECKS; this card integrates serially with each."
forbid: [network, credentials]
non_goals:
  - "wiring an amendment route into `aidlc goal amend`, `aidlc card amend` or the router"
  - "a change to `mapRevision`, `droppedCards`, `RevisionMapping`, the controller or a goal revision record"
  - "a rewrite of the Q5 row beyond the code column and the clause on `routeAmendment`, or of the legend beyond the definition of `partial`"
  - "rows MA3, LC4 and LC9 and their three checks: card T0-SWEEP3-PURE-CHECKS"
  - "`CHANGELOG.md`, the specs, intents and cards that name `routeAmendment`: records of their time"
hygiene: "Authority: the owner's instruction of 2026-12-06 in session (issue 778). The owner chose the scope that removes the four pure checks and was told that it reverses the keep of 2026-10-14 and changes the test that pins the rows. The six removed tests are tests of removed code (precedent: card T1-SWEEP2-TEST-ONLY), not weakened tests; the PR summary says so. Paste the raw TAP lines of the RED run into the Attempt evidence. Write the row and the changelog line with the Edit or Write tool, not through a shell heredoc. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "docs/REQUIREMENTS-TRACEABILITY.md row Q5 and the definition of `partial` in its legend"
---

# T0-SWEEP3-AMEND-ROUTE

## Deliverable
The library loses `routeAmendment` and the two types only it used. The Q5 row of the traceability matrix says that no command selects among all five amendment routes. `mapRevision` and `droppedCards` are unchanged.

## Why
Issue 778, owner instruction of 2026-12-06. `routeAmendment` names five routes for a requirement change. No command ever called it. The sweep of 2026-10-14 kept it and marked the Q5 row `partial`, on an agent's decision while the owner was away. On 2026-12-06 the owner chose to remove it with its tests. The row keeps the status `partial`: the controller still maps a revision with `mapRevision`.

## Row text
The Q5 row, one line:
```
| Q5 amendments | `src/core/amendments.ts` (`mapRevision`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; no command selects among all five amendment routes (card T0-SWEEP3-AMEND-ROUTE removed `routeAmendment`, which the loop never called) |
```

## Legend text
The definition of `partial` in the status legend (`docs/REQUIREMENTS-TRACEABILITY.md:3`) changes from
```
`partial` (code covers part; the rest needs live qualification or a project binding)
```
to
```
`partial` (code covers part; the rest needs implementation, live qualification or a project binding)
```
The base definition names no missing implementation. Rows Q5, MA3, LC4 and LC9 each have a part that no code implements.

## Changelog line
```
- T0-SWEEP3-AMEND-ROUTE: removed `routeAmendment` and its types `AmendmentRoute` and `AmendmentRequest` from the library with their tests; only those tests called the function. This reverses the keep of card T1-SWEEP2-TEST-ONLY, on the owner's instruction of 2026-12-06. The traceability row Q5 now says that no command selects among all five amendment routes, and the legend defines `partial` to include a part that needs implementation. `mapRevision` and `droppedCards` are unchanged, and no command changes.
```

## Header comment
The header of `src/core/amendments.ts` after the change, or text with the same content:
```
/**
 * Goal revisions (plan v5 §5 "Arc selection and live changes", Q5): the cards a revision supersedes or removes, and the
 * cards whose evidence it retains.
 */
```

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/core/amendments.ts`: the function, the two types, the header comment, the import | 54 |
| `tests/core/amendments.test.ts`: six tests, `base`, two import lines | 41 |
| `tests/surface/removed-surface.test.ts`: two tests, the `Q5` entry | 25 |
| `docs/REQUIREMENTS-TRACEABILITY.md`: row Q5 and the legend line | 4 |
| Changelog fragment | 1 |
| Total | 125 |

The budget of 150 leaves 25 lines.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/core/amendments.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every other test that exists on the base passes with no assertion changed except the `Q5` entry of item 3.
