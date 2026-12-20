---
id: T0-CI-HOST-CONTRACT-EVIDENCE
title: "The required Ubuntu check job fails a host-contract test that would skip, and elsewhere its skip names the platform and the reason (issue 1110)"
status: todo
branch: T0-CI-HOST-CONTRACT-EVIDENCE
worktree: D:\wt\AIDLC\T0-CI-HOST-CONTRACT-EVIDENCE
allow_paths:
  - .github/workflows/ci.yml
  - tests/infra/helpers.ts
  - tests/infra/journal.test.ts
  - tests/infra/stray-processes.test.ts
  - tests/surface/ci-host-contracts.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CI-HOST-CONTRACT-EVIDENCE.md
  - specs/tasks/T0-CI-HOST-CONTRACT-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/ci-host-contracts.test.ts tests/infra/journal.test.ts tests/infra/stray-processes.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/ci-facts.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `skipHostContract` of `tests/infra/helpers.ts` runs and its environment sets `AIDLC_REQUIRE_HOST_CONTRACTS` to `1`, it shall fail the test with `AIDLC_REQUIRE_HOST_CONTRACTS=1: this host contract must run, not skip (<platform>: <reason>)` and skip nothing.
  - R2. WHEN `skipHostContract` runs and that variable is unset or holds another value, it shall skip the test with the message `<process.platform>: <reason>`.
  - R3. In the parsed workflows of `.github/workflows/`, aliases resolved, the `env` of the `npm test` step of the `ci.yml` `check` job shall be the only mapping that sets `AIDLC_REQUIRE_HOST_CONTRACTS`, with the value `1`.
  - R4. No workflow text other than that `env` mapping shall name `AIDLC_REQUIRE_HOST_CONTRACTS`, so no `$GITHUB_ENV` write or expression names it literally; a name built at run time is out of scope.
  - R5. WHEN the real process-listing test of `stray-processes.test.ts` or the EACCES journal test of `journal.test.ts` meets its present skip condition, the test shall call `skipHostContract` with its present reason.
  - R6. docs/OPERATIONS.md (Ship gates) shall state (a) the two R5 contracts; (b) the required `check (ubuntu-latest, 22)` job runs them; (c) its `npm test` step sets the variable; (d) there a skip fails; (e) elsewhere it names the platform and the reason; (f) this card.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/ci-host-contracts.test.ts` acceptance 1: unset and `0` skip with `<platform>: no listing`; `1` throws the R1 message and adds no skip. RED on 822ffe55. [R1] [R2] [dod arm 2]
  - 2. Same file, acceptance 2: every key of the parsed workflows that is the variable is `ci.yml/jobs/check/steps/5/env`, value `1`; that step deep-equals `{ run: 'npm test', env: { AIDLC_REQUIRE_HOST_CONTRACTS: '1' } }`; the raw texts name it once. RED on 822ffe55. [R3] [R4] [dod arm 2]
  - 3. In the DoD on Windows the listing test runs and passes, and the EACCES test is skipped as `win32: Windows has no POSIX mode bits, so a directory mode cannot hide a journal`. [R2] [R5] [dod arm 2]
  - 4. Attempt evidence, wiring runs: on Windows the EACCES test fails at `1`; on Linux run as darwin with an empty PATH, the listing test skips as `darwin: <reason>` unset and fails at `1`. Recorded on the candidate. [R1] [R2] [R5]
  - 5. The typecheck and every other DoD test pass, `check:tree` included, and CI `check (ubuntu-latest, 22)` passes on the candidate with the variable set. [R3] [R5] [dod arm 1] [dod arm 2]
  - 6. Attempt evidence: each mutant of the Guard sweep section fails the item it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Reviewer-verified against the diff: R5 keeps each skip condition and reason, R6, R7, and no job, step or required check name changes. [R5] [R6] [R7]
depends_on: []
budget: 60
tdd: true
sweep: "On 822ffe55 `git grep -n 't.skip(\\|skip: noModes' -- tests/infra/journal.test.ts tests/infra/stray-processes.test.ts` finds the two R5 skips (:209, :574) and three scripted-runner rows of stray-processes.test.ts (:521, :534, :547). `git grep -ln 'workflows/ci.yml' -- tests` finds seven readers of ci.yml; five are in the DoD. `bench` and `install-smoke` read other jobs."
forbid: [network]
non_goals:
  - "every other skip of the suite, among them the three scripted-runner rows of stray-processes.test.ts: they keep their skips"
  - "a CI summary of skip reasons beyond the spec reporter line `npm test` prints, and the variable on any other job"
hygiene: "No file is in the verify-card-run-writes coverage. The RED commit holds the new test file only. On 822ffe55 it fails at module load, on the missing export, before either test runs. With the helper added and ci.yml unchanged from main, acceptance 2 fails on its first assertion. Item 4 on Linux (WSL Ubuntu): `node --import <a file outside the worktree that sets process.platform to darwin>`, PATH an empty directory. Windows gives exit -4058, not -2, so it cannot reach that skip."
doc_sync: "docs/OPERATIONS.md, Ship gates: one paragraph after the merge_group paragraph (:949 on 822ffe55)."
---

# T0-CI-HOST-CONTRACT-EVIDENCE

Issue: 1110

## Deliverable
The required `check (ubuntu-latest, 22)` job fails a host-contract test that would skip there. `skipHostContract` in `tests/infra/helpers.ts` fails the test where `AIDLC_REQUIRE_HOST_CONTRACTS` is `1`. Elsewhere it skips the test with the platform and the reason. The `npm test` step of the `check` job sets the variable.

## Decision
The owner kept item 2 of issue 1110 open on 2026-12-18. FINAL-REPORT.md carried it as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues. Codex's solution for #1110 is the decision: the required Ubuntu job is the execution platform, and a would-be skip fails there. Required check names stay.

## Shared hunks
On 822ffe55: ci.yml :50; helpers.ts after :168; journal.test.ts :8 and :209; stray-processes.test.ts :14 and :574; OPERATIONS.md after :949. `aidlc cards impact --worktree` lists T1-BASELINE-REPORT, which adds a new ci.yml job, and T0-DONE-LESSON-GUIDANCE, which changes OPERATIONS.md near :1024.

## Guard sweep
m1 the helper ignores the variable; m2 any set value fails; m3 the message drops the platform; m4 the helper skips before it asserts: each fails item 1. m5 value `0`; m6 env on the job; m7 the variable also on the Windows shard test step; m10 the step env anchored (`&host`) and reused on the `check-node24` job (`env: *host`); m11 a `$GITHUB_ENV` write of the variable in another job: each fails item 2. m8 the EACCES test back to `{ skip: noModes }`; m9 the listing test back to `t.skip`: each fails item 4, since its wiring run at `1` then passes. Each failed its item in the prototype.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 54 lines; that leaves 45 for run records. The model card T0-INIT-AIDLC-CI-BASE wrote 41 at merge 84d28bee. Keep the PR summary short before cutting evidence. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-host-contracts.test.ts tests/infra/journal.test.ts tests/infra/stray-processes.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/ci-facts.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 5 pass; on 822ffe55 items 1 and 2 fail.

## PR summary
### What
The required `check (ubuntu-latest, 22)` job now fails the real process-listing test or the EACCES journal test where either would skip. Elsewhere a skip reads `<platform>: <reason>`.
### Why / Intent
Issue 1110: a host contract could skip on every runner, and CI stayed green. New required check names were not taken: they would need ruleset changes.
### How / Behaviour
`skipHostContract` in `tests/infra/helpers.ts` asserts `AIDLC_REQUIRE_HOST_CONTRACTS` is not `1`, then skips. The two tests skip only through it, with the same conditions and reasons. The `npm test` step of the `check` job sets the variable.
### System impact
Only that test step changes. No job, step or check name changes.
CLI/API/state compatibility: Not applicable: test code and CI only.
Performance and resource lifetime: Not applicable: no new process or file.
Concurrency and locking: Not applicable: no lock or shared state.
### Security
Permissions and trust boundaries: Not applicable: workflow permissions do not change.
Untrusted input: one environment variable; only the value `1` changes behaviour.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/surface/ci-host-contracts.test.ts` checks the helper on three values and that only the `check` job's `npm test` step sets the variable.
Failure cases: value `0`, a job-level env, an alias, a `$GITHUB_ENV` write and the Windows shard step each fail it.
Evidence and verification limits: DoD passed on Windows 11, Node 22. The darwin and Linux runs used WSL Ubuntu, Node 24.
### Risk
Low: a skip on the Ubuntu job becomes a failure with a named reason.
Failure and detection: the job fails with `AIDLC_REQUIRE_HOST_CONTRACTS=1: this host contract must run, not skip (...)`.
Rollback and state recovery: revert the commit. No state is left.
### Ownership
Card T0-CI-HOST-CONTRACT-EVIDENCE, goal g-20261220074132-ddea8a, issue 1110.
### Docs
docs/OPERATIONS.md, Ship gates, one paragraph, and the changelog fragment.

## Attempt evidence
RED: commit 58859919; the new test file fails at load on the missing `REQUIRE_HOST_CONTRACTS` export. With the helper only, acceptance 2 fails on its first assertion.
Behavioural RED (R3 decision 1): 58859919 plus a stub helper with the base behaviour, `t.skip(reason)` only, fails acceptance 1 at `assert.throws` (`Missing expected exception`) and acceptance 2 too.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | `ci-host-contracts.test.ts` acceptance 1, 2 | pass |
| 3 | DoD: listing test ok; EACCES test `# SKIP win32: Windows has no POSIX mode bits, ...` | pass |
| 4 | code 5ac05938: Windows EACCES test exit 1 at `1`; WSL as darwin, empty PATH: skip `darwin: process listing executable unavailable on this host` unset, exit 1 at `1`; real Linux at `1`: both run, exit 0 | pass |
| 5 | the DoD; CI on the candidate | pass; CI pending |
| 6 | code 5ac05938: m1-m4 fail item 1; m5-m7, m10, m11 item 2; m8, m9 item 4 | pass |
| 7 | diff | reviewer |
