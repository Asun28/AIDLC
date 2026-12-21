---
id: T0-CARD-ID-COMMENT-CI-2
title: "On a pull request, the `check (ubuntu-latest, 22)` job checks out history depth two and runs `scripts/card-id-comment-ci.ts` after `npm test`, so a new reference in a `src/**/*.ts` comment fails the check (issue 1385, card 2 of 2)"
status: todo
branch: T0-CARD-ID-COMMENT-CI-2
worktree: D:\wt\AIDLC\T0-CARD-ID-COMMENT-CI-2
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-shard.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-ID-COMMENT-CI-2.md
  - specs/tasks/T0-CARD-ID-COMMENT-CI-2.md
dod_command: npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-host-contracts.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-node24.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The first step of the `check` job of `.github/workflows/ci.yml` shall be `actions/checkout@v7` with `fetch-depth: 2`.
  - R2. The `check` job of `ci.yml` shall run `node scripts/card-id-comment-ci.ts` directly after `npm test` only on `pull_request`.
  - R3. The change shall keep each job id, job name, matrix, trigger and permission of `ci.yml`, and leave `templates/` unchanged.
  - R4. The Ship gates paragraph of `docs/OPERATIONS.md` shall state (a) the PR step and job; (b) why checkout depth is two; (c) which added-line references count; (d) `<file>:<line>: <id>` output and exit 1.
  - R5. `changelog.d/T0-CARD-ID-COMMENT-CI-2.md` shall hold one line that states the deliverable.
  - R6. The Ship gates paragraph shall state (e) edited lines count, deletions and pure renames do not; (f) git failures exit 2; (g) no network or secrets, skipped push/merge-group events, and preservation of references on unchanged lines.
acceptance:
  - 1. The new test `T0-CARD-ID-COMMENT-CI-2 acceptance 1` in `tests/surface/ci-shard.test.ts` passes. RED on the base: it fails at its `deepEqual`. [R1] [R2] [dod arm 2]
  - 2. `T1-CI-SHARD acceptance 1` to `4`, `T0-CI-DUCKDB acceptance 1`, `T0-CI-HOST-CONTRACT-EVIDENCE acceptance 2`, `T0-CI-FACTS-TEST`, `T0-CI-NODE-24` and `T0-CI-PERMISSIONS` pass. Replaced code: two assertions of `T1-CI-SHARD` (Design). [R2] [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2]
  - 4. CI evidence: on the card's pull request, the `check (ubuntu-latest, 22)` log shows the new step ran and exited 0. [R1] [R2]
  - 5. Reviewer-verified against the diff: the new paragraph makes all seven statements, R4 (a) to (d) and R6 (e) to (g). [R4] [R6]
  - 6. Reviewer-verified against the diff: the fragment meets R5. `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-CARD-ID-COMMENT-CI
budget: 25
tdd: true
sweep: "On 0bde0716 `.github/workflows/ci.yml` equals the file at 6caeb21e that issue 1385 cites. Tests that pin the `check` job: `tests/surface/ci-shard.test.ts` (checkout equal to the shard checkout, the exact run list, DuckDB third), `ci-host-contracts.test.ts` (`npm test` at step index 5), `ci-facts.test.ts` and `ci-node24.test.ts` (check names), `workflow-permissions.test.ts`. `templates/github/workflows/` holds no copy of `ci.yml`. T1-BASELINE-REPORT (todo) would add a job to `ci.yml` and changes no existing job. Fifteen open cards hold `docs/OPERATIONS.md` (card2/impact.txt); this card adds one paragraph to Ship gates and edits no existing line. T0-OPS-ARCHIVE-REMAINDER-01-2 edits Ship gates two paragraphs further down."
forbid:
  - network
  - "a change to `scripts/`, `src/`, `templates/`, `package.json` or a workflow other than `ci.yml`"
  - "a change to a job of `ci.yml` other than `check`"
non_goals:
  - "the check on push, merge-group or Windows shard runs: the step runs once, in the Linux pull request check"
  - "the check in a downstream repository: `aidlc init` installs no `ci.yml`, and the script is not in the package"
  - "a shallower checkout on push: `fetch-depth: 2` holds for every event of the `check` job; push and merge-group runs fetch history depth two and skip the step"
hygiene: "Prototype on 0bde0716 with the prototypes of T0-CARD-ID-COMMENT-DETECTOR and T0-CARD-ID-COMMENT-CI: 18 changed lines outside the card file (ci.yml 6, ci-shard test 9, docs 2, fragment 1). Budget 25 is 139% of 18. Codex card rounds: see the Decision of T0-CARD-ID-COMMENT-CI."
doc_sync: "docs/OPERATIONS.md, section Ship gates: one new paragraph after the host-contract paragraph. The changelog fragment."
---

# T0-CARD-ID-COMMENT-CI-2

Issue: 1385 (card 2 of 2; T0-CARD-ID-COMMENT-CI is card 1)

## Deliverable
On a pull request, the required `check (ubuntu-latest, 22)` job runs `node scripts/card-id-comment-ci.ts` after `npm test`. A new card, requirement or acceptance reference in a `src/**/*.ts` comment fails the check.

## Decision
Codex's answer A19, "#1385", is the decision; card 1 records it, the split and card round 1. This card holds the CI step, its pins and its doc. In card round 1 Codex accepted `fetch-depth: 2` for every event of `check`, the changed `T1-CI-SHARD acceptance 1` assertion (Design), and the CI evidence of item 4.

## Design
- Checkout: `actions/checkout@v7` with `fetch-depth: 2`. On `pull_request`, history depth two makes the first parent of the merge commit available, so `HEAD^1` resolves. A comment line above it says why.
- Step, after `npm test` and before `npm run build`: `name: no new card, requirement or acceptance id in a src comment`, `if: github.event_name == 'pull_request'`, `run: node scripts/card-id-comment-ci.ts`. It is step index 6. `npm test` stays at index 5, and the doctor step stays last.
- Where it runs: the Linux `check` job, on pull requests only. It reads git objects of the checkout and uses no network and no secret. No new job or check name.
- Replaced code in `tests/surface/ci-shard.test.ts`:
  - `T1-CI-SHARD acceptance 1` compared the shard checkout with the `check` checkout. It now requires `{ uses: <the action of check> }`, since only `check` sets `fetch-depth`. The shard checkout stays exact.
  - `T1-CI-SHARD acceptance 2` lists the run steps of `check` exactly. The list gains `node scripts/card-id-comment-ci.ts` after `npm test`.
- New test `T0-CARD-ID-COMMENT-CI-2 acceptance 1`: steps 0 and 6 of `check` equal the checkout and the step above. With `T1-CI-SHARD acceptance 1`, both checkouts stay pinned exactly.
- Doc: one paragraph in Ship gates, after the host-contract paragraph.

## RED
The RED commit holds the three test changes and no workflow change. The new test and `T1-CI-SHARD acceptance 2` fail at their `deepEqual`. Draft RED (card2/red.txt):

```text
not ok 11 - T1-CI-SHARD acceptance 2 - the job named check (windows-latest, 22) needs the shards, always runs and fails unless they succeeded, and check runs on ubuntu-latest only
Expected values to be strictly deep-equal:
not ok 15 - T0-CARD-ID-COMMENT-CI-2 acceptance 1 - the check job checks out history depth two and runs the card-id comment check after npm test, on pull requests only [R1] [R2]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `.github/workflows/ci.yml` of the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| N1 | no `fetch-depth` | T0-CARD-ID-COMMENT-CI-2 acceptance 1 |
| N2 | no `if` | T0-CARD-ID-COMMENT-CI-2 acceptance 1 |
| N3 | the step before `npm test` | T0-CARD-ID-COMMENT-CI-2 acceptance 1, T1-CI-SHARD acceptance 2, T0-CI-HOST-CONTRACT-EVIDENCE acceptance 2 |
| N4 | `if: github.event_name != 'push'` | T0-CARD-ID-COMMENT-CI-2 acceptance 1 |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype has 18 lines outside this file. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-host-contracts.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-node24.test.ts tests/surface/workflow-permissions.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 6 and 7 pass; on the base, acceptance 1 fails at its `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1385/`: `card2/red.txt` (excerpt) and `card2/red-full.txt`, `card2/green.txt`, `card2/dod.txt`, `mutants.txt` (rows N1 to N4), `card2/proto.diff`, `card2/numstat.txt`, `card2/impact.txt`, `card2/validate.txt`.

## PR summary

### What
The `check (ubuntu-latest, 22)` job checks out history depth two. On a pull request it runs `node scripts/card-id-comment-ci.ts` after `npm test`.

### Why / Intent
Issue 1385 asks CI to stop new card, requirement or acceptance references in `src/**/*.ts` comments. Card 1 added the script; this card runs it.

### How / Behaviour
A new step with `if: github.event_name == 'pull_request'` sits between `npm test` and `npm run build`. The checkout sets `fetch-depth: 2`, so the first parent of the merge commit is present.

### System impact
Only the `check` job of `ci.yml` changes. Job ids, names, matrix, triggers and permissions stay the same.

### Security
The step reads local git objects. It uses no network and no secret.

### Tests and review
`tests/surface/ci-shard.test.ts` pins the checkout and the new step. Four mutants each fail a named test. R3 review runs through the configured gate.

### Risk
Low. A git failure in the step exits 2 and fails the check, which a person can see in the log.

### Ownership
The aidlc maintainers own `ci.yml` and the script.

### Docs
`docs/OPERATIONS.md`, Ship gates, gains one paragraph. The changelog fragment states the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CARD-ID-COMMENT-CI-2 acceptance 1` in DoD; RED at c1b7831b failed at `deepEqual` | pass |
| 2 | `T1-CI-SHARD` 1 to 4, `T0-CI-DUCKDB`, host-contract, facts, node24, permissions tests in DoD | pass |
| 3 | Mutants N1, N2, N4 fail acceptance 1; N3 fails acceptance 1, `T1-CI-SHARD acceptance 2`, `T0-CI-HOST-CONTRACT-EVIDENCE acceptance 2` | pass |
| 4 | CI log of the card PR | pending CI |
| 5 | Reviewer reads the Ship gates paragraph: statements (a) to (g) | pending R3 |
| 6 | `tests/surface/changelog-fragments.test.ts` in DoD | pass |
| 7 | `npm run typecheck` in DoD | pass |
