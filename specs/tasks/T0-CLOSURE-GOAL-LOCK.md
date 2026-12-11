---
id: T0-CLOSURE-GOAL-LOCK
title: "`card close` writes no closure flag when the goal was cancelled or moved to another generation after its goal check (issue 1025)"
status: merged
branch: T0-CLOSURE-GOAL-LOCK
worktree: D:\wt\AIDLC\T0-CLOSURE-GOAL-LOCK
allow_paths:
  - src/loop/card-closure.ts
  - tests/scenarios/followup-issue.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CLOSURE-GOAL-LOCK.md
  - specs/tasks/T0-CLOSURE-GOAL-LOCK.md
dod_command: npm run typecheck && node --test tests/scenarios/followup-issue.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `writeClosure` (`src/loop/card-closure.ts`) holds the card-run lock and the card lease lock and has fenced the lease, it shall write nothing if the persisted goal is missing, terminal, or at another generation than the caller's.
  - R2. The refusal of R1 shall throw `goal <id> is terminal (<state>); closure cannot change` for a missing or terminal goal, and `goal <id> is at generation <n>, the caller holds <m>; reload the goal before closing` for another generation.
  - R3. The follow-up step shall refuse a goal change inside the lock sections with the messages of R2, through the check of R1 that `writeFollowups` reaches.
  - R4. The other checks of `markClosure`, `recordClosure` and `writeClosure`, their order, and their messages shall stay as on main.
  - R5. `docs/OPERATIONS.md`, at the end of the Closure steps paragraph, shall state in one sentence: (a) each write of closure flags reads the goal again under the card-run lock and the card lease lock; (b) it writes nothing when the goal is terminal or at another generation; (c) this card and issue 1025.
  - R6. `changelog.d/T0-CLOSURE-GOAL-LOCK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "T0-CLOSURE-GOAL-LOCK acceptance 1" in `tests/scenarios/followup-issue.test.ts`, for the cases `goal cancelled` and `goal at another generation` of the existing `meanwhile` table. Each case takes a card at CLOSE (`withClose`) and wraps `fx.store.updateCardRun` so that its first call runs the case before the real call. It then runs `markClosure` with `{ docSync: true }`. It asserts that the close throws the message of R2 for the case, that the case ran once, and that the stored `closure.docSync` is still false. RED on main fb7e3336: the close throws nothing (`expected a refusal`). [R1] [R2] [dod arm 2]
  - 2. The existing tests of the DoD files pass with no line changed. Among them, acceptance 8 and 9 of T1-REVIEW-FOLLOWUP-ISSUE-2 run the `meanwhile` goal changes during the gh calls of the follow-up step, and T0-CARD-TERMINAL-GOAL-2 acceptance 7 runs a cancel before `markClosure`. [R3] [R4] [dod arm 2]
  - 3. The fault-point check `tests/scenarios/fault-points.test.ts` passes: the change adds a read under the locks and no write, append or reorder, so the coverage record and its sync commit stay. [R4] [dod arm 2]
  - 4. Reviewer-verified against the diff. `writeClosure` reads the goal after `deps.leases.fence` and before `before?.(next)` and `write()`. `writeFollowups` passes its `before` on and holds no goal check of its own. No other line of `src/loop/card-closure.ts` changes, apart from the two doc comments of these functions. The docs sentence makes the statements of R5. The fragment is one line, and `tests/surface/changelog-fragments.test.ts` passes. [R1] [R3] [R4] [R5] [R6]
  - 5. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/card-runner-family.test.ts`. [dod arm 1]
depends_on: []
budget: 48
tdd: true
diagnosis:
  root_cause: "`markClosure` checks the goal (`assertLiveGoal`, `src/loop/card-closure.ts:206-210`) before it reads the run, and `recordClosure` calls it again before each step and before its two `writeClosure` calls (`:281`, `:288`), outside the locks. `writeClosure` (`:296-317`) re-reads the run under the card-run lock and fences the card lease under the lease lock, but reads no goal there. A goal cancelled, or moved to another generation, between the last `assertLiveGoal` and the write still gets its closure flags. The follow-up step makes the goal check inside the locks through the `before` callback of `writeFollowups` (`:322-340`); the other closure writes pass no `before`."
  same_class: "`git grep -n writeClosure -- src` finds three callers: the two in `recordClosure` and `writeFollowups`. Every closure write goes through `writeClosure`, so the check in it covers all three. The ship and review writes of the card runner fence the card lease, not the goal; they are not closure writes and stay out of scope."
sweep: "Main fb7e3336. Issue 1025 cites `src/loop/card-runner.ts:2389-2408` at a0fbfa9b; card T1-RUNNER-SPLIT-CLOSURE (PR 1026) moved the method unchanged to `src/loop/card-closure.ts:296-317`. The goal store read `deps.store.getGoal` takes no lock, so it adds no lock-order step (`LOCK_ORDER`, `src/state/store.ts:71`). A first draft of the test ran the goal change inside the lease section; the harness lock-order observer (`tests/scenarios/_harness.ts:26-39`) failed it, since a goal write there takes the goal record lock inside the card-run lock, which no single process does. The test therefore runs the change right before the card-run lock, as another session would."
forbid: [network, credentials]
non_goals:
  - "a goal check inside the locks for the lesson append, the evidence check, the worktree removal or the card file status write of `recordClosure`: these write outside the card run, and `assertLiveGoal` before each stays as on main"
  - "the order of the closure `EVIDENCE_RETAINED` append before the last `writeClosure` (`:282-288`): a refused write leaves that event as a failed write does on main"
  - "`docs/ARCHITECTURE.md`: its CLOSE item (line 165) already states that the persisted goal decides, read again right before any write; this card makes the code match it"
  - "a fault-point stage for `card close` with flags other than `--followups`"
hygiene: "Issue 1025, finding F1 of R3 decision 1 of T1-RUNNER-SPLIT-CLOSURE (candidate 7d6bec4a). Prototype on a scratch worktree detached at fb7e3336, `git diff --numstat` with `git add -N`: card-closure.ts 7 added 11 deleted, followup-issue.test.ts 17 added, OPERATIONS.md 1 and 1, fragment 1: 38 lines; budget 48 adds 26%. T0-PRE-REVIEW-OWED and T0-SUCCESS-NO-CANDIDATE also edit docs/OPERATIONS.md and depend on this card in turn."
---

# T0-CLOSURE-GOAL-LOCK

Issue: 1025

## Deliverable
`card close` writes no closure flag when the goal was cancelled, or moved to another generation, after its goal check and before the write.

## Context
`card close` checks the goal before each step, outside the locks. The write of the flags then re-reads the card run under the card-run lock and fences the card lease, but does not read the goal again. A cancel saved between the check and the write still gets its closure flags. The follow-up step already reads the goal inside the locks; the other closure writes do not. The fix moves that read into `writeClosure`, which all three closure writes use.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/followup-issue.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test at fb7e3336, `node --test --test-name-pattern T0-CLOSURE-GOAL-LOCK tests/scenarios/followup-issue.test.ts`, main source | exit 1; tests 1, fail 1; `expected a refusal` |
| Same, with the prototype change | exit 0; tests 1, pass 1 |
| Prototype, `npm run typecheck` | exit 0; check:tree 460 pass, 0 fail |
| Prototype, the 19 test files that call `markClosure` or `card close` | exit 0; tests 519, pass 513, 6 skipped, fail 0 |
| Prototype, `node --test tests/scenarios/fault-points.test.ts` (verify-card-run-writes) | exit 0; tests 47, pass 47; outcome in sync: no write added or reordered |
| Mutants, each run with the acceptance 1 test and T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 8 | M1 terminal line removed: both fail. M2 generation line removed: both fail. M3 the check moved before `deps.updateRun`, outside the locks: acceptance 1 fails |
| The card's dod_command on the prototype, with this card in the scratch worktree's specs/tasks | exit 0; typecheck 460 pass; tests 123, pass 121, 2 skipped (`dod-1025.txt`). `aidlc cards validate --worktree --card T0-CLOSURE-GOAL-LOCK`: ok, one [CARD-TIER] warn |
| Files | `_local/issue-cards-2026-12-11e/proto-1025.diff`, `fault-points-1025.txt`, `mutants-1025.txt` |

## PR summary

### What
`card close` reads the goal again inside the lock sections of each closure write. It writes no closure flag when the goal is terminal or at another generation.

### Why / Intent
A goal cancelled between the goal check of `card close` and its write still got closure flags. Closes #1025.

### How / Behaviour
`writeClosure` reads the persisted goal after its fence, under the card-run lock and the card lease lock. `writeFollowups` drops its own copy of that check.

### System impact
Only a close that races a cancel or a generation change changes.
CLI/API/state compatibility: Not applicable: no option, exit code, configuration key or stored record changes.
Performance and resource lifetime: one goal file read per closure write.
Concurrency and locking: the read takes no lock, so the lock order stays.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: no new authority.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new test changes the goal right before the closure write. It checks that no flag is written.
Failure cases: a cancelled goal, a goal at another generation and a goal with no record.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: one read and two refusals move into the shared write.
Failure and detection: a wrong refusal shows as a failed `card close` in the DoD tests.
Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-CLOSURE-GOAL-LOCK, issue 1025.

### Docs
`docs/OPERATIONS.md`, Closure steps, gains one sentence. The changelog fragment records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern T0-CLOSURE-GOAL-LOCK tests/scenarios/followup-issue.test.ts`; RED commit c1e3fbb3 on main 0fd9acc8 | RED: exit 1, both subtests `expected a refusal`. GREEN: exit 0, tests 4, pass 4 |
| 2 | the card's dod_command, files followup-issue, card-terminal-goal, card-close-cleanup; no existing line changed | see the DoD row below |
| 3 | `tests/scenarios/fault-points.test.ts` in the dod_command | see the DoD row below |
| 4 | diff of `src/loop/card-closure.ts`: the goal read sits after `deps.leases.fence`, before `before?.(next)`; `writeFollowups` passes `before`; fragment one line; `changelog-fragments.test.ts` in the DoD | reviewer to verify |
| 5 | `npm run typecheck` (includes `check:tree`) in the dod_command | see the DoD row below |
| DoD | the dod_command on 6926dcba (GREEN merged with origin/main) | exit 0; typecheck and check:tree 460 pass, 0 fail; tests 126, pass 124, 2 skipped, 0 fail; 208 s |

Guard sweep. Each mutant was run with `followup-issue.test.ts` and `card-terminal-goal.test.ts`, then restored.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 terminal or missing goal refused | M1: the line removed | acceptance 1 `goal cancelled`; T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 8 and 9 |
| G1 missing-goal arm | M4: `!persisted \|\|` dropped, so a missing goal gets the generation message | acceptance 1 `goal record removed`, added for this sweep (fail 2) |
| G2 generation refused | M2: the line removed | acceptance 1 `goal at another generation`; T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 8 and 9 |
| G3 the read sits under both locks | M3: the three lines moved before `deps.updateRun` | acceptance 1, all three subtests |

The subtests follow the T0-HOOK-STDIN-EOF lesson: each case shows its own RED.
