---
id: T0-CI-ACTIONS-V7
title: "The CI workflows of this repository and of `aidlc init` use `actions/checkout@v7`, `actions/setup-node@v7` and `actions/upload-artifact@v7`"
status: merged
branch: T0-CI-ACTIONS-V7
worktree: D:\wt\AIDLC\T0-CI-ACTIONS-V7
allow_paths:
  - .github/workflows/agent-evals.yml
  - .github/workflows/aidlc-ci.yml
  - .github/workflows/ci.yml
  - .github/workflows/docs-check.yml
  - .github/workflows/security-scanners.yml
  - templates/github/workflows/agent-evals.yml
  - templates/github/workflows/aidlc-ci.yml
  - templates/github/workflows/security-scanners.yml
  - changelog.d/T0-CI-ACTIONS-V7.md
  - specs/tasks/T0-CI-ACTIONS-V7.md
dod_command: npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/init-base-ci.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/card.test.ts tests/infra/init.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Every `uses:` line under `.github/workflows/` and `templates/github/workflows/` that names `actions/checkout`, `actions/setup-node` or `actions/upload-artifact` shall name the ref `v7`.
  - R2. The candidate shall change no other line of the eight workflow files.
  - R3. Each of the three files under `templates/github/workflows/` shall stay byte-equal to the file of the same name under `.github/workflows/`.
  - R4. `changelog.d/T0-CI-ACTIONS-V7.md` shall state in one line the three refs and that a self-hosted runner needs version 2.327.1 or later.
acceptance:
  - 1. Reviewer-verified against the diff. The diff of the eight workflow files holds the 22 `uses:` lines of section Lines, each changed from `@v4` to `@v7`, and no other line. A line that an earlier merge added for one of the three actions is `@v7` too. [R1] [R2]
  - 2. Reviewer-verified against the diff. `agent-evals.yml`, `aidlc-ci.yml` and `security-scanners.yml` receive the same change under both directories. [R3]
  - 3. The twelve test files of the DoD pass with no line changed. [R2] [dod arm 2]
  - 4. Reviewer-verified against the diff. The changelog line states R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 5. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 50
tdd: false
sweep: "Main 4a3da522. `git grep -n 'uses: actions/' -- .github templates/github` gives 22 lines in eight files, all `@v4`: 10 `actions/checkout`, 8 `actions/setup-node`, 4 `actions/upload-artifact`. `git grep -n '@v4' -- tests src` gives only `tests/infra/github-ship.test.ts:447, 719, 720`, which are step names in fixtures of the CI log reader and stay. No file under `src/` or `docs/` names an action ref. The three template files are byte-equal to their `.github` copies (`cmp`)."
forbid: [network, credentials]
non_goals:
  - "a commit SHA in place of the tag, and a test that pins the ref: a later major would fail it, and the quarterly upstream check reads the CI annotations"
  - "the Node versions the jobs test, the job names and the required-check names"
  - "the step names `actions/checkout@v4` and `actions/setup-node@v4` in the fixtures of `tests/infra/github-ship.test.ts`"
hygiene: "Change the ref and nothing else on each line; keep each `with:` block. Overlap, main 4a3da522: the active todo cards T1-CI-MACOS, T1-BASELINE-REPORT, T1-INSTALL-GIT-DEP and T1-SHIP-SCAN name `.github/workflows`; run apart from each. T1-CI-MACOS writes `actions/checkout@v4` and `actions/setup-node@v4` in the job of its own text (its lines 72 and 73): if it merges first, R1 covers its lines; if it runs after this card, its text needs the owner's amendment to `@v7`."
doc_sync: none
---

# T0-CI-ACTIONS-V7

## Deliverable
The five workflows of this repository and the three that `aidlc init` installs run the current major of the three GitHub actions they use. The Node 20 deprecation warning for these actions ends.

## Why
The latest CI run on main on 2026-12-06 (run 47516894609) carries this annotation on six jobs: "Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@v4, actions/setup-node@v4." The templates install the same refs into every downstream repository.

Latest releases on 2026-12-06: checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2. What the majors change, from their release notes, against what these workflows use:

| Action | Change | Effect here |
|---|---|---|
| checkout v5 | runs on node24, needs runner 2.327.1 | none on GitHub-hosted runners |
| checkout v6 | keeps credentials in a separate file | none: no job reads the credential from `.git/config` |
| checkout v7 | refuses a fork checkout under `pull_request_target` and `workflow_run` | none: no workflow uses either trigger |
| setup-node v5, v6 | automatic npm cache when `package.json` has `packageManager` | none: it has none, and `ci.yml` sets `cache: npm` |
| setup-node v7 | ESM build, two new outputs | none |
| upload-artifact v6 | runs on node24 | none |
| upload-artifact v7 | optional unzipped upload of one file | none: `archive` is not set |

Inputs these workflows pass: `node-version`, `cache`, `fetch-depth`, `name`, `path`, `if-no-files-found`.

Claude and Codex gpt-6-astra agreed this card on 2026-12-06 (`_local/upstream-refresh-consensus/`, not tracked). The first outline held a test that pins the ref; round 3 dropped it for the reason in `non_goals`.

## Lines
The `uses:` lines on main 4a3da522.

| File | checkout | setup-node | upload-artifact |
|---|---|---|---|
| `.github/workflows/agent-evals.yml` | 1 | 1 | 1 |
| `.github/workflows/aidlc-ci.yml` | 1 | 1 | 0 |
| `.github/workflows/ci.yml` | 3 | 3 | 0 |
| `.github/workflows/docs-check.yml` | 1 | 1 | 0 |
| `.github/workflows/security-scanners.yml` | 1 | 0 | 1 |
| `templates/github/workflows/agent-evals.yml` | 1 | 1 | 1 |
| `templates/github/workflows/aidlc-ci.yml` | 1 | 1 | 0 |
| `templates/github/workflows/security-scanners.yml` | 1 | 0 | 1 |
| Total | 10 | 8 | 4 |

## Budget
Added plus deleted lines of the lane outside this card file: 22 lines replaced (44) and the changelog fragment (1), 45 in all.

## After the merge
Not an acceptance item: the pull request's CI run proves the new majors on both operating systems. The closing session reads the annotations of that run (`gh api repos/<repository>/check-runs/<job id>/annotations`) and records in the closure whether a Node 20 warning still names one of the three actions. A warning that remains becomes a follow-up issue.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/init-base-ci.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/card.test.ts tests/infra/init.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every test passes with no line changed.

## PR summary

### What
The CI workflows use actions/checkout at v7, actions/setup-node at v7 and actions/upload-artifact at v7. Before, all three were at v4.

### Why / Intent
CI run 47516894609 warns on six jobs that the v4 actions target Node.js 20, which is deprecated. The templates install the same refs into each downstream repository. A pinned commit SHA and a test that pins the ref were not taken: a later major would fail that test.

### How / Behaviour
The change replaces the ref on 22 `uses:` lines in eight workflow files. It changes no other line, so each `with:` block stays the same. The three template workflows stay byte-equal to their copies in this repository.

### System impact
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the jobs run the same steps; only the action versions change.
Concurrency and locking: Not applicable: no lock or concurrent path changes.
A self-hosted runner needs version 2.327.1 or later. GitHub-hosted runners already meet this.

### Security
Permissions and trust boundaries: Not applicable: no `permissions:` block or trigger changes.
Untrusted input: Not applicable: no new input. Checkout v7 refuses a fork checkout under `pull_request_target` and `workflow_run`; no workflow uses them.
Secrets and personal data: Checkout v6 and later keep the credential in a separate file. No job reads it from `.git/config`.
Dependency changes: Three GitHub actions move from v4 to v7. No npm package changes.

### Tests and review
No test is added or changed; the card has `tdd: false`.
Failure cases: Not applicable: the change adds no code path. The pull request CI run proves the new majors on both operating systems.
Evidence and verification limits: The DoD ran on Windows 11 with exit 0: typecheck, then 353 of 353 tests in the twelve files. The workflows were not run locally; the card forbids network access.

### Risk
Low. Each line changes only the major version, and the release notes show no input change that these workflows use.
Failure and detection: A failed job in the pull request CI run shows a break. A remaining Node 20 annotation shows an action that still targets Node 20.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-CI-ACTIONS-V7, goal g-20261205225208-09e74e.

### Docs
The changelog fragment `changelog.d/T0-CI-ACTIONS-V7.md` records the change. Not applicable for `docs/`: no file there names an action ref.

## Attempt evidence

Attempt 1. Base `origin/main` f13c5c9f. The sweep of the card read main 4a3da522; f13c5c9f holds the same 22 lines, so section Lines has no difference.
During the attempt, `origin/main` moved to dd59a6fc (T0-SWEEP3-AMEND-ROUTE). Those two commits change no workflow file. The merge base stays f13c5c9f, and the workflow-scoped outputs below are the same against either ref.

| # | Proof | Result |
|---|---|---|
| 1 | `git diff --numstat origin/main..HEAD -- .github/workflows templates/github/workflows`; `pairs.mjs` line-pair check; `git grep` for the three actions; `git ls-files --eol` (outputs below) | pass: 22 added, 22 deleted; 22 pairs, 0 bad; 22 hits, all `@v7`; line ends `i/lf w/lf` on base and candidate |
| 2 | `cmp templates/github/workflows/<f> .github/workflows/<f>` for agent-evals.yml, aidlc-ci.yml and security-scanners.yml, on base and candidate | pass: each pair byte-equal on base and on candidate |
| 3 | The DoD command of section Acceptance; no test file in the diff | pass: exit 0, 353 of 353 tests |
| 4 | `changelog.d/T0-CI-ACTIONS-V7.md` read against R4; `tests/surface/changelog-fragments.test.ts` in the DoD | pass: the line names the three `@v7` refs and runner 2.327.1 or later |
| 5 | `npm run typecheck` (first arm of the DoD, runs `check:tree`) | pass: exit 0, `check:tree` 193 of 193 tests |

Guard sweep: Not applicable: the change adds no guard.

`git diff --numstat origin/main..HEAD -- .github/workflows templates/github/workflows`:
```
3	3	.github/workflows/agent-evals.yml
2	2	.github/workflows/aidlc-ci.yml
6	6	.github/workflows/ci.yml
2	2	.github/workflows/docs-check.yml
2	2	.github/workflows/security-scanners.yml
3	3	templates/github/workflows/agent-evals.yml
2	2	templates/github/workflows/aidlc-ci.yml
2	2	templates/github/workflows/security-scanners.yml
```
`git diff --stat` reports `8 files changed, 22 insertions(+), 22 deletions(-)`: no whole-file rewrite.

Line-pair check: a script outside the worktree reads `git diff -U0 origin/main..HEAD`. It checks that each removed line matches `uses: actions/(checkout|setup-node|upload-artifact)@v4` and equals its added line once `@v7` becomes `@v4`. Output:
```
pairs=22 bad=0 crInDiff=false
```

`git grep -n -E "actions/(checkout|setup-node|upload-artifact)@" -- .github/workflows templates/github/workflows` on the candidate:
```
.github/workflows/agent-evals.yml:21:      - uses: actions/checkout@v7
.github/workflows/agent-evals.yml:22:      - uses: actions/setup-node@v7
.github/workflows/agent-evals.yml:32:        uses: actions/upload-artifact@v7
.github/workflows/aidlc-ci.yml:22:      - uses: actions/checkout@v7
.github/workflows/aidlc-ci.yml:23:      - uses: actions/setup-node@v7
.github/workflows/ci.yml:33:      - uses: actions/checkout@v7
.github/workflows/ci.yml:34:      - uses: actions/setup-node@v7
.github/workflows/ci.yml:55:      - uses: actions/checkout@v7
.github/workflows/ci.yml:56:      - uses: actions/setup-node@v7
.github/workflows/ci.yml:86:      - uses: actions/checkout@v7
.github/workflows/ci.yml:87:      - uses: actions/setup-node@v7
.github/workflows/docs-check.yml:26:      - uses: actions/checkout@v7
.github/workflows/docs-check.yml:27:      - uses: actions/setup-node@v7
.github/workflows/security-scanners.yml:26:      - uses: actions/checkout@v7
.github/workflows/security-scanners.yml:46:        uses: actions/upload-artifact@v7
templates/github/workflows/agent-evals.yml:21:      - uses: actions/checkout@v7
templates/github/workflows/agent-evals.yml:22:      - uses: actions/setup-node@v7
templates/github/workflows/agent-evals.yml:32:        uses: actions/upload-artifact@v7
templates/github/workflows/aidlc-ci.yml:22:      - uses: actions/checkout@v7
templates/github/workflows/aidlc-ci.yml:23:      - uses: actions/setup-node@v7
templates/github/workflows/security-scanners.yml:26:      - uses: actions/checkout@v7
templates/github/workflows/security-scanners.yml:46:        uses: actions/upload-artifact@v7
```

`git ls-files --eol` gives `i/lf w/lf attr/text=auto eol=lf` for each of the eight files, on the base and on the candidate.

`cmp` of the three template pairs: no output and exit 0 for each pair, on the base and on the candidate.

DoD, the command of section Acceptance, run on the working tree that the candidate commits: exit 0. `check:tree` reported 193 tests, 193 pass, 0 fail. The twelve files reported 353 tests, 353 pass, 0 fail, 0 skipped.
