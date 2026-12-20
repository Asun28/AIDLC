---
id: T0-INIT-AIDLC-CI-BASE
title: "`aidlc init` adds a base other than `main` or `master` to the push branch list of `aidlc-ci.yml` (issue 1254)"
status: todo
branch: T0-INIT-AIDLC-CI-BASE
worktree: D:\wt\AIDLC\T0-INIT-AIDLC-CI-BASE
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-base-ci.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-AIDLC-CI-BASE.md
  - specs/tasks/T0-INIT-AIDLC-CI-BASE.md
dod_command: npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the base that `aidlc init` reads for the config is neither `main` nor `master`, and neither R3 nor R4 applies, init shall write `aidlc-ci.yml` with that base quoted after `main, master` in the `push` branch list, and no other change.
  - R2. WHEN that base is `main` or `master`, or no base is read, and neither R3 nor R4 applies, `aidlc init` shall write `aidlc-ci.yml` with the template's bytes.
  - R3. WHILE a Node-workflow skip reason applies (cards T1-INIT-BASE-CI, T0-INIT-CI-DEPENDENCY), `aidlc init` shall skip `aidlc-ci.yml` with that reason, whatever the base.
  - R4. WHEN `aidlc-ci.yml` exists and `--force` is not set, `aidlc init` shall keep its bytes and list it in `skipped`.
  - R5. WHEN `--dry-run` is set and neither R3 nor R4 applies, `aidlc init` shall list `aidlc-ci.yml` in `created` and write no file.
  - R6. docs/OPERATIONS.md (Setup) shall state (a) init adds a base other than `main` or `master`, quoted, to the `push` list of `aidlc-ci.yml`; (b) otherwise the file keeps the template's bytes; (c) every pull request already runs it; (d) this card.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/init-base-ci.test.ts`, `T0-INIT-AIDLC-CI-BASE` acceptance 1: on develop, `release/2.0` (remote default) and `1.10` (a number unless quoted), the parsed workflow equals the parsed template with push list `[main, master, <base>]`. RED on fc975abd. [R1] [dod arm 2]
  - 2. Same describe, acceptance 2: on main, on master, and with no repository, the workflow keeps the template bytes. [R2] [dod arm 2]
  - 3. `T0-INIT-SCANNER-BASE` acceptance 1, unchanged: on develop, `release/2.0` and `1.10`, a target holding `build.gradle` gets `security-scanners.yml` as its only workflow. [R3] [dod arm 2]
  - 4. `T0-INIT-AIDLC-CI-BASE` acceptance 3: on develop a held workflow keeps its bytes and is listed in `skipped`; a dry run reports it created and writes none. [R4] [R5] [dod arm 2]
  - 5. The typecheck and every other DoD test pass, `check:tree` included. [R3] [R4] [dod arm 1] [dod arm 2]
  - 6. Attempt evidence: each mutant fails item 1, 2, 3 or 4: skip after the rewrite; aidlc-ci list `[main]`; no listed-base check; base unquoted; empty base rendered; `replace`; `force` write; no aidlc-ci entry. [R1] [R2] [R3] [R4]
  - 7. Reviewer-verified against the diff: R6, R7, the base read once before the first write, and no template change. [R1] [R6] [R7]
depends_on: []
budget: 55
tdd: true
diagnosis:
  root_cause: "On fc975abd init.ts:192 renders the base into `security-scanners.yml` only; :195 copies `aidlc-ci.yml`, whose push list is `[main, master]`. A push to `develop` runs no aidlc CI."
  same_class: "`git grep -n 'branches:' fc975abd -- templates/github/workflows` finds only these two files. `agent-evals.yml` filters by path; `aidlc-ci.yml` `pull_request` names no branch."
forbid: [network]
non_goals:
  - "the `base` of an existing `aidlc.config.json`, as in T0-INIT-SCANNER-BASE"
  - "a template change, the `pull_request` and `merge_group` triggers, `agent-evals.yml`, and the settings and hook merge"
hygiene: "No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md, Setup: one paragraph after line 81. The pinned line 19 stays."
---

# T0-INIT-AIDLC-CI-BASE

Issue: 1254

## Deliverable
A push to a base other than `main` or `master` runs aidlc CI. `BASE_WORKFLOWS` replaces `SCANNER_WORKFLOW` and maps each workflow to the branches its lists hold; the Node-workflow skip is tested first.

## Shared hunks
On fc975abd: init.ts :45-46, :166 and :190-193; one describe at the end of the test file; one OPERATIONS.md paragraph after :81. `aidlc cards impact --worktree` lists no open card on init.ts or the test. T0-ARC-MISSING-MERGED-DEPENDENCY changes OPERATIONS.md near :239; the card of issue 1257 changes the check-run docs.

## Size estimate
The issue names no cap, so the card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 49 lines. That leaves 50 lines for run records, or 44 at the budget of 55; recent card PRs wrote 30 to 51. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on fc975abd item 1 fails.

## PR summary
### What
`aidlc init` on a base such as `develop` now writes `aidlc-ci.yml` with `push: branches: [main, master, "develop"]`, so a push to that base runs aidlc CI.
### Why / Intent
Issue 1254: init rendered the base into `security-scanners.yml` only. A template change was not taken: the template stays generic.
### How / Behaviour
`BASE_WORKFLOWS` in `src/scaffold/init.ts` maps each workflow to the branches its lists hold. `copyTree` appends a base outside that list, quoted. The Node-workflow skip runs first.
### System impact
On `main` or `master`, or with no base read, the file keeps the template's bytes.
CLI/API/state compatibility: Not applicable: no command, option, key or stored record changes.
Performance and resource lifetime: Not applicable: the base is read once, as before.
Concurrency and locking: Not applicable: no lock or shared state.
### Security
Permissions and trust boundaries: Not applicable: init writes the same files.
Untrusted input: the branch name; `JSON.stringify` quotes it as a YAML string.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
A new describe in `tests/surface/init-base-ci.test.ts` checks the parsed workflow on three bases, the template bytes on main and master, a held file and a dry run.
Failure cases: a numeric base `1.10`, no repository, and a target that cannot run Node workflows.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite.
### Risk
Low: one more workflow takes the existing text replacement.
Failure and detection: a wrong list shows as a push that runs no aidlc CI.
Rollback and state recovery: revert the commit. Written workflows can be edited by hand.
### Ownership
Card T0-INIT-AIDLC-CI-BASE, goal g-20261220022345-c89d7d, issue 1254.
### Docs
docs/OPERATIONS.md, Setup, one paragraph, and the changelog fragment.

## Attempt evidence
RED: commit 2c8bae73; acceptance 1 failed with ERR_ASSERTION on the base.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4 | `init-base-ci.test.ts`, `T0-INIT-AIDLC-CI-BASE` acceptance 1, 2, 3 | pass |
| 3 | same file, `T0-INIT-SCANNER-BASE` acceptance 1, unchanged | pass |
| 5 | the DoD | pass |
| 6 | guard sweep: m2, m4, m6, m8 fail item 1; m3, m5 item 2; m1 item 3; m7 item 4 | pass |
| 7 | diff | reviewer |
