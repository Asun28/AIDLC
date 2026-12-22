---
id: T0-CI-NODE-24-WINDOWS
title: "CI runs the suite on Windows with Node 24 on pushes to main, in four shards that are not required checks (issue 781, CI coverage)"
status: todo
branch: T0-CI-NODE-24-WINDOWS
worktree: D:\wt\AIDLC\T0-CI-NODE-24-WINDOWS
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-node24.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CI-NODE-24-WINDOWS.md
  - specs/tasks/T0-CI-NODE-24-WINDOWS.md
dod_command: npm run typecheck && node --test tests/surface/ci-node24.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-host-contracts.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.github/workflows/ci.yml` shall hold the job of section Job between the `check-macos` and `check-node24` jobs.
  - R2. Every other job and workflow, `github.requiredChecks` and `engines.node` shall stay as on main.
  - R3. The `main required checks` paragraph of `docs/OPERATIONS.md` shall state (a) that `check-windows-node24-shard` runs the steps of `check (ubuntu-latest, 24)` on Windows with Node 24, on pushes to main only; (b) that it continues on error and is not a required check; (c) that it has four shards, and shard 1 alone runs the typecheck; (d) that Node 22 stays the version of every other job.
  - R4. `changelog.d/T0-CI-NODE-24-WINDOWS.md` shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/ci-node24.test.ts` :: `T0-CI-NODE-24-WINDOWS acceptance 1`, a new test: the parsed job deep-equals the job of section Job. RED on the base. [R1] [dod arm 2]
  - 2. Same file :: `T0-CI-NODE-24 acceptance 2` passes with its one skipped job id made two, `check-node24` and `check-windows-node24-shard`. This weakens nothing: item 1 pins the added job whole, Node 24 included, and every other job that sets a Node version must still set 22. [R2] [dod arm 2]
  - 3. Every other DoD test passes with no line changed. `T0-CI-NODE-24 acceptance 1`, which says `check-node24` is the last job, is one of them. [R1] [R2] [dod arm 1] [dod arm 2]
  - 4. Reviewer-verified against the diff: the job's place after `check-macos` and its comment, and R2, R3 and R4. [R1] [R2] [R3] [R4]
  - 5. CI evidence, recorded by the session that runs CLOSE: the job is skipped on the card's pull request. The first push run on main has a run id, a conclusion and a conclusion for each shard. Each failing test becomes a follow-up issue. A failed shard does not fail this card. [R1]
depends_on: []
budget: 55
tdd: true
sweep: "Main 24e04a90. Readers of ci.yml that name a Node version, a job order or the Windows jobs: ci-node24, ci-shard, ci-macos and ci-facts. bench acceptance 5 and install-smoke acceptance 6 read one other job each. `src/delivery/github-ship.ts:676` accepts a skipped check that is not required, and a failed one stops the ship: hence no pull request. No test pins the changed paragraph (docs/OPERATIONS.md:979)."
forbid: [credentials]
non_goals:
  - "a required check, a ruleset change, or a run on pull requests: the activation card and the owner, by 2027-03-01"
  - "an aggregate job named `check (windows-latest, 24)`: the activation card adds it when it needs one name"
  - "`engines.node`, the templates, the other workflows and Node 26"
  - "a fix of a test that fails on Windows with Node 24: item 5 makes it an issue"
doc_sync: "docs/OPERATIONS.md, Ship gates, the `main required checks` paragraph."
---

# T0-CI-NODE-24-WINDOWS

Issue: 781

## Deliverable
Each push to main that runs the `ci` workflow runs the typecheck, the suite and the build on Windows with Node 24.

The owner's decision of 2026-12-20 keeps 2027-03-01 for the required Node 24 check. It asks for full check and build results on both operating systems first. Only Ubuntu gives them now.

## Job
A comment above the job says that it runs on pushes to main only, is not required and continues on error, and that each failure becomes a follow-up issue.

```yaml
  check-windows-node24-shard:
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: windows-latest
    continue-on-error: true
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - if: matrix.shard == 1
        run: npm run typecheck
      - run: node --test --test-reporter=spec --test-shard=${{ matrix.shard }}/4 "tests/**/*.test.ts"
      - run: npm run build
```

The condition names main because the push trigger of `ci.yml` also names master. The trigger and the conditions of the other push-only jobs stay.

These are the steps of `check-windows-shard` without its doctor step. Every shard builds, so one failed shard does not hide the build result.

## What only CI proves
No local run proves that the suite passes on a GitHub Windows runner with Node 24, or how long a shard takes. Item 5 records the result.

## Cost
A push uses about 46 more Windows runner minutes: the four Node 22 shards took 42 to 52 minutes in total over 40 push runs. The repository is public, so standard runners are free.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-node24.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-host-contracts.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after the change; items 2 and 3 pass before and after.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ci-node24.test.ts` :: `T0-CI-NODE-24-WINDOWS acceptance 1` | Fails on RED commit 29c5ba9e, where the job is undefined. Passes with the job. |
| 2 | Same file :: `T0-CI-NODE-24 acceptance 2` | Passes. It skips only the two Node 24 job ids. |
| 3 | The other tests of the DoD command, `T0-CI-NODE-24 acceptance 1` included | The typecheck passes and 25 of 25 tests pass. No line of another test changed. |
| 4 | The diff of `ci.yml`, `docs/OPERATIONS.md` and the changelog entry | The job and its comment are between `check-macos` and `check-node24`. The documents state R3 (a) to (d) and R4. |
| 5 | The pull request checks and the first push run on main | Open until the merge. The session that runs CLOSE records it on issue 781. |

Guard sweep: each changed form ran alone against `ci-node24.test.ts` and `ci-facts.test.ts`, and the file was then restored.

| Guard | Changed form | Failed test |
|---|---|---|
| Job `if` | removed; or without the main condition | `T0-CI-NODE-24-WINDOWS acceptance 1` |
| `continue-on-error` | removed | `T0-CI-NODE-24-WINDOWS acceptance 1` |
| Shard list | three shards of four | `T0-CI-NODE-24-WINDOWS acceptance 1` |
| Shard option before the pattern | after the pattern | `T0-CI-NODE-24-WINDOWS acceptance 1` |
| Shard 1 typecheck step | removed | `T0-CI-NODE-24-WINDOWS acceptance 1` |
| Test skip of two job ids | `check-windows-shard` set to Node 24 | `T0-CI-NODE-24 acceptance 2` |

## PR summary

### What
Each push to main that runs the `ci` workflow now also tests Windows with Node 24. The new job `check-windows-node24-shard` runs the typecheck, the suite and the build.

### Why / Intent
Issue 781 plans a required Node 24 check for 2027-03-01. The owner asked for results on both operating systems first, and only Ubuntu gives them now. A run on pull requests was not chosen, because a failed check on a pull request stops the ship.

### How / Behaviour
The job has four shards, as the Node 22 Windows job has. Shard 1 alone runs the typecheck, and each shard runs the build. Read `ci.yml` first, then the test, then the documents.

### System impact
The job adds a result to push runs on main. It changes no other job.
CLI/API/state compatibility: Not applicable: no command, configuration key or record changes.
Performance and resource lifetime: a push uses about 46 more Windows runner minutes. This is an estimate from the Node 22 shards. The repository is public, so standard runners are free.
Concurrency and locking: Not applicable: each push run has its own concurrency group, and the job shares no state.

### Security
Permissions and trust boundaries: the job has the workflow permission `contents: read` and runs only code that is on main.
Untrusted input: Not applicable: the job reads no new input.
Secrets and personal data: the job reads no secret.
Dependency changes: none.

### Tests and review
A new test compares the whole parsed job with the job of the card. The Node 22 test of all other jobs now skips two job ids, not one.
Failure cases: a missing push or main condition, a missing shard and a missing `continue-on-error` each fail the new test.
Evidence and verification limits: the card's DoD command passes on Windows. Not verified: the suite on a GitHub Windows runner with Node 24. The first push run after the merge shows that result.

### Risk
Low: the job is not a required check and does not run on pull requests.
Failure and detection: a failed shard shows on its own job. The run can still show success, because the job continues on error.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-CI-NODE-24-WINDOWS, goal g-20261222203017-d5d8d4, issue 781.

### Docs
`docs/OPERATIONS.md`, Ship gates, and `changelog.d/T0-CI-NODE-24-WINDOWS.md`.
