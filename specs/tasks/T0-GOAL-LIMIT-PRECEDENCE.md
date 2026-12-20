---
id: T0-GOAL-LIMIT-PRECEDENCE
title: "A goal deadline takes the shorter positive limit of the request and the project's `userLimitMs`, so a longer `--limit-hours` no longer overrides a project limit (issue 1295)"
status: todo
branch: T0-GOAL-LIMIT-PRECEDENCE
worktree: D:\wt\AIDLC\T0-GOAL-LIMIT-PRECEDENCE
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/goal-card-count.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-GOAL-LIMIT-PRECEDENCE.md
  - specs/tasks/T0-GOAL-LIMIT-PRECEDENCE.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-card-count.test.ts tests/core/deadlines.test.ts tests/scenarios/extend-reason.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the request limit and the project's `userLimitMs` are both positive, `createGoal` shall set the goal deadline from the shorter one, capped by the built-in card or arc limit.
  - R2. WHEN only one of the request limit and `userLimitMs` is positive, `createGoal` shall use that one, capped by the built-in limit; with neither, the built-in limit alone.
  - R3. The intake paragraph of `docs/ARCHITECTURE.md` shall state (a) `createGoal` passes the shorter positive limit of the request and the project to `computeGoalDeadlines`; (b) the built-in limit caps it; (c) this card.
  - R4. The Deadline extensions section of `docs/OPERATIONS.md` shall state (a) the shortest positive limit of `--limit-hours`, `userLimitMs` and the built-in limit applies; (b) a longer `--limit-hours` never lengthens a project limit; (c) this card.
  - R5. `changelog.d/T0-GOAL-LIMIT-PRECEDENCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/goal-card-count.test.ts`, new test `T0-GOAL-LIMIT-PRECEDENCE acceptance 1`: each row of the Test cases table gets its goal deadline. RED on c5a2d262: the row project 1 h, request 2 h gets 2 h. [R1] [R2] [dod arm 2]
  - 2. Every existing test of the DoD files passes with no line changed: the one-card, arc, standalone release and extension controls. [R1] [R2] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails item 1 at its row. [R1] [R2]
  - 4. Reviewer-verified against the diff: the docs meet R3 and R4, and the fragment meets R5. [R3] [R4] [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 32
tdd: true
diagnosis:
  root_cause: "`createGoal` picks the request limit with `??` before the project limit (src/loop/controller.ts:217 on c5a2d262). A longer request limit, or one of zero, hides a shorter project limit. `computeGoalDeadlines` (src/core/deadlines.ts:33) then applies only the built-in cap."
  same_class: "`git grep -n userLimitMs c5a2d262 -- src`: `computeCardDeadline` (controller.ts:495, :964) reads the project limit and the goal deadline, so the fixed goal deadline reaches it. `src/cli/main.ts:518` converts `--limit-hours`; issue 1298 owns that line."
sweep: "`git grep -n userLimitMs c5a2d262 -- src tests` finds 14 lines; only controller.ts:217 combines the request and the project limit. `computeGoalDeadlines` has one caller. README.md:105 already states that the shorter limit wins, so it stays."
forbid:
  - network
  - "a new state file, a goal-record field or a repair of stored goals"
non_goals:
  - "validation of `--limit-hours` text such as `oops`, `0` or `-1`: issue 1298 (T0-CLI-LIMIT-HOURS-VALIDATION) refuses it in `src/cli/main.ts`; here a request limit of zero or less, NaN included, is ignored"
  - "a goal created before this card: its stored deadline stays; `aidlc goal extend` stays the only change to it"
  - "the card admission deadline: `computeCardDeadline` is unchanged"
hygiene: "Prototype on c5a2d262: 26 lines (controller.ts 4, goal-card-count.test.ts 18, ARCHITECTURE.md 2, OPERATIONS.md 1, fragment 1). Budget 32 is about 120% of 26."
doc_sync: "Lines on 9bd6e8b4. docs/ARCHITECTURE.md line 58, the intake paragraph: two sentences at its end. docs/OPERATIONS.md: a new item after line 468, the first item of Deadline extensions. The Sessions item on the intake deadline (line 384) stays: `tests/surface/prose.test.ts:354` caps the Sessions section below 13701 bytes, and 9bd6e8b4 holds 13690."
---

# T0-GOAL-LIMIT-PRECEDENCE

Issue: 1295

## Deliverable
A goal deadline takes the shorter positive limit of the request and the project's `userLimitMs`. The built-in card or arc limit still caps it.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1295 was filed at 09:24Z under the owner's account, so it falls under that delegation. Codex's solution is the decision: READY, this card, dispatch 3. It picks the shortest positive request and project limit at intake. The built-in cap stays in `computeGoalDeadlines`, and CLI validation stays with issue 1298. Codex found no owner question.

## Design
`createGoal` keeps the positive values of the request limit and `this.config.userLimitMs`. It passes their minimum to `computeGoalDeadlines`, or `undefined` when none is positive. `src/core/deadlines.ts` and `src/cli/main.ts` do not change.

## Test cases
One fixture per row: the project limit in `makeFixture({ config: { userLimitMs } })`, the request limit in the `createGoal` option. T1 rows use `write release notes`. T0 rows use `implement T9-UNKNOWN`, one card, so the built-in limit is 3 h.

| Project | Request | Size | Deadline | c5a2d262 |
|---|---|---|---|---|
| 1 h | 2 h | T1 | 1 h | 2 h |
| 2 h | 0.5 h | T1 | 0.5 h | same |
| 1 h | absent | T1 | 1 h | same |
| absent | 2 h | T1 | 2 h | same |
| 1 h | 0 | T1 | 1 h | 12 h |
| absent | absent | T1 | 12 h | same |
| 20 h | 15 h | T1 | 12 h | same |
| 5 h | 4 h | T0 | 3 h | same |
| absent | absent | T0 | 3 h | same |

## RED
The test calls only `makeFixture` and `createGoal`, which exist on c5a2d262, so it needs no stand-in. RED fails at the first row's `goalDeadline` assertion, not at module load.

## Mutants

| Id | Change | Item 1 fails at |
|---|---|---|
| M1 | `options.userLimitMs ?? this.config.userLimitMs` (c5a2d262) | project 1 h, request 2 h |
| M2 | `this.config.userLimitMs ?? options.userLimitMs` | project 2 h, request 0.5 h |
| M3 | no `ms > 0` filter | project 1 h, request 0 |
| M4 | `Math.max` for `Math.min` | project 1 h, request 2 h |
| M5 | `computeGoalDeadlines` without its `< limit` cap (unchanged code the rows pin) | project 20 h, request 15 h |
| M6 | `limits.length > 1` for `limits.length` | project 1 h, request absent |

Dropping `ms !== undefined` alone changes nothing, since `undefined > 0` is false.

## Order with other cards
This card shares `src/loop/controller.ts` with T0-ARC-MISSING-ACTIVE-CARD (issue 1296) and T0-CHECKPOINT-RESUME-GUIDANCE (issue 1297), which run after it. It stays apart from T0-CLI-LIMIT-HOURS-VALIDATION (issue 1298, merged in PR 1328): each defect survives a fix of the other. The issue 1116 cards share only the two docs, in other sections.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 26 lines, which leaves 73 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-card-count.test.ts tests/core/deadlines.test.ts tests/scenarios/extend-reason.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on c5a2d262 item 1 fails at its first row.

## Draft evidence
In `_local/orch-2026-12-19/issue-1295/` on c5a2d262: `red.txt`, `green.txt`, `dod.txt`, `rows.txt` (every row on c5a2d262 and on the prototype), `mutants.txt` (M1 to M6, run by `mutants.sh`) and `proto.diff`.

## PR summary
### What
A goal deadline now takes the shorter positive limit of `--limit-hours` and the project's `userLimitMs`. The built-in card or arc limit still caps it.
### Why / Intent
Issue 1295: a longer `--limit-hours`, or one of 0, hid a shorter project limit. CLI validation of `--limit-hours` stays with issue 1298.
### How / Behaviour
`createGoal` keeps the positive values of the two limits and passes their minimum to `computeGoalDeadlines`. With no positive value it passes none.
### System impact
Only new goals change. A stored goal deadline stays; `aidlc goal extend` is still the only change to it.
### Security
Not applicable: no new input, permission or secret.
### Tests and review
`tests/scenarios/goal-card-count.test.ts` adds one acceptance 1 test per row of the Test cases table. Mutants M1-M6 each fail their row.
### Risk
Low: a goal can only get a shorter deadline than before. Rollback is a revert.
### Ownership
Card T0-GOAL-LIMIT-PRECEDENCE, goal g-20261220192048-a35dcc, issue 1295.
### Docs
docs/ARCHITECTURE.md, Goal state machine; docs/OPERATIONS.md, Deadline extensions; `changelog.d/T0-GOAL-LIMIT-PRECEDENCE.md`.

## Attempt evidence
RED on 3dfe83c7 (test only, base 2055cc61): rows project 1 h, request 2 h and project 1 h, request 0 fail at the `goalDeadline` assertion (2 h, 12 h). The other seven pass. Not at load.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 5 | the DoD: 31 tests, 31 pass, 0 fail | pass |
| 3 | M1-M6 of the Mutants table, each alone, fail item 1 at the row named | pass |

Guard sweep: the `ms > 0` filter (M3), `Math.min` (M4), `limits.length` (M6). `equivalent:` dropping `ms !== undefined`, since `undefined > 0` is false.
