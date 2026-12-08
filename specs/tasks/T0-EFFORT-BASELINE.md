---
id: T0-EFFORT-BASELINE
title: "T0-EFFORT-BASELINE: Use the assessed card baseline when starting an effort episode"
status: merged
branch: T0-EFFORT-BASELINE
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/run-card-effort.test.ts
  - tests/surface/effort-ladder-once.test.ts
  - docs/OPERATIONS.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-EFFORT-BASELINE.md
  - specs/tasks/T0-EFFORT-BASELINE.md
dod_command: npm run typecheck && node --test tests/scenarios/run-card-effort.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts tests/core/roles.test.ts tests/core/orch-select.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a run has no stored effort episode, `CardRunner.build` shall open the episode at the `card next --effort` level, else at `baselineEffort(card, implementerLadder(goal.roleProfiles))`.
  - R2. When a run has no stored effort episode, `CardRunner.recordAttempt` shall open the episode at `baselineEffort(card, implementerLadder(goal.roleProfiles))`.
  - R3. A stored episode shall keep precedence over R1 and R2.
  - R4. A stored `run.effort.baseline` shall keep precedence in the `run-card` directive.
  - R5. Escalation limits, attempt admission, receipts, review gates, writes and journal events shall be unchanged.
  - R6. No `.ts` file directly in `src/loop/` shall hold the text `includes('medium')`.
  - R7. `docs/OPERATIONS.md` and the MA2 row of `docs/REQUIREMENTS-TRACEABILITY.md` shall state the rule of section Rule.
  - R8. `changelog.d/T0-EFFORT-BASELINE.md` shall hold one line that states the rule.
acceptance:
  - 1. `tests/scenarios/run-card-effort.test.ts`, new test `T0-EFFORT-BASELINE acceptance 1`, no stored run. Each row of section Cases gives its expected level in five values. They are the `run-card` directive effort, the `orchItem` effort on the goal's implementer ladder, the `build` directive effort, and the stored attempt 1 `effort` and episode `baseline`. RED on the base for every row. [R1] [R3] [R4]
  - 2. `tests/scenarios/run-card-effort.test.ts`, new test `T0-EFFORT-BASELINE acceptance 2`, three parts. (a) Row C2 with no episode, `runner.recordAttempt` with outcome `fail`: the stored episode `baseline` and attempt 1 `effort` are `high`. RED on the base. (b) Row C1, `runner.next` with `{ effort: 'high' }`: the `build` directive and the stored baseline are `high`. (c) Row C2 with a stored episode at baseline `low`: the `run-card` directive and the `build` directive are `low`. [R1] [R2] [R3] [R4]
  - 3. T1-ORCH-EFFORT-RULE acceptance 3 and 4 and T0-EFFORT-LADDER-ONE acceptance 4 pass unchanged. [R3] [R4]
  - 4. `tests/surface/effort-ladder-once.test.ts`, new test `T0-EFFORT-BASELINE acceptance 4`: the matched texts of `/includes\('medium'\)/g` in the `.ts` files directly in `src/loop/` are none. RED on the base. [R6]
  - 5. Every base test of the DoD files passes with no line changed, `fault-points.test.ts` and the escalation tests of `t0-flow.test.ts` among them. [R5]
  - 6. RED receipt: the complete raw TAP of items 1, 2 and 4 on the base. Item 1 fails on every row, item 2 fails on (a), item 4 fails. [R1] [R2] [R6]
  - 7. Reviewer-verified against the diff: `card-runner.ts` changes only the import and the level argument of the two `createEpisode` calls. [R5]
  - 8. The docs and the changelog line state R7 and R8 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R7] [R8]
depends_on: []
budget: 125
tdd: true
sweep: "Main 248b316b; the cited lines are the same at 744163ad. Issue 567 cites fc3b8684 and the brief cites controller.ts:462 and card-runner.ts:1623 and :1706, every site moved. On main: `baselineEffort` is `src/core/roles.ts:94`. The `run-card` directive takes `run?.effort?.baseline ?? baselineEffort(card, ladder)` at `src/loop/controller.ts:473-474`. `orchItem` takes the highest `baselineEffort` of its cards at `src/core/orch.ts:37`. `CardRunner.build` opens an episode at `effortOverride ?? (ladder.includes('medium') ? 'medium' : ladder[0]!)` at `src/loop/card-runner.ts:1658-1659`. `CardRunner.recordAttempt` opens one at `ladder.includes('medium') ? 'medium' : ladder[0]!` at `:1741-1742`. `card next --effort` reaches `build` through `src/cli/main.ts:824`. The `'medium'` fallbacks at `card-runner.ts:1417`, `:2224`, `:3637`, `:3760` and `:3789` read a stored episode and stay. Probe 2026-12-08: the two sites changed to `baselineEffort` in a scratch worktree of main; `tests/core`, `tests/scenarios` and `tests/surface` ran 5505 tests, 0 failed, so no base test pins the old build rule. Estimate (added plus deleted): card-runner.ts 6; run-card-effort.test.ts 70; effort-ladder-once.test.ts 8; OPERATIONS.md 3; REQUIREMENTS-TRACEABILITY.md 2; changelog 1; total 90."
forbid: [network, credentials]
non_goals:
  - "a change to the rule of `baselineEffort` or `assessTaskEffort`: card T0-EFFORT-ASSESS-KIND"
  - "a change to the ladder, `implementerLadder`, escalation, the attempt limit or `nextEffortAction`"
  - "the `'medium'` fallbacks that read a stored episode (`card-runner.ts:1417`, `:2224`, `:3637`, `:3760`, `:3789`)"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 567 (audit index 532), the owner question left open by T0-EFFORT-LADDER-ONE (PR 854). Owner decision in session, 2026-12-08: use the assessed effort everywhere. It replaces the earlier choice of medium first (draft T0-EFFORT-FIRST-MEDIUM, deleted). `tests/surface/removed-surface.test.ts:174` requires the export `baselineEffort`. verify-card-run-writes covers `CardRunner.next` and `recordAttempt`: each keeps the same writes in the same order, so `fault-points.test.ts` is in the DoD. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md, docs/REQUIREMENTS-TRACEABILITY.md
---

# T0-EFFORT-BASELINE

From issue 567 (audit index 532): the owner decision on the first-attempt effort.

## Deliverable
A card with no stored episode and no `card next --effort` starts its first attempt at `baselineEffort(card, ladder)`. For such a card, the `run-card` directive, the orch item, the `build` directive and the recorded episode give the same level. Escalation after failures is unchanged.

## Context
Today the goal directive and the orch item take `baselineEffort` (`controller.ts:474`, `orch.ts:37`). The build path records `medium` when the ladder holds it (`card-runner.ts:1659`, `:1742`). So a card can be announced at `low` or `high` and recorded at `medium`.

The owner chose the assessed effort over medium first. The owner made this choice with the observational cost data of the Fable 5.2 ruling of 2026-12-08 in view:
- `baselineEffort` rates 151 of 463 runs since 2026-11-08 as `high`.
- One-card lanes of 2026-12-06 and 2026-12-07 for such cards: 11 ran at `high`, mean 6.79 USD at list price and median 76 minutes. 11 ran at `medium`, mean 3.91 USD and median 37 minutes.
- First counted attempt for such cards: 19 of 20 succeeded at `high`, 116 of 124 at `medium`.
- Limit: the data is observational. 7 of the 11 `high` lanes are one card family (T0-SHIP-CI-*).

Card T0-EFFORT-ASSESS-KIND widens the assessment to the type of work and its size. It depends on this card.

## Rule
First match wins at each site:
- `run-card` directive: stored `run.effort.baseline`, then `baselineEffort`.
- orch item: the highest `baselineEffort` of its cards (unchanged).
- New episode in `build`: `card next --effort`, then `baselineEffort`.
- New episode in `recordAttempt`: `baselineEffort`.

## Cases
Acceptance 1. The goal family is `claude`. The base column is what `build` records on main.

| Row | Card | Implementer ladder | `baselineEffort` | Base `build` | Expected |
|---|---|---|---|---|---|
| C1 | no diagnosis, 1 path, no tier, `tdd: false` | Claude | `low` | `medium` | `low` |
| C2 | diagnosis, 4 paths, tier S, `tdd: true` | Claude | `high` | `medium` | `high` |
| C3 | as C2 | `['low', 'high', 'xhigh']` | `high` | `low` | `high` |

## Guard sweep
Each row alone in a scratch copy, the named test file run alone.
- G1. `build` keeps the medium rule: acceptance 1 rows C1, C2 and C3 fail.
- G2. `recordAttempt` keeps the medium rule: acceptance 2 (a) fails.
- G3. `build` drops `effortOverride ??`: acceptance 2 (b) fails.
- G4. `build` ignores `run.effort`: acceptance 2 (c) fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/run-card-effort.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts tests/core/roles.test.ts tests/core/orch-select.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 (a) and 4 fail on the base and pass after. Every base test of the DoD files passes on both.

## Docs
- `docs/OPERATIONS.md`: one paragraph, First-attempt effort, before the paragraph that starts "A success attempt on a `tdd: true` card" (`:170`). It states the rule of section Rule.
- `docs/REQUIREMENTS-TRACEABILITY.md:44`, row MA2: the module column adds `baselineEffort` to `src/core/roles.ts`, and the test column adds `tests/scenarios/run-card-effort.test.ts`.

## PR summary

### What
A card with no stored effort episode now starts its first attempt at its assessed baseline effort. Before, the build path recorded `medium` while the goal directive and the orch item announced `low` or `high`.

### Why / Intent
Issue 567 part 1. The owner chose the assessed effort everywhere over medium first, on 2026-12-08. Card T0-EFFORT-ASSESS-KIND widens the assessment later.

### How / Behaviour
`CardRunner.build` opens a new episode at the `card next --effort` level, else at `baselineEffort(card, ladder)`. `CardRunner.recordAttempt` opens a new episode at `baselineEffort(card, ladder)`. A stored episode keeps its baseline.

### System impact
The first attempt of a card can now run at `low` or `high` where it ran at `medium`. Escalation, attempt limits and gates are unchanged.
CLI/API/state compatibility: No command, option or record shape changes. A stored episode keeps its baseline, so a run in progress keeps its level.
Performance and resource lifetime: Not applicable: one pure function call replaces an inline expression.
Concurrency and locking: Not applicable: the writes and their order are unchanged.

### Security
No new input, permission or path. The level comes from the card fields that the goal directive already reads.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 checks five levels for rows C1, C2 and C3. Acceptance 2 checks `recordAttempt`, the `--effort` override and a stored episode. Acceptance 4 finds no `includes('medium')` in `src/loop/`.
Failure cases: Each row of acceptance 1, acceptance 2 (a) and acceptance 4 fail on the base.
Evidence and verification limits: The DoD passed with 225 tests and 0 failures on Windows. CI runs the full suite and the build.

### Risk
Low. Two level arguments change, and the base suite pins no old build level.
Failure and detection: A wrong level shows in the `build` directive effort and in the stored episode.
Rollback and state recovery: Revert the commit. A stored episode keeps its level after a revert.

### Ownership
Card T0-EFFORT-BASELINE, issue 567.

### Docs
`docs/OPERATIONS.md` has a First-attempt effort paragraph. The MA2 row of `docs/REQUIREMENTS-TRACEABILITY.md` states the rule and names `baselineEffort` and the scenario test. `changelog.d/T0-EFFORT-BASELINE.md` states the rule.

## Attempt evidence

RED commit 8d1ed6188ff679ce5cb5ec13d648498e6c3fd6b3 on base 192e31f4: acceptance 1 rows C1, C2 and C3, acceptance 2 (a) and acceptance 4 fail; acceptance 2 (b) and (c) pass on the base.

| Item | Proof | Result |
|---|---|---|
| 1 | `run-card-effort.test.ts` T0-EFFORT-BASELINE acceptance 1, subtests C1, C2, C3 | RED on base (build, attempt 1 and baseline at medium, medium, low), pass after |
| 2 | `run-card-effort.test.ts` T0-EFFORT-BASELINE acceptance 2, subtests (a), (b), (c) | (a) RED on base (medium), all pass after |
| 3 | `run-card-effort.test.ts` T1-ORCH-EFFORT-RULE acceptance 3 and 4, T0-EFFORT-LADDER-ONE acceptance 4, unchanged | pass |
| 4 | `effort-ladder-once.test.ts` T0-EFFORT-BASELINE acceptance 4 | RED on base (two matches in card-runner.ts), pass after |
| 5 | DoD files, base tests unchanged, `fault-points.test.ts` and `t0-flow.test.ts` among them | pass, 225 of 225 |
| 6 | RED TAP of items 1, 2 and 4 on the base, recorded at the RED commit | captured |
| 7 | `git diff origin/main -- src/loop/card-runner.ts`: import and the two `createEpisode` level arguments | 3 lines changed |
| 8 | `docs/OPERATIONS.md`, MA2 row, `changelog.d/T0-EFFORT-BASELINE.md`; `changelog-fragments.test.ts` | pass |

Repair of R3 decision 1, F1 (missing-effort-rule-doc): the MA2 row now states the four sites of section Rule and the stored-episode precedence, as `docs/OPERATIONS.md` does; the changelog line states the same rule. Every site of the class inside allow_paths: `docs/OPERATIONS.md` (First-attempt effort paragraph), `docs/REQUIREMENTS-TRACEABILITY.md` MA2 row, `changelog.d/T0-EFFORT-BASELINE.md`. The repair hunks are prose only; `doc-claims.test.ts`, `removed-surface.test.ts` and `changelog-fragments.test.ts` read these files and pass.
