---
id: T0-CI-MERGE-GROUP
title: "The three workflows that produce the required checks, and the two of them that `aidlc init` installs, run on GitHub merge groups (issue 1215)"
status: merged
branch: T0-CI-MERGE-GROUP
worktree: D:\wt\AIDLC\T0-CI-MERGE-GROUP
allow_paths:
  - .github/workflows/ci.yml
  - .github/workflows/aidlc-ci.yml
  - .github/workflows/security-scanners.yml
  - templates/github/workflows/aidlc-ci.yml
  - templates/github/workflows/security-scanners.yml
  - tests/surface/ci-facts.test.ts
  - tests/surface/ci-shard.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CI-MERGE-GROUP.md
  - specs/tasks/T0-CI-MERGE-GROUP.md
dod_command: npm run typecheck && node --test tests/surface/ci-facts.test.ts tests/surface/ci-shard.test.ts tests/surface/templates.test.ts tests/surface/workflow-permissions.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/install-smoke.test.ts tests/surface/bench.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.github/workflows/ci.yml`, `aidlc-ci.yml` and `security-scanners.yml`, and both copies under `templates/github/workflows/`, shall each run on `merge_group` with `types: [checks_requested]`.
  - R2. The card shall leave every other trigger, job, `if`, `needs` and permission of the workflows, and `github.requiredChecks`, as on main.
  - R3. WHEN a workflow under `.github/workflows` produces a check that `github.requiredChecks` names and lacks the trigger of R1, `ciFactProblems` shall report that workflow.
  - R4. docs/OPERATIONS.md (Ship gates) shall state (a) that the five files of R1 run on `merge_group` `checks_requested`; (b) that a merge queue requiring the checks gets them on the merge group's commit; (c) that the push-only jobs of `ci.yml` are skipped there; (d) that the triggers enable no queue and change no ruleset; (e) this card.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/ci-facts.test.ts`: `T0-CI-FACTS-TEST acceptance 1` finds no problem, `T0-CI-MERGE-GROUP acceptance 1` names each producer whose copy lacks the trigger, and `T0-CI-MERGE-GROUP acceptance 2` finds it in both templates. All three fail on fda8fbbc. [R1] [R3] [dod arm 2]
  - 2. `tests/surface/ci-shard.test.ts`, `T1-CI-SHARD acceptance 3`: the `on` of `ci.yml` deep-equals main's plus the trigger. RED on fda8fbbc. [R1] [R2] [dod arm 2]
  - 3. The typecheck and every other DoD test pass with no line changed, `check:tree` included. [R2] [dod arm 1] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants section fails a test it names. [R1] [R3]
  - 5. Reviewer-verified against the diff: R2, R4 and R5, and that each workflow file gains only the two trigger lines. [R2] [R4] [R5]
depends_on: [T0-INIT-SCANNER-BASE]
budget: 43
tdd: true
sweep: "Main fda8fbbc. `on:` blocks: ci.yml:3-14, aidlc-ci.yml:2-12, security-scanners.yml:3-8; the templates equal their live copies. The four requiredChecks (aidlc.config.json:20-25) come from ci.yml :25 and :78, aidlc-ci.yml :18 and security-scanners.yml :18; agent-evals.yml and docs-check.yml produce none. Push-only jobs: ci.yml :108, :128, :145. Concurrency: ci.yml :21 groups a non-PR run by run id; security-scanners.yml :14 by `github.ref`, unique per merge group."
forbid: [network, credentials]
non_goals:
  - "enabling a merge queue, or a ruleset, branch protection or `requiredChecks` change"
  - "a live queue run: once an owner-authorized queue sandbox exists, a person may check the four names on the merge group's SHA, apart from the PR head; no item waits on it"
  - "`agent-evals.yml`, `docs-check.yml`, and a `branches` filter on `merge_group`"
  - "the `aidlc-ci.yml` push list for a base other than main (issue 1254)"
hygiene: "Issue 1215, from the audit of eb96133a; no comments. No file is in the verify-card-run-writes coverage. Lessons checked (twenty newest, 2026-12-18): T0-EVAL-TRANSCRIPT-FIXTURES (the tests parse the YAML)."
doc_sync: "docs/OPERATIONS.md, Ship gates: one paragraph after the `main required checks` paragraph (:927)."
---

# T0-CI-MERGE-GROUP

Issue: 1215

## Deliverable
A merge queue that requires the four checks gets them on the merge group's commit.

An Actions workflow reports a check there only when it runs on `merge_group`, and on fda8fbbc no producer does.

## Mutants
Each is applied alone to the candidate and restored. M1 to M5 remove the trigger from `ci.yml`, `aidlc-ci.yml`, `security-scanners.yml` and the two templates. M6 makes the `ci.yml` types `[]`. M1 to M3 and M6 fail `T0-CI-FACTS-TEST acceptance 1`; M4 and M5 fail `T0-CI-MERGE-GROUP acceptance 2`.

## Shared hunks
T0-INIT-SCANNER-BASE (issue 1214), after T0-INIT-PRESERVE-EVAL-SUITE (issue 1213), runs first. Its init rewrites only the template's `branches: [main]` lines, so the new trigger, which has no `branches` list, passes through. Hunks on fda8fbbc:
- each workflow file: two lines in its `on:` block.
- tests/surface/ci-facts.test.ts :15-18, :37-39 and the end; ci-shard.test.ts :81.
- docs/OPERATIONS.md: one paragraph after :927. Issue 1214's paragraph goes after :79.

The 1213, 1214 and 1215 prototypes apply in that order without conflict, and the three DoDs pass on the result. The OPERATIONS hunks of the 1211, 1212 and 1222 prototypes still apply on it. Issue 1216 follows in `ci.yml` jobs and ci-shard.test.ts acceptance 1.

## Size estimate
The card PR, run records included, stays within the issue's 99-line cap. The prototype changes 40 lines, and `budget: 43` leaves 56 lines for run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-facts.test.ts tests/surface/ci-shard.test.ts tests/surface/templates.test.ts tests/surface/workflow-permissions.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/install-smoke.test.ts tests/surface/bench.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on fda8fbbc items 1 and 2 fail.
