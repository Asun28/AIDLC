---
id: T0-CI-NODE-24-WINDOWS
title: "CI runs the suite on Windows with Node 24 on pushes to main, in four shards that are not required checks (issue 781, CI coverage)"
status: merged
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
