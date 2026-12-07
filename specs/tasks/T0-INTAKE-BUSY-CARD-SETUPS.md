---
id: T0-INTAKE-BUSY-CARD-SETUPS
title: "Ten scenario tests give each goal at intake a card that no open goal lists and no card run has a verified merge for, so the busy-card guards of issue 663 admit their setups"
status: merged
branch: T0-INTAKE-BUSY-CARD-SETUPS
worktree: D:\wt\AIDLC\T0-INTAKE-BUSY-CARD-SETUPS
allow_paths:
  - tests/scenarios/arc-reentry.test.ts
  - tests/scenarios/ask-reclassify.test.ts
  - tests/scenarios/goal-card-count.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/two-windows.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - specs/tasks/T0-INTAKE-BUSY-CARD-SETUPS.md
dod_command: npm run typecheck && node --test tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In each Setup row, no `createGoal` call shall give a goal a card that a goal record with `terminal` false lists in `cards`.
  - R2. In each Setup row, no `createGoal` call shall give a goal a card for which a goal record has a card run with `mergeVerified` true.
  - R3. Each Setup row shall keep its assertions, its test name, its card ids and the request and `cards` of each intake it asserts on.
acceptance:
  - 1. The six DoD test files pass, the ten Setup rows among them. [R3] [dod arm 2]
  - 2. Trial receipt in the attempt evidence. In a scratch copy of the candidate, an uncommitted guard in `createGoalInScope` after the merged-card refusal throws for the R1 and R2 cases of a request not routed as `card-amendment`. With it, the six files pass. With it on the base, the ten rows fail, each with the guard's error, and no other test of the six files fails. [R1] [R2] [dod arm 2]
  - 3. Reviewer-verified against the diff. No `assert` line, test name or card id changes, and no intake that a row asserts on changes its request or `cards`. [R3]
  - 4. Reviewer-verified against the diff. An intake whose result an assertion reads keeps its request and `cards` and may move to its own fixture, ended by `cleanup`. Only an intake whose result no assertion reads may instead name no card and pass no `cards`, and get its card by `cards-projected`. A file-local helper may hold either form; `tests/scenarios/_harness.ts` does not change. [R1] [R2] [R3]
  - 5. `npm run typecheck` exits 0, with the six changed files. [R3] [dod arm 1]
depends_on: []
budget: 100
tdd: false
sweep: "Main 5882b793, trial of 2026-12-07: a full-suite run of a scratch copy with both guards, `TEMP` and `TMP` in `D:\\tmp`, 7647 tests, 18 failed. Ten failed with the guard's error; they are the Setup rows. A test stops at its first refusal, so a later intake of the same test that a guard refuses is not in the trial; item 2 reruns the guard on the candidate. Eight failed for the copy's lack of a git checkout or bash (`hook-command-root.test.ts`, `outcome-github`, `outcome-summary`, `panel-arms-report`). Guard (a), an open goal lists the card: `goal-card-count.test.ts:34`, `:47`, `:85`, `t0-flow.test.ts:1530`, `two-windows.test.ts:252`, `:789`, `worktree-reclaim.test.ts:204`. Both guards: `arc-reentry.test.ts:246`, `ask-reclassify.test.ts:154`. Guard (b) only: `arc-reentry.test.ts:200`, a terminal goal's verified run of `T1-A`. The parked draft T0-GOAL-CARD-BUSY found the same ten at dafc48b1."
forbid: [network, deleting or weakening an existing test]
non_goals:
  - "the guards themselves: cards T0-INTAKE-BUSY-CARD-HELD and T0-INTAKE-BUSY-CARD-MERGED"
  - "a test added after the trial that a guard refuses: CI runs the full suite on the T0-INTAKE-BUSY-CARD-HELD candidate (held cards) and on the T0-INTAKE-BUSY-CARD-MERGED candidate (verified merges), and fails on it"
  - "a change to a test helper of `tests/scenarios/_harness.ts`"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. `tdd: false`: the card changes test setups only and no behaviour; item 2 is its RED proof, in a scratch copy, never committed. Run the trial from a frozen copy; edit no test while a run reads it (T0-LOCK-ORDER-HARNESS). `t0-flow.test.ts` and `two-windows.test.ts` are long: the trial took 3142 s for the full suite on a loaded host; cite the loop-run DoD time and check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). TEMP and TMP in a lane directory outside the user profile. No `src/` change, no verify-card-run-writes file. Overlap: `goal-card-count.test.ts` with T0-INTAKE-ROUTE-FACTS (todo, a new test); `two-windows.test.ts` and `t0-flow.test.ts` are in many DoDs, so merge-sync before R3. Issue 663, card 1 of 3."
---

# T0-INTAKE-BUSY-CARD-SETUPS

From issue 663. Card 1 of 3, before T0-INTAKE-BUSY-CARD-HELD and T0-INTAKE-BUSY-CARD-MERGED.

## Deliverable
Ten scenario tests stop opening a second goal on a card that an open goal lists or whose merge a run verified, and keep their assertions.

## Setup rows
The test that starts at the line, on main 5882b793; the guard each setup meets.

| Test | Guard | Why |
|---|---|---|
| `arc-reentry.test.ts:200` | merged run | a later goal of `T1-A` after the first goal's verified run |
| `arc-reentry.test.ts:246` | held, merged run | `projecting` reuses `T1-A` while `delivering` holds it |
| `ask-reclassify.test.ts:154` | held, merged run | each `twoCards` row reuses `T1-A` and `T1-B` |
| `goal-card-count.test.ts:34` | held | the second size row reuses `T1-PARSE-GUARD` |
| `goal-card-count.test.ts:47` | held | four goals on `T1-PARSE-GUARD` |
| `goal-card-count.test.ts:85` | held | two goals on `T1-PARSE-GUARD` |
| `t0-flow.test.ts:1530` | held | `goalB` needs `T1-FR` beside `goalA` |
| `two-windows.test.ts:252` | held | a second goal on `T1-HELLO` |
| `two-windows.test.ts:789` | held | two goals on `T1-HELLO`, across goals |
| `worktree-reclaim.test.ts:204` | held | the `ended` row opens a goal beside an older open one |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts
```
- Expected exit code: 0
- Assertion: every test of the six files passes; item 2 shows the ten rows fail on the base with the trial guard and pass after.

## Budget
Estimated added plus deleted lines per file, for the smaller form of item 4. The trial showed only the first refusal of each test, so the margin covers later intakes of the same tests.

| Part | Lines |
|---|---|
| `arc-reentry.test.ts`: a file-local helper for a goal projected after an intake with no card, used by `atVerifyArc` and `projecting` | 14 |
| `ask-reclassify.test.ts`: the same helper, used by `twoCards` | 12 |
| `goal-card-count.test.ts`: one fixture per case in three rows, through a file-local fixture list cleaned in `finally` | 26 |
| `two-windows.test.ts`: the helper, used by `other` and `second` | 12 |
| `t0-flow.test.ts`: the `goalB` intake with no card, before its existing `cards-projected` | 4 |
| `worktree-reclaim.test.ts`: the later goal of `ended` in the row, projected after an intake with no card | 6 |
| Margin | 26 |

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1, 5. DoD [R3] | the `dod_command` in the worktree | candidate 5ac20c5b: exit 0; tests 280, pass 276, fail 0, skipped 4; loop-run DoD 229 s, `loopDod.timedOut` false, limit 540 s (a hand run with `TEMP` and `TMP` in `D:\tmp` took 958 s). Rerun after the merge-sync with main f44b6bf7, which brought T0-CLI-PROTOCOLS-TAKEOVER-STEP |
| 2. Trial on the base [R1] [R2] | `git archive` of base 14d0be5a into `D:\tmp\busy-setups\base`, an uncommitted guard in `createGoalInScope` after the merged-card refusal: for a route other than `card-amendment`, it throws when a goal with `terminal` false lists a card of `explicitCards`, or a goal has a run of it with `mergeVerified` true. The six DoD files, `TEMP` and `TMP` in `D:\tmp\busy-setups\tmp` | tests 280, pass 266, fail 10, 2111 s. The ten failures are the ten Setup rows, each with the guard's error: held for `goal-card-count` (3), `t0-flow` `T1-FR`, `two-windows` (2), `worktree-reclaim` `T0-FINISHED`, `arc-reentry.test.ts:246` and `ask-reclassify.test.ts:154` (`T1-A`); merged for `arc-reentry.test.ts:200` (`T1-A`). No other test fails |
| 2. Trial on the candidate [R1] [R2] | the same guard in `D:\tmp\busy-setups\cand`: base 14d0be5a with the six changed test files | tests 280, pass 276, fail 0, skipped 4, 1977 s; no guard error |
| 3, 4. Diff [R3] | `git diff -U0` lines matching `assert` or `test(` | none. Each changed intake's result is read for its goal id only. `goal-card-count`: `fixturePerIntake` gives each intake of the three rows its own fixture, with the same request and `cards`, all ended by `cleanup`. `arc-reentry` (`atVerifyArc`, `projecting`), `ask-reclassify` (`twoCards`), `two-windows` (`other`, `second`), `t0-flow` (`goalB`) and `worktree-reclaim` (`ended`, used by every row) name no card at intake and get the card by `cards-projected` |
| Budget | `git diff --numstat` outside the card file | 54 added, 15 deleted: 69 of 100 |
| Guard sweep | the change adds no guard: it changes test setups only | none to loosen |
