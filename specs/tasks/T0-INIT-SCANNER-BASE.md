---
id: T0-INIT-SCANNER-BASE
title: "`aidlc init` adds a base other than `main` to the pull request and push branch lists of `security-scanners.yml` (issue 1214)"
status: merged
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
