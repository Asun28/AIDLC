---
id: T0-RELEASE-DEADLINE-EXTEND
title: "`aidlc goal extend` also moves the deadline of each nonterminal release attempt of the goal's current generation, stores the move on the attempt, and its goal write owes the release NOTE"
status: merged
branch: T0-RELEASE-DEADLINE-EXTEND
worktree: D:\wt\AIDLC\T0-RELEASE-DEADLINE-EXTEND
allow_paths:
  - src/core/types.ts
  - src/loop/controller.ts
  - tests/scenarios/goal-owed.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RELEASE-DEADLINE-EXTEND.md
  - specs/tasks/T0-RELEASE-DEADLINE-EXTEND.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-owed.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/core/types.test.ts tests/infra/goal-store.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc goal extend` records an extension, the controller shall set to the new deadline the `deadline` of each release attempt of the goal's current generation that is neither DONE nor STOP and whose deadline is earlier.
  - R2. WHEN the controller moves the deadline of a release attempt, the controller shall store `deadlineMove` `{ key, from, to, by }` in that attempt write, with `key` `<goal>:<attempt>:deadline:<to>`.
  - R3. The controller shall leave unchanged the record of each release attempt that is in DONE or STOP, of another goal, of another generation, or with a deadline at or after the new deadline.
  - R4. The controller shall leave the goal's `authorizations` and every record of the operation ledger unchanged in an extension, whether or not it moves a release attempt.
  - R5. WHEN the controller moves a release attempt, the controller shall change no field of it other than `deadline`, `deadlineMove` and `updatedAt`.
  - R6. A release move shall be unjournaled while its attempt holds it as `deadlineMove` and the goal journal holds no `NOTE` whose `eventKey` is its `key`.
  - R7. The `from` that R2 stores shall be the `from` of the attempt's unjournaled move when it holds one, else the attempt's deadline before the move.
  - R8. WHEN an extension finds an unjournaled move on a release attempt of the goal that it does not move again, the controller shall journal one `releaseDeadline` NOTE for that move, whatever the attempt's state or generation.
  - R9. Each `releaseDeadline` NOTE shall carry `attemptId`, `from` and `to` of its move, the extension's `by`, the move `key` as `eventKey`, and the generation of its attempt.
  - R10. The goal write of an extension shall owe its `releaseDeadline` NOTEs in `journalOwed` after its `cardDeadline` NOTEs.
  - R11. The controller shall append the `releaseDeadline` NOTEs of an extension only as owed events of its goal write.
  - R12. The goal journal shall hold the extension NOTE of an extension before its `releaseDeadline` NOTEs, also when the extension re-admits the goal.
  - R13. IF the journal lacks a `releaseDeadline` NOTE that the goal record owes, THEN `aidlc next` or the next goal command that writes the goal shall append it once, with `completed` true, in `journalOwed` order.
  - R14. The Deadline extensions section of `docs/OPERATIONS.md` shall state the move rule of R1 and R3.
  - R15. The Deadline extensions section of `docs/OPERATIONS.md` shall state that an extension changes no authorization and no operation record.
  - R16. The Deadline extensions section of `docs/OPERATIONS.md` shall state that a release command that overlaps an extension can write the old deadline back, because `saveRelease` has no stale check.
  - R17. The Goal writes section of `docs/OPERATIONS.md` (:369) shall state that a moved attempt stores `deadlineMove` in the write that moves it.
  - R18. The goal-machine paragraph of `docs/ARCHITECTURE.md` (:58) shall state that an extension moves each nonterminal release attempt of the current generation whose deadline is earlier, journaled as `NOTE`.
  - R19. The `releases/<attemptId>.json` row of `docs/ARCHITECTURE.md` (:222) shall name the field `deadlineMove`.
  - R20. The persistence paragraph of `docs/ARCHITECTURE.md` (:14) shall state that an extension owes its release NOTEs after its card NOTEs.
  - R21. `changelog.d/T0-RELEASE-DEADLINE-EXTEND.md` shall hold one line that states the deliverable.
  - R22. The Goal writes section of `docs/OPERATIONS.md` (:369) shall state that the goal write owes each `releaseDeadline` NOTE after the card NOTEs.
  - R23. The Goal writes section of `docs/OPERATIONS.md` (:369) shall state that a missing `releaseDeadline` NOTE is recovered as R13 says.
acceptance:
  - 1. `tests/scenarios/goal-owed.test.ts`, new test `T0-RELEASE-DEADLINE-EXTEND acceptance 1`. It starts from `guarded` of T0-RELEASE-EXTEND-GUARDS: the `waiting` goal, one ledger record, one authorization and six attempts that stay. It adds one attempt in PREPARE and one in OBSERVE. After the extension to `LATER`, each of the two equals its earlier record plus the new deadline and `deadlineMove`, apart from `updatedAt`. `assertKept` passes for the six. The deadline NOTEs are the extension NOTE, the card NOTE, then one release NOTE per moved attempt. RED on main. [R1] [R2] [R3] [R4] [R5] [R9] [R10] [R12] [dod arm 2]
  - 2. Same file, new test `T0-RELEASE-DEADLINE-EXTEND acceptance 2`, with two attempts in PREPARE. Subtest `fault-free calls` pins the calls of an extension on `waiting` and of a re-admission on `stoppedWithRun`. One subtest per row on `waiting`: the second attempt write failing, then the same extension; `record 1` failing, then the same extension; each `append NOTE <n>` failing, then `next`; the process ending at each `append NOTE <n>` (`ended`), then a cancel. Two rows on `stoppedWithRun`: `append NOTE 3` failing, then `next`; the process ending there, then a cancel. Each recovery runs through a new `GoalController` on the same state. After it, the owed NOTEs follow `journalOwed` order, and the deadline NOTEs are the extension NOTE, the card NOTE, then one release NOTE per attempt from its first deadline. Exactly the previously owed NOTEs that the recovery appended carry `completed` true. The NOTEs a rerun extension appends after a failure before the goal write carry no `completed`. `assertSound` passes; one more `next` appends nothing. Every fault row is RED on main. [R6] [R8] [R9] [R10] [R11] [R12] [R13] [dod arm 2]
  - 3. Same file, new test `T0-RELEASE-DEADLINE-EXTEND acceptance 3`. The `waiting` goal is saved at generation 1, with an attempt of generation 0 that holds an unjournaled move to D1, and three attempts in PREPARE. An extension to D1 fails on the write of the third attempt; the journal then holds no deadline NOTE. The second attempt is saved DONE. An extension to `LATER`, then one to D2, with D1 < `LATER` < D2. The release NOTEs: generation 0 from its first deadline to D1; the first and third from their first deadline to `LATER`; the second from its first deadline to D1; then the first and third from `LATER` to D2. The generation-0 attempt keeps its record, and its one NOTE has generation 0. `assertSound` passes. RED on main. [R6] [R7] [R8] [R9] [R11] [dod arm 2]
  - 4. Every test of the DoD that exists on the base passes with no line changed. Among them: T0-RELEASE-EXTEND-GUARDS acceptance 1, an extension that moves no attempt; the extension rows of `goal-owed.test.ts`; acceptances 1 to 3 of T0-EXTEND-CARD-NOTE-RECOVERY. [R3] [R4] [R10] [R13] [dod arm 2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence. The candidate first passes the whole `goal-owed.test.ts` unmutated. Then each row alone, in a scratch copy, runs the whole `goal-owed.test.ts` and fails as section Guard sweep says, restored by copy. [R1] [R2] [R3] [R6] [R7] [R8] [R10] [R11]
  - 6. Doc text (reviewer-verified against the diff): R14 to R20, R22 and R23. [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R22] [R23]
  - 7. The fragment of R21 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R21] [dod arm 2]
  - 8. Verification gate, no requirement of its own: `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: [T0-GRACE-STORED-GE, T0-EXTEND-CARD-NOTE-RECOVERY, T0-RELEASE-EXTEND-GUARDS]
budget: 150
tdd: true
sweep: "Main 43ccd4f1; rerun every grep at PREPARE. `git grep -n -e releaseDeadline -e deadlineMove -e listReleases -e saveRelease -- src tests`. A release attempt takes the effective goal deadline when created (`src/loop/controller.ts:532`). Its one reader is the reconciliation grace (`src/loop/release-runner.ts:457`). `extendDeadline` (`controller.ts:1157`) moves card runs (:1200-1227) and owes `[note, ...moves]`, or `moves` alone on a re-admission (:1228-1230). A re-admission appends its extension NOTE before the record (:1196). The write callback appends the extension NOTE, then `ofRuns`, then the card NOTEs (:1232-1238). `owing` keeps an event's own key (:1014-1027); `appendMissing` recovers (:1042). `journalHoldsOwed` matches by `eventKey` (`src/core/types.ts:1228`). `ReleaseAttempt` (`types.ts:1031-1068`) has no `deadlineMove`; zod strips an unknown key, so the field goes in the schema. `CardRun.deadlineMove` is :1022. `GoalStore.saveRelease` (`src/state/goal-store.ts:133`) is an atomic write with no lock and no stale check; `listReleases(goalId)` (:143) sorts by file name. `transitionRelease` spreads the attempt (`src/core/release-machine.ts:131`), so a later release save keeps `deadlineMove`. goal-owed.test.ts: fs interception :37-58, `watched` :65, `waiting` :113, `assertSound` :143, `stoppedWithRun` :590, `ended` :601; `release`, `deadlineNotes`, `shown`, `guarded` and `assertKept` come from T0-RELEASE-EXTEND-GUARDS. Docs: OPERATIONS.md:369 (Goal writes), :434 (Deadline extensions; extend-running-card.test.ts:326-347 pins its sentences: add, change none), ARCHITECTURE.md:14, :58, :222. DoD readers: those of T0-EXTEND-DURABLE-INTENT, without lease-ttl-once (check:tree runs it), plus release.test.ts, release-reissue.test.ts and goal-store.test.ts for `ReleaseAttempt`. Not in the DoD: the other tests that read docs/OPERATIONS.md or docs/ARCHITECTURE.md (`git grep -l -e OPERATIONS.md -e ARCHITECTURE.md -- tests`); they read other sections, and CI runs them."
forbid: [network, credentials]
non_goals:
  - "a stale-write guard on release attempts: `saveRelease` replaces the record with no stale check, so an overlapping release writer can write the old deadline back. R16 documents the limit; the remaining part of issue 537 tracks the guard"
  - "re-admitting a release attempt stopped for time: `release-machine.ts` refuses a move out of STOP, and a new attempt is the way on"
  - "any change of `aidlc authorize`, the authorization records, the operation ledger or the release state machine"
  - "an extension that fails before its goal write and is never run again: its attempts keep the new deadline and an unjournaled move until a later extension journals it (R8)"
  - "`aidlc next` journaling an unjournaled move: only an extension does, as for card runs"
  - "an append that writes part of a line, and two failures in one command (OPERATIONS.md:369)"
hygiene: "Owner ruling, 2026-12-11, orchestrator session, on finding F1 [P1] of goal g-20261206110324-2c256d: the owner chose \"Revise card to fix F1 (Recommended)\". The option read: \"Re-draft with Codex so this card also records the release NOTEs durably, copying PR 911's pattern. One card ends the circular wait and closes #880. Higher budget; a new goal and new R3 reviews.\" This card absorbs T0-EXTEND-RELEASE-NOTE-RECOVERY, which the hygiene of T0-EXTEND-CARD-NOTE-RECOVERY named and nobody drafted. As one card the revision measured 131 lines of src and tests, a budget of 170, over the `[CARD-SIZE]` limit of 150. The guard test and its helpers moved to the test-only card T0-RELEASE-EXTEND-GUARDS, which cannot raise F1. This card keeps the move and the complete recovery together, so it ends the circular wait and closes issue 880. Codex rounds: _local/release-deadline-f1/. Read each attempt again with `getRelease` right before its write (lesson 2026-09-27 T0-EXTEND-RUNNING-CARD). No src/ file is added; the bench CLI-start module count stays 272 of 277. Lessons: rerun the sweep greps at PREPARE; one subtest per RED row (T0-GRACE-STORED-GE); own TEMP and TMP (T0-CLI-PROTOCOLS-TAKEOVER); restore a guard-sweep edit by copy, since the PreToolUse hook refuses `git checkout --`. Overlap at main 43ccd4f1: T0-FINDING-EVENTS-OWED, T1-R3-PANEL and T1-R3-PANEL-FOLD change types.ts; T0-LESSON-DEFAULT-NONE changes controller.ts. The owner approved the two-card split in the orchestrator session on 2026-12-11 (UTC): the answer "Two cards (Recommended)" to the question on the F1 redraft."
doc_sync: "docs/OPERATIONS.md (:369 Goal writes, :434 Deadline extensions), docs/ARCHITECTURE.md (:14, :58, :222)"
---

# T0-RELEASE-DEADLINE-EXTEND

Card 2 of 2 for issue 540 part (c) and issue 880. Card 1: T0-RELEASE-EXTEND-GUARDS.

## Deliverable
`aidlc goal extend` moves each nonterminal release attempt of the goal's current generation to the new goal deadline when that is later. The controller stores each move on its attempt. The goal write owes the `releaseDeadline` NOTE of each move.

## Why
Issue 540, part (c). A release attempt takes the goal deadline when it starts (`controller.ts:532`). An extension moves the goal and its card runs, not the attempt. A release that waits on an operation of unknown outcome then stops for time at the old deadline plus the grace (`release-runner.ts:457`).

The first run (goal g-20261206110324-2c256d) kept the release NOTEs in memory. R3 finding F1 (class `release-extension-journal-recovery`, P1) blocked it twice. An interrupted extension or a failed append lost the NOTEs. A failed second attempt write appended the first NOTE before the extension NOTE. Issue 880 then fixed the same defect for card runs (PR 911). This revision applies that pattern to release attempts and closes issue 880.

## Design
`ReleaseAttempt` gains `deadlineMove`, optional, with the shape of `CardRun.deadlineMove`. After the card-run loop, the controller reads each attempt of the goal again and decides on that record. It moves an eligible attempt and stores the move in the same `saveRelease` write. Each move joins the `moves` list. Each unjournaled move on any attempt of the goal joins it too. The goal write owes that list after the card NOTEs. The write callback appends the release NOTEs after the card NOTEs.

Failures:
- A failure before the goal write leaves the stored moves and no `releaseDeadline` NOTE. The same extension run again journals them (R8).
- A failure after the goal write leaves owed NOTEs. `aidlc next` or the next goal-writing command appends them (R13).
- A process that ends before the goal write leaves the same stored state as a throw there.
- A process that ends inside the section also leaves the goal lock. The owner deletes it as the `LOCKED` message says.

## What does not change
Release is the production path, so the card states what stays:
- A DONE or STOP attempt keeps its deadline and every field (R3, acceptance 1). Only its unjournaled move, if any, gets a NOTE (R8, acceptance 3).
- An attempt of another generation or another goal stays (R3, acceptances 1 and 3).
- No deadline moves earlier, and an equal deadline is not rewritten (R3, acceptance 1).
- The goal's authorizations and the operation ledger stay byte for byte when attempts move (R4, acceptance 1). T0-RELEASE-EXTEND-GUARDS pins the case where none moves (acceptance 4).
- A moved attempt changes only `deadline`, `deadlineMove` and `updatedAt` (R5, acceptance 1).

## Guard sweep
Each row is one edit of the candidate, then restored by copy. In the attempt evidence, each row runs the whole `goal-owed.test.ts`. The prototype ran a narrower check: each row ran only the tests of both cards, through `--test-name-pattern`. The unmutated prototype passed the whole file. `_local/release-deadline-f1/prototype-sweep-r2.txt` holds both results.
On main, acceptances 1 to 3 fail, every subtest of acceptance 2 included; T0-RELEASE-EXTEND-GUARDS acceptance 1 passes.
- G1. Drop the DONE and STOP filter: guards acceptance 1 and acceptances 1 and 3 fail.
- G2. Drop the generation filter: guards acceptance 1 and acceptances 1 and 3 fail.
- G3. Call `listReleases()` without the goal in the extension loop: guards acceptance 1 and acceptance 1 fail.
- G4. Use `>=` for the later-deadline check: guards acceptance 1 and acceptance 1 fail.
- G5. Store no `deadlineMove` on the attempt: acceptance 1, the two rows of acceptance 2 that fail before the goal write, and acceptance 3 fail.
- G6. The unjournaled check ignores the journal: acceptance 3 fails.
- G7. The stored `from` is always the attempt's deadline: acceptance 3 fails.
- G8. Skip a DONE attempt that holds an unjournaled move: acceptance 3 fails.
- G9. Append the release NOTEs outside `journalOwed`, through `ofRuns`, as the first run did: acceptances 1 to 3 fail, every fault row of 2 included.
- G10. Owe the release NOTEs before the card NOTEs: acceptances 1 to 3 fail, every fault row of 2 included.

## Branch
The local branch `T0-RELEASE-DEADLINE-EXTEND` (head 9216a186) holds the cancelled run. It holds the in-memory NOTE code, `tests/scenarios/extend-release-deadline.test.ts`, docs, and the old card file with that run's evidence. It is not on origin, and no PR was opened. `[CARD-BRANCH-DRIFT]` requires `branch` to equal the card id, so a new branch name would need a new card id. The worktree path `D:\wt\AIDLC\T0-RELEASE-DEADLINE-EXTEND` is free: no directory and no `git worktree list` entry on 2026-12-12.
- Recommended: before the new goal, rename the old branch from the main checkout: `git branch -m T0-RELEASE-DEADLINE-EXTEND archive/T0-RELEASE-DEADLINE-EXTEND-2026-12-08`. PREPARE then makes `T0-RELEASE-DEADLINE-EXTEND` fresh from main. The old commits stay reachable, and R3 sees one clean diff.
- Not recommended: reuse the branch with a merge base sync. PREPARE checks out the existing branch. The lane must then delete the old test file, replace the old controller code and resolve the card-file conflict. The commit list R3 sees then carries the cancelled candidates.

## Order
Serial, after T0-RELEASE-EXTEND-GUARDS (card 1 of 2, test-only). The other dependencies are merged. Both cards can run in one goal. Active cards at main 43ccd4f1 that change the same files:
- `src/core/types.ts`: T0-FINDING-EVENTS-OWED, T1-R3-PANEL, T1-R3-PANEL-FOLD.
- `src/loop/controller.ts`: T0-LESSON-DEFAULT-NONE.
- `docs/OPERATIONS.md`: T0-AGENT-GIT-READONLY, T0-CLOSE-RUN-RECORDS, T0-FINDING-EVENTS-OWED, T0-LESSON-DEFAULT-NONE, T0-REVIEW-DIM6-SPECIAL-CASE, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN.
- `docs/ARCHITECTURE.md`: T0-LESSON-DEFAULT-NONE, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-RUNNER-SPLIT-ACT, T1-RUNNER-SPLIT-ASSESS, T1-RUNNER-SPLIT-ATTEMPT, T1-RUNNER-SPLIT-BYTES, T1-RUNNER-SPLIT-FINDINGS.

## Budget
Added plus deleted lines of the lane outside this card file, measured on a prototype at main 7dcf4b51 with T0-RELEASE-EXTEND-GUARDS applied. The files it counts are the same at 43ccd4f1. Rule: src and tests count, plus 5 percent, plus 30, rounded up to 10. The 30 lines hold the docs and the changelog.

| Part | Lines |
|---|---|
| `src/core/types.ts`: the field and its comment | 2 |
| `src/loop/controller.ts`: the attempt loop, a comment, the NOTE filter, the `owing` comment | 16 |
| `tests/scenarios/goal-owed.test.ts`: a comment, `moved`, acceptances 1 to 3 | 91 |
| Measured src and tests | 109 |
| Budget: 109 x 1.05 + 30 = 144.5, rounded up | 150 |

One card, without the split, measured 131 lines, a budget of 170. The budget equals the `[CARD-SIZE]` limit of 150 for a card with a src/ path. A repair over 150 needs the owner's recorded `size_exception` (`docs/OPERATIONS.md:92`); this card does not grant one.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-owed.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/core/types.test.ts tests/infra/goal-store.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: the RED rows of acceptances 1 to 3 fail on main and pass after; every other DoD test passes with no line changed.

## PR summary

### What
`aidlc goal extend` now moves the deadline of each open release attempt of the goal's current generation to the new goal deadline. Each move is stored on the attempt and journaled as a `releaseDeadline` NOTE that the goal write owes.

### Why / Intent
A release attempt took the goal deadline at its start, and an extension did not move it. A release that waits on an operation of unknown outcome then stopped for time at the old deadline. Issue 540 part (c); closes #880. The first run kept the NOTEs in memory and lost them on a failure; this version stores each move.

### How / Behaviour
After the card-run loop, `extendDeadline` reads each attempt of the goal again. An attempt of this generation that is neither DONE nor STOP, with an earlier deadline, takes the new deadline and `deadlineMove` in one `saveRelease`. Each stored move the journal lacks joins the owed NOTEs after the card NOTEs. Read `src/core/types.ts`, then `src/loop/controller.ts`, then `tests/scenarios/goal-owed.test.ts`.

### System impact
Open release attempts no longer stop for time right after an extension.
CLI/API/state compatibility: `ReleaseAttempt` gains the optional field `deadlineMove`. No command, option or exit code changes. An older record parses unchanged.
Performance and resource lifetime: one read and at most one write for each release attempt of the goal, in the existing goal lock section.
Concurrency and locking: `saveRelease` has no stale check, so a release command that overlaps an extension can write the old deadline back. The docs state this limit; issue 537 tracks the guard.

### Security
No new path, input or authority.
Permissions and trust boundaries: Not applicable: the extension keeps its existing authority, and it changes no authorization and no operation record.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the NOTE holds the attempt id, two timestamps and the `--by` value.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `goal-owed.test.ts`. Acceptance 1 checks which attempts move and which stay, and the NOTE order. Acceptance 2 fails each write and append in turn and checks the recovery. Acceptance 3 checks that later extensions journal stored moves once.
Failure cases: a failed attempt write, a failed goal write, each failed NOTE append, and a process that ends at each append.
Evidence and verification limits: the card DoD passed on Windows with Node 22 (exit 0). Ten guard mutants each failed the expected tests. CI runs the full suite and the build.

### Risk
Medium: the change writes release attempts, which the release path reads.
Failure and detection: a wrong move or a lost NOTE fails the new tests. In use, `aidlc release next` stops an attempt for time at its stored deadline.
Rollback and state recovery: revert the commit. An older build drops `deadlineMove` when it parses an attempt, and keeps the moved deadline. Owed NOTEs stay plain `NOTE` events that an older build appends.

### Ownership
Card T0-RELEASE-DEADLINE-EXTEND, goal g-20261212112348-29aea9, issues 540 and 880.

### Docs
`docs/OPERATIONS.md` (Deadline extensions, Goal writes) and `docs/ARCHITECTURE.md` (persistence, goal machine, releases row). The changelog fragment records the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `goal-owed.test.ts`, `T0-RELEASE-DEADLINE-EXTEND acceptance 1`. RED at 600bb30c on main src 28800135 (AssertionError on the moved records) | pass |
| 2 | Same file, `acceptance 2`. RED at 600bb30c: `fault-free calls` and all 12 fault rows fail | pass |
| 3 | Same file, `acceptance 3`. RED at 600bb30c | pass |
| 4 | DoD test files: 290 tests, 290 pass. `git diff origin/main -- tests/` only appends lines after the GUARDS test | pass |
| 5 | Guard sweep below: the unmutated candidate passes the whole file (43 tests, in the DoD) | pass |
| 6 | `docs/OPERATIONS.md` Deadline extensions (new bullet: R14, R15, R16) and Goal writes (R17, R22, R23); `docs/ARCHITECTURE.md` :14 (R20), :58 (R18), :222 (R19) | reviewer reads the diff |
| 7 | `changelog.d/T0-RELEASE-DEADLINE-EXTEND.md`; `changelog-fragments.test.ts` passes | pass |
| 8 | `npm run typecheck` with `check:tree`: 466 pass | pass |

RED run: 43 tests, 27 pass, 16 fail (acceptance 1; acceptance 2 and its 13 subtests; acceptance 3); T0-RELEASE-EXTEND-GUARDS acceptance 1 passes.
DoD on Windows (Node 22), host CPU loaded by parallel lanes: exit 0 in 1236 s (466 + 290 + 1 tests, 0 fail).
Diff outside this card file: 113 added, 6 deleted (budget 150).
`updatedAt` of a moved attempt takes the controller clock (R5 permits it).

Guard sweep. Each row alone on `src/loop/controller.ts` in a scratch copy of `src/` and `tests/` under `D:/tmp/rde-sweep/G<n>`; the worktree file stays unmutated. Each ran the whole `goal-owed.test.ts` (43 tests):
- G1 no DONE/STOP filter: guards acceptance 1, acceptances 1 and 3 fail.
- G2 no generation filter: guards acceptance 1, acceptances 1 and 3 fail.
- G3 `listReleases()` without the goal: guards acceptance 1 and acceptance 1 fail.
- G4 `>=`: guards acceptance 1 and acceptance 1 fail.
- G5 no stored `deadlineMove`: acceptance 1, acceptance 2 rows `save rel-2` and `record 1`, and acceptance 3 fail.
- G6 unjournaled check ignores the journal: acceptance 3 fails.
- G7 `from` always the attempt deadline: acceptance 3 fails.
- G8 skip a DONE attempt: acceptance 3 fails.
- G9 release NOTEs through `ofRuns`: acceptances 1 and 3 and all 12 fault rows of acceptance 2 fail.
- G10 release NOTEs owed before card NOTEs: acceptances 1 and 3 and all 12 fault rows of acceptance 2 fail.
