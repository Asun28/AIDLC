---
id: T0-CI-NODE-24
title: "T0-CI-NODE-24: CI runs the suite on Node 24 on pushes, as a check that is not required"
status: merged
branch: T0-CI-NODE-24
worktree: D:\wt\AIDLC\T0-CI-NODE-24
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-node24.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CI-NODE-24.md
  - specs/tasks/T0-CI-NODE-24.md
dod_command: npm run typecheck && node --test tests/surface/ci-node24.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-shard.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.github/workflows/ci.yml` shall hold the job of section Job, after the `check-macos` job.
  - R2. Every other job of `.github/workflows/ci.yml`, the other workflows and `package.json` `engines` shall stay as on main.
  - R3. `aidlc.config.json` `github.requiredChecks` shall stay the four checks of main.
  - R4. `docs/OPERATIONS.md` shall state the statements of section Docs.
  - R5. `changelog.d/T0-CI-NODE-24.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/ci-node24.test.ts`, new test `T0-CI-NODE-24 acceptance 1`: the parsed `check-node24` job deep-equals the job of section Job, and it is the last job of `ci.yml`. RED on main. [R1] [dod arm 2]
  - 2. Same file, new test `T0-CI-NODE-24 acceptance 2`: `requiredChecks` deep-equals the four names of main, `engines.node` is `>=22.18.0`, and no job other than `check-node24` sets a Node version other than 22. It passes on main and after. [R2] [R3] [dod arm 2]
  - 3. Every other test of the DoD passes with no line changed. `ci-facts.test.ts` acceptance 1 still finds each required check. Reviewer-verified against the diff: no other job, workflow or `package.json` line changes. [R2] [R3] [dod arm 2] [dod arm 3]
  - 4. CI evidence, after the merge. The first push run of `check (ubuntu-latest, 24)` on main has a run id and a conclusion. The session that runs CLOSE records both in Attempt evidence. Each failing test of that run becomes a follow-up issue. [R1]
  - 5. Doc text (reviewer-verified against the diff): the sentences of section Docs make statements (a) to (c). [R4]
  - 6. The fragment of R5 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R5] [dod arm 2]
depends_on: []
budget: 70
tdd: true
sweep: "Main d8b68057; the cited lines are the same as at 8613d202. ci.yml: `check` :25-52 (matrix `node: [22]` :31), `check-windows-shard` :56 (node 22 :66), `check-windows` :78 (name `check (windows-latest, 22)`), `bench` :91 (:97), `install-smoke` :106 (push only :107, :119), `check-macos` :126-138 (push only :127, `continue-on-error` :129, node 22 :134). agent-evals.yml, aidlc-ci.yml and docs-check.yml set `node-version: '22'`; so do the templates under `templates/github/workflows/`. package.json :7-9 `engines.node` `>=22.18.0`. aidlc.config.json :20-25 `requiredChecks`. `docs/OPERATIONS.md:841` (Ship gates) and `src/delivery/github-ship.ts:621-630`: a check that is not required may be skipped or neutral, but a failed one stops the ship. Hence push only, as `check-macos` (T1-CI-MACOS). :843 names the four required checks of the ruleset. review-release.test.ts :801 and review-resolve.test.ts :997 pin the end of Ship gates, so the sentences go inside :843. Readers of ci.yml: ci-facts.test.ts (checkNames :21-25, acceptance 1-2), ci-macos.test.ts :16-41, ci-shard.test.ts :42-75, install-smoke.test.ts :144-153, workflow-permissions.test.ts, bench.test.ts :233-243, init-base-ci.test.ts acceptance 4 :386, review-bench.test.ts acceptance 7 :419."
forbid: [credentials]
non_goals:
  - "a change of a ruleset or of `github.requiredChecks`: making `check (ubuntu-latest, 24)` required on 2027-03-01 is an owner action on the ruleset `main required checks`"
  - "text for the Support dates row of issue 783, added only here: 'By 2027-03-01, a card runs `check (ubuntu-latest, 24)` on pull requests without `continue-on-error`. It adds the name to `github.requiredChecks`. Then the owner adds it to the ruleset `main required checks`.'"
  - "Node 24 in the Windows shards, macOS, `bench`, `install-smoke`, the other workflows or the templates under `templates/github/workflows/`"
  - "a change of `engines.node`: Node 22 stays supported until its end of life on 2027-04-30"
  - "Node 26, and DuckDB in the Node 24 job: its 25 outcome view tests skip there"
hygiene: "Issue 781, owner decision in session 2026-12-08: add a Node 24 job now, not required; Node 22 stays supported until 2027-04-30. The issue's 'Not claimed' says no test ran on Node 24; item 4 records the first run. Lessons checked (twenty newest, 2026-12-08): T0-TMPDIR-CANONICAL (read the platforms in ci.yml before a card names what CI tests)."
doc_sync: docs/OPERATIONS.md
---

# T0-CI-NODE-24

## Deliverable
Each push to main that runs the `ci` workflow runs the typecheck, the suite and the build on Node 24.

The job is not a required check. The card is from issue 781.

## Job
The job id is `check-node24`. A comment above it says it runs on pushes only and is not required, as `check-macos`.

```yaml
  check-node24:
    name: check (ubuntu-latest, 24)
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    continue-on-error: true
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

The name follows the check naming of the `check` job, so a later card can make it required without a rename.

## Docs
Sentences at the end of the `main required checks` paragraph of `docs/OPERATIONS.md`, Ship gates, state:
- (a) the `check (ubuntu-latest, 24)` job runs the typecheck, the suite and the build on Node 24 on pushes only, and continues on error;
- (b) it is not a required check and runs on no pull request, because a failed check on a pull request head stops the ship;
- (c) Node 22 stays the `engines.node` floor and the version of every other job until its end of life on 2027-04-30.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-node24.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-shard.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after; item 2 and every other DoD test pass before and after.

## PR summary

### What
A new CI job, `check (ubuntu-latest, 24)`, runs the typecheck, the suite and the build on Node 24. It runs on each push to main that runs `ci`. It is not a required check.

### Why / Intent
Issue 781. Node 22 ends on 2027-04-30, and no test of this repository had run on Node 24.

### How / Behaviour
One job in `.github/workflows/ci.yml`, push only, with `continue-on-error`, as the macOS job. No other job, workflow or template changes.

### System impact
CLI/API/state compatibility: Not applicable: CI only.
Performance and resource lifetime: one more Linux job per `ci` run on a push to main.
Concurrency and locking: Not applicable.

### Security
Permissions and trust boundaries: the job runs with the workflow's `contents: read` token and no secret.
Untrusted input: Not applicable.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
`tests/surface/ci-node24.test.ts` pins the job and guards the required checks, `engines` and the Node 22 jobs.

### Risk
Low. A failure on Node 24 shows as a red job on main and blocks no ship.
Rollback and state recovery: revert the commit.

### Ownership
Card T0-CI-NODE-24, issue 781.

### Docs
`docs/OPERATIONS.md` Ship gates, the `main required checks` paragraph.

## Attempt evidence
RED on main f5d30e7c: `node --test tests/surface/ci-node24.test.ts` exit 1, acceptance 1 `not ok` (no `check-node24` job), acceptance 2 `ok`.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ci-node24.test.ts` T0-CI-NODE-24 acceptance 1 | RED on main f5d30e7c; pass on the candidate |
| 2 | `tests/surface/ci-node24.test.ts` T0-CI-NODE-24 acceptance 2 | pass on main and on the candidate |
| 3 | DoD arms 2 and 3: ci-facts, ci-macos, ci-shard, install-smoke, workflow-permissions, bench, changelog-fragments, review-bench acceptance 7, init-base-ci acceptance 4; diff touches only `check-node24` in `ci.yml` | DoD exit 0: typecheck tree 261/261, arm 2 34/34, arm 3 2/2 pass |
| 4 | First push run of `check (ubuntu-latest, 24)` on main after the merge | Run 48041203908 (job 147390679900) on merge 49e461b0, conclusion `failure`: typecheck passed, `npm test` 7773 pass, 5 fail, 55 skipped. Follow-up issues: 919 (four hook-cwd-fail-closed tests, Node 24 uv_cwd error wording), 920 (web-devtools allow-url F1 row xn--zz) |
| 5 | `docs/OPERATIONS.md` Ship gates, end of the `main required checks` paragraph: statements (a), (b), (c) | Reviewer-verified against the diff |
| 6 | `changelog.d/T0-CI-NODE-24.md`; `tests/surface/changelog-fragments.test.ts` | pass |
