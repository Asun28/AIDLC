---
id: T0-INIT-SHIP-PATH-VALIDATION
title: "`aidlc init` refuses a `--ship-path` other than `scaffold`, `github` or `dry-run`, a blank one included, before it writes anything (issue 1300)"
status: todo
branch: T0-INIT-SHIP-PATH-VALIDATION
worktree: D:\wt\AIDLC\T0-INIT-SHIP-PATH-VALIDATION
allow_paths:
  - src/cli/main.ts
  - tests/surface/readme.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-SHIP-PATH-VALIDATION.md
  - specs/tasks/T0-INIT-SHIP-PATH-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `aidlc init` gets a `--ship-path` other than `scaffold`, `github` or `dry-run`, a blank one included, THEN it shall exit 1 before it writes anything, printing `init: --ship-path must be scaffold, github or dry-run, not <JSON value>`.
  - R2. WHEN `aidlc init` gets no `--ship-path`, or one of those three names, it shall write the config as on a73fe953, with or without `--profile`.
  - R3. docs/OPERATIONS.md (Setup) shall state (a) `--ship-path` takes `scaffold`, `github` or `dry-run`; (b) for any other value, a blank one included, `init` exits 1 and names the three; (c) it then writes nothing, also with `--dry-run`.
  - R4. `changelog.d/T0-INIT-SHIP-PATH-VALIDATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/readme.test.ts`, test `T0-INIT-SHIP-PATH-VALIDATION acceptance 1`: each refused row of the Test cases section exits 1 with the R1 text as all of stderr, an empty stdout and the target as before. RED on a73fe953: row `githbu` exits 0 and writes the target. [R1] [dod arm 2]
  - 2. Same file, acceptance 2: each control row exits 0, and the written config has the row's `shipPath`. It passes on a73fe953. [R2] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed. [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2]
  - 5. Reviewer-verified against the diff: the check runs first in the action, before `initProject`. The accepted names come from the `shipPath` enum of `ProjectConfig`. R3 and R4 hold. [R1] [R3] [R4]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "On a73fe953 `init` declares `--ship-path <name>` (src/cli/main.ts:442) with a union type but no runtime check (:447). `initProject` writes the value (src/scaffold/init.ts:248), and the schema enum (src/config.ts:140) refuses it at the next load. A blank value reads as absent at :248, so the template's `dry-run` is written."
  same_class: "`--ship-path` is the only `init` option with a closed set of values. `--profile` and `--reviewer-model` are checked by `readProfile` (src/scaffold/init.ts:151) before any write, and `[dir]` by `fileArg`. A blank `--cards-dir` also writes a config that the `nonBlank` schema refuses; that is outside issue 1300 and goes to a follow-up issue."
forbid: [network]
non_goals:
  - "a check in `initProject`: its callers pass the typed union, and the CLI is the only caller that takes text"
  - "repair of a config that an earlier `init` wrote with a bad ship path: without `--force` init keeps it, as on a73fe953"
  - "Commander `choices()` and the `--ship-path` help text: both unchanged"
hygiene: "No file is in the verify-card-run-writes coverage. Prototype on a73fe953: 39 changed lines (main.ts 8, readme.test.ts 28, docs 2, fragment 1). Budget 50 is 128% of 39. Evidence: _local/orch-2026-12-19/issue-1300/."
doc_sync: "docs/OPERATIONS.md, Setup: one paragraph after the `--no-hooks` paragraph (line 15). The usage line at line 9 already lists the three names and stays."
---

# T0-INIT-SHIP-PATH-VALIDATION

Issue: 1300

## Deliverable
`aidlc init` refuses a `--ship-path` other than `scaffold`, `github` or `dry-run` before it writes anything. A misspelled value no longer leaves a project whose config does not load.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Under it new issues run through `aidlc orch`, and Codex settles a decision. Issue 1300 was filed at about 09:25Z under the owner's account by another session. It is therefore a new issue under that delegation (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "### #1300" of `solutions/answer-A7.txt`, is the decision: class READY, this card, 55-75 lines, dispatch 4. It checks an explicitly given value in the `init` action before `initProject`. It refuses any value but the three names, names the option and the three choices, and keeps omission as it is. It extends the CLI fixtures of `tests/surface/readme.test.ts`. Codex found no owner question.

## Design
The action reads `o.shipPath` as text. When the option is given, it looks the value up in `ProjectConfig.shape.shipPath.unwrap().options`, the enum the config schema loads with. A value not found calls `fail` with the R1 text, which exits 1. The check is exact, so a blank value, `GitHub` and ` github` are refused, as the schema refuses them. `initProject` receives the checked name, or `undefined` without the option. The check runs before `fileArg` resolves `[dir]` and before any read of the target.

## Test cases
Each row runs `bin/aidlc.js init <target> --json` through the existing `initCli` fixture of the file.

Acceptance 1, refused rows. Each runs twice: on an absent target (`freshTarget`) and on an empty one (`tmpDir`).

| `--ship-path` | `--dry-run` | Base a73fe953 |
|---|---|---|
| `githbu` | no | exit 0, config `githbu` |
| `githbu` | yes | exit 0, report on stdout |
| `""` | no | exit 0, config `dry-run` |
| `""` | yes | exit 0, report on stdout |
| `GitHub` | no | exit 0, config `GitHub` |
| `" github"` | no | exit 0, config `" github"` |

Acceptance 2, control rows, each on an absent target: `--ship-path scaffold`, `github` and `dry-run` give that name. No `--ship-path` gives the template's `dry-run`. `--profile claude-github --reviewer-model test-model-a --ship-path scaffold` gives `scaffold` over the profile's `github`.

## RED
The new tests call the existing CLI through `initCli`, as T1-INIT-PROFILE acceptance 4 does. They import no new module, so no stand-in is needed. On a73fe953 acceptance 1 fails at its `deepEqual` on the first row: exit 0, the report on stdout and a written target (`red.txt`). Acceptance 2 passes there.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | the given value passed on unchecked, as on a73fe953 | acceptance 1, row `githbu` |
| M2 | presence read by truthiness | acceptance 1, row `""` |
| M3 | the check moved after `initProject` | acceptance 1, row `githbu` (target written) |
| M4 | the value compared without case | acceptance 1, row `GitHub` |
| M5 | the value compared trimmed | acceptance 1, row `" github"` |
| M6 | `scaffold` missing from the accepted names | acceptance 2, row `scaffold` |
| M7 | no check under `--dry-run` | acceptance 1, row `githbu` with `--dry-run` |
| M8 | an absent option refused too | acceptance 2, row with no `--ship-path` |
| M9 | the checked value not passed to `initProject` | acceptance 2, row `scaffold` |

## Order with other cards
Codex serialized this card after T0-EVAL-THRESHOLD-VALIDATION (issue 1303) and T0-CLI-LIMIT-HOURS-VALIDATION (issue 1298). Both changed `src/cli/main.ts` and have merged (PRs 1327 and 1328). No open card lists `src/cli/main.ts` or `tests/surface/readme.test.ts` (`impact.txt`). T0-INIT-CARDS-DIR-INSTRUCTIONS (issue 1302, drafted with this card) runs after it, since both change docs/OPERATIONS.md Setup. Five other open cards list docs/OPERATIONS.md, each for another section: T0-CARD-CI-OBSERVATION (Ship gates), T0-RECOVERY-AUTH-EXAMPLE (line 302), T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (the review sections). This card adds two lines after line 15, so a line they cite below it moves down by 2.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 39 lines, which leaves 60 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. The PR thus forecasts 74 to 84 lines before repairs; Codex forecast 55 to 75 before the prototype. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on a73fe953 item 1 fails at its first row.

## Draft evidence
In `_local/orch-2026-12-19/issue-1300/`, on a73fe953: `repro.txt` (by `repro.sh`), `red.txt`, `green.txt`, `dod.txt`, `dod-stacked.txt` (the DoD tests after the round-1 doc edit, T0-INIT-CARDS-DIR-INSTRUCTIONS on top), `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt`, `impact.txt` and `proto.diff`.

## PR summary
### What
`aidlc init --ship-path githbu` now exits 1 and writes nothing. Before, it wrote an `aidlc.config.json` that the next command refused to load.
### Why / Intent
Issue 1300: the option had a TypeScript union type but no runtime check. A Commander `choices()` call was not taken; it changes the help text, a non-goal.
### How / Behaviour
The `init` action in `src/cli/main.ts` looks the given value up in the `shipPath` enum of `ProjectConfig` first. A value not found exits 1 with `init: --ship-path must be scaffold, github or dry-run, not <JSON value>`.
### System impact
CLI/API/state compatibility: the three names and an absent option behave as before; any other value, a blank one included, now exits 1.
Performance and resource lifetime: one array lookup; no new file read or process.
Concurrency and locking: Not applicable: the check runs before any write or lock.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: the option text, compared exactly with three fixed names.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/readme.test.ts` adds acceptance 1 (refused rows) and acceptance 2 (control rows), both through `bin/aidlc.js`.
Failure cases: a misspelling, a blank value, `GitHub` and ` github`, with and without `--dry-run`.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: only a value the config schema refuses now exits early.
Failure and detection: init prints the refusal on stderr and exits 1.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-INIT-SHIP-PATH-VALIDATION, goal g-20261220163632-258feb, issue 1300.
### Docs
docs/OPERATIONS.md, Setup, and `changelog.d/T0-INIT-SHIP-PATH-VALIDATION.md`.

## Attempt evidence
RED on b3d2630c (test only, base 4d92b3a8): acceptance 1 fails at its `deepEqual` on row `githbu`, absent target (exit 0, report on stdout), not at load. Acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 6 | the DoD: acceptance 1 and 2, earlier tests unchanged, typecheck | pass |
| 4 | M1-M9 of the Mutants table, each alone, fail the item named | pass |

Guard sweep: presence check (M2, M8), exact comparison (M1, M4, M5), accepted names (M6), position before writes (M3, M7), value passed on (M9). Equivalent: none.
