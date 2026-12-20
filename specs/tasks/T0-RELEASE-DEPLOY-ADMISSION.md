---
id: T0-RELEASE-DEPLOY-ADMISSION
title: "`aidlc release next` starts no new staging or production deploy at or after the attempt deadline and saves the attempt as STOP for time (issue 1293)"
status: todo
branch: T0-RELEASE-DEPLOY-ADMISSION
worktree: D:\wt\AIDLC\T0-RELEASE-DEPLOY-ADMISSION
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/release-async-no-id.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RELEASE-DEPLOY-ADMISSION.md
  - specs/tasks/T0-RELEASE-DEPLOY-ADMISSION.md
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/ops-cwd.test.ts tests/surface/grace-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `release next` would record a new `stage-deploy` or `apply-deploy` intent at or after the attempt deadline, `ReleaseRunner` shall record no intent, run no command and save the attempt as STOP for time, disposition `failed`.
  - R2. WHEN the deploy is admitted before the deadline, the ledger holds the step, or the step is `recover`, `ReleaseRunner` shall act as on c5a2d262.
  - R3. docs/OPERATIONS.md, Deadline extensions, shall state: (a) no new deploy starts at or after the attempt deadline; (b) the attempt is then STOP for time; (c) a ledger-held deploy settles and a recovery runs; (d) this card.
  - R4. docs/ARCHITECTURE.md, after the release runner paragraph, shall state: (a) the intent section records no deploy intent at or after the attempt deadline; (b) a recovery has no such check; (c) this card.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `T0-RELEASE-DEPLOY-ADMISSION acceptance 1` (release.test.ts): staging and production at the deadline -1 ms record one deploy and call `deploy-cmd` once; at 0 and +1 ms they stop for `time` with neither. RED at 0 and +1 ms. [R1] [R2] [dod arm 2]
  - 2. Row 11 of `T0-RELEASE-STOP-ONE acceptance 1` (release-lease.test.ts): the deadline passes while the step waits for the attempt section, and the row's runner fails on any command. The stored attempt and directive equal the R1 stop. RED. [R1] [dod arm 2]
  - 3. `T0-RELEASE-DEPLOY-ADMISSION acceptance 3` (release-lease.test.ts): at the deadline a ledger-held deploy settles, and a RECOVER attempt runs its rollback. [R2] [dod arm 2]
  - 4. `T0-ASYNC-DEPLOY-NO-ID acceptance 2`: its after-grace case starts 1 ms before the deadline, and its end assertions stay. [R2] [dod arm 2]
  - 5. Every other DoD test passes with no line changed. [R2] [dod arm 2]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails its item. [R1] [R2]
  - 7. Reviewer-verified against the diff: R3, R4 and R5 hold. [R3] [R4] [R5] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 62
tdd: true
diagnosis:
  root_cause: "`issue` records a fresh deploy intent (src/loop/release-runner.ts:501-504 on c5a2d262) with no clock check. The deadline checks of `step` (:302-307) cover recorded operations only, and `aidlc release next` skips the goal admission check of `aidlc next`."
  same_class: "`git grep -n recordIntent c5a2d262 -- src/loop`: release-runner.ts:503 and card-ship.ts:97, which is no release. The `recover` step stays unchecked. The health command and the status lookup record no intent."
sweep: "The 17 test files that name release-runner.ts, with tests/core/release-machine.test.ts: 229 tests, 0 fail, 3 skip on the prototype."
forbid:
  - network
  - "a real deploy, migration, rollback, tag or publish command"
  - "setting RELEASE_APPROVAL or AIDLC_RELEASE_APPROVAL"
non_goals:
  - "a recovery check: a recovery answers a breach of what is deployed"
  - "an extension test: an extension moves `attempt.deadline` (card T0-RELEASE-DEADLINE-EXTEND), which this check reads (M7)"
hygiene: "Prototype on c5a2d262: 54 lines (src 6, tests 45, docs 2, fragment 1)."
doc_sync: "docs/OPERATIONS.md: a new item after line 465. docs/ARCHITECTURE.md: a new line after line 22."
---

# T0-RELEASE-DEPLOY-ADMISSION

Issue: 1293

## Deliverable
`aidlc release next` starts no new staging or production deploy at or after the attempt deadline, and saves the attempt as STOP for time.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1293 was filed at 09:23Z under the owner's account by another session, so it falls under that delegation. Codex's solution (`_local/orch-2026-12-19/solutions/answer-A6.txt`, #1293) is the decision: READY, this card, dispatch 1, no owner question. It authorizes no real release operation.

## Design
`admit` in `issue` sets `late` from `role === 'deploy'` and a fresh `checkAdmission(attempt.deadline, this.clock())`. A late step records no intent. After the section, a ledger match still settles first, and the existing stops keep their order. A late step then saves STOP for time with the goal time stop's next action. RED needs no stand-in: every imported module exists on c5a2d262.

## Mutants
Each is applied alone to src/loop/release-runner.ts.

| Id | Change | Fails |
|---|---|---|
| M1 | `late` always false | items 1, 2 |
| M2 | `>` for `>=` | items 1, 2 |
| M3 | only `stage-deploy` checked | item 1 |
| M4 | `recover` checked too | item 3 |
| M5 | a late step skips the ledger settle | item 3 |
| M6 | disposition `pending` | item 2 |
| M7 | `goal.deadlines.goalDeadline` read | item 2 |
| M8 | the step's earlier `now` read | item 2 |

## Order and size
Codex's order puts this card first. The issue 1294 card changes release-async-no-id.test.ts and docs/OPERATIONS.md, and the issue 1299 card changes release.test.ts; both run after it. The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype has 54 lines, and run records add 35 to 45. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/ops-cwd.test.ts tests/surface/grace-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on c5a2d262 items 1 and 2 fail.

## Attempt evidence
RED 1e68c14f: items 1 and 2 fail at their assertions (8 tests), not at load. Logs: `_local/lanes/T0-RELEASE-DEPLOY-ADMISSION/`.

| Item | Proof | Result |
|---|---|---|
| 1-5, 8 | the DoD | exit 0; check:tree 470 pass; card tests 122 pass, 3 skip, 0 fail |
| 6 | M1-M8 applied alone; M9 drops `!late` from the intent condition | each fails its item; M9 fails items 1, 2 |
| 7 | diff | reviewer |

## PR summary
### What
`aidlc release next` records no new staging or production deploy intent at or after the attempt deadline. It saves the attempt as STOP for time.
### Why / Intent
Issue 1293: the first `release next` could start a deploy after the deadline.
### How / Behaviour
`issue` reads the clock in the intent section. A late deploy step records no intent; a ledger match settles first.
### System impact
CLI/API/state compatibility: no command, option or record changes.
Performance and resource lifetime: one clock read for each step.
