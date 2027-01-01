---
id: T0-RELEASE-WEEKLY
title: "A weekly workflow opens the release pull request, and its merge creates the tag and the GitHub release"
status: in-review
branch: T0-RELEASE-WEEKLY
worktree: D:\wt\AIDLC\T0-RELEASE-WEEKLY
allow_paths:
  - .github/workflows/release.yml
  - tests/surface/release-workflow.test.ts
  - tests/surface/workflow-permissions.test.ts
  - docs/OPERATIONS.md
  - docs/archive/operations-inventory.md
  - changelog.d/T0-RELEASE-WEEKLY.md
  - specs/tasks/T0-RELEASE-WEEKLY.md
dod_command: npm run typecheck && node --test tests/surface/release-workflow.test.ts tests/surface/workflow-permissions.test.ts tests/surface/workflow-action-commits.test.ts tests/surface/time-limits.test.ts tests/surface/ci-node24.test.ts tests/surface/changelog-fragments.test.ts tests/surface/ops-archive-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each Monday at 06:17 in Pacific/Auckland the workflow shall open one release pull request, unless no card is new or a release pull request is open.
  - R2. A manual start shall write the digest to the run summary and open no pull request, unless `dry_run` is off.
  - R3. WHEN a push to main changes the version to one with a digest and no release, the workflow shall create its tag and GitHub release on that commit, after each check of `github.requiredChecks` succeeded there.
  - R4. IF a required check fails or its result cannot be read, THEN the workflow shall create no release.
  - R5. Each job shall hold only the permissions of acceptance 2, and only its last step shall get the token. No script shall hold an expression, and no secret shall be used.
  - R6. `docs/OPERATIONS.md` shall state (a) the schedule, (b) the steps of the owner in the pull request, (c) the meaning of a pre-release and (d) the settings to turn on.
acceptance:
  - "1. tests/surface/release-workflow.test.ts :: `T0-RELEASE-WEEKLY acceptance 1` [R1] [R2] [dod arm 2]"
  - "2. The same file :: `T0-RELEASE-WEEKLY acceptance 2` [R5] [dod arm 2]"
  - "3. The same file :: `T0-RELEASE-WEEKLY acceptance 3` [R3] [R4] [dod arm 2]"
  - "4. tests/surface/workflow-permissions.test.ts passes. It refuses every write permission on main, so the owner decides on an exception for the two jobs of release.yml. [R5] [dod arm 2]"
  - "5. Reviewer-verified against the diff: the four statements of R6. [R6]"
depends_on: [T0-RELEASE-DIGEST]
budget: 200
tdd: true
sweep: "`git grep -ln workflows -- tests src` on 5ab6c8c6: 25 files; those that read every workflow file are in the DoD"
forbid:
  - "a push to main, and a secret or a token of a person"
  - "a change of another workflow"
non_goals:
  - "a merge without the owner"
  - "a template of the downstream workflow for `aidlc init`"
  - "a tag for 0.1.0 and 0.2.0 (issue 1561)"
doc_sync: "none after merge"
---

# T0-RELEASE-WEEKLY

Issue: 1561 asks for tags of the first two releases and names a workflow as option B. This card releases from the next version on.

## Deliverable
Each week the owner gets one pull request that is a release. The owner checks README.md and the digest and merges it, and GitHub tells the people who watch releases.

## Attempt evidence
Written in a cloud session. Its scripts ran there against a local remote and a stand-in for `gh`. The workflow itself has not run on GitHub. No RED receipt, no DoD receipt and no R3 is recorded.
