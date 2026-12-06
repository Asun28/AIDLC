---
id: T0-SHIP-CI-WAIT-FAULTS
title: "The fault-point check drives two CI WAIT commands, a guard stop and a resume to CLOSE, counts `resumeCi` calls under I5 and compares `ciWait` at rest"
status: todo
branch: T0-SHIP-CI-WAIT-FAULTS
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-FAULTS
allow_paths:
  - tests/scenarios/fault-points.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-SHIP-CI-WAIT-FAULTS.md
dod_command: npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `COVERED` (`tests/scenarios/fault-points.test.ts`) shall gain stage G, `card next` on a CI WAIT whose `ciWait.ownerGeneration` is one higher than the run's, with its own fault-free end: STOP `ci` and the seeded `ciWait`.
  - R2. `COVERED` shall gain stage H, `card next` on a CI WAIT that passes its stops, over a ship path whose `resumeCi` merges, with its own fault-free end: CLOSE, no `ciWait`, no pool request.
  - R3. The observation of each command shall count `resumeCi` calls apart from `ship` requests, so I5 reports two of them over one command and its recovery.
  - R4. The end state the liveness check compares shall include `ciWait`.
  - R5. Each fault point of G and H shall reach its stage's fault-free end or match a `KNOWN_VIOLATIONS` pin with its counterexample, with no invariant violation.
  - R6. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall name the commands of G and H and their ends.
  - R7. `docs/OPERATIONS.md`, Fault-point check, shall state (a) the count of covered commands; (b) the commands of G and H and their ends; (c) that I5 counts `resumeCi` calls on their own.
acceptance:
  - 1. A new subtest runs stage H's command fault-free and asserts an observation of one `resumeCi` call and no `ship` request, with no violation. Then, against the same baseline, a second call of the stub `resumeCi`: the observation counts `resumeCi` 2 and `ship` 0, and `check` reports exactly one violation, I5. RED before this card: the observation has no `resumeCi` count. [R3] [dod arm 2]
  - 2. The G and H tests pass: each fault-free run rests at its own end within `NEXT_BOUND` calls, G with `ciWait` deep-equal to the seeded one and H with none, and every fault point is driven to rest. [R1] [R2] [R4] [R5] [dod arm 2]
  - 3. The judge test passes with no unpinned and no stale point. A pin for G or H names an end-state difference only, with its hypothesis, counterexample and documented recovery. [R5] [dod arm 2]
  - 4. The PR summary quotes the failing line of the check under a scratch break that drops the stage G STOP write, reverted before the commit. [R5]
  - 5. Stages A to F keep their expected ends, writes and pins. The changed lines of shared code are only: the stage letters widened to A to H, the end each stage selects, the `ciWait` field of the end state, the `resumeCi` count and `DOC_SENTENCES`. [R4] [R5] [dod arm 2]
  - 6. Coverage record and doc text (reviewer-verified against the diff). SKILL.md makes R6's statement and `agent-text-audit.test.ts` passes; `docs/OPERATIONS.md` makes statements (a) to (c) of R7, and `DOC_SENTENCES` holds the changed sentences. [R6] [R7] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-RESULTS]
budget: 150
tdd: true
diagnosis:
  root_cause: "T0-SHIP-CI-WAIT-GUARDS and -RESUME give `card next` two write paths that no stage drives (tests/scenarios/fault-points.test.ts:148-176); `observe` (:369) collects no `resumeCi` call, the fault-free end selection (:780) knows only TIME, FOLLOWUPS and CLOSE, and `endState` (:529) has no `ciWait`."
  same_class: "The checkpoint write of T0-SHIP-CI-WAIT-ON gets its stage in that card."
sweep: "git grep at main f43aac8f. `Stage` at fault-points.test.ts:46; `startAt` at :102; `COVERED` at :148; `FAULT_FREE_CLOSE` requests at :220; `observe` at :369; I5 at :408; `endState` at :529; `KNOWN_VIOLATIONS` at :619; end selection at :780; stage patterns at :796 and :823; `DOC_SENTENCES` at :737, read from OPERATIONS.md (:785). Coverage record: SKILL.md:19-41, pinned by agent-text-audit.test.ts:41."
non_goals:
  - "the stage of the checkpoint write: card T0-SHIP-CI-WAIT-ON"
  - "a fix for an invariant violation the new stages find: the skill's Findings section, a T0-bugfix card"
  - "the Sync commit line: it moves at CLOSE to the merge commit, after the check passes there (card-loop.md, SHIP)"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "No src change. The stages seed `ciWait` in the store, as no src code creates one before T0-SHIP-CI-WAIT-ON. An invariant violation stops the card for the skill's Findings, never a pin. Ten newest lessons of docs/LESSONS.md checked on 2026-12-07: time the whole DoD, fault-points beside the other scenario files, against the 540 s DoD limit before `card attempt`, and split its run if it exceeds it, keeping every check (T0-LEASE-RELEASED-DIR); complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate (added plus deleted, a changed line counted twice): fault-points.test.ts 132 (stages and seeds 40, ends and selection 26, `resumeCi` count and subtest 20, `endState` 4, pins 30, patterns and sentences 12), SKILL.md 6, OPERATIONS.md 6; 144."
doc_sync: docs/OPERATIONS.md, .claude/skills/verify-card-run-writes/SKILL.md
---

# T0-SHIP-CI-WAIT-FAULTS

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, this card, then -ON, -DOCS.

## Deliverable
The fault-point check fails each write of a CI WAIT guard stop and of a CI resume to CLOSE, finds a second resume call, and compares the checkpoint at rest. It runs before any code creates a CI wait.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: stages G and H and the `resumeCi` count subtest pass; every other test passes unchanged.

## PR summary

### What
The fault-point check now drives eight card-run commands. Stage G runs `card next` on a CI WAIT of another owner generation and must end at STOP/ci with the `ciWait` kept. Stage H runs `card next` on a CI WAIT that passes its stops and must end at CLOSE through `resumeCi`. I5 counts `resumeCi` calls on their own, and the liveness end state compares `ciWait`.

### Why / Intent
Issue 614: cards T0-SHIP-CI-WAIT-GUARDS and -RESUME gave `card next` two write paths that no stage failed. The check must cover them before card T0-SHIP-CI-WAIT-ON lets code create a CI wait. The option not taken: wait for -ON and drive the real checkpoint write; that leaves two shipped paths unchecked meanwhile.

### How / Behaviour
Stages G and H start where stage D starts and seed `ciWait` for PR 42 in the store. The fixture ship path gets a `resumeCi` stub that merges through a separate dry-run path, so it adds no `ship` request. `observe` counts its calls, and `endState` records the stored `ciWait`. Two pins on H repeat the known H9 and H10 defects of stage D.

### System impact
CLI/API/state compatibility: Not applicable: test, skill and doc text only; no src file changes.
Performance and resource lifetime: the fault-point file gains 5 tests and 9 fault points; it ran in about 320 s on a loaded Windows host.
Concurrency and locking: Not applicable: each fault run uses its own temporary state directory, as before.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: the stages read only fixture data.
Secrets and personal data: Not applicable: no new text reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/fault-points.test.ts` gains stages G and H, each with its fault-free end, and a subtest that a second `resumeCi` call is exactly one I5 violation.
Failure cases: under a scratch break that dropped the stage G STOP write in `CardRunner.act`, stage G failed with `at least one card-run record write`; the break was reverted before the commit.
Evidence and verification limits: the DoD result, the RED receipt and the guard sweep are in the card. CI runs the full suite and the build.

### Risk
Low: no product code changes. The new pins name existing defects with a documented recovery.
Failure and detection: a later change to the CI WAIT write paths fails the G or H tests of the fault-point check in CI.
Rollback and state recovery: revert the commit. No stored state changes.

### Ownership
Card T0-SHIP-CI-WAIT-FAULTS, goal g-20261206194408-c33f93, issue 614.

### Docs
`docs/OPERATIONS.md`, Fault-point check: the eight commands, the ends of G and H, the seeded `ciWait`, the I5 `resumeCi` count and the CI wait in the liveness comparison. `.claude/skills/verify-card-run-writes/SKILL.md`: the coverage record and the run time.
