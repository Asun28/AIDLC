---
id: T1-ORCH-SELECT
title: "selectOrch in src/core/orch.ts counts the running and free lanes and picks, for the free lanes, ready single-card items that overlap no running or chosen card, each with the implementer model and the baseline effort"
status: merged
branch: T1-ORCH-SELECT
worktree: D:\wt\AIDLC\T1-ORCH-SELECT
allow_paths:
  - src/core/orch.ts
  - tests/core/orch-select.test.ts
  - changelog.d/T1-ORCH-SELECT.md
  - specs/tasks/T1-ORCH-SELECT.md
dod_command: npm run typecheck && node --test tests/core/orch-select.test.ts tests/core/orch.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
plan_ref: plans/orchestrator.md
requirements:
  - R1. The function `selectOrch` of `src/core/orch.ts` shall take one `OrchInput` with the fields of spec R6, and `src/core/orch.ts` shall import nothing outside `src/core/` (spec R6).
  - R2. The function `readyItems` shall return one item for each card of `cards`, in registry order, with status `todo`, every `depends_on` id in `merged`, and no goal, hold or claim of the input naming it (spec R7).
  - R3. The function `selectOrch` shall set `lanes.running` to the number of claims plus the number of goals whose id is no value of any claim's `goals` (spec R8).
  - R4. The function `selectOrch` shall set `lanes.free` to `target` less `lanes.running`, and to 0 when that difference is below 0 (spec R9).
  - R5. The function `selectOrch` shall take the items of `readyItems` in order, stop at `lanes.free` items, and leave out an item with a card that is not `resourcesDisjoint` with a card of a claim, a goal or an item already chosen (spec R13).
  - R6. WHEN `selectOrch` leaves out an item under R5, it shall add the reason `<item id>: not resourcesDisjoint with <card id>` naming the first such card.
  - R7. The function `orchItem` shall return the id, the kind `card` for one card and `group` for more, the card ids, `model`, and the highest `baselineEffort` of the cards in the order of `ladder` (spec R14).
  - R8. `changelog.d/T1-ORCH-SELECT.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/core/orch-select.test.ts`, new, test 1. Of the cards of section Test cases, row R, only the ready card is an item. [R2] [dod arm 2]
  - 2. Same file, test 2, rows L1 to L3 of section Test cases: the `lanes` value of each row, and no item for L2. [R3] [R4] [dod arm 2]
  - 3. Same file, test 3, rows D1 and D2: the item ids and the reasons of each row. [R5] [R6] [dod arm 2]
  - 4. Same file, test 4. The item of one card equals `{ id, kind: 'card', cards: [id], model, effort }`, `effort` a literal worked out by hand from the rule of `baselineEffort`; `orchItem` of two cards of different efforts gives `group` and the higher effort. [R7] [dod arm 2]
  - 5. RED receipt: the new test file run on the base fails each test, because `src/core/orch.ts` exports no `selectOrch`, `readyItems` or `orchItem`. [R2] [R3] [R4] [R5] [R6] [R7]
  - 6. Each mutant of section Guard sweep, applied alone by a pattern edit that matches once, fails the test it names; the evidence lists each run. [R2] [R4] [R5] [R7]
  - 7. `npm run typecheck` passes, and `tests/surface/layers.test.ts` in its `check:tree` list finds no import from `src/core/orch.ts` of a module outside `src/core/`. [R1] [dod arm 1]
  - 8. `tests/core/orch.test.ts` of T1-ORCH-LANES passes with no line changed. [R1] [dod arm 2]
  - 9. The fragment holds its line, and `tests/surface/changelog-fragments.test.ts` passes (reviewer-verified against the diff). [R8] [dod arm 2]
depends_on: [T1-ORCH-CONTRACT, T1-ORCH-LANES, T1-ORCH-EFFORT-RULE]
budget: 100
tdd: true
sweep: "Main 67832230, plan and spec at 8ccda1b9. From earlier cards: T1-ORCH-LANES creates `src/core/orch.ts` with `laneTarget(cpuBusy, minLanes, maxLanes)` and `tests/core/orch.test.ts` (its acceptance 1 and 3). T1-ORCH-CONTRACT adds `OrchItem`, `OrchClaim` and `OrchHold` to `src/core/types.ts`: an `OrchItem` of kind `card` holds one card and of kind `group` 2 or 3; an `OrchClaim` holds 1 to 3 cards. T1-ORCH-EFFORT-RULE exports `baselineEffort(card, ladder)` from `src/core/roles.ts`. `aidlc cards impact T1-ORCH-SELECT` lists no test file: every allow_paths file but this card is missing on main, and T1-ORCH-LANES is the other card on `src/core/orch.ts`. Measured now: `resourcesDisjoint` is `src/core/arc.ts:96-102`; its `pathsOverlap` (`:84-93`) compares case-insensitively, reads backslashes as slashes and treats any `*` as an overlap. `Card` is `src/core/types.ts:171`: `status` `:174`, `depends_on` `:183`, `budget` `:186`, `diagnosis` `:191`, `resources` `:205`. The effort rule that `baselineEffort` holds is `src/loop/controller.ts:457-458`; `EFFORT_LADDERS` is `src/core/effort.ts:241-245`. `card()` of `tests/core/_fixtures.ts:20-31` gives `allow_paths` `src/<id lower>/`, so fixture cards are disjoint unless a row sets paths. `tests/surface/layers.test.ts:61` and `:66` refuse any import of `src/core/` outside `src/core/` but `node:crypto`. `src/index.ts:7-23` re-exports 17 core modules and not `path-match.ts`; this card adds no re-export. 148 cards are `todo`, 62 of them with `diagnosis`. T1-ORCH-LEDGER runs beside this card; its allow_paths share no entry. T1-ORCH-GROUPS changes `src/core/orch.ts` after this card, with its own test file `tests/core/orch-groups.test.ts`, and runs this test file unchanged; no fixture here holds `diagnosis`, so its grouping changes no row. The function adds no import reachable from the CLI start, so `bench/baseline.json` is not touched."
forbid: [network, credentials]
non_goals:
  - "small-bug groups, `groupKey`, `itemId`, `liveClaims` and `admitClaim` (T1-ORCH-GROUPS): every item here holds one card"
  - "deciding which claims are live or which goals are terminal: the caller passes live claims and non-terminal goals (spec R6)"
  - "the `aidlc orch` command, the directive `kind`, the CPU sample and the holds list of the directive (T1-ORCH-CLI)"
  - "a card id of a claim or a goal that the registry does not hold: it adds no card to the overlap check"
  - "docs and `src/index.ts`: no module map entry or re-export changes (T1-ORCH-SKILL writes the docs)"
hygiene: "Write every expected value as a literal, never from a call (lesson T0-REVIEW-R3-AREAS). Restore each guard-sweep mutant by copy from a backup; the PreToolUse hook refuses `git checkout --`. Anchor each mutant on text found once (lesson T0-CARDS-VALIDATE-WORKTREE)."
doc_sync: none
---

# T1-ORCH-SELECT

## Deliverable
`selectOrch` returns the lane counts and the single-card work items for the free lanes of the orchestrator.

## Design
`src/core/orch.ts` gains these exports, written against the T1-ORCH-CONTRACT schemas:
- `OrchInput`: `cards: Card[]`, `merged: CardId[]`, `goals: { id, cards: CardId[] }[]`, `claims: OrchClaim[]`, `holds: OrchHold[]`, `target`, `smallBugBudget`, `model`, `ladder: EffortLevel[]`.
- `OrchSelection`: `{ lanes: { target, running, free }, items: OrchItem[], reasons: string[] }`.
- `readyItems(input)`, `selectOrch(input)` and `orchItem(id, cards, input)`.

`claims` holds the live claims and `goals` the non-terminal goals; the caller computes both. The cards of a running lane are the registry cards that a claim or a goal lists. `smallBugBudget` is read first by T1-ORCH-GROUPS. T1-ORCH-GROUPS also makes `admitClaim` call `readyItems`, so the readiness rule stays in one function.

## Test cases
Each row runs `selectOrch` on fixture cards from `card()`, model `claude-opus-5-5` and the Claude ladder, unless the row says otherwise.
- R: target 9. Cards `T0-DEP` (depends on `T0-OPEN`), `T0-GOAL` (an open goal lists it), `T0-HELD` (a hold), `T0-CLAIMED` (a claim), `T0-DONE` (status `merged`) and `T0-OK` (depends on merged `T0-M`). Items: `T0-OK`.
- L1: goals `g-1` and `g-2`; claims of `T0-A` bound to `g-1`, and of `T0-C` unbound; target 5. Lanes `{ target: 5, running: 3, free: 2 }`.
- L2: three unbound claims and two unbound goals, target 3, one ready card. Lanes `{ target: 3, running: 5, free: 0 }`, no item.
- L3: one ready card, nothing running, target 3. Lanes `{ target: 3, running: 0, free: 3 }`.
- D1: target 3; a claim of `T0-RUN` (`src/c/`); ready `T0-A` (`src/a/x.ts`), `T0-B` (`src/a/`), `T0-C` (`src/c/y.ts`), `T0-D`. Items `T0-A`, `T0-D`; reasons `T0-B: not resourcesDisjoint with T0-A`, `T0-C: not resourcesDisjoint with T0-RUN`.
- D2: target 2, three disjoint ready cards. Items: the first two.

## Guard sweep
- G1: `Math.max(0,` removed from the free-lane line: test 2 fails on L2.
- G2: the hold condition of `readyItems` removed: test 1 fails.
- G3: the `items.length >= free` stop removed: test 3 fails on D2.
- G4: the comparison that keeps the higher effort reversed: test 4 fails.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/core/orch.ts`: imports, two types, `orchItem`, `readyItems`, `selectOrch` (prototype of 2026-12-05: 49) | 52 |
| `tests/core/orch-select.test.ts`: four tests (prototype: 37, then the `orchItem` rows) | 40 |
| Changelog fragment | 1 |
| Total | 93 |

The prototype ran on main 67832230 with stub schemas and a stub `baselineEffort`; its four tests passed.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/orch-select.test.ts tests/core/orch.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the four new tests pass, `check:tree` passes with `tests/surface/layers.test.ts`, and the `laneTarget` tests pass unchanged.

## Attempt evidence

Attempts 1 and 2, 2026-12-05, Windows 11, Node 22, base origin/main 419e05a3.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/orch-select.test.ts` test "row R": `readyItems` and `selectOrch` both give `T0-OK` alone | pass |
| 2 | test "rows L1 to L3": each row's `lanes` literal, no item for L2 | pass |
| 3 | test "rows D1 and D2": item ids and reasons of D1 and D2, plus a goal-listed card that overlaps | pass |
| 4 | test "orchItem": card item at `low` (tdd false), group of `medium` and `low` at `medium` | pass |
| 5 | RED, attempt 2: the test file of the repair candidate, run with `src/core/orch.ts` of base 419e05a3 copied in, fails 4 of 4: tests 1 to 3 with "orch.selectOrch is not a function" or "orch.readyItems is not a function", test 4 with "orch.orchItem is not a function". Attempt 1 (commit c3916912) failed on import only; R3 decision 1 finding F1 blocked that. | fail as expected |
| 6 | Guard sweep below: 14 mutants, each failed its named test | pass |
| 7 | `npm run typecheck`: tsc clean; check:tree 193 pass, 0 fail, including `tests/surface/layers.test.ts` | pass |
| 8 | `tests/core/orch.test.ts`: no line changed; passes in the DoD | pass |
| 9 | `changelog.d/T1-ORCH-SELECT.md` holds one line; `tests/surface/changelog-fragments.test.ts` passes in the DoD | pass |

- DoD: `npm run typecheck && node --test tests/core/orch-select.test.ts tests/core/orch.test.ts tests/surface/changelog-fragments.test.ts` exit 0; check:tree 193 pass, 0 fail; DoD tests 39 pass, 0 fail, 0 skipped.
- Attempt 2 (repair of F1, red-tests-never-executed): the test file imports the module as a namespace, so each test reads its function at run time and fails on its own. The repair hunk is the import and the 7 call sites; it handles one input form, a module without the export, covered by the RED run above. The guard sweep ran again on the repaired test file with the same 14 results.
- Budget: added plus deleted lines against base: src 60, test 44, fragment 1, total 105 against 100. The extra test lines are the goal-overlap assertion of R5 and the direct `readyItems` assertion that catches G7 and G8.

### Guard sweep

Script outside the worktree: each mutant is a pattern edit applied only when its pattern occurs exactly once. The source is restored by copy from a backup after each run. Each row ran `node --test tests/core/orch-select.test.ts`, exit 1.

| Id | Guard loosened | Test failed |
|---|---|---|
| G1 | `Math.max(0,` removed from the free-lane line | L1 to L3 (also D1 and D2 run on) |
| G2 | hold condition of `readyItems` removed | row R |
| G3 | `items.length >= free` stop removed | D1 and D2 (and L1 to L3) |
| G4 | comparison that keeps the higher effort reversed | orchItem |
| G5 | `status === 'todo'` condition removed | row R |
| G6 | `depends_on` merged condition replaced by `true` | row R |
| G7 | goal condition of `readyItems` removed | row R, D1 and D2 |
| G8 | claim condition of `readyItems` removed | row R, D1 and D2 |
| G9 | unbound-goal filter of the running count removed | L1 to L3 |
| G10 | overlap refusal disabled (`if (false)`) | D1 and D2 |
| G11 | kind always `card` | orchItem |
| G12 | chosen cards not added to the busy cards | D1 and D2 |
| G13 | claim cards left out of the busy cards | D1 and D2 |
| G14 | goal cards left out of the busy cards | D1 and D2 |

## PR summary

### What
`src/core/orch.ts` gains `selectOrch`, `readyItems` and `orchItem`. `selectOrch` counts the running and free lanes and picks single-card items for the free lanes.

### Why / Intent
The orchestrator plan (plans/orchestrator.md) needs one pure function that decides what to start next. Small-bug groups come later in T1-ORCH-GROUPS, so every item here holds one card.

### How / Behaviour
`readyItems` keeps each `todo` card with merged dependencies that no goal, hold or claim names, in registry order. `selectOrch` counts claims plus goals no claim binds, sets free lanes to the target less that count, never below 0. It then takes ready items in order up to the free count and refuses an item that is not `resourcesDisjoint` with a running or chosen card, with a reason. `orchItem` gives the implementer model and the highest `baselineEffort` of its cards.
Read `src/core/orch.ts`, then `tests/core/orch-select.test.ts`.

### System impact
The functions are new and have no caller yet. T1-ORCH-CLI calls them later.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: Pure computation, quadratic in the ready and running cards; no process, file or handle.
Concurrency and locking: Not applicable: the functions take no lock and keep no state.

### Security
Permissions and trust boundaries: Not applicable: the functions read only their input.
Untrusted input: The caller passes parsed records; a card id that the registry does not hold adds no card to the overlap check.
Secrets and personal data: Not applicable: no output leaves the process.
Dependency changes: Not applicable: no package changes.

### Tests and review
Four tests in `tests/core/orch-select.test.ts` each fail alone on the base and cover the readiness row, the lane rows, the overlap rows and the item shape and effort.
Failure cases: An overlap with a claim, a goal or a chosen card, a lane count above the target, and each refused readiness condition.
Evidence and verification limits: The DoD passed on Windows 11, Node 22. A sweep of 14 guard mutants failed a named test each. CI runs the full suite.

### Risk
Low: the functions are new, pure and have no caller.
Failure and detection: A wrong selection shows as a wrong item list or reason in the later `aidlc orch` directive.
Rollback and state recovery: Revert the commit; the change leaves no stored state.

### Ownership
Card T1-ORCH-SELECT, goal g-20261205053424-58ed4d.

### Docs
Not applicable: T1-ORCH-SKILL writes the docs; this card changes no module map entry or re-export.
