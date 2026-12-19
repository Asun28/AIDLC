---
id: T0-INIT-SCANNER-BASE
title: "`aidlc init` adds a base other than `main` to the pull request and push branch lists of `security-scanners.yml` (issue 1214)"
status: todo
branch: T0-INIT-SCANNER-BASE
worktree: D:\wt\AIDLC\T0-INIT-SCANNER-BASE
allow_paths:
  - src/scaffold/init.ts
  - tests/surface/init-base-ci.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-SCANNER-BASE.md
  - specs/tasks/T0-INIT-SCANNER-BASE.md
dod_command: npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the base that `aidlc init` reads for the config is not `main`, init shall write `security-scanners.yml` with that base quoted after `main` in the `pull_request` and `push` branch lists, and no other change.
  - R2. WHEN that base is `main` or no base is read, `aidlc init` shall write `security-scanners.yml` with the template's bytes.
  - R3. WHEN `security-scanners.yml` exists and `--force` is not set, `aidlc init` shall keep its bytes and list it in `skipped`.
  - R4. WHEN `--dry-run` is set and R3 does not apply, `aidlc init` shall list `security-scanners.yml` in `created` and write no file.
  - R5. docs/OPERATIONS.md (Setup) shall state (a) that init lists a base other than `main`, quoted, beside `main` in both branch lists of `security-scanners.yml`; (b) that on `main` or with no base read, the file keeps the template's bytes; (c) this card.
  - R6. docs/OPERATIONS.md (Setup) shall state (a) that a GitHub ship waits for at least one check, which the scanner job alone may give; (b) that teams still need their own application tests.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/init-base-ci.test.ts`, `T0-INIT-SCANNER-BASE` acceptance 1. Targets on master, on develop, on `work` with remote default `release/2.0`, and with HEAD `1.10` (a number unless quoted) hold `build.gradle` and get the claude-github profile. The config base is that base, the parsed workflow equals the parsed template with both lists `[main, <base>]`, and `security-scanners.yml` is the only workflow created. RED on 65f2ddb4. [R1] [dod arm 2]
  - 2. Same describe, acceptance 2: on main, and in a directory with no repository, the workflow equals the template. [R2] [dod arm 2]
  - 3. Same describe, acceptance 3: a held workflow keeps its bytes and is listed in `skipped`; a dry run on develop reports it created and writes none. [R3] [R4] [dod arm 2]
  - 4. The typecheck and every other DoD test pass, `check:tree` (`mirror.test.ts`, `readme.test.ts`) included. [dod arm 1] [dod arm 2]
  - 5. Attempt evidence: each mutant fails item 1, 2 or 3: `main` rendered, an empty base rendered, the base unquoted, `replace` for `replaceAll`, `force` write mode, no workflow-name check. [R1] [R2] [R3]
  - 6. Reviewer-verified against the diff: R5, R6, R7, that init reads the base once, before its first write, and that no template or `src/delivery/` file changes. [R1] [R5] [R6] [R7]
depends_on: [T0-INIT-PRESERVE-EVAL-SUITE]
budget: 52
tdd: true
diagnosis:
  root_cause: "On 65f2ddb4 init.ts:219 copies `security-scanners.yml` as bytes, and :230 reads the base only later, for the config. The template names `main` alone in both branch lists (:5, :7). GitHub filters a pull request by its target branch, so a PR to another base gets no scanner check."
  same_class: "`aidlc-ci.yml` runs on every pull request (no branch filter) but pushes of `[main, master]` only; `agent-evals.yml` filters by path. Init skips both in a target that does not list aidlc. The ship gate (github-ship.ts:663) waits for a nonempty check set and stays."
forbid: [network]
non_goals:
  - "the `base` of an existing `aidlc.config.json`: init reads the base from the ref files, as for a config it creates"
  - "the push list of `aidlc-ci.yml`, outside the issue's scope"
  - "a template change: both copies of `security-scanners.yml` stay identical (templates.test.ts)"
  - "an application test workflow, the ship gate, and the settings and hook merge"
hygiene: "No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md, Setup: a paragraph after the T0-INIT-CI-DEPENDENCY paragraph (line 79). The pinned line 19 and line 77 stay."
---

# T0-INIT-SCANNER-BASE

Issue: 1214

## Deliverable
A repository whose base is not `main` gets a scanner check on its first pull request: init lists that base in `security-scanners.yml`.

## Shared hunks
T0-INIT-PRESERVE-EVAL-SUITE (issue 1213) runs first. Hunks on 65f2ddb4:
- src/scaffold/init.ts: two lines after :44, two after :163, one `copyTree` line after :184; :230 removed.
- tests/surface/init-base-ci.test.ts: one import after :7; one describe at the end.
- docs/OPERATIONS.md: one paragraph after :79.

A three-way merge with the 1213 prototype is clean, and the DoD tests pass on it. `aidlc cards impact` finds no other open card on these lines. Issues 1215 and 1216 follow in the workflow templates. Init rewrites only the `branches: [main]` lines, so a new trigger passes through.

## Size estimate
The card PR, run records included, stays within the issue's 99-line cap. The prototype changes 49 lines, and `budget: 52` leaves 47 lines for run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 65f2ddb4 item 1 fails.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at 68d09eac (base 92cc0a85): acceptance 1 | lists hold `main` alone |
| 1 to 4 | the DoD after the fix | exit 0; `check:tree` 470 pass; the DoD tests 88 pass |
| 5 | M1 to M6 of item 5, each applied alone to `init.ts`, then restored | each fails test 1, 2 or 3 |
| 6 | the diff of `init.ts`, the doc and the fragment | for R3 |

Guard sweep: the `main` check (M1), the base check (M2), the quoting (M3), `replaceAll` (M4), the create mode (M5) and the name check (M6) each fail a new test when loosened.

## PR summary
### What
`aidlc init` lists a base other than `main`, quoted, beside `main` in both branch lists of `security-scanners.yml`. On `main` or with no base, the file keeps the template's bytes.
### Why / Intent
Issue 1214. A pull request to a `master` or `develop` base got no scanner check, so a GitHub ship could wait for a check that never came. The template stays unchanged.
### How / Behaviour
`initProject` reads the base once, before its first write. `copyTree` rewrites each `branches: [main]` line of the scanner workflow and writes it in create mode.
### System impact
CLI/API/state compatibility: Not applicable: no option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: the same ref reads, now made earlier.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: init writes only its own template paths.
Untrusted input: the base comes from validated ref names and is written as a JSON string.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
A new describe in `init-base-ci.test.ts` parses the workflow for four bases, `main`, no repository, a held file and a dry run.
Failure cases: six mutants each fail a new test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: one rewrite of two template lines.
Failure and detection: a wrong list shows in the written workflow and in its pull request checks.
Rollback and state recovery: revert the commit; init stores no state.
### Ownership
Card T0-INIT-SCANNER-BASE, issue 1214.
### Docs
`docs/OPERATIONS.md` (Setup) and the changelog fragment.
