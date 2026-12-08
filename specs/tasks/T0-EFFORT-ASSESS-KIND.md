---
id: T0-EFFORT-ASSESS-KIND
title: "T0-EFFORT-ASSESS-KIND: The baseline effort assessment reads the type of work and its size, assesses no band above high, and the run-card directive names why"
status: merged
branch: T0-EFFORT-ASSESS-KIND
allow_paths:
  - src/core/roles.ts
  - src/loop/controller.ts
  - tests/core/roles.test.ts
  - tests/core/orch-groups.test.ts
  - tests/scenarios/run-card-effort.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-EFFORT-ASSESS-KIND.md
  - specs/tasks/T0-EFFORT-ASSESS-KIND.md
dod_command: npm run typecheck && node --test tests/core/roles.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/surface/orch-cli.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/roles.ts` shall export `cardAssessment(card)`, which returns `{ task, reasons }` as section Output defines.
  - R2. `task` shall hold the four `assessTaskEffort` axes of section Rule, and `reasons` the four reason texts of section Output, in axis order.
  - R3. `baselineEffort(card, ladder)` shall return the level of section Level for the score of `cardAssessment(card).task`.
  - R4. When a card has no `budget`, the scope axis shall follow the base rule (more than 3 `allow_paths` gives `moderate`, else `narrow`).
  - R5. The score expression shall be written once in `src/core/roles.ts`, in a private function that `assessTaskEffort` and `baselineEffort` both call.
  - R6. `assessTaskEffort` shall return the same level as on the base for every task and ladder.
  - R7. The `run-card` directive shall carry `context.effortBasis`, a list of strings.
  - R8. With a stored `run.effort.baseline`, `effortBasis` shall be `['stored baseline']`. Otherwise it shall be `cardAssessment(card).reasons`.
  - R9. The `run-card` narration shall end with the suffix of section Output.
  - R10. The ladders, escalation, and every site that calls `baselineEffort` shall be unchanged.
  - R11. `tests/surface/public-surface.txt` shall list `cardAssessment` in code-unit order.
  - R12. `docs/OPERATIONS.md` shall state the axes of section Rule, the bands of section Level and `context.effortBasis`.
  - R13. The MA2 row of `docs/REQUIREMENTS-TRACEABILITY.md` shall name `cardAssessment` in its module column.
  - R14. `changelog.d/T0-EFFORT-ASSESS-KIND.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/roles.test.ts`, new table `T0-EFFORT-ASSESS-KIND acceptance 1`: each row of section Rows gives its `task`, its score and its `baselineEffort` on the named ladder. Rows A1, A5, A9 and A10 also give the literal `reasons` of section Output. RED on the base. [R1] [R2] [R3] [R4]
  - 2. `tests/core/roles.test.ts`: the `assessTaskEffort` tests pass with no line changed. [R5] [R6]
  - 3. `tests/scenarios/run-card-effort.test.ts`, new test `T0-EFFORT-ASSESS-KIND acceptance 3`, two branches. With no run, the `setup()` card gives `effortBasis` and a narration suffix equal to case S1 of section Output. With a stored baseline `low`, they equal case S2. RED on the base. [R7] [R8] [R9]
  - 4. The tests of section Pinned tests change only as that section states, and pass. [R3] [R10]
  - 5. Every other base test of the DoD files passes with no line changed, `review-block.test.ts` Q6 and R11, `orch-select.test.ts` and `orch-cli.test.ts` among them. [R10]
  - 6. Reviewer-verified against the diff: `src/core/roles.ts` holds the score expression once, in a private function that `assessTaskEffort` and `baselineEffort` call. [R5]
  - 7. RED receipt: the complete raw TAP of items 1 and 3 on the base. Both fail. [R1] [R7]
  - 8. `public-surface.test.ts`, `removed-surface.test.ts` and `changelog-fragments.test.ts` pass. The docs and the changelog line state R12, R13 and R14 (reviewer-verified against the diff). [R11] [R12] [R13] [R14]
depends_on: [T0-EFFORT-BASELINE]
budget: 150
tdd: true
sweep: "Main 8613d202 (T0-EFFORT-BASELINE merged in PR 909). `assessTaskEffort` is `src/core/roles.ts:85-91`; its score is `:86`. `baselineEffort` is `:94-96`. It is called at `src/loop/controller.ts:473`, `src/core/orch.ts:37` and `src/loop/card-runner.ts:1659` and `:1742`. The `Card` schema (`src/core/types.ts:174-208`) has no work kind field. Its type-of-work inputs are `diagnosis`, `tier`, `tdd`, `allow_paths`, `budget` and `dod_command`. The goal's `routing.kind` is not used: `orchItem` assesses a card that has no goal. The `run-card` directive is built at `controller.ts:472-489`, narration `:486`; its `context` is a free record (`src/loop/directive.ts:29`). `writeCard` gives a harness card `budget: 150` (`src/artifacts/card.ts:391`). `docs/OPERATIONS.md:170` is the paragraph First-attempt effort. Probe 2026-12-08 on a scratch worktree of 8613d202 with the rule of sections Rule and Level: 7807 tests of `tests/core`, `tests/scenarios`, `tests/surface` and `tests/infra`; only the tests of section Pinned tests and `public-surface.test.ts` failed. With the pinned changes, `run-card-effort.test.ts` passed. Estimate (added plus deleted): roles.ts 30; controller.ts 6; roles.test.ts 64; run-card-effort.test.ts 30; orch-groups.test.ts 4; public-surface.txt 1; OPERATIONS.md 5; REQUIREMENTS-TRACEABILITY.md 2; changelog 1; total 143."
forbid: [network, credentials]
non_goals:
  - "a change to the level `assessTaskEffort` returns, or to its top-rung headroom"
  - "a goal-level input such as `routing.kind`: `orchItem` assesses cards with no goal"
  - "an `effortBasis` on the orch item or on the effort episode"
  - "a change to escalation or to `card next --effort`"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 567 (audit index 532). Owner direction in session, 2026-12-08: adjust effort dynamically to the type of the work and its difficulty. Owner decision on this card, same session: option narrow (low, medium, high bands; no assessed band above high). Tie-break ruling (Fable 5.2, same session): a ladder with no level up to `high` keeps its lowest level (row A17). Part 2 of 2; part 1 is T0-EFFORT-BASELINE (PR 909). `tests/surface/removed-surface.test.ts:174` requires the export `baselineEffort`. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md, docs/REQUIREMENTS-TRACEABILITY.md
---

# T0-EFFORT-ASSESS-KIND

## Deliverable
The baseline effort reads the type of work (code or not, tier, diagnosis) and its size (budget, `src/` layers, DoD weight). The assessed band is `low`, `medium` or `high`. On a ladder with a level up to `high`, the first attempt starts at or below `high`. The `run-card` directive names the reason for each axis.

## Context
Issue 567 (audit index 532), part 2 of 2.

`baselineEffort` reads four fields today: `diagnosis`, more than 3 `allow_paths`, tier S and `tdd`. It does not read `budget`, the `src/` layers, the DoD, or whether the card changes `src/`. A 450-line card over three `src/` layers rates `medium`. A docs-only card rates the same as a code card.

The rule maps the new inputs to the four existing axes. The score of the axes picks one of three bands. No new mechanism is added.

Cost: today's rule starts 260 of 738 cards at `high`; the new rule starts 37. One-card lanes at `high` cost a mean 6.79 USD, against 3.91 USD at `medium` (Fable 5.2 ruling, 2026-12-08). The owner chose the narrow bands for this reason.

Evidence: a scratch script over the 738 cards on main 8613d202 (T0-EFFORT-BASELINE included) and the run records in `.aidlc/cards/`, 2026-12-08. Each run counts its first counted attempt and its counted attempts. Almost every run ran its first attempt at `medium`.

| Rule | Level | Cards | Runs | First attempt succeeded | Counted attempts per run |
|---|---|---|---|---|---|
| today | `low` | 14 | 13 | 13 (100%) | 1.08 |
| today | `medium` | 464 | 444 | 414 (93.2%) | 1.98 |
| today | `high` | 260 | 253 | 242 (95.7%) | 1.86 |
| today | `xhigh` | 0 | 0 | - | - |
| new | `low` | 71 | 65 | 62 (95.4%) | 1.34 |
| new | `medium` | 630 | 608 | 570 (93.8%) | 1.98 |
| new | `high` | 37 | 37 | 37 (100%) | 1.89 |
| new | `xhigh` | 0 | 0 | - | - |

Limits:
- The data is observational, and the runs ran at `medium`, not at the new level.
- The 37 `high` cards all succeeded at first attempt at a lower level.

Real cards on main, Claude ladder:

| Card | Inputs | Axes (uncertainty/scope/risk/verification) | Score | Today | New |
|---|---|---|---|---|---|
| T0-SKIPRED-TERMS-TESTS | budget 12, no `src/`, `tdd: false` | low/narrow/low/light | 0 | `low` | `low` |
| T1-XHIGH-PROSE-GUARD | budget 80, no `src/` | low/narrow/low/moderate | 1 | `medium` | `low` |
| T1-WEB-SKILL-GUIDANCE | budget 125, no `src/` | low/moderate/low/moderate | 2 | `medium` | `medium` |
| T0-WAIT-TOKEN-ONCE | budget 90, 1 layer, fault-points DoD | low/narrow/medium/heavy | 3 | `medium` | `medium` |
| T0-WAIT-VERIFY | diagnosis, budget 80, 1 layer | medium/narrow/medium/moderate | 3 | `high` | `medium` |
| T0-INTAKE-BUSY-CARD-HELD | budget 125, 1 layer | low/moderate/medium/moderate | 3 | `medium` | `medium` |
| T1-SWEEP2-FIX-TASK | diagnosis, budget 140, 2 layers | medium/moderate/medium/moderate | 4 | `high` | `medium` |
| T1-VERIFY-MUTANTS | budget 450, 3 layers | low/wide/medium/moderate | 4 | `medium` | `medium` |
| T0-STORE-READ-ENOENT | diagnosis, budget 230, 2 layers, fault-points DoD | medium/wide/medium/heavy | 6 | `high` | `high` |

## Rule
Layers: take each `allow_paths` entry that starts with `src/`, as text (a glob is not expanded). Its layer is the text after `src/` up to the next `/`. An entry with no further `/` has the empty layer. The layer count is the number of distinct layers.

Each axis takes the first value whose condition holds.
- Uncertainty: `medium` with a `diagnosis`; else `low`.
- Scope, with a `budget`: `wide` for a budget above 200 or 3 or more layers; `moderate` for a budget above 100 or 2 layers; else `narrow`.
- Scope, with no `budget`: `moderate` for more than 3 `allow_paths`; else `narrow` (R4).
- Risk: `high` for tier S; `low` when no entry starts with `src/`; else `medium`.
- Verification: `light` for `tdd: false`; `heavy` when `dod_command` contains `fault-points.test.ts`; else `moderate`.

## Level
The score is the sum of the axis indexes, 0 to 8: the expression of `assessTaskEffort` today (`roles.ts:86`), moved to a private function.
- Band: `low` for a score of 0 or 1; `medium` for 2 to 5; `high` for 6 to 8.
- `baselineEffort` returns the highest ladder level at or below the band, in the order `low`, `medium`, `high`, `xhigh`, `max`.
- When the ladder holds no such level, it returns the lowest ladder level in that order. Only a ladder with no level up to `high` can start an attempt above `high`.

## Output
`cardAssessment(card)` returns `{ task: { uncertainty, scope, risk, verificationBurden }, reasons: string[] }`. `task` is the argument type of `assessTaskEffort`. `reasons` holds four texts in axis order, `<v>` being the axis value:
1. `uncertainty medium: diagnosis` or `uncertainty low: no diagnosis`.
2. `scope <v>: budget <budget>, src layers <count>`, or with no budget `scope <v>: no budget, allow_paths <count>`.
3. `risk high: tier S`, `risk low: no src path` or `risk medium: src path`.
4. `verification light: tdd false`, `verification heavy: fault-points in dod_command` or `verification moderate: tdd`.

The `run-card` narration ends with ` Effort <effort>: <effortBasis joined by "; ">.`

| Case | Run | `effortBasis` | Narration suffix |
|---|---|---|---|
| S1 | none; `setup()` card, harness budget 150, score 5 | `['uncertainty medium: diagnosis', 'scope moderate: budget 150, src layers 1', 'risk high: tier S', 'verification moderate: tdd']` | ` Effort medium: uncertainty medium: diagnosis; scope moderate: budget 150, src layers 1; risk high: tier S; verification moderate: tdd.` |
| S2 | stored baseline `low` | `['stored baseline']` | ` Effort low: stored baseline.` |

Literal `reasons` of acceptance 1:
- A1: `['uncertainty low: no diagnosis', 'scope narrow: budget 20, src layers 0', 'risk low: no src path', 'verification light: tdd false']`
- A5: `['uncertainty low: no diagnosis', 'scope wide: budget 60, src layers 3', 'risk medium: src path', 'verification moderate: tdd']`
- A9: `['uncertainty medium: diagnosis', 'scope moderate: budget 150, src layers 1', 'risk high: tier S', 'verification heavy: fault-points in dod_command']`
- A10: `['uncertainty low: no diagnosis', 'scope moderate: no budget, allow_paths 4', 'risk medium: src path', 'verification moderate: tdd']`

## Rows
Acceptance 1. Each row is a `card()` fixture with the named fields. The ladder is Claude (`low` to `max`) unless the row names one.

| Row | Fields | Axes | Score | Effort |
|---|---|---|---|---|
| A1 | `allow_paths: ['docs/a.md']`, `tdd: false`, budget 20 | low/narrow/low/light | 0 | `low` |
| A2 | `allow_paths: ['src/core/a.ts']`, budget 100 | low/narrow/medium/moderate | 2 | `medium` |
| A3 | as A2, budget 101 | low/moderate/medium/moderate | 3 | `medium` |
| A4 | `src/core/a.ts`, `src/loop/b.ts`, budget 60 | low/moderate/medium/moderate | 3 | `medium` |
| A5 | `src/core/a.ts`, `src/loop/b.ts`, `src/cli/c.ts`, budget 60 | low/wide/medium/moderate | 4 | `medium` |
| A6 | `src/a.ts`, `src/b.ts`, `src/c.ts`, budget 60 | low/narrow/medium/moderate | 2 | `medium` |
| A7 | as A2, budget 201, diagnosis | medium/wide/medium/moderate | 5 | `medium` |
| A8 | as A2, `dod_command` naming `tests/scenarios/fault-points.test.ts` | low/narrow/medium/heavy | 3 | `medium` |
| A9 | as A8, diagnosis, budget 150, tier S | medium/moderate/high/heavy | 6 | `high` |
| A10 | `src/core/a.ts` to `src/core/d.ts`, no budget | low/moderate/medium/moderate | 3 | `medium` |
| A11 | `src/core/a.ts`, `src/core/b.ts`, budget 200 | low/moderate/medium/moderate | 3 | `medium` |
| A12 | `allow_paths: ['docs/a.md']`, budget 20, tier S | low/narrow/high/moderate | 3 | `medium` |
| A13 | as A8, `tdd: false` | low/narrow/medium/light | 1 | `low` |
| A14 | as A9, ladder `['low', 'medium']` | medium/moderate/high/heavy | 6 | `medium` |
| A15 | as A7, ladder `['low', 'high', 'xhigh']` | medium/wide/medium/moderate | 5 | `low` |
| A16 | as A1, ladder `['medium', 'high']` | low/narrow/low/light | 0 | `medium` |
| A17 | as A9, ladder `['xhigh', 'max']` | medium/moderate/high/heavy | 6 | `xhigh` |

## Pinned tests
These tests assert levels of the base rule. Each change below is the whole change to the test.
- `roles.test.ts`, T1-ORCH-EFFORT-RULE table: the five Claude rows (c), (d), (e), (f) and (g) that expect `high` expect `medium` (scores 4 and 5). Row (h), GPT, expects `medium` for `low` (score 2). The comment on the score names the bands of section Level.
- `run-card-effort.test.ts`, T1-ORCH-EFFORT-RULE acceptance 3: the `setup()` card (score 5) expects `medium` for `high`; the test name says `medium`.
- `run-card-effort.test.ts`, T0-EFFORT-BASELINE rows: the `Row` card type gains `budget?: number`, and C1 gains `budget: 100` (score 1, `low`). C2 takes `allowPaths` `['src/a/x.ts', 'src/b/x.ts', 'src/c/x.ts', 'src/d.ts']` (4 layers, score 6, `high`). Their expected levels stay, so the rows still tell the assessed baseline from `medium`.
- `orch-groups.test.ts:62-63`, row A1: the group item expects `medium` for `low` (score 3); the comment names the band.
- `orch-groups.test.ts:38`, row G: the comment on the T0-S2 score names the band; the line of the expected level does not change.
- `review-block.test.ts` Q6 and R11 need no change: their tier S card scores 4, `medium`, as today.

## Guard sweep
Each row alone in a scratch copy, the named test file run alone.
- G1. Layers counted per file: row A6 fails.
- G2. Scope ignores layers: rows A4 and A5 fail.
- G3. Risk ignores "no `src/` path": row A1 fails.
- G4. Verification ignores fault-points: rows A8 and A9 fail.
- G5. The `high` band starts at score 5: row A7 fails.
- G6. `baselineEffort` returns the band without the ladder: rows A14 and A15 fail.
- G7. The directive drops the stored-baseline basis: acceptance 3 fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/roles.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/surface/orch-cli.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on the base and pass after. Every other base test of the DoD files passes, apart from the lines of section Pinned tests.

## Docs
- `docs/OPERATIONS.md:170`, the paragraph First-attempt effort: the axes of section Rule, the bands of section Level and `context.effortBasis` (R12).
- `docs/REQUIREMENTS-TRACEABILITY.md:44`, row MA2: the module column names `cardAssessment` (R13).

## PR summary

### What
The first-attempt effort of a card now reads the type of work and its size. The assessed band is `low`, `medium` or `high`, and the `run-card` directive names the reason for each axis.

### Why / Intent
Issue 567 part 2. The base rule rated a 450-line card over three `src/` layers `medium`, and a docs-only card the same as a code card. The owner chose the narrow bands on 2026-12-08: no assessed band above `high`, so fewer cards start at `high`.

### How / Behaviour
`cardAssessment(card)` maps diagnosis, budget, `src/` layers, tier S, `src/` paths, `tdd` and a fault-points DoD to the four axes, with one reason text each. `baselineEffort` sums the axis indexes through the private `effortScore`, which `assessTaskEffort` also calls. The score gives the band, and the ladder gives its highest level at or below the band. Read `src/core/roles.ts`, then `src/loop/controller.ts`.

### System impact
Cards with a score of 4 or 5 on the Claude ladder now start at `medium`, not `high`. A score of 2 on the GPT ladder now starts at `medium`, not `low`.
CLI/API/state compatibility: The `run-card` directive gains `context.effortBasis` and a narration suffix. A stored effort baseline keeps its level, so a run in progress is unchanged.
Performance and resource lifetime: Not applicable: two pure functions, no file or process.
Concurrency and locking: Not applicable: no new write.

### Security
The new reasons quote only card fields that the loop already reads.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the card is parsed by its zod schema as before.
Secrets and personal data: Not applicable: no secret field is read.
Dependency changes: Not applicable: none.

### Tests and review
`roles.test.ts` acceptance 1 checks the axes, score and level of rows A1 to A17 and the reasons of four rows. `run-card-effort.test.ts` acceptance 3 checks `effortBasis` and the narration suffix with no run and with a stored baseline.
Failure cases: Ladders with no level at or below the band (A16, A17), a short ladder (A14, A15), and a card with no budget (A10).
Evidence and verification limits: The DoD passed on Windows, Node 22.23. CI runs the full suite and the build.

### Risk
Low. The change moves one start level per card and keeps escalation and the attempt limits.
Failure and detection: A wrong level shows in the `run-card` effort and its `effortBasis` reasons.
Rollback and state recovery: Revert the commit. Stored baselines keep their levels after a revert.

### Ownership
Card T0-EFFORT-ASSESS-KIND, issue 567.

### Docs
`docs/OPERATIONS.md` states the axes, the bands and `context.effortBasis`. The MA2 row of `docs/REQUIREMENTS-TRACEABILITY.md` names `cardAssessment` and the rule. `changelog.d/T0-EFFORT-ASSESS-KIND.md` states the deliverable.

## Attempt evidence
Build attempt 1 on base `8f1e7ee9`. RED commit `016442bf`, test files only. Test runs used Node 22.23.1 on Windows.

| Item | Proof | Result |
|---|---|---|
| 1 | `roles.test.ts` `T0-EFFORT-ASSESS-KIND acceptance 1`, rows A1 to A17 | pass (all 17 failed at RED: `roles.cardAssessment is not a function`) |
| 2 | `roles.test.ts` `assessTaskEffort` tests, no line changed | pass |
| 3 | `run-card-effort.test.ts` `T0-EFFORT-ASSESS-KIND acceptance 3`, S1 and S2 | pass (both failed at RED) |
| 4 | section Pinned tests: roles.test.ts rows (c) to (h) and the score comment; run-card-effort.test.ts acceptance 3, `Row`, C1, C2; orch-groups.test.ts rows A1 and G | pass |
| 5 | the other base tests of the DoD files, no line changed | pass: DoD exit 0, 309 of 309; full suite 7854 tests, 7808 pass, 0 fail, 46 skipped |
| 6 | `src/core/roles.ts`: `effortScore` holds the score expression; `assessTaskEffort` and `baselineEffort` call it | reviewer-verified |
| 7 | raw TAP of items 1 and 3 on the base | below |
| 8 | `public-surface.test.ts`, `removed-surface.test.ts`, `changelog-fragments.test.ts`; docs and changelog line | pass in DoD; reviewer-verified |

Guard sweep. Each mutant was applied alone, the named test file ran, and the file was restored by copy.

| Row | Mutant | Tests that failed |
|---|---|---|
| G1 | layers counted per file | `roles.test.ts` A6 |
| G2 | scope ignores layers | `roles.test.ts` A4, A5 |
| G3 | risk ignores "no `src/` path" | `roles.test.ts` A1, A16 |
| G4 | verification ignores fault-points | `roles.test.ts` A8, A9, A14, A17 |
| G5 | the `high` band starts at score 5 | `roles.test.ts` A7, A15, rows (g) Claude and GPT |
| G6 | `baselineEffort` returns the band without the ladder | `roles.test.ts` A14, A15, A16, A17 |
| G7 | the directive drops the stored-baseline basis | `run-card-effort.test.ts` acceptance 3 S2 |

The RED TAP below is the complete raw output of `node --test --test-name-pattern "T0-EFFORT-ASSESS-KIND acceptance" tests/core/roles.test.ts tests/scenarios/run-card-effort.test.ts`, run with `src/core/roles.ts` and `src/loop/controller.ts` of base `8f1e7ee9` written over the candidate files, then restored by copy.

<details><summary>RED TAP, items 1 and 3 on base 8f1e7ee9 sources</summary>

```
TAP version 13
# Subtest: T0-EFFORT-ASSESS-KIND acceptance 1
    # Subtest: row A1: low/narrow/low/light, score 0, low [R1] [R2] [R3] [R4]
    not ok 1 - row A1: low/narrow/low/light, score 0, low [R1] [R2] [R3] [R4]
      ---
      duration_ms: 4.5497
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: row A2: low/narrow/medium/moderate, score 2, medium [R1] [R2] [R3] [R4]
    not ok 2 - row A2: low/narrow/medium/moderate, score 2, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.3609
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: row A3: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
    not ok 3 - row A3: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.2051
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A4: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
    not ok 4 - row A4: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1961
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A5: low/wide/medium/moderate, score 4, medium [R1] [R2] [R3] [R4]
    not ok 5 - row A5: low/wide/medium/moderate, score 4, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.2223
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A6: low/narrow/medium/moderate, score 2, medium [R1] [R2] [R3] [R4]
    not ok 6 - row A6: low/narrow/medium/moderate, score 2, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1538
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A7: medium/wide/medium/moderate, score 5, medium [R1] [R2] [R3] [R4]
    not ok 7 - row A7: medium/wide/medium/moderate, score 5, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.6145
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A8: low/narrow/medium/heavy, score 3, medium [R1] [R2] [R3] [R4]
    not ok 8 - row A8: low/narrow/medium/heavy, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.2716
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A9: medium/moderate/high/heavy, score 6, high [R1] [R2] [R3] [R4]
    not ok 9 - row A9: medium/moderate/high/heavy, score 6, high [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.6126
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A10: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
    not ok 10 - row A10: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 1.9156
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A11: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
    not ok 11 - row A11: low/moderate/medium/moderate, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.2134
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A12: low/narrow/high/moderate, score 3, medium [R1] [R2] [R3] [R4]
    not ok 12 - row A12: low/narrow/high/moderate, score 3, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1754
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A13: low/narrow/medium/light, score 1, low [R1] [R2] [R3] [R4]
    not ok 13 - row A13: low/narrow/medium/light, score 1, low [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1498
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A14: medium/moderate/high/heavy, score 6, medium [R1] [R2] [R3] [R4]
    not ok 14 - row A14: medium/moderate/high/heavy, score 6, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1736
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A15: medium/wide/medium/moderate, score 5, low [R1] [R2] [R3] [R4]
    not ok 15 - row A15: medium/wide/medium/moderate, score 5, low [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1327
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A16: low/narrow/low/light, score 0, medium [R1] [R2] [R3] [R4]
    not ok 16 - row A16: low/narrow/low/light, score 0, medium [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1341
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: row A17: medium/moderate/high/heavy, score 6, xhigh [R1] [R2] [R3] [R4]
    not ok 17 - row A17: medium/moderate/high/heavy, score 6, xhigh [R1] [R2] [R3] [R4]
      ---
      duration_ms: 0.1402
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:191:5'
      failureType: 'testCodeFailure'
      error: 'roles.cardAssessment is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/core/roles.test.ts:193:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..17
not ok 1 - T0-EFFORT-ASSESS-KIND acceptance 1
  ---
  duration_ms: 11.4805
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\core\\roles.test.ts:161:1'
  failureType: 'subtestsFailed'
  error: '17 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-EFFORT-ASSESS-KIND acceptance 3: the run-card directive carries effortBasis and ends its narration with it [R7] [R8] [R9]
    # Subtest: S1: with no run, the setup() card gives the reasons of its four axes
    not ok 1 - S1: with no run, the setup() card gives the reasons of its four axes
      ---
      duration_ms: 106.3794
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\scenarios\\run-card-effort.test.ts:156:11'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   effort: 'high',
        +   effortBasis: undefined,
        +   suffix: 'Run card T1-EFFORT-RUN (PREPARE) via `aidlc card next T1-EFFORT-RUN --goal g-20260911000000-8026d6`. Wave: T1-EFFORT-RUN (cap 2).'
        -   effort: 'medium',
        -   effortBasis: [
        -     'uncertainty medium: diagnosis',
        -     'scope moderate: budget 150, src layers 1',
        -     'risk high: tier S',
        -     'verification moderate: tdd'
        -   ],
        -   suffix: ' Effort medium: uncertainty medium: diagnosis; scope moderate: budget 150, src layers 1; risk high: tier S; verification moderate: tdd.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        effort: 'medium'
        effortBasis:
          0: 'uncertainty medium: diagnosis'
          1: 'scope moderate: budget 150, src layers 1'
          2: 'risk high: tier S'
          3: 'verification moderate: tdd'
        suffix: ' Effort medium: uncertainty medium: diagnosis; scope moderate: budget 150, src layers 1; risk high: tier S; verification moderate: tdd.'
      actual:
        effort: 'high'
        suffix: 'Run card T1-EFFORT-RUN (PREPARE) via `aidlc card next T1-EFFORT-RUN --goal g-20260911000000-8026d6`. Wave: T1-EFFORT-RUN (cap 2).'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/scenarios/run-card-effort.test.ts:160:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/scenarios/run-card-effort.test.ts:156:11)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
      ...
    # Subtest: S2: with a stored baseline low, the basis is the stored baseline
    not ok 2 - S2: with a stored baseline low, the basis is the stored baseline
      ---
      duration_ms: 78.269
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\scenarios\\run-card-effort.test.ts:169:11'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
            effort: 'low',
        +   effortBasis: undefined,
        +   suffix: 'Run card T1-EFFORT-RUN (PREPARE) via `aidlc card next T1-EFFORT-RUN --goal g-20260911000000-b4e30c`. Wave: T1-EFFORT-RUN (cap 2).'
        -   effortBasis: [
        -     'stored baseline'
        -   ],
        -   suffix: ' Effort low: stored baseline.'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        effort: 'low'
        effortBasis:
          0: 'stored baseline'
        suffix: ' Effort low: stored baseline.'
      actual:
        effort: 'low'
        suffix: 'Run card T1-EFFORT-RUN (PREPARE) via `aidlc card next T1-EFFORT-RUN --goal g-20260911000000-b4e30c`. Wave: T1-EFFORT-RUN (cap 2).'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/scenarios/run-card-effort.test.ts:174:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-ASSESS-KIND/tests/scenarios/run-card-effort.test.ts:169:11)
        async Test.run (node:internal/test_runner/test:1054:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 2 - T0-EFFORT-ASSESS-KIND acceptance 3: the run-card directive carries effortBasis and ends its narration with it [R7] [R8] [R9]
  ---
  duration_ms: 185.6185
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-EFFORT-ASSESS-KIND\\tests\\scenarios\\run-card-effort.test.ts:149:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..2
# tests 20
# suites 1
# pass 0
# fail 20
# cancelled 0
# skipped 0
# todo 0
# duration_ms 660.2609
```

</details>
