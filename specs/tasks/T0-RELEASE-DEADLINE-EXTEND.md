---
id: T0-RELEASE-DEADLINE-EXTEND
title: "`aidlc goal extend` also moves the deadline of each nonterminal release attempt of the goal's current generation"
status: todo
branch: T0-RELEASE-DEADLINE-EXTEND
worktree: D:\wt\AIDLC\T0-RELEASE-DEADLINE-EXTEND
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/extend-release-deadline.test.ts
  - changelog.d/T0-RELEASE-DEADLINE-EXTEND.md
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-RELEASE-DEADLINE-EXTEND.md
dod_command: npm run typecheck && node --test tests/scenarios/extend-release-deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/release-reissue.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc goal extend` records an extension, the controller shall set to the new deadline the `deadline` of each release attempt of the goal's current generation that is neither DONE nor STOP and whose deadline is earlier.
  - R2. WHEN an extension moves the deadline of a release attempt, the controller shall journal one `NOTE` for that attempt whose `releaseDeadline` holds the attempt id, the old deadline, the new deadline and `by`, after the extension's own entries.
  - R3. An extension shall leave unchanged each release attempt in DONE or STOP, each attempt of another goal or another generation, and each attempt whose deadline is at or after the new deadline.
  - R4. An extension shall leave unchanged the goal's `authorizations` and every record of the operation ledger, whether or not it moves a release attempt.
  - R5. An extension shall change no field of a moved release attempt other than `deadline` and `updatedAt`.
  - R6. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall state (a) an extension moves the deadline of each nonterminal release attempt of the current generation whose deadline is earlier, (b) a DONE or STOP attempt keeps its deadline, (c) authorizations and operation records do not change, (d) a release command that overlaps the extension can write the old deadline back, because `saveRelease` replaces the record with no stale check.
  - R7. `changelog.d/T0-RELEASE-DEADLINE-EXTEND.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/extend-release-deadline.test.ts`, new, test 1. The goal has two eligible attempts of its generation, one in PREPARE and one in OBSERVE, each with a deadline before the new one. The goal holds one authorization, and the ledger holds one record written through `OperationLedger`. After `extendDeadline`, both attempts have the new deadline and otherwise equal their earlier records apart from `updatedAt`. The journal holds exactly two `releaseDeadline` NOTEs, one per attempt id, each with `from`, `to` and `by`, both after the extension NOTE. The goal's `authorizations` and the bytes of each ledger file equal their earlier values. Fails on main on the deadline. [R1] [R2] [R4] [R5] [dod arm 2]
  - 2. Same file, test 2. Six attempts that must not move: one DONE, one STOP for time, one of another generation, one of another goal, one in PREPARE with a deadline equal to the new one, one in PREPARE with a deadline after it. After `extendDeadline`, each attempt equals its earlier record, the goal's `authorizations` and each ledger file are unchanged, and the journal holds no `releaseDeadline` NOTE. Passes on main and after. [R3] [R4] [dod arm 2]
  - 3. Same file, test 3. `fragmentEntry(root, 'T0-RELEASE-DEADLINE-EXTEND')` returns one line. [R7] [dod arm 2]
  - 4. `extend-running-card.test.ts`, `extend-reason.test.ts`, `deadline.test.ts`, `release-reissue.test.ts` and `changelog-fragments.test.ts` pass with no line changed. [R1] [dod arm 2]
  - 5. Guard sweep in the attempt evidence. Each row is one edit of the candidate, the new test file run alone, then restored by copy. Drop the state filter: test 2 fails. Drop the generation filter: test 2 fails. Drop the goal argument of `listReleases`: test 2 fails. Use `>=` for the later-deadline check: test 2 fails. Skip the NOTE: test 1 fails. [R1] [R2] [R3] [dod arm 2]
  - 6. The four doc statements of R6 (reviewer-verified against the diff). [R6]
  - 7. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: [T0-GRACE-STORED-GE]
budget: 150
tdd: true
sweep: "Main 8ccda1b9. `git grep -n -E 'attempt\\.deadline|extendDeadline|saveRelease|listReleases' -- src`. A release attempt takes the effective goal deadline when created (`src/loop/controller.ts:500`). Its only reader is the reconciliation grace of an unknown-outcome wait (`src/loop/release-runner.ts:487`). `extendDeadline` (`controller.ts:1080`) moves the goal (`:1104`) and the card runs of the current projection (`:1117-1141`) inside the goal record section, and no release attempt. `GoalStore.saveRelease` (`src/state/goal-store.ts:133`) is an atomic write with no lock and no stale check; `listReleases(goalId)` (`:143`) filters by goal only when given the id. `assertReleaseTransition` refuses any move out of DONE or STOP (`src/core/release-machine.ts:71`). `ReleaseAttempt.deadline` is `src/core/types.ts:1048`; `Goal.authorizations` is `:1102`. `LOCK_ORDER` (`src/state/store.ts:64`) has no release rank, and the change takes no lock. Docs: `docs/OPERATIONS.md:384-385`, `docs/ARCHITECTURE.md:54`. Tests of the extension: `tests/scenarios/extend-running-card.test.ts`, `extend-reason.test.ts`, `deadline.test.ts`."
forbid: [network, credentials]
non_goals:
  - "issue 540 parts (a) and (b), card T0-GRACE-STORED-GE: the stored `graceMs` honoured by the release runner, and `>=` at the end of the grace"
  - "re-admitting a release attempt stopped for time: `release-machine.ts:71` refuses a move out of STOP, and a new attempt is the way on"
  - "a stale-write guard on release attempts. `saveRelease` replaces the record with no stale check, so an overlapping release writer can write the old deadline back; a read again before the write does not prevent it. R6 (d) documents the limit; the remaining part of issue 537 tracks the guard"
  - "any change of `aidlc authorize`, the authorization records, the operation ledger or the release state machine"
hygiene: "Read each attempt again with `getRelease` right before its write, and decide on that record (lesson 2026-09-27 T0-EXTEND-RUNNING-CARD, `docs/LESSONS.md:60`); this narrows the overlap of R6 (d) and does not remove it. Journal the NOTE through the same list as the card NOTEs, so it follows the extension's own entries. Restore a guard-sweep edit by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "docs/OPERATIONS.md (the extension bullets at :384-385) and docs/ARCHITECTURE.md (:54)"
---

# T0-RELEASE-DEADLINE-EXTEND

## Deliverable
`aidlc goal extend` moves the deadline of each nonterminal release attempt of the goal's current generation to the new goal deadline when that is later.

## Why
Issue 540, part (c). A release attempt takes the goal deadline when it starts (`controller.ts:500`). An extension moves the goal and its card runs, not the attempt. A release that waits on an operation of unknown outcome then stops for time at the old deadline plus the grace (`release-runner.ts:487`), after the owner has extended the goal. Codex and Claude agreed on this rule on 2026-12-05.

## What does not change
Release is the production path, so the card states what stays:
- A DONE or STOP attempt keeps its deadline and every field (R3, test 2). An attempt stopped for time stays STOP; a new attempt is the way on.
- An attempt of another generation or another goal stays (R3, test 2).
- No deadline moves earlier, and an equal deadline is not rewritten (R3, test 2).
- The goal's authorizations and the operation ledger stay byte for byte, when attempts move and when none does (R4, tests 1 and 2).
- A moved attempt changes only `deadline` and `updatedAt` (R5, test 1).

## Order
Serial. After T0-GRACE-STORED-GE (`depends_on`), which changes the grace that reads this deadline and also changes `docs/OPERATIONS.md`. Active cards (status `todo`, no `superseded_by`) at main 54304c2d that change the same files; none runs in parallel with this card:
- `src/loop/controller.ts`: T1-ORCH-EFFORT-RULE, T0-SMALL-ISSUES-542-564.
- `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`: T1-DOD-GATE, T1-ORCH-LANES, T1-R3-PANEL, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE, T1-SHIP-SCAN.
- `docs/ARCHITECTURE.md`: T1-ORCH-LEDGER.
- `docs/OPERATIONS.md`: T0-LOCK-DUMMY-READ-DROP, T1-INIT-HOOK-LOCAL-DOCS, T1-INIT-PROFILE, T1-ORCH-SKILL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN.

A `size_exception` for this card needs the owner's recorded approval and reason (`docs/OPERATIONS.md:87`); this section does not grant one.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do. The stronger tests and the fourth doc statement are paid for by a shorter PR summary and evidence: the summary answers each heading in one line, and the evidence keeps only the five-line TAP summaries and the two tables.

| Part | Lines |
|---|---|
| `src/loop/controller.ts`: the attempt loop, the fresh read, the NOTE, a comment | 12 |
| `tests/scenarios/extend-release-deadline.test.ts`: imports, one attempt helper, one ledger and authorization helper, three tests | 64 |
| `changelog.d/T0-RELEASE-DEADLINE-EXTEND.md` | 1 |
| `docs/OPERATIONS.md`: one new bullet (a) to (d); `docs/ARCHITECTURE.md:54`: one clause | 5 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md`, one line each | 36 |
| `## Attempt evidence`: RED run and both DoD arms as five-line TAP summaries, the acceptance table (8), the sweep table (6) | 32 |
| Total | 150 |

The margin is zero. If the lane passes 150, the coordinator records a `size_exception` rather than a split: the docs and the code are one behaviour change and ship together.

## Acceptance
```powershell
npm run typecheck && node --test tests/scenarios/extend-release-deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/release-reissue.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: test 1 of the new file fails on main and passes after; tests 2 and 3 pass after; the five existing files pass unchanged.
