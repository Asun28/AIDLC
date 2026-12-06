---
id: T0-SHIP-CI-WAIT-RESULTS
title: "A CI resume result other than `ci-timeout` or a review refusal removes `ciWait`, and stores what the same result stores after a ship"
status: merged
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

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 9f81b0cc. Effort: medium. TEMP and TMP: the lane directory `D:\tmp\aidlc-results`, outside the user profile. Commits: RED tests 7b51b9e3, implementation, docs and card text after it.

Sites on 9f81b0cc, as the sweep names them at f43aac8f, with moved lines: `applyShipResult` `card-runner.ts:3427` (was 3404); `finish` at :3538 (was 3512); merged and merge-unconfirmed at :3566-3623; effect-unknown at :3625; `refutePatch` at :3651; ci-red at :3710-3748. `dry-run` still verifies an unconfirmed merge without a token (:3592), so the unconfirmed rows use `github`. PR 842 changed no line of these sites.

Found during GREEN, not in the card's estimate: with `ciWait` removed, three rows of acceptance 1 still differed from the twin in one field, the `reason` of the `CARD_STATE` event and its owed copy. A resume ran under the storedState branch of the WAIT selection, so a write that stored WAIT took the CI wait reason, and one that stored SHIP took it too. A ship runs under the SHIP selection. R2 asks for the journal events of a ship, so `dispatch` now gives a resume the branch of the SHIP selection, with the reason `selectCardState` gives a ready candidate without a CI wait (`card-machine.ts:131`). That reason is a literal in `card-runner.ts`, since `card-machine.ts` is outside `allow_paths`; the transient row fails if the two texts differ. This adds no write and moves none.

| Item | Proof | Result |
|---|---|---|
| 1 | `ci-wait-resume.test.ts`, the four `acceptance 1` rows: the twin fixture is `withResume(false)`; `randomUUID` counts from 1 in each fixture, so both have the same goal id on the fixed clock T0. Each row asserts the CI class of the row (none, none, `code-defect`, `transient`), no `ciWait`, the twin's operation status, and the twin's normalised record and new events. RED on the base: each row shows the stored `ciWait`; three rows also show the `CARD_STATE` reason | pass |
| 2 | Same file, `acceptance 2: merge-unconfirmed on the github path`: directive `wait` on `merge-verify:<op>`, `mergeVerified` false, operation `UNKNOWN`. Passes on the base, as the card expects no RED | pass |
| 3 | Same file, `acceptance 3: pr-failed`: STOP, operation `failed`, no `ciWait`. RED on the base | pass |
| 4 | Diff: `endsWait` adds `ciWait: undefined` as one field of the patch in `finish`, after the candidate-change and stopped-run guards, for every resume result but the three of R1; the CLOSE patch no longer removes `ciWait`. Same file, `acceptance 4 (guard sweep G1)`: a ship result keeps a `ciWait` bound to another candidate | reviewer, pass |
| 5 | DoD run below; `git diff 9f81b0cc -- tests/` changes no base test line: `ci-wait-resume.test.ts` adds `crypto`, `mkdirSync`, `syncBuiltinESMExports`, `TestContext`, `CardRunner` and `scriptedRunner` to its imports and appends its rows | pass |
| 6 | `docs/ARCHITECTURE.md`, Card state precedence item 11: R3 (a) and (b), R4 (a) to (c) | reviewer |
| 7 | `changelog.d/T0-SHIP-CI-WAIT-RESULTS.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |

Normalisation (acceptance 1): one `JSON.stringify` replacer drops `updatedAt` and `ciWait`; then the temporary path becomes `<tmp>`, each `op-<14 digits>-<8 hex>` (operation ids, `ship-<op>` evidence ids, `ship:<op>` invocation ids, `evidenceRef`) becomes `<op>`, and each counted uuid (owed-event keys and `eventKey`) becomes `<key>`. Journal events are compared as `[type, data]`, so sequence, time and hash fields are not compared.

Budget (added plus deleted outside the card file, `git diff --numstat 9f81b0cc`): `card-runner.ts` 11, `ci-wait-resume.test.ts` 82, `ARCHITECTURE.md` 2, changelog 1: 96 of 120.

### Guard sweep

Each mutant is one replacement whose anchor occurs once in `card-runner.ts` at 23d9f49f, applied to a copy of `src/` and `tests/` outside the worktree. `ci-wait-resume.test.ts` and `ci-wait-guards.test.ts` ran against each copy. Script: `D:\tmp\aidlc-results\sweep\run.mjs`.

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 `resume !== undefined` in `endsWait` | removed: a ship result also removes `ciWait` | first run SURVIVED; then acceptance 4 (guard sweep G1) |
| G2a `ci-timeout` in the keep list | removed from the list | resume acceptance 4 (ci-timeout) |
| G2b `review-blocked` in the keep list | removed from the list | resume acceptance 3 (review-blocked) |
| G2c `review-no-verdict` in the keep list | removed from the list | resume acceptance 3 (review-no-verdict) |
| G3 the removal field | `...({})` | resume acceptance 2 (merged), the four acceptance 1 rows, acceptance 3 (pr-failed) |
| G4 `decision.ciWait !== undefined` choosing the SHIP branch | always the selection's branch | acceptance 1 effect-unknown, merge-unconfirmed, transient |
| G5 the SHIP reason of the resume branch | the selection's reason | acceptance 1 transient |
| G6 the removed `mergeVerified` guard of PR 840, put back | removal only for a verified merge | acceptance 1 merge-unconfirmed |

G1 survived the first run: with it removed, a plain ship would remove a `ciWait` bound to another candidate. The guard serves acceptance 4 ("for every result but the three of R1" of a resume), so a row at its seam now ships `effect-unknown` over such a `ciWait` and asserts it is kept. That row passes on HEAD and fails on the G1 mutant with the stored `ciWait` undefined (`--test-name-pattern "guard sweep G1"`, both run on the same test file). PR 840 left `resume !== undefined` without a killing test; this row kills it now. The `mergeVerified` guard that PR 840 left without a killing test is gone, and G6 shows the merge-unconfirmed row kills its return.

### DoD

The card's `dod_command` on commit 146207d5, TEMP and TMP in the lane directory, 704 s. The first block is `npm run typecheck` (tsc, then its check:tree tests); the second is the node --test run of the ten DoD files.

```text
# tests 227
# suites 34
# pass 227
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 29506.9514
# tests 337
# suites 28
# pass 337
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 668712.39
DOD-EXIT 0 after 704 s
```

### RED receipt

Commit 7b51b9e3 (tests only; the run used `src/loop/card-runner.ts` of 9f81b0cc, the base). Command: `node --test tests/scenarios/ci-wait-resume.test.ts`, exit 1, tests 13, pass 8, fail 5. The seven passing rows before row 8 are the rows of T0-SHIP-CI-WAIT-RESUME; row 12 is acceptance 2, which the card expects to pass on the base. The four acceptance 1 rows fail on the stored `ciWait` (three of them also on the `CARD_STATE` reason), and acceptance 3 fails on the stored `ciWait`. The guard row of acceptance 4 was added after this run and passes on the base. Complete TAP:

```text
TAP version 13
# Subtest: acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation, one CARD_STATE BUILD to CLOSE [R2] [R3] [R4] [R6] [R7] [R9]
ok 1 - acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation, one CARD_STATE BUILD to CLOSE [R2] [R3] [R4] [R6] [R7] [R9]
  ---
  duration_ms: 15271.7127
  type: 'test'
  ...
# Subtest: acceptance 3: review-blocked with the verdict file a block: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
ok 2 - acceptance 3: review-blocked with the verdict file a block: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
  ---
  duration_ms: 13881.9464
  type: 'test'
  ...
# Subtest: acceptance 3: review-no-verdict with the verdict file removed: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
ok 3 - acceptance 3: review-no-verdict with the verdict file removed: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
  ---
  duration_ms: 12966.6892
  type: 'test'
  ...
# Subtest: acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]
ok 4 - acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]
  ---
  duration_ms: 27082.7729
  type: 'test'
  ...
# Subtest: acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]
ok 5 - acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]
  ---
  duration_ms: 10514.1695
  type: 'test'
  ...
# Subtest: acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]
ok 6 - acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]
  ---
  duration_ms: 13560.1176
  type: 'test'
  ...
# Subtest: acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]
ok 7 - acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]
  ---
  duration_ms: 11406.7079
  type: 'test'
  ...
# Subtest: acceptance 1: effect-unknown: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
not ok 8 - acceptance 1: effect-unknown: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
  ---
  duration_ms: 24264.0026
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESULTS\\tests\\scenarios\\ci-wait-resume.test.ts:154:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        undefined,
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   },
    -   undefined,
        [
          'UNKNOWN'
        ],
        {
          amendments: [],
    ...
                from: 'BUILD',
    +           reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -           reason: 'operation:<op>',
                to: 'WAIT'
              },
              generation: 0,
              key: '<key>',
              type: 'CARD_STATE'
    ...
              from: 'BUILD',
    +         reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -         reason: 'operation:<op>',
              to: 'WAIT'
            }
          ],
          [
            'OPERATION_RESULT',
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    2:
      0: 'UNKNOWN'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'WAIT'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship effect-unknown: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'OPERATION_RESULT'
          generation: 0
          data:
            detail: 'scripted effect-unknown'
            operationId: '<op>'
            outcome: 'effect-unknown'
            status: 'UNKNOWN'
        1:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'operation:<op>'
            to: 'WAIT'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'operation:<op>'
          to: 'WAIT'
      3:
        0: 'OPERATION_RESULT'
        1:
          detail: 'scripted effect-unknown'
          operationId: '<op>'
          outcome: 'effect-unknown'
          status: 'UNKNOWN'
  actual:
    1:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    2:
      0: 'UNKNOWN'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'WAIT'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship effect-unknown: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'OPERATION_RESULT'
          generation: 0
          data:
            detail: 'scripted effect-unknown'
            operationId: '<op>'
            outcome: 'effect-unknown'
            status: 'UNKNOWN'
        1:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'CI wait on PR 42: the checks of the current candidate are pending'
            to: 'WAIT'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'CI wait on PR 42: the checks of the current candidate are pending'
          to: 'WAIT'
      3:
        0: 'OPERATION_RESULT'
        1:
          detail: 'scripted effect-unknown'
          operationId: '<op>'
          outcome: 'effect-unknown'
          status: 'UNKNOWN'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:157:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 1: merge-unconfirmed under shipPath github, no merge token and a PR view that fails: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
not ok 9 - acceptance 1: merge-unconfirmed under shipPath github, no merge token and a PR view that fails: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
  ---
  duration_ms: 20565.1392
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESULTS\\tests\\scenarios\\ci-wait-resume.test.ts:154:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        undefined,
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   },
    -   undefined,
        [
          'UNKNOWN'
        ],
        {
          amendments: [],
    ...
                from: 'BUILD',
    +           reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -           reason: 'merge-verify:<op>',
                to: 'WAIT'
              },
              generation: 0,
              key: '<key>',
              type: 'CARD_STATE'
    ...
              from: 'BUILD',
    +         reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -         reason: 'merge-verify:<op>',
              to: 'WAIT'
            }
          ],
          [
            'OPERATION_RESULT',
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    2:
      0: 'UNKNOWN'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'WAIT'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-unconfirmed: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'OPERATION_RESULT'
          generation: 0
          data:
            operationId: '<op>'
            status: 'UNKNOWN'
        1:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'merge-verify:<op>'
            to: 'WAIT'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'merge-verify:<op>'
          to: 'WAIT'
      3:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'UNKNOWN'
  actual:
    1:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    2:
      0: 'UNKNOWN'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'WAIT'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-unconfirmed: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'OPERATION_RESULT'
          generation: 0
          data:
            operationId: '<op>'
            status: 'UNKNOWN'
        1:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'CI wait on PR 42: the checks of the current candidate are pending'
            to: 'WAIT'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'CI wait on PR 42: the checks of the current candidate are pending'
          to: 'WAIT'
      3:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'UNKNOWN'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:157:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 1: ci-red of class code-defect: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
not ok 10 - acceptance 1: ci-red of class code-defect: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
  ---
  duration_ms: 22237.2307
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESULTS\\tests\\scenarios\\ci-wait-resume.test.ts:154:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'code-defect',
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   },
    -   undefined,
        [
          'failed'
        ],
        {
          amendments: [],
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'code-defect'
    2:
      0: 'failed'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'BUILD'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'fail'
            cause: 'ship ci-red: CI code defect (code: AssertionError)'
            evidence: 'ship ci-red: CI code defect (code: AssertionError)'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
      redReceipt: 'red:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship ci-red: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'unclassified ship outcome (exit 1): "scripted merge-failed"'
            to: 'STOP'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'failed'
          outcome: 'ci-red'
      3:
        0: 'CI_CLASSIFIED'
        1:
          class: 'code-defect'
          evidence:
            0: 'code: AssertionError'
      4:
        0: 'ATTEMPT_FINISHED'
        1:
          n: 1
          outcome: 'fail'
          cause: 'ship ci-red: CI code defect (code: AssertionError)'
          refutedBy: 'ship ci-red'
  actual:
    0: 'code-defect'
    1:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    2:
      0: 'failed'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'BUILD'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'fail'
            cause: 'ship ci-red: CI code defect (code: AssertionError)'
            evidence: 'ship ci-red: CI code defect (code: AssertionError)'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
      redReceipt: 'red:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship ci-red: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'unclassified ship outcome (exit 1): "scripted merge-failed"'
            to: 'STOP'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'failed'
          outcome: 'ci-red'
      3:
        0: 'CI_CLASSIFIED'
        1:
          class: 'code-defect'
          evidence:
            0: 'code: AssertionError'
      4:
        0: 'ATTEMPT_FINISHED'
        1:
          n: 1
          outcome: 'fail'
          cause: 'ship ci-red: CI code defect (code: AssertionError)'
          refutedBy: 'ship ci-red'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:157:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 1: ci-red of class transient: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
not ok 11 - acceptance 1: ci-red of class transient: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
  ---
  duration_ms: 22416.6047
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESULTS\\tests\\scenarios\\ci-wait-resume.test.ts:154:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        'transient',
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   },
    -   undefined,
        [
          'failed'
        ],
        {
          amendments: [],
    ...
                from: 'BUILD',
    +           reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -           reason: 'dispatch/resume the existing ship path with preserved base and mode',
                to: 'SHIP'
              },
              generation: 0,
              key: '<key>',
              type: 'CARD_STATE'
    ...
              from: 'BUILD',
    +         reason: 'CI wait on PR 42: the checks of the current candidate are pending',
    -         reason: 'dispatch/resume the existing ship path with preserved base and mode',
              to: 'SHIP'
            }
          ],
          [
            'CI_RERUN',
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'transient'
    2:
      0: 'failed'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'SHIP'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
          0:
            runId: '12345'
            attempt: 1
            candidate: 'sha-t1-a'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'requested'
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship ci-red: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'dispatch/resume the existing ship path with preserved base and mode'
            to: 'SHIP'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'failed'
          outcome: 'ci-red'
      3:
        0: 'CI_CLASSIFIED'
        1:
          class: 'transient'
          evidence:
            0: 'transient: ECONNRESET'
      4:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'dispatch/resume the existing ship path with preserved base and mode'
          to: 'SHIP'
      5:
        0: 'CI_RERUN'
        1:
          runId: '12345'
          candidateDigest: 'sha-t1-a'
          persistedBeforeRequest: true
  actual:
    0: 'transient'
    1:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    2:
      0: 'failed'
    3:
      goalId: 'g-20260911000000-000000'
      cardId: 'T1-A'
      cardRevision: 0
      goalGeneration: 0
      state: 'SHIP'
      startedAt: '2026-09-11T00:00:00.000Z'
      deadline: '2026-09-11T03:00:00.000Z'
      ownerGeneration: 0
      worktree: '<tmp>\\wt\\T1-A'
      branch: 'T1-A'
      base:
        ref: 'main'
      mode: 'remote'
      candidate:
        sha: 'sha-t1-a'
        dirty: false
        untracked:
        digest: 'sha-t1-a'
      review:
        substantiveDecisions: 1
        substantiveBlocks: 0
        scriptCounter: 0
        noVerdictRetriesUsed: 0
        invocations:
          0:
            invocationId: 'ship:<op>'
            candidateDigest: 'sha-t1-a'
            base: 'main'
            policyVersion: 'review-v1'
            reviewer: 'codex-review'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'pass'
            runStatus: 'success'
            mergeBlocking: false
            candidateSha: 'sha-t1-a'
            policyHash: '4d395fd3d51db26f4a7eb3c9e7ae2c1aa579275b3c409edf703482fcf337ec2b'
            artifactDigest: '121d944543eed0d0ed13d42ca149a9e73d11da1c16909608ec2dd019cfdabd7e'
        lastVerdict:
          verdict: 'pass'
          reasons:
          sha: 'sha-t1-a'
      preReview:
        rounds:
        handoffs:
      findings:
      revision: 7
      ci:
        reruns:
          0:
            runId: '12345'
            attempt: 1
            candidate: 'sha-t1-a'
            requestedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'requested'
      effort:
        taskId: 'T1-A'
        role: 'implementer'
        baseline: 'medium'
        ladder:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        attempts:
          0:
            n: 1
            effort: 'medium'
            startedAt: '2026-09-11T00:00:00.000Z'
            finishedAt: '2026-09-11T00:00:00.000Z'
            outcome: 'success'
            progress: false
            checksGained:
            checksLost:
            loopDod:
              ran: false
              command: 'node --test tests/t1-a.test.ts'
              reason: 'no-directory'
        escalationUsed: false
        terminal: 'succeeded'
      redReceipt: 'red:T1-A'
      dodReceipt: 'dod:T1-A'
      mergeVerified: false
      closure:
        metadata: false
        docSync: false
        findings: false
        evidence: false
        cleanup: false
        lessons: false
        followups: false
      evidence:
        0:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship merge-failed: '
        1:
          id: 'ship-<op>'
          kind: 'artifact'
          candidateDigest: 'sha-t1-a'
          createdAt: '2026-09-11T00:00:00.000Z'
          note: 'ship ci-red: '
      continuations:
      contract:
        requirements: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        acceptance: 'cc1f3b941efcd68d35d5dc79e98c2ae27461f4277e68028ce53bea7ce43e6fcc'
        allow_paths: '6024e4e70ea8c473b609a58f6616ce46ad051f27a90fb2db1f3ab01c4f34dd3f'
        forbid: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        non_goals: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
        dod_command: '6ecd1845c3ce99557c6956db23ad0be8378d35085d51962d4eb0d83f246640b5'
        dod_exit: '5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'
        budget: '9ae2bdd7beedc2e766c6b76585530e16925115707dc7a06ab5ee4aa2776b2c7b'
        tdd: 'b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b'
      amendments:
      journalOwed:
        0:
          key: '<key>'
          type: 'CARD_STATE'
          generation: 0
          data:
            eventKey: '<key>'
            from: 'BUILD'
            reason: 'CI wait on PR 42: the checks of the current candidate are pending'
            to: 'SHIP'
    4:
      0:
        0: 'OPERATION_INTENT'
        1:
          operationId: '<op>'
          kind: 'merge'
          candidateDigest: 'sha-t1-a'
      1:
        0: 'OPERATION_ISSUED'
        1:
          operationId: '<op>'
      2:
        0: 'OPERATION_RESULT'
        1:
          operationId: '<op>'
          status: 'failed'
          outcome: 'ci-red'
      3:
        0: 'CI_CLASSIFIED'
        1:
          class: 'transient'
          evidence:
            0: 'transient: ECONNRESET'
      4:
        0: 'CARD_STATE'
        1:
          eventKey: '<key>'
          from: 'BUILD'
          reason: 'CI wait on PR 42: the checks of the current candidate are pending'
          to: 'SHIP'
      5:
        0: 'CI_RERUN'
        1:
          runId: '12345'
          candidateDigest: 'sha-t1-a'
          persistedBeforeRequest: true
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:157:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: merge-unconfirmed on the github path: directive wait on merge-verify, mergeVerified false, the operation UNKNOWN [R2]
ok 12 - acceptance 2: merge-unconfirmed on the github path: directive wait on merge-verify, mergeVerified false, the operation UNKNOWN [R2]
  ---
  duration_ms: 22742.5442
  type: 'test'
  ...
# Subtest: acceptance 3: pr-failed (the retained PR refused): STOP, the operation failed, no ciWait [R1]
not ok 13 - acceptance 3: pr-failed (the retained PR refused): STOP, the operation failed, no ciWait [R1]
  ---
  duration_ms: 10303.3881
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESULTS\\tests\\scenarios\\ci-wait-resume.test.ts:166:1'
  failureType: 'testCodeFailure'
  error: |-
    unclassified ship outcome (exit 1): "scripted pr-failed"
    + actual - expected
    
      [
        'stop',
        'STOP',
        [
          'failed'
        ],
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   }
    -   undefined
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'stop'
    1: 'STOP'
    2:
      0: 'failed'
  actual:
    0: 'stop'
    1: 'STOP'
    2:
      0: 'failed'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:168:10
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:42:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESULTS/tests/scenarios/ci-wait-resume.test.ts:166:109)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..13
# tests 13
# suites 0
# pass 8
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 227703.9826
```
