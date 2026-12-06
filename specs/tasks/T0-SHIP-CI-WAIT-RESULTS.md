---
id: T0-SHIP-CI-WAIT-RESULTS
title: "A CI resume result other than `ci-timeout` or a review refusal removes `ciWait`, and stores what the same result stores after a ship"
status: todo
branch: T0-SHIP-CI-WAIT-RESULTS
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-RESULTS
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/ci-wait-resume.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CI-WAIT-RESULTS.md
  - specs/tasks/T0-SHIP-CI-WAIT-RESULTS.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The card runner shall remove `ciWait` in the write that applies a `resumeCi` result other than `ci-timeout`, `review-blocked` or `review-no-verdict`.
  - R2. For a `resumeCi` result of `effect-unknown`, `merge-unconfirmed` or `ci-red`, the card runner shall store the record, operation status and journal events that the same result stores after a `ship`, apart from `ciWait`, operation ids, and pool records and events.
  - R3. `docs/ARCHITECTURE.md` shall state (a) that `card next` resumes a CI WAIT through `resumeCi` with `mergeBy` set to the card deadline; (b) that the resume makes `ship`'s checks under a new `merge` operation with effects `ci` and `merge`.
  - R4. `docs/ARCHITECTURE.md` shall state (a) that a resume makes no review pool step or review decision; (b) that a review refusal stops it with reason `review`; (c) that `ci-timeout` and review refusals keep `ciWait` and other results remove it.
  - R5. `changelog.d/T0-SHIP-CI-WAIT-RESULTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-wait-resume.test.ts`, the fixture of T0-SHIP-CI-WAIT-RESUME and a twin fixture without `ciWait` that ships the same scripted result, both on the same fixed clock and goal and card ids. One subtest per row: `effect-unknown`; `merge-unconfirmed` under `shipPath` `github` with no merge token and a PR view that fails; `ci-red` of class code-defect; `ci-red` of class transient. Each: no stored `ciWait`; the new operation, read from the operation ledger, has the twin's status; the stored record deep-equals the twin's, and the new journal events (type and data, in order, the twin's `REVIEW_REQUESTED` and `REVIEW_ADMITTED` left out) equal the twin's, after one normalisation that replaces `updatedAt`, owed-event keys, operation ids and the evidence ids and payload fields derived from them, and the temporary path, and drops `ciWait`; journal sequence, time and hash fields are not compared. RED before this card. [R1] [R2] [dod arm 2]
  - 2. The `merge-unconfirmed` row also shows directive `wait` on `merge-verify`, `mergeVerified` false and the operation UNKNOWN. [R2]
  - 3. A `pr-failed` result (the retained PR refused): STOP, the operation `failed`, no stored `ciWait`. RED before this card. [R1] [dod arm 2]
  - 4. The removal is one field of the patch that `finish` (card-runner.ts:3512) applies after its candidate-change and stopped-run guards, for every result but the three of R1, with no other write (reviewer-verified against the diff). [R1]
  - 5. Every other test of the DoD files that exists before this card passes with no line changed. [R1] [dod arm 2]
  - 6. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) and (b) of R3 and (a) to (c) of R4. [R3] [R4]
  - 7. The fragment of R5 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R5] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-RESUME]
budget: 120
tdd: true
diagnosis:
  root_cause: "After T0-SHIP-CI-WAIT-RESUME a resume keeps `ciWait` on every result but CLOSE, so a stale checkpoint could outlive the result that ended the wait (issue 614)."
  same_class: "None: `finish` (card-runner.ts:3512) is the one write of a ship result."
sweep: "git grep at main f43aac8f. `applyShipResult`: card-runner.ts:3404; `finish` at :3512; merged and merge-unconfirmed at :3540-3597; effect-unknown at :3599; ci-red at :3682-3720, code-defect via `refutePatch` (:3623). `dry-run` verifies a merge without a token (:3566), so the unconfirmed row needs `github`. ARCHITECTURE pins: journal-owed.test.ts:511-521, loop-evidence-docs.test.ts, templates.test.ts:704 and :771, github-ship.test.ts:1278."
non_goals:
  - "the `ci-timeout` that stores a CI wait: card T0-SHIP-CI-WAIT-ON"
  - "a result applied after the candidate changed or the run stopped meanwhile: `finish` keeps the record as it is, `ciWait` included"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "Owner comment of 2026-12-01 on issue 614: a merged PR goes through the existing merge verification. verify-card-run-writes: card-runner.ts is in its coverage record; no write is added or reordered, a field leaves the existing write, so fault-points.test.ts runs unchanged. Ten newest lessons of docs/LESSONS.md checked on 2026-12-07: time the whole DoD, fault-points beside the other scenario files, against the 540 s DoD limit before `card attempt`, and split its run if it exceeds it, keeping every check (T0-LEASE-RELEASED-DIR); complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row and whole-record pins (T0-GRACE-STORED-GE, T0-DONE-GOAL-TERMINAL); the rest do not apply. Estimate (added plus deleted): card-runner.ts 6, ci-wait-resume.test.ts 88 (twin fixture 18, normalising compare helper 26, four parity rows 36, `pr-failed` row 8), ARCHITECTURE.md 6, changelog 1; 101."
doc_sync: docs/ARCHITECTURE.md
---

# T0-SHIP-CI-WAIT-RESULTS

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, this card, then -FAULTS, -ON, -DOCS.

## Deliverable
A CI resume that ends other than in a CI timeout or a review refusal drops its checkpoint and leaves the record a ship leaves. No code stores a CI wait yet.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the four parity rows pass; every other DoD test passes unchanged.

## PR summary

### What
A CI resume that ends other than in `ci-timeout`, `review-blocked` or `review-no-verdict` now removes the `ciWait` checkpoint. The run record, operation status and journal events then equal those a ship of the same result stores.
Before, a resume ending in `effect-unknown` kept `ciWait` and journaled the CI wait reason. After, it drops `ciWait` and journals the reason a ship journals.

### Why / Intent
Issue 614: after card T0-SHIP-CI-WAIT-RESUME a resume removed `ciWait` only on a verified merge. A stale checkpoint could outlive the result that ended the wait. The option not taken: one removal per result branch, which would repeat the rule in each branch.

### How / Behaviour
`finish` in `applyShipResult` applies each result patch after its candidate-change and stopped-run guards. For a resume, that patch now also sets `ciWait` to undefined unless the result is one of the three that keep the wait. The CLOSE patch no longer removes `ciWait` itself. `dispatch` gives a resume the branch of a SHIP selection, so its `CARD_STATE` events carry the reasons of a ship.

### System impact
CLI/API/state compatibility: no command, option, configuration key or record schema changes. A run with a `ciWait` loses it on the results named above.
Performance and resource lifetime: Not applicable: no new process, file or lock.
Concurrency and locking: the removal rides the existing locked write of the result; a result applied after the candidate changed or the run stopped keeps the record, `ciWait` included.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input; the result comes from the ship path as before.
Secrets and personal data: Not applicable: no new text reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/ci-wait-resume.test.ts` runs each result twice: in a resume of a CI wait on PR 42 and in a ship by a twin fixture without `ciWait`. Each row compares the operation status, the record and the new journal events after one normalisation.
Failure cases: `effect-unknown`, `merge-unconfirmed` on the github path with a failing PR view, `ci-red` of class code-defect and of class transient, and `pr-failed`. A ship over a `ciWait` bound to another candidate keeps it.
Evidence and verification limits: the DoD result, the RED receipt and the guard sweep are in the card. CI runs the full suite and the build.

### Risk
Low: the change removes one field of a write that already exists. No code stores a `ciWait` yet, so runs on main behave as before.
Failure and detection: a wrong removal shows as a resume that ships again from the start in place of a CI wait.
Rollback and state recovery: revert the commit. No stored state needs repair.

### Ownership
Card T0-SHIP-CI-WAIT-RESULTS, goal g-20261206182702-a4e9a3, issue 614.

### Docs
`docs/ARCHITECTURE.md`, card state selection item 11: the resume, its checks and which results keep `ciWait`. `changelog.d/T0-SHIP-CI-WAIT-RESULTS.md`.
