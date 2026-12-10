---
slug: card-runner-split
title: src/loop/card-runner.ts is split along its method groups, so an agent reads each part in one read
author: asun28 (owner)
status: closed
created: 2026-12-05T00:00:00Z
source: human
---

# Intent: src/loop/card-runner.ts is split along its method groups, so an agent reads each part in one read
Author: asun28 (owner). Status: closed (2026-12-11, section Closure).

## Problem
`src/loop/card-runner.ts` is 4281 lines on main cc056b17. The class `CardRunner` covers
lines 311 to 4220. The Read tool returns 2000 lines by default, so an agent needs three
reads to see the file, and often reads only part of it. An exact-string edit in a long file
of similar methods fails more often for lack of a unique match.

The owner asked on 2026-12-05 for this gap to be carded after the orch work lands. The
gap came from a review of six AI-oriented coding rules: "cohesion over splitting" holds
until a file passes what one read returns.

Facts from main cc056b17:

- The file had 64 commits in the 30 days to 2026-12-05.
- 8 todo cards, none superseded, list it in `allow_paths`: T0-GRACE-STORED-GE,
  T0-REVIEW-EVIDENCE-IDS, T1-DOD-GATE, T1-R3-PANEL, T1-R3-PANEL-FOLD,
  T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH-WIRE, T1-SHIP-SCAN. Their line references
  assume the current layout.
- The method groups, by line on cc056b17, with their sizes:
  - findings, disputes and amendments: 405 to 887 (483)
  - run store and owed-event delivery: 888 to 1090 (203)
  - assess, dispatch, prepare, build and attempts: 1091 to 1829 (739)
  - ship: 1830 to 2101, and the ship result 3390 to 3787 (670)
  - pre-review (R2): the gate 2102 to 2216, and 3149 to 3389 (356)
  - formal review (R3): 2217 to 3148 (932)
  - CI reconcile, close, adopt merge and closure records: 3788 to 4220 (433)
- Two tests read source locations in the file: `tests/surface/base-sync-jsdoc.test.ts:27-40`
  finds formal-review methods in it, and `tests/surface/path-match-core.test.ts:43-45`
  requires the three effort-selection calls there (now `src/loop/card-runner.ts:2591,3238,3247`).
- `tests/scenarios/fault-points.test.ts`, with the verify skill `verify-card-run-writes`,
  covers the command paths its coverage record names. It does not cover the paths listed in
  `.claude/skills/verify-card-run-writes/references/not-covered.md`, among them disputes,
  amendments, takeover and adopt merge.

## Proposed outcome
1. No source file under `src/loop/` that holds `CardRunner` code is longer than 2000 lines.
2. Each method group above lives in its own file, or a named set of groups does.
3. `CardRunner`, its exports and its behaviour stay as they are. Every behavioural assertion
   passes unchanged, and the fault-point test passes with no line changed. A test that pins a
   source location follows the moved code and keeps what it checks.

## Affected users and systems
`src/loop/card-runner.ts` and new files under `src/loop/`; `docs/ARCHITECTURE.md`, Module
map; the coverage record of `verify-card-run-writes`; `tests/surface/base-sync-jsdoc.test.ts`
and `tests/surface/path-match-core.test.ts`; the 8 todo cards above and any card written
later that lists the file.

## Constraints
- Start no card before the T1-ORCH cards land (owner hold of 2026-12-05), and before the
  8 todo cards above merge or are re-pointed.
- No behaviour change. A card moves code; it does not fix or rename what it moves.
- `tests/surface/layers.test.ts` rules hold for every new file.
- Each split card names the existing tests that cover the methods it moves. For a method on
  a path the fault-point test does not cover, it names the scenario test that does.
- A moved line counts twice under the budget rule (added plus deleted). Moving one group of
  500 lines is about 1000 changed lines against the 150-line cap.

## Decisions (owner, 2026-12-06)
Codex recommended each; the owner agreed to all four.
- D1. Size: each split card records its own `size_exception` and budget, approved per card.
  The budget keeps counting added plus deleted lines. Counting a moved line once would still
  leave a 500-line move over 150. Each card lists its test and wiring edits in scope, so the
  exception covers the move and nothing hidden.
- D2. Shape: each group becomes functions that take a narrow typed deps object, holding only
  the services and callbacks that group uses. `CardRunner` stays the public entry point and
  keeps the shared per-dispatch state (`src/loop/card-runner.ts:922`, `:1312-1318`).
- D3. Order: pre-review (R2, 356 lines) moves first, its selection helpers before its gate
  and run path. The run store does not go first: the rest of the runner relies on its write
  and event order (`:917-929`). The pre-review card runs its scenario and fault-point tests,
  because pre-review depends on that order (`:3208-3224`).
- D4. The 8 todo cards: re-pointed after T1-ORCH lands, not merged first. Before each move,
  the cards it affects get their `allow_paths`, method references and tests updated. Moves run
  one at a time; a running card that conflicts finishes first.

## Update (2026-12-09)
The owner asked on 2026-12-09 for the plan of this split, made with Codex, and for the cards to go
to another session once both planners agree. The status `accepted` records that request.

Facts from main c05c15a9:

- `src/loop/card-runner.ts` is 4258 lines and 348110 bytes. The class `CardRunner` covers lines
  298 to 4197 and holds 124 methods, 19 public and 105 private.
- The 14 T1-ORCH cards are merged, so the first constraint is met.
- Of the 8 todo cards, 5 are merged. T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN are
  todo and held; the planning commit of this split re-points them (D4).
- 13 tests in 11 files read the source text of the file, not 2; one of them reads every file of `src/loop/`. `specs/card-runner-split.md` and card
  T1-RUNNER-SPLIT-PINS list them.

The spec is `specs/card-runner-split.md` and the plan is `plans/card-runner-split.md`. Claude
Fable 5.2 and Codex gpt-6-astra agreed both on 2026-12-10.

How the plan reads the decisions:

- D1. The four preparation cards change no file under `src/` and need no size exception. The
  planning commit staged the ten move cards under `specs/tasks/_staged/` with their budgets. The
  owner approved the ten budgets in the session of 2026-12-10. The registration commit moved each
  card to `specs/tasks/` and recorded that approval in its `size_exception`.
- D2. The deps object is one host object that the class builds in its constructor. Each new file
  takes the members it reads, as a `Pick` of the host type.
- D3. Pre-review calls 27 review helpers that other groups share. They move in the first two
  cards, to `src/loop/card-review-common.ts`. The pre-review selection and then its gate and run
  path follow as cards three and four.
- Outcome 1 is tested as a limit of 2000 lines for every `.ts` file directly under `src/loop/`.
  The class remainder is about 1470 lines and about 115000 bytes. A second stage that splits it is
  the owner's decision after this one.

## Closure (2026-12-11)
Step 18 of `plans/card-runner-split.md`. The ten move cards merged one after another, from PR
1001 (M1) to PR 1028 (M10, closure fb7e3336). Integrated acceptance on main fb7e3336:

- Outcome 1: no `.ts` file directly under `src/loop/` has more than 2000 lines.
  `src/loop/card-runner.ts` has 1477 lines, down from 4258. The eight new files have 72 to 577
  lines.
- Outcome 2: the moved groups live in `card-host.ts`, `card-review-common.ts`,
  `card-pre-review.ts`, `card-formal-gate.ts`, `card-formal-review.ts`, `card-closure.ts`,
  `card-ship-result.ts` and `card-ship.ts` under `src/loop/`. The class keeps the other groups,
  as the plan names them.
- Outcome 3: each move card passed its move check, the family test and R3. The fault-point test
  passed 47 of 47 on each merge commit, and `git diff c6717f9c^ fb7e3336 --
  tests/scenarios/fault-points.test.ts` is empty. All four CI workflows passed on fb7e3336.

Three R3 findings on moved lines were defects already on main. They became issues 1005, 1016 and
1025, and they are not part of this intent.

## Open questions
none
