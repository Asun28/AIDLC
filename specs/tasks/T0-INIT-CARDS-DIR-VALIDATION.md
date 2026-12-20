---
id: T0-INIT-CARDS-DIR-VALIDATION
title: "`aidlc init` refuses a blank `--cards-dir`, which the config schema refuses, before it writes anything (issue 1331)"
status: todo
branch: T0-INIT-CARDS-DIR-VALIDATION
worktree: D:\wt\AIDLC\T0-INIT-CARDS-DIR-VALIDATION
allow_paths:
  - src/cli/main.ts
  - tests/surface/readme.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-CARDS-DIR-VALIDATION.md
  - specs/tasks/T0-INIT-CARDS-DIR-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `aidlc init` gets a `--cards-dir` that the `cardsDir` rule of `ProjectConfig` refuses, an empty or white-space-only one, THEN it shall exit 1 before it writes anything, with or without `--dry-run` or `--force`, printing `init: --cards-dir must not be blank, not <JSON value>`.
  - R2. WHEN `aidlc init` gets no `--cards-dir` or one the rule accepts, it shall write the value, `specs/tasks` without the option, untrimmed as `cardsDir` and put the card template under it, as before this card.
  - R3. docs/OPERATIONS.md Setup shall state (a) the `cardsDir` schema rule checks `--cards-dir`; (b) `init` exits 1 for a blank one, names the option and writes nothing; (c) also with `--dry-run`, `--force` or a config; (d) an accepted value stays untrimmed.
  - R4. `changelog.d/T0-INIT-CARDS-DIR-VALIDATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/readme.test.ts` has one test `T0-INIT-CARDS-DIR-VALIDATION acceptance 1` per refused value of the Test cases section. Each of its six runs exits 1 with the R1 text as all of stderr, an empty stdout and the target digest as before. RED on the base: each test fails at its first run, which exits 0 or fails with ENOENT. [R1] [dod arm 2]
  - 2. Same file, acceptance 2: each control row exits 0; the loaded config has the row's `cardsDir`, and `_TEMPLATE.md` is under it. It passes on the base. [R2] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed, the tests of T0-INIT-SHIP-PATH-VALIDATION and T0-INIT-CARDS-DIR-INSTRUCTIONS included. [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2]
  - 5. Reviewer-verified against the diff: the check runs in the action after the `--ship-path` check and before `fileArg` and `initProject`. It parses with `ProjectConfig.shape.cardsDir`, and `initProject` receives `o.cardsDir` unchanged. R3 and R4 hold. [R1] [R2] [R3] [R4]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-INIT-CARDS-DIR-INSTRUCTIONS]
budget: 45
tdd: true
diagnosis:
  root_cause: "On 4d92b3a8 with the T0-INIT-SHIP-PATH-VALIDATION and T0-INIT-CARDS-DIR-INSTRUCTIONS prototypes, the `init` action passes `o.cardsDir` to `initProject` unchecked (src/cli/main.ts:453). `initProject` writes the card template under it (src/scaffold/init.ts:238) and writes it as `cardsDir` (:250). The `nonBlank` rule (src/config.ts:12, :131) refuses a blank value at the next load, so `aidlc doctor` exits 1."
  same_class: "T0-INIT-SHIP-PATH-VALIDATION checks `--ship-path`. `readProfile` (src/scaffold/init.ts:153) checks `--profile` and `--reviewer-model` before any write, and `fileArg` checks `[dir]`. `--force`, `--dry-run` and `--no-hooks` are flags. `--cards-dir` is the last `init` value that reaches the config unchecked."
forbid: [network]
non_goals:
  - "a change of the config schema or a check in `initProject`: the CLI is the only caller that takes text"
  - "a trim or other normalization of an accepted value, or a path rule beyond the schema, such as an absolute path or `..`: init writes it as given, as before"
  - "repair of a config that an earlier `init` wrote with a blank `cardsDir`: without `--force` init keeps it, as before"
  - "a helper shared with the `--ship-path` check, and the `--cards-dir` help text and default: unchanged"
hygiene: "No file is in the verify-card-run-writes coverage. Prototype on 4d92b3a8 with the two prior prototypes: 34 changed lines (main.ts 3, readme.test.ts 28, docs 2, fragment 1). Budget 45 is 132% of 34. Evidence: _local/orch-2026-12-19/issue-1331/."
doc_sync: "docs/OPERATIONS.md, Setup: one paragraph after the `--cards-dir <dir>` paragraph of T0-INIT-CARDS-DIR-INSTRUCTIONS. The usage line at line 9 stays."
---

# T0-INIT-CARDS-DIR-VALIDATION

Issue: 1331

## Deliverable
`aidlc init` refuses a blank `--cards-dir` before it writes anything. A blank value no longer leaves a config that `aidlc doctor` refuses.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z; its window ends 2026-12-21 at 20:17Z. Under it new issues run through `aidlc orch`, and Codex settles a decision (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). The orchestrator filed issue 1331 on 2026-12-20 from a finding of the drafter of the issue 1300 and 1302 cards. It is a new issue under that delegation. Codex's solution, `solutions/answer-A11.txt`, is the decision: class READY, this card, 80-95 lines with run records, after issue 1300 and then 1302. The action checks `o.cardsDir` with `ProjectConfig.shape.cardsDir.safeParse`, after the `--ship-path` check. A failure calls `fail` with `--cards-dir`, the schema error and the JSON value. The check holds with `--dry-run`, with `--force` and with a config present. An accepted value passes unchanged; the schema and `initProject` stay. Codex found no owner question.

## Design
Two lines follow the `--ship-path` check of T0-INIT-SHIP-PATH-VALIDATION. The first parses `o.cardsDir` with `ProjectConfig.shape.cardsDir`, the rule the config loads with. On failure the second calls `fail` with `init: --cards-dir`, the schema messages joined by `; `, and `not` with the JSON value. The schema has one message here, `must not be blank`. Commander always gives a string, `specs/tasks` without the option. The check runs before `fileArg` resolves `[dir]` and before any read of the target. When `--ship-path` is refused too, its message wins, since its check runs first. This card shares no helper with that check.

## Test cases
Each run is `bin/aidlc.js init <target> --json` through the `initCli` fixture of the file. `digest` hashes each path under the target with the bytes of each file (SHA-256), or reads `absent`.

Acceptance 1 has one test per refused value: `""`, `"   "` (three spaces) and `"\t\n"` (a tab and a line feed). Each test runs six times, with and without `--dry-run`, on three targets: absent (`freshTarget`), initialized by `initProject` in the test, and that target with `--force`.

| Value | Base, first run (absent target, no `--dry-run`) |
|---|---|
| `""` | exit 0, config `cardsDir` `""`, `_TEMPLATE.md` at the target root |
| `"   "` | exit 0, config `cardsDir` `"   "` |
| `"\t\n"` | on Windows, exit 1 with an ENOENT `mkdir` error after other files are written |

Acceptance 2, control rows, each on an absent target: no `--cards-dir` and `specs/tasks` give `specs/tasks`. `docs/cards` gives `docs/cards`. ` docs/cards` (a leading space) gives ` docs/cards`, untrimmed. A leading space is used, since Windows drops a trailing space from a directory name.

## RED
The new tests call the existing CLI through `initCli`, as T0-INIT-SHIP-PATH-VALIDATION acceptance 1 does. They add only `createHash` of `node:crypto` and no new module, so no stand-in is needed: RED reaches the assertions. On the base, each acceptance 1 test fails at its `deepEqual` on its first run (`red.txt`). Acceptance 2 passes there.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | the given value passed on unchecked, as on the base | acceptance 1, all three values |
| M2 | blank read by truthiness | acceptance 1, `"   "` and `"\t\n"` |
| M3 | the check moved after `initProject` | acceptance 1, first run (target written) |
| M4 | no check under `--dry-run` | acceptance 1, the `--dry-run` run on the absent target |
| M5 | no check when the target holds `aidlc.config.json` | acceptance 1, the initialized target |
| M6 | no check under `--force` | acceptance 1, the initialized target with `--force` |
| M7 | the accepted value trimmed | acceptance 2, row ` docs/cards` |
| M8 | a value that holds any white space refused | acceptance 2, row ` docs/cards` |
| M9 | the message without the value | acceptance 1, first run |
| M10 | the default `specs/tasks` refused | acceptance 2, row with no `--cards-dir` |

## Order with other cards
This card depends on T0-INIT-CARDS-DIR-INSTRUCTIONS (issue 1302), which depends on T0-INIT-SHIP-PATH-VALIDATION (issue 1300). It runs after both, as Codex ordered. It shares `src/cli/main.ts`, `tests/surface/readme.test.ts` and docs/OPERATIONS.md with the issue 1300 card, and docs/OPERATIONS.md with the issue 1302 card. Its check reads the value whose rendering the issue 1302 card adds. Both cards leave a blank `--cards-dir` out of scope. `depends_on` names the issue 1302 card alone, and the chain gives Codex's order. No other open card lists `src/cli/main.ts` or `tests/surface/readme.test.ts` (`impact.txt`). Five other open cards list docs/OPERATIONS.md, each for another section: T0-CARD-CI-OBSERVATION (Ship gates), T0-RECOVERY-AUTH-EXAMPLE, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON. This card adds two lines in Setup, so a line they cite below it moves down by 2.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 34 lines, which leaves 65 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. The PR thus forecasts 69 to 79 lines before repairs; Codex forecast 80 to 95. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on the base each acceptance 1 test fails at its first run.

## Draft evidence
In `_local/orch-2026-12-19/issue-1331/`, on 4d92b3a8 with the T0-INIT-SHIP-PATH-VALIDATION and T0-INIT-CARDS-DIR-INSTRUCTIONS prototypes committed in the scratch worktree: `repro.txt` (by `repro.sh`), `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `validate.txt`, `impact.txt`, `numstat.txt` and `proto.diff` (this card's change alone). Codex agreement: `prompt-1.md` and `answer-1.txt`, AGREE in round 1. R3 and acceptance 1 were then shortened, as its optional note asked; no statement changed.

## PR summary
### What
`aidlc init` now refuses a blank `--cards-dir` before it writes any file.
### Why / Intent
Issue 1331: `init --cards-dir ''` exited 0 and wrote a config that `aidlc doctor` refuses.
### How / Behaviour
The `init` action parses `--cards-dir` with `ProjectConfig.shape.cardsDir` after the `--ship-path` check. A refused value exits 1 with `init: --cards-dir must not be blank, not <JSON value>`.
### System impact
An accepted value goes to `initProject` unchanged and untrimmed. The schema and `initProject` are unchanged.
### Security
No new input path. The check stops a bad value at the CLI boundary.
### Tests and review
`tests/surface/readme.test.ts` adds acceptance 1 (three blank values, six runs each) and acceptance 2 (four accepted rows). Mutants M1-M10 each fail the item named.
### Risk
Low: only a blank value changes behaviour. Rollback is a revert.
### Ownership
Card T0-INIT-CARDS-DIR-VALIDATION, goal g-20261220181538-1f0427, issue 1331.
### Docs
docs/OPERATIONS.md, Setup, and `changelog.d/T0-INIT-CARDS-DIR-VALIDATION.md`.

## Attempt evidence
RED on d0208772 (test only, base 9bd6e8b4): each acceptance 1 test fails at its `deepEqual` on its first run. Acceptance 2 passes. Not at load.

| Item | Proof | Result |
|---|---|---|
| 1-3, 6 | the DoD: 84 tests, 81 pass, 3 skipped, 0 fail | pass |
| 4 | M1-M10 of the Mutants table, each alone, fail the item named | pass |

Guard sweep: the schema check (M1, M2, M10), its place before any write (M3-M6), the message value (M9), the untrimmed pass-on (M7, M8).
