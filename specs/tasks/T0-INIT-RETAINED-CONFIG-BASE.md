---
id: T0-INIT-RETAINED-CONFIG-BASE
title: "Without `--force`, `aidlc init` renders the `base` of a valid `aidlc.config.json` it keeps into the workflow branch lists (issue 1301)"
status: todo
branch: T0-INIT-RETAINED-CONFIG-BASE
worktree: D:\wt\AIDLC\T0-INIT-RETAINED-CONFIG-BASE
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-base-ci.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-RETAINED-CONFIG-BASE.md
  - specs/tasks/T0-INIT-RETAINED-CONFIG-BASE.md
dod_command: npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `--force` is not set and the target's `aidlc.config.json` parses with `parseProjectConfig`, `aidlc init` shall render that `base`, less one leading `origin/`, into both workflows in place of the branch read from git.
  - R2. WHEN that base fails `isBranchName`, `aidlc init` shall add no branch to either workflow.
  - R3. WHEN that file cannot be read, is not JSON or fails the schema, `aidlc init` shall render the branch read from git, as on 449b5e81.
  - R4. WHEN `--force` is set, `aidlc init` shall render the branch read from git into the config and both workflows, as on 449b5e81.
  - R5. docs/OPERATIONS.md (Setup) shall state (a) without `--force`, both workflows cover the `base` of the kept config (this card); (b) a file with no `base` gives `main`; (c) one leading `origin/` comes off.
  - R6. The same paragraph shall state (a) a `base` that fails the branch-name check adds no branch; (b) a file that cannot be read, is not JSON or fails the schema leaves the base read from git.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/init-base-ci.test.ts`, describe `T0-INIT-RETAINED-CONFIG-BASE`, acceptance 1, rows on `main` keeping `develop`, `origin/develop`, `origin/origin/x` and `team/origin/x`: the scanner `pull_request` and `push` lists and the aidlc-ci `push` list add the base. RED on 449b5e81. [R1] [dod arm 2]
  - 2. Same test, rows on `develop` keeping no `base` and `"a b"`: the three lists are the template's. RED on 449b5e81. [R1] [R2] [dod arm 2]
  - 3. Same test, rows on `trunk` keeping a schema failure (`maxWorkers` 3) and a non-JSON file: the lists add `trunk`. Acceptance 2: a directory at `aidlc.config.json` gives the same and stays an empty directory. They pass on 449b5e81. [R3] [dod arm 2]
  - 4. Every row of acceptance 1 asserts the config keeps its bytes. Acceptance 3: with `force` over a kept `develop` on `main`, the lists are the template's. It passes on 449b5e81. [R1] [R4] [dod arm 2]
  - 5. The existing tests of the file pass with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R3] [R4] [dod arm 2]
  - 6. The typecheck, `check:tree` and every other DoD test pass. [dod arm 1] [dod arm 2]
  - 7. Attempt evidence: each mutant of the Mutants table, applied alone, fails the tests it names. [R1] [R2] [R3] [R4]
  - 8. Reviewer-verified against the diff: R5, R6, R7, the base read once before the first write, and no template change. [R1] [R5] [R6] [R7]
depends_on: []
budget: 62
tdd: true
diagnosis:
  root_cause: "On 449b5e81 init.ts:167 reads the base from git only. :194 renders it into the workflows, while :175 skips the existing config that :242 would write. A kept `develop` config on `main` gets `main`-only lists."
  same_class: "`base` reaches only the workflows and the config write (:240). `branches:` lists stand only in `security-scanners.yml` and `aidlc-ci.yml`. A kept config's `cardsDir` is also not read; that is a non-goal."
sweep: "init.ts, init-base-ci.test.ts and docs/OPERATIONS.md :77-83 did not change from c5a2d262 to 449b5e81, so the issue's cited lines hold. `parseProjectConfig` has two callers, `loadProjectConfig` and the hooks."
forbid: [network]
non_goals:
  - "repair of a kept config that fails the schema: init keeps it and renders the branch read from git"
  - "the `cardsDir` and other keys of a kept config, the CLI, the templates and `agent-evals.yml`"
hygiene: "No file is in the verify-card-run-writes coverage. Prototype on 449b5e81: 57 changed lines (init.ts 11, test 43, docs 2, fragment 1). Evidence: _local/orch-2026-12-19/issue-1301/."
doc_sync: "docs/OPERATIONS.md, Setup: one paragraph after :83. The pinned paragraph at :77 stays."
---

# T0-INIT-RETAINED-CONFIG-BASE

Issue: 1301

## Deliverable
A `develop` base kept in `aidlc.config.json` gets its checks on a `main` checkout. Without `--force`, init renders the base of the kept, valid config into `security-scanners.yml` and `aidlc-ci.yml`.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Under it new issues run through `aidlc orch`, and Codex settles a decision. Issue 1301 was filed at 09:25Z under the owner's account by another session, so it is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 75-99 lines, dispatch 2. It reads the kept config with `parseProjectConfig` before any write, removes one `origin/` and applies the branch-name check. It closes the kept-config case that issues 1214 and 1254 left out. Codex found no owner question.

## Design
`retainedBase(target)` passes `readOneLine` of the file, or `''`, to `parseProjectConfig`. An unreadable file thus fails as JSON. The schema default gives `main` for a file with no `base`. A name that fails `isBranchName` gives `''`: the template lists stay, with no fallback to git. `initProject` calls it only without `force`, before `defaultBranch`.

## Controls
The unchanged `T0-INIT-SCANNER-BASE` and `T0-INIT-AIDLC-CI-BASE` tests cover first install (acceptance 1 and 2), a held workflow and a dry run (acceptance 3). `write()` decides the last two and reads no base. The unchanged `with force an existing aidlc.config.json is written anew` test covers the config under force.

## RED
The new tests call only `initProject` and need no stand-in. On 449b5e81 six rows of acceptance 1 fail at the list `deepEqual` (`red.txt`). The `trunk` rows, acceptance 2 and acceptance 3 pass there.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | kept config also read under `force` | acceptance 3 |
| M2 | raw JSON read without the schema | `maxWorkers` row |
| M3 | an unreadable or invalid file adds no branch | both `trunk` rows, acceptance 2 |
| M4 | no `origin/` removed | `origin/develop`, `origin/origin/x` |
| M5, M6 | every leading `origin/` removed; the first `origin/` anywhere removed | `origin/origin/x`; `team/origin/x` |
| M7, M8 | no branch-name check; a failed check falls back to git | `"a b"` |
| M9 | a file with no `base` falls back to git | no-`base` row |
| M10, M11 | the file read with a throwing read; an unreadable file read as `{}` | acceptance 2 |

## Order with other cards
Codex orders this card before T0-INIT-CARDS-DIR-INSTRUCTIONS (issue 1302, not yet drafted), which also changes `src/scaffold/init.ts`. No other open card lists `src/scaffold/init.ts` or the test file (`impact.txt`). Seven open cards list `docs/OPERATIONS.md`, each for another section:
- T0-CARD-CI-OBSERVATION (issue 1116): Ship gates. No other issue 1116 card shares a file.
- T0-EVAL-THRESHOLD-VALIDATION: Evals. T0-RELEASE-DEPLOY-ADMISSION: Deadline extensions. T0-STATUS-LOOKUP-ID-BINDING: binding Rules.
- T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON: the review sections.

This card adds two lines after :83. The OPERATIONS.md line numbers those cards cite move down by 2.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 57 lines, which leaves 42 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass; on 449b5e81 six rows of acceptance 1 fail at the list `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1301/`, on 449b5e81: `repro.txt` (by `probe.ts`), `red.txt` (by `red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt`, `impact.txt` and `proto.diff`.
## PR summary
### What
Without `--force`, `aidlc init` keeps a valid `aidlc.config.json` and now adds its `base` to both workflow branch lists. Before: a kept `develop` base on `main` got `main`-only lists.
### Why / Intent
Issue 1301: the kept base got no scanner or CI runs. Init does not repair a kept config that fails the schema.
### How / Behaviour
`retainedBase` in `src/scaffold/init.ts` parses the kept file with `parseProjectConfig` and removes one leading `origin/`. A failed branch-name check gives no branch; an invalid file falls back to git.
### System impact
CLI/API/state compatibility: no command, option or key changes; only the two rendered workflows differ.
Performance and resource lifetime: one more read of `aidlc.config.json`, before the first write.
Concurrency and locking: Not applicable: init takes no lock and the read changes nothing.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: the kept `base`, checked by the schema and `isBranchName` before it reaches YAML.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/init-base-ci.test.ts` adds eight kept-config rows, a directory at the config path and a `force` case.
Failure cases: schema failure, non-JSON, unreadable path, no `base`, `"a b"`.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: only workflows rendered over a kept config change.
Failure and detection: a wrong list shows in the written workflow file.
Rollback and state recovery: revert the commit and rerun `aidlc init --force`.
### Ownership
Card T0-INIT-RETAINED-CONFIG-BASE, goal g-20261220140151-222a10, issue 1301.
### Docs
`docs/OPERATIONS.md`, Setup, and `changelog.d/T0-INIT-RETAINED-CONFIG-BASE.md`.
## Attempt evidence
RED on c5b329f2 (tests only, base 4292f6ff): six acceptance 1 rows fail at the list `deepEqual`; the `trunk` rows and acceptance 2 and 3 pass.

| Item | Proof | Result |
|---|---|---|
| 1-4 | `T0-INIT-RETAINED-CONFIG-BASE` acceptance 1 (8 rows), 2 and 3 | pass |
| 5-6 | earlier tests of the file unchanged; the DoD passes | pass |
| 7 | M1-M11 of the Mutants table, each alone, fail the named tests | pass |
| 8 | R5-R7, one base read before the first write, no template change | reviewer |

Guard sweep: force skip (M1), schema (M2, M3), `origin/` anchor (M4-M6), branch check (M7, M8), default (M9), read (M10, M11). No equivalent mutant.
