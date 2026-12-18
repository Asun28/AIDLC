---
id: T0-INIT-CI-DEPENDENCY
title: "aidlc init writes the two Node CI workflows only into a package that lists aidlc and holds an npm lockfile, and its skip lines name the setup step otherwise (issue 1119)"
status: todo
branch: T0-INIT-CI-DEPENDENCY
worktree: D:\wt\AIDLC\T0-INIT-CI-DEPENDENCY
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-ci-dependency.test.ts
  - tests/surface/init-base-ci.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-CI-DEPENDENCY.md
  - specs/tasks/T0-INIT-CI-DEPENDENCY.md
dod_command: npm run typecheck && node --test tests/surface/init-ci-dependency.test.ts tests/surface/init-base-ci.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the target's `package.json` names `aidlc` in neither `dependencies` nor `devDependencies` and its `name` is not `aidlc`, `initProject` shall write neither Node workflow and report each as skipped with the reason `aidlc is not a dependency in package.json: run npm i -D github:Asun28/AIDLC, commit package.json and package-lock.json, then run aidlc init again`.
  - R2. WHEN the target's `package.json` passes R1 and the target holds neither `package-lock.json` nor `npm-shrinkwrap.json`, `initProject` shall write neither Node workflow and report each as skipped with the reason `no package-lock.json: run npm install, commit package-lock.json, then run aidlc init again`.
  - R3. WHILE R1 or R2 applies, `initProject` shall decide the same with `--force`, `--dry-run` or both, and keep an existing Node workflow file unchanged, reported in that one skip line.
  - R4. `docs/OPERATIONS.md`, after the T1-INIT-BASE-CI paragraph of Setup, shall state (a) the R1 skip and that both workflows run `npx --no-install aidlc`, (b) that the aidlc package itself counts as listed, (c) the R2 skip and that `npm ci` needs a lockfile, and (d) that each skip line names the setup step and `--force` keeps an existing copy.
  - R5. `changelog.d/T0-INIT-CI-DEPENDENCY.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/init-ci-dependency.test.ts`, new, acceptance 1. Two targets hold a `package-lock.json` and a `package.json`, one with no aidlc key and one whose `devDependencies` is the string `aidlc`. With no option, `force`, `dryRun` and both, neither workflow exists, `report.skipped` holds each R1 line, and `security-scanners.yml` is reported created. RED on 0b2dfe51: `.github/workflows/aidlc-ci.yml` exists (`true !== false`). [R1] [R3] [dod arm 2]
  - 2. Same file, acceptance 2. Four targets: aidlc in `devDependencies` or in `dependencies` with a `package-lock.json`, aidlc in `devDependencies` with an `npm-shrinkwrap.json`, and a package named `aidlc`. Each gets both workflows, reported created, and no workflow skip line. Passes on 0b2dfe51; fails under M3, M4 and M5 of item 6. [R1] [R2] [dod arm 2]
  - 3. Same file, acceptance 3. aidlc is in `devDependencies` and the only lockfile is `yarn.lock`. With no option, `force` and `dryRun`, neither workflow exists and `report.skipped` holds each R2 line. RED on 0b2dfe51: `true !== false`. [R2] [R3] [dod arm 2]
  - 4. Same file, acceptance 4. A package with no aidlc key already holds both workflows as `held\n`. Init without and with `force` keeps both files, reports each R1 line and reports no bare path line. RED on 0b2dfe51: the R1 line of `aidlc-ci.yml` is missing from `report.skipped`. [R3] [dod arm 2]
  - 5. Existing tests. `tests/surface/init-base-ci.test.ts` changes in two tests of T1-INIT-BASE-CI acceptance 3 and nowhere else. (a) The `package.json` test writes aidlc as a dev dependency and a `package-lock.json`, and still asserts both workflows. (b) The `package.json` directory test asserts that `aidlc-ci.yml` is not written and that its skip line gives the R1 reason, not `(no package.json)`. No other existing line of a test file changes, and every other test of the DoD files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [R2] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 no R1 check: items 1, 4 and 5b. M2 no R2 check: item 3. M3 `dependencies` not read: item 2. M4 the aidlc package not counted: item 2. M5 `npm-shrinkwrap.json` not counted: item 2. M6 the skip only without `force`: items 1, 3 and 4, and T1-INIT-BASE-CI acceptance 2. [R1] [R2] [R3]
  - 7. Replay in the attempt evidence, on the candidate, with no global `aidlc` on PATH. The issue's external target gets both R1 lines and only `security-scanners.yml`. The same target with aidlc as a local dev dependency (`npm i -D --offline file:<checkout>`) gets both workflows. There `npm ci`, `npm test`, `npx --no-install aidlc cards validate` and `npx --no-install aidlc evals run --skip-model --threshold 0.9 --json` each exit 0. [R1] [R2]
  - 8. `docs/OPERATIONS.md` meets R4 (reviewer-verified against the diff). T1-INIT-BASE-CI acceptance 6 still finds its paragraph two lines after the Agent files paragraph. [R4] [dod arm 2]
  - 9. The changelog fragment meets R5, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 139
tdd: true
diagnosis:
  root_cause: "`initProject` decides the two Node workflows from the presence of `package.json` alone (src/scaffold/init.ts:165, :185) and copies them at :219. Both run `npm ci` and then `npx --no-install aidlc` (templates/github/workflows/aidlc-ci.yml:26, :32; agent-evals.yml:25, :29). A target that runs aidlc from an external checkout lists no aidlc, so npx exits 1 on a clean runner. A target with no npm lockfile fails `npm ci` first."
  same_class: "`resolveHookCommand` (src/scaffold/init.ts:291-295) reads the same `package.json` keys for the hook command and writes an absolute path when aidlc is not listed (T1-INIT-HOOK-LOCAL); the fix reuses its `readPackage` and `holdsAidlc` (:355, :364). The audit step of `aidlc-ci.yml` (:35) sits in the same workflow and goes with it. `security-scanners.yml` runs neither npm nor aidlc and is still written. The `npx --no-install aidlc hook auto` command of `templates/claude/settings.json` runs on the developer's machine, not in CI."
sweep: "Base: origin/main 0b2dfe51; line numbers read with git grep -n on it. origin/main ce24c47a changes docs/OPERATIONS.md at lines 473 and 1086 only, and no other path of this card. On the prototype the DoD passes (83 tests). The other files `cards impact` lists for src/scaffold/init.ts, with prose, card, frontmatter, budget-doc, loop-evidence-docs and test-git-helper, give 372 pass, 0 fail. Without the item 5 change, exactly the two T1-INIT-BASE-CI acceptance 3 tests fail. tests/infra/init.test.ts:29 and T1-INIT-SURFACE acceptance 2 of tests/surface/readme.test.ts init an empty target, which keeps both workflows. The Setup sentence of docs/OPERATIONS.md (line 19) is pinned as a substring by tests/surface/readme.test.ts and stays. The new paragraph follows the line-pinned T1-INIT-BASE-CI paragraph (line 77). Overlap (`aidlc cards impact`): T0-ARC-REPAIR-CARDS, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON hold docs/OPERATIONS.md, each in another section; run this card in a separate lane from each. No open card holds the other paths."
forbid:
  - network
  - "a new file under src/"
  - "starting a process from `src/scaffold/init.ts` (T1-INIT-BASE-CI acceptance 1)"
  - "a change to an existing line of a test file other than those of item 5"
non_goals:
  - "option B of the issue: installing a pinned aidlc revision inside the generated CI"
  - "a target with no `package.json`: the T1-INIT-BASE-CI R2 rule stays, so an empty target still gets both workflows"
  - "a ship or doctor gate for a workflow init skipped: no required aidlc check exists then, and `github.requiredChecks` stays the user's list"
  - "a yarn or pnpm lockfile: the workflows run `npm ci`, which reads only `package-lock.json` or `npm-shrinkwrap.json`"
  - "the version or source of the aidlc dependency, and whether `node_modules/aidlc` exists"
hygiene: "Issue 1119, option A of the issue, which it recommends: check the dependency and the lockfile before the jobs are written, name the setup step, keep existing workflows, and download nothing in CI. The setup step names the install command of docs/QUICKSTART.md. Prototype on 0b2dfe51: 111 changed lines outside the card file (src 16, the new test file 84, init-base-ci.test.ts 8, docs 2, the fragment 1). Budget 139 is 125% of 111, rounded up. RED, Windows, Node 22.23.1: `node --test tests/surface/init-ci-dependency.test.ts` exits 1, 3 of 4 tests fail. Items 1 and 3: `.github/workflows/aidlc-ci.yml`, `true !== false`. Item 4: the R1 line is missing from the two bare path lines. Reproduction on 0b2dfe51 (Windows, npm 11.14.1, no global aidlc): in the external target `npm ci`, the build and `npm test` exit 0, and both `npx --no-install aidlc` steps exit 1 with `npx canceled due to missing packages`. The control with aidlc as a local dev dependency passes both. Each mutant of item 6 failed its named tests on the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test that `cards impact` lists for init.ts before R3); T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process)."
doc_sync: "docs/OPERATIONS.md, Setup: a new paragraph after the T1-INIT-BASE-CI paragraph (line 77) with the R4 statements; the pinned Setup sentence (line 19) stays. changelog.d/T0-INIT-CI-DEPENDENCY.md. README.md and docs/QUICKSTART.md state no workflow rule and stay."
---

# T0-INIT-CI-DEPENDENCY

Issue: 1119

## Deliverable
`aidlc init` writes `aidlc-ci.yml` and `agent-evals.yml` only into a package that lists aidlc and holds an npm lockfile. Otherwise it skips both, and each skip line names the setup step.

## Context
The README install runs aidlc from its own checkout against the target. Init then writes the two Node workflows into any target with a `package.json`. Both run `npm ci` and `npx --no-install aidlc`. On a clean runner, npx exits 1 when the target does not list aidlc, so the first pull request fails CI. Option A of the issue: init checks the dependency and the lockfile before it writes the jobs. In this card, the Node workflows are `.github/workflows/aidlc-ci.yml` and `.github/workflows/agent-evals.yml`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-ci-dependency.test.ts tests/surface/init-base-ci.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 0b2dfe51 items 1, 3 and 4 fail as each states. Item 5 holds every other existing test of the DoD files.

## PR summary

### What
`aidlc init` now writes `aidlc-ci.yml` and `agent-evals.yml` only into a package that lists aidlc and holds an npm lockfile. Otherwise it skips both, and each skip line names the setup step. Before: `init` in a package without aidlc wrote both workflows, and the first pull request failed CI. After: the report shows `.github/workflows/aidlc-ci.yml (aidlc is not a dependency in package.json: run npm i -D github:Asun28/AIDLC, ...)`.

### Why / Intent
Issue 1119: a team that runs aidlc from its own checkout got workflows that call `npx --no-install aidlc`, which exits 1 on a clean runner. This is option A of the issue. Option B, a pinned aidlc install inside CI, is not taken: it adds a download in CI.

### How / Behaviour
`nodeWorkflowGap` in `src/scaffold/init.ts` gives the skip reason for a target with a `package.json`. It reuses `readPackage` and `holdsAidlc`, which the hook command already uses. The first rule: aidlc must be in `dependencies` or `devDependencies`, or the package name must be `aidlc`. The second rule: `package-lock.json` or `npm-shrinkwrap.json` must exist. The existing skip path writes the reason, so `--force` and `--dry-run` decide the same, and an existing workflow stays as it is. A target with no `package.json` keeps the T1-INIT-BASE-CI rule.

### System impact
A package that does not list aidlc, or has no npm lockfile, now gets no `aidlc-ci.yml` and no `agent-evals.yml`. `security-scanners.yml` is still written. A re-init after the setup step writes both workflows.
CLI/API/state compatibility: no option, exit code or configuration key changes. The skip line text is new; the `InitReport` shape does not change.
Performance and resource lifetime: init reads `package.json` once more and checks two file names. It starts no process and keeps no state.
Concurrency and locking: Not applicable: no lock.

### Security
Permissions and trust boundaries: init reads only the target's `package.json` and checks two file names in the target.
Untrusted input: `package.json` content is parsed with `JSON.parse`; a file that is absent, a directory or not JSON lists nothing. A non-object dependency map lists nothing.
Secrets and personal data: Not applicable: no secret or personal data is read or printed.
Dependency changes: Not applicable: no package is added, removed or updated.

### Tests and review
`tests/surface/init-ci-dependency.test.ts` covers the dependency rule, the lockfile rule, the four option sets and a kept existing workflow. Two T1-INIT-BASE-CI acceptance 3 tests change, as acceptance 5 of the card names.
Failure cases: no aidlc key, a string `devDependencies`, a directory `package.json`, only `yarn.lock`, and existing workflows with `--force`.
Evidence and verification limits: the DoD passed on Windows, Node 22, with 83 tests. Six mutants each failed their named tests. A local replay ran `npm ci`, `npm test` and both `npx --no-install aidlc` steps with exit 0. The full suite runs in CI only.

### Risk
Low: the change only removes two workflow writes for targets where those workflows fail.
Failure and detection: a wrong skip shows as a skip line in the `aidlc init` output, and the two workflow files are absent.
Rollback and state recovery: revert the commit. Init writes no new state; a skipped target gets the workflows on a re-init after the setup step.

### Ownership
Card T0-INIT-CI-DEPENDENCY, goal g-20261218080455-9e885b, issue 1119.

### Docs
`docs/OPERATIONS.md`, Setup: a new paragraph after the T1-INIT-BASE-CI paragraph. `changelog.d/T0-INIT-CI-DEPENDENCY.md`.

## Attempt evidence

RED on base 834d400f with the test at c3b73acc: `node --test tests/surface/init-ci-dependency.test.ts` exit 1, 3 of 4 tests fail. Items 1 and 3: `expected: false, actual: true` (`aidlc-ci.yml` exists). Item 4: the R1 line of `aidlc-ci.yml` is missing from `report.skipped`. Item 2 passes on the base, as the card states. The base moved from 0b2dfe51 to 834d400f since planning; the cited lines of `src/scaffold/init.ts` (165, 185, 219, 355, 364) are unchanged.

| Item | Proof | Result |
|---|---|---|
| 1 | `init-ci-dependency.test.ts` acceptance 1 | pass |
| 2 | `init-ci-dependency.test.ts` acceptance 2 | pass |
| 3 | `init-ci-dependency.test.ts` acceptance 3 | pass |
| 4 | `init-ci-dependency.test.ts` acceptance 4 | pass |
| 5 | `init-base-ci.test.ts`, the two acceptance 3 tests changed; `git diff origin/main...HEAD -U0 -- tests/` shows no other existing line changed | pass |
| 6 | mutant sweep below, each mutant alone against `init-ci-dependency.test.ts` and `init-base-ci.test.ts` | each named test fails |
| 7 | replay below, no global `aidlc` on PATH | pass |
| 8 | `docs/OPERATIONS.md` paragraph after line 77; T1-INIT-BASE-CI acceptance 6 passes | pass |
| 9 | `changelog-fragments.test.ts` | pass |
| 10 | `npm run typecheck` (with `check:tree`) | pass |

Guard sweep (each guard loosened alone, then restored):

| Mutant | Guard loosened | Failing tests |
|---|---|---|
| M1 | dependency rule removed | items 1, 4, 5b |
| M2 | lockfile rule removed | item 3 |
| M3 | `dependencies` not read | item 2 |
| M4 | package name `aidlc` not counted | item 2 |
| M5 | `npm-shrinkwrap.json` not counted | item 2 |
| M6 | skip only without `force` | items 1, 3, 4; T1-INIT-BASE-CI acceptance 2 (force, force and dryRun, force keeps copy) |

Replay (item 7, temporary targets under the user temp directory, `npm` with `--offline`): the external target got both R1 skip lines and only `security-scanners.yml`. The target with `npm i -D --offline file:<worktree>` got all three workflows. There `npm ci`, `npm test`, `npx --no-install aidlc cards validate` and `npx --no-install aidlc evals run --skip-model --threshold 0.9 --json` each exited 0. The `node_modules/aidlc` junction and both targets were removed afterwards.

Other tests that `cards impact` lists for `src/scaffold/init.ts` (init-cli-path, hook-command-root, init-no-package, mirror, notebook-edit-guards, ps-guard-wire, readme, templates, doc-claims, layers, prose): exit 0, 309 pass, 0 fail.
