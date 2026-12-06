---
id: T0-ENV-NAMES-ONE
title: "`src/core/env-name.ts` holds the names of the environment variables aidlc reads and sets as `ENV_NAMES`, and every site under `src/` uses them with its own precedence"
status: merged
branch: T0-ENV-NAMES-ONE
worktree: D:\wt\AIDLC\T0-ENV-NAMES-ONE
allow_paths:
  - src/core/env-name.ts
  - src/state/journal.ts
  - src/state/paths.ts
  - src/hooks/index.ts
  - src/cli/main.ts
  - src/delivery/ops.ts
  - src/delivery/web.ts
  - src/evals/runner.ts
  - src/review/repro.ts
  - tests/infra/env-name.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/surface/cli-cwd-paths.test.ts
  - changelog.d/T0-ENV-NAMES-ONE.md
  - specs/tasks/T0-ENV-NAMES-ONE.md
dod_command: npm run typecheck && node --test tests/infra/env-name.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/journal.test.ts tests/infra/paths.test.ts tests/infra/ops.test.ts tests/infra/web-version.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/health-op.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/two-windows.test.ts tests/surface/hooks.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-activity.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/fix-task-clear.test.ts tests/surface/orch-cli.test.ts tests/surface/evals.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/infra/env-name.test.ts`, new test `T0-ENV-NAMES-ONE acceptance 1`, through a namespace import of `src/core/env-name.ts`. `ENV_NAMES` deep-equals the object of section Names, written as a literal. [R1] [dod arm 2]
  - 2. `tests/surface/task-ps1-argv.test.ts`, new test `T0-ENV-NAMES-ONE acceptance 2`, with the file's `sourceFiles` and `parse`. The list of `[file, text]` of each string literal, no-substitution template literal and identifier under `src/` whose text matches the R2 pattern, outside `src/core/env-name.ts`, is `[]`. The walk lists `src/state/journal.ts` and `src/cli/main.ts`. [R2] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, `cli-cwd-paths.test.ts` aside (item 10), among them the session precedence of `journal.test.ts:124-139`, the state override of `paths.test.ts:20`, the fix-task rows of `hooks.test.ts:135` and :686, the approval rows of `prod-gate-generation.test.ts`, the target rows of `health-op.test.ts`, the run worker rows of `run-driver.test.ts:540-575`, the renewal rows of `lease-heartbeat.test.ts` and `fault-points.test.ts`. [R3] [dod arm 2]
  - 4. Guard sweep in the attempt evidence. Each row is an edit, run alone against the named test file, then restored by copy. `resolveSessionId` reading `claudeSession` before `session` fails `journal.test.ts`. `resolveStatePaths` reading `fixTask` fails `paths.test.ts`. The fix-task read of the hooks reading `session` fails `hooks.test.ts`. `ops.ts` setting `stateDir` in place of `targetEnv` fails `health-op.test.ts`. [R3] [dod arm 2]
  - 5. Receipt in Attempt evidence: after `npm run build` in the worktree, `npm run bench -- --check` exits 0, and the `modules` count of each journey equals the count of a scratch build of the base. [R3]
  - 6. `npm run typecheck` exits 0, with `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R1] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R4] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1, 2 and 10 on the base. Items 1 and 2 fail, and the new passing row of item 10 fails. [R1] [R2] [R5]
  - 9. Reviewer-verified against the diff. Each site of section Names uses the key that names its base variable, keeps its base operator (`||`, `??`, `!== '1'`, `=== '1'`, `envValue` or a truth test), and keeps its order of names. An object literal key becomes a computed key. [R3]
  - 10. `tests/surface/cli-cwd-paths.test.ts`: `variableName` also reads an element key `ENV_NAMES.<key>` as the value of that key, through a namespace import of `src/core/env-name.ts`, and as no name for another object or an unknown key. The source-text table gains the passing row `process.env[ENV_NAMES.session] || x` and the failing rows `process.env[ENV_NAMES.session] = 'x'`, `process.env[OTHER.session] || x` and `process.env[ENV_NAMES.nope] || x`. No base row changes, and `src/cli/main.ts` has no violation. [R5] [dod arm 2]
requirements:
  - R1. `src/core/env-name.ts` shall export `ENV_NAMES`, an object whose eight keys and values are those of section Names.
  - R2. Under `src/`, outside `src/core/env-name.ts`, no string literal and no identifier shall have a text that matches `^(AIDLC_[A-Z_]+|CLAUDE_CODE_SESSION_ID|RELEASE_APPROVAL)$`.
  - R3. For the same environment, event and state, each site of section Names shall read or set the variable it reads or sets on the base, with the base precedence and the base test for an empty value.
  - R4. `changelog.d/T0-ENV-NAMES-ONE.md` shall hold one line that states the deliverable.
  - R5. The CLI environment guard of `tests/surface/cli-cwd-paths.test.ts` shall accept a `process.env` read keyed by a member of `ENV_NAMES` exactly where it accepts the same read keyed by that member's string literal.
depends_on: []
budget: 120
tdd: true
sweep: "Main 429b550a. `git grep -n -E \"\\b(AIDLC_[A-Z_]+|CLAUDE_CODE_SESSION_ID|RELEASE_APPROVAL)\\b\" -- src`. Reads: `src/state/journal.ts:33-34` (`resolveSessionId`), `src/state/paths.ts:227` (`resolveStatePaths`), `src/hooks/index.ts:464` (approval, `??`), :527 (fix task), :612 (`hookSession`), :641 (lease renewal), `src/cli/main.ts:202` (doctor hook activity, `||`), :489 (doctor session, truth test), :803 and :1111 (`AIDLC_RUN_NO_SHIP`), :1661 (orch claim, `envValue` over two names). Sets: `src/delivery/ops.ts:158` (`env['AIDLC_TARGET_ENV']`), and object keys at `src/cli/main.ts:290` (three names), `src/delivery/web.ts:448`, `src/evals/runner.ts:143` and :160, `src/review/repro.ts:180`. The names also occur inside longer strings (`main.ts:473`, :491, `hooks/index.ts:492`) and in comments; neither is a literal of R2, and both stay. `scripts/`, `bench/`, `bin/` (`AIDLC_ENTRY_DEBUG` in `bin/resolve-entry.js`) and `tests/` are outside `src/`. `env-name.ts` is loaded on every hook journey (`src/config.ts:10`, imported by `hooks/index.ts:43`) and by the CLI (`cli/main.ts`), so no journey loads a new module. Already importing it: `main.ts`, `web.ts`, `config.ts`. `src/state/journal.ts` is in the coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` (`Journal.append`); `resolveSessionId` changes no write. `src/scaffold/init.ts:231-235` defines its own `envValue` for `PATH` and `PATHEXT`, the owner question of the issue. Issue 543 cited `journal.ts:34-35`, `hooks/index.ts:569`, :595 and `main.ts:352` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 543: whether `src/scaffold/init.ts` uses the core `envValue`; its own `envValue` and the `PATH` and `PATHEXT` reads stay as on the base"
  - "a change of precedence or of the empty-value rule at any site: the four session sites keep their different rules"
  - "the names inside longer strings, such as the doctor and approval messages, and in comments"
  - "names outside `src/`: `bin/`, `scripts/`, `bench/` and `tests/`"
  - "a new module under `src/`, a library export, a doc change and a raise of a bench ceiling"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Item 1 uses a namespace import, so a missing export fails that test alone (T1-ORCH-SELECT). Item 2 asserts on the matched list (T0-TEMP-CHECKOUT-BENCH); its pattern holds no backslash; grep the bytes of each written test anyway (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Item 4 sweeps the sites, not only the constant (T0-JOURNAL-PAYLOAD-AUDIT). `src/state/journal.ts` is in the verify-card-run-writes coverage record, so `tests/scenarios/fault-points.test.ts` is in the DoD; the change adds, removes and reorders no write, the expected outcome is 'in sync', and the sync commit moves at CLOSE on main. That file took 500 to 1700 s by hand on this host and 32 to 35 s in a loop-run DoD (T0-SHIP-CI-WAIT-FAULTS): keep the `loopDod` duration and check `loopDod.timedOut` in the evidence (T0-JOURNAL-PAYLOAD-GOAL). `src/cli/main.ts` changes, so `cli-cwd-paths.test.ts` is in the DoD (T0-CARD-DRIFT-REPORT-2); its rule (c) at :227-246 accepts a `process.env` element read only with a string key, so `process.env[ENV_NAMES.session]` at `main.ts:202`, :489, :803 and :1111 fails :764 until item 10 extends `variableName` (Codex round 1). Text readers in the DoD: `doc-claims.test.ts:24`, `release-version.test.ts:44`, `providers.test.ts:402` and `enum-once.test.ts:78` (`main.ts`); `enum-once.test.ts:18-19` (`evals/runner.ts`); `templates.test.ts:464` (the coverage record); `bench.test.ts:253` and `review-bench.test.ts:424` (every src file); `lease-ttl-once.test.ts`, `fix-task-path.test.ts`, `temp-checkout-once.test.ts`, `gate-line-once.test.ts`, `update-json.test.ts` and `task-ps1-argv.test.ts` run in `check:tree`. `hook-git-prefetch.test.ts` and `run-driver.test.ts` load `paths.ts` and `journal.ts` in a child by URL. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); edit no test while a background run reads it (T0-LOCK-ORDER-HARNESS). Overlap: `src/cli/main.ts` with T1-DOD-GATE and T1-INIT-PROFILE; `src/cli/main.ts`, `src/hooks/index.ts` and `tests/surface/task-ps1-argv.test.ts` with T0-CONFIG-DEFAULTS-ONE; `src/hooks/index.ts` with T0-CONFIG-PARSE-ONE (all todo). Issue 543, audit index 532; one card."
---

# T0-ENV-NAMES-ONE

From issue 543 (audit index 532). One card.

## Deliverable
The names of the environment variables aidlc reads and sets are one object in `src/core/env-name.ts`, and every site under `src/` reads or sets them through it with its base rule.

## Names
| Key | Variable | Sites (main 429b550a) |
|---|---|---|
| `session` | `AIDLC_SESSION` | `journal.ts:33`; `hooks/index.ts:612`; `main.ts:202`, :489, :1661; set at `main.ts:290` |
| `claudeSession` | `CLAUDE_CODE_SESSION_ID` | `journal.ts:34`; `hooks/index.ts:641`; `main.ts:202`, :489, :1661 |
| `stateDir` | `AIDLC_STATE_DIR` | `paths.ts:227`; set at `main.ts:290`, `web.ts:448`, `evals/runner.ts:143`, :160, `review/repro.ts:180` |
| `fixTask` | `AIDLC_FIX_TASK` | `hooks/index.ts:527` |
| `releaseApproval` | `RELEASE_APPROVAL` | `hooks/index.ts:464` |
| `releaseApprovalAlias` | `AIDLC_RELEASE_APPROVAL` | `hooks/index.ts:464` |
| `targetEnv` | `AIDLC_TARGET_ENV` | set at `delivery/ops.ts:158` |
| `runNoShip` | `AIDLC_RUN_NO_SHIP` | `main.ts:803`, :1111; set at `main.ts:290` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/env-name.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/journal.test.ts tests/infra/paths.test.ts tests/infra/ops.test.ts tests/infra/web-version.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/health-op.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/two-windows.test.ts tests/surface/hooks.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-activity.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/fix-task-clear.test.ts tests/surface/orch-cli.test.ts tests/surface/evals.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and the new passing row of item 10 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/env-name.ts` | 12 |
| `src/state/journal.ts` | 5 |
| `src/state/paths.ts` | 3 |
| `src/hooks/index.ts` | 9 |
| `src/cli/main.ts` | 14 |
| `src/delivery/ops.ts` | 3 |
| `src/delivery/web.ts` | 4 |
| `src/evals/runner.ts` | 5 |
| `src/review/repro.ts` | 3 |
| `tests/infra/env-name.test.ts` | 8 |
| `tests/surface/task-ps1-argv.test.ts` | 18 |
| `tests/surface/cli-cwd-paths.test.ts` | 14 |
| Changelog fragment | 1 |
| Margin | 21 |

## PR summary

### What
`src/core/env-name.ts` now exports `ENV_NAMES`, the names of the eight environment variables aidlc reads and sets. Every read and set site under `src/` uses it. Behaviour does not change.

### Why / Intent
Issue 543: the names were string literals at about twenty sites, so a rename or a typo had no single place. The option not taken: one shared reader function, because the four session sites use different precedence and empty-value rules.

### How / Behaviour
Each site replaces its literal with the `ENV_NAMES` key that names the same variable. Each keeps its operator (`||`, `??`, `!== '1'`, `=== '1'`, `envValue` or a truth test) and its order of names. Object keys become computed keys. Read `src/core/env-name.ts`, then `src/state/journal.ts`, `src/state/paths.ts`, `src/hooks/index.ts` and `src/cli/main.ts`.

### System impact
The process environment, the records and the journal stay the same.
CLI/API/state compatibility: Not applicable: no command, option, variable name or record changes.
Performance and resource lifetime: Not applicable: `env-name.ts` already loads on every hook and CLI journey; the bench module counts equal the base.
Concurrency and locking: Not applicable: no lock or write changes.

### Security
The change moves names into one constant.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: the same variables are read with the same rules.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test checks `ENV_NAMES`. A surface test checks that no `src` literal or identifier outside `env-name.ts` is one of the names. The CLI environment guard test accepts `process.env[ENV_NAMES.<key>]` reads.
Failure cases: the guard test refuses an `ENV_NAMES` key as a write, on another object, or as an unknown key; four site mutants fail the base tests.
Evidence and verification limits: the DoD result, the RED receipt and the bench receipt are in the Attempt evidence section. CI runs the full suite and the build.

### Risk
Low. Each site keeps its operator and order, and the base tests pass unchanged.
Failure and detection: a wrong key shows as a failed session, state, fix-task, approval or target test.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-ENV-NAMES-ONE, goal g-20261206222956-b58274, issue 543.

### Docs
Not applicable: no command, file or flag changes; `changelog.d/T0-ENV-NAMES-ONE.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22, base origin/main 81ea6f2d. Effort: medium. TEMP and TMP: default. Commits: RED tests ff9ba574, implementation and changelog 1ee7261e, card text after them.

The sweep names main 429b550a. On 81ea6f2d T0-CONFIG-PARSE-ONE (PR 849) moved the hook sites: approval `hooks/index.ts:458`, fix task :521, `hookSession` :606, lease renewal :635. The other sites are at the lines of the sweep. No site changed form. `resolveSessionId` now reads `env[ENV_NAMES.session]` into a local `own` first: tsc does not narrow an element access keyed by a property access (TS2322). The truth test is the same.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/env-name.test.ts` `T0-ENV-NAMES-ONE acceptance 1` | pass |
| 2 | `tests/surface/task-ps1-argv.test.ts` `T0-ENV-NAMES-ONE acceptance 2` | pass |
| 3 | DoD run below; `git diff 81ea6f2d -- tests/` changes only the three files of items 1, 2 and 10, and deletes one line, the doc comment of `variableName` | pass |
| 4 | Guard sweep below, rows G1 to G4 | pass |
| 5 | Bench receipt below | pass |
| 6 | `npm run typecheck` exits 0 in the DoD run; `export-importers.test.ts`, `layers.test.ts` and `removed-surface.test.ts` on 1ee7261e: 36 pass, 0 fail | pass |
| 7 | `changelog.d/T0-ENV-NAMES-ONE.md`; `changelog-fragments.test.ts` on 1ee7261e, run alone after the fragment was written: exit 0 | reviewer, pass |
| 8 | RED receipt below | pass |
| 9 | Diff of `src/` | reviewer |
| 10 | `tests/surface/cli-cwd-paths.test.ts` table row and `the CLI changes neither the process directory nor the environment [R1] [R8]` on `src/cli/main.ts` | pass |

Budget (added plus deleted outside the card file, `git diff --numstat 81ea6f2d`): `main.ts` 14, `env-name.ts` 12, `ops.ts` 3, `web.ts` 4, `evals/runner.ts` 5, `hooks/index.ts` 9, `repro.ts` 3, `journal.ts` 6, `paths.ts` 3, `env-name.test.ts` 8, `cli-cwd-paths.test.ts` 16, `task-ps1-argv.test.ts` 15, changelog 1: 99 of 120.

### Guard sweep

A script file outside the worktree applied each mutant, ran the named test file alone and restored the file by copy.

| Row | Mutant | Test file | Result |
|---|---|---|---|
| G1 | `resolveSessionId` reads `claudeSession` before `session` | `tests/infra/journal.test.ts` | exit 1: session precedence: AIDLC_SESSION, then the Claude Code session, then the persisted default token |
| G2 | `resolveStatePaths` reads `fixTask` | `tests/infra/paths.test.ts` | exit 1: AIDLC_STATE_DIR overrides the state root |
| G3 | the fix-task read of the hooks reads `session` | `tests/surface/hooks.test.ts` | exit 1, 6 fail: protect-tests: denies test edits only while a fix task is active, and 5 more |
| G4 | `ops.ts` sets `stateDir` in place of `targetEnv` | `tests/scenarios/health-op.test.ts` | exit 1, 2 fail: the health command runs once per call with the attempt's environment; aidlc release next closes an observed attempt from the bound health command |
| G5 | `variableName` reads `<any>.<key>` as a key of ENV_NAMES (object check dropped) | `tests/surface/cli-cwd-paths.test.ts` | exit 1: the table of source texts (`process.env[OTHER.session] \|\| x`) |
| G6 | `variableName` gives a name for an unknown key | `tests/surface/cli-cwd-paths.test.ts` | exit 1: the table of source texts (`process.env[ENV_NAMES.nope] \|\| x`) |

### Bench receipt

`npm run build` exits 0 in the worktree, then `npm run bench -- --check` exits 0 (`bench: every count within its ceiling (6 journeys)`). The base is a scratch build of 81ea6f2d (`git archive` into a lane folder, `npm run build`, same command, exit 0).

| Journey | modules, base | modules, candidate |
|---|---|---|
| hook.pre-bash | 114 | 114 |
| hook.pre-edit | 114 | 114 |
| hook.prompt | 115 | 115 |
| hook.stop | 118 | 118 |
| hook.stop.200-goals | 118 | 118 |
| cli.start | 263 | 263 |

`fsCalls` differs (base 3, candidate 8 on hook.pre-bash): the scratch base is not a git checkout and has no state directory. It is within its ceiling and is not an item of this card.

### DoD

The card's `dod_command` on the source and test tree of 1ee7261e before the changelog fragment was written, run by hand in the background: `npm run typecheck` exits 0, then `node --test` of the thirty files.

```text
# tests 793
# suites 31
# pass 784
# fail 0
# cancelled 0
# skipped 9
# todo 0
# duration_ms 386751.2568
exit 0, 426 s wall time
```

### RED receipt

`node --test tests/infra/env-name.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/cli-cwd-paths.test.ts` on base 81ea6f2d with the tests of ff9ba574, exit 1. Item 1 fails (`ENV_NAMES` undefined), item 2 fails (the site literals), and the table test of item 10 fails on the new passing row `process.env[ENV_NAMES.session] || x`. Complete TAP:

```text
TAP version 13
# Subtest: envValue (card T0-ENV-CASE) [R1]
    # Subtest: another letter case counts on win32: win32 {"SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives D:\\Win
    ok 1 - another letter case counts on win32: win32 {"SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives D:\\Win
      ---
      duration_ms: 5.6308
      type: 'test'
      ...
    # Subtest: the exact spelling first: win32 {"SystemRoot":"D:\\\\A","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives D:\\A
    ok 2 - the exact spelling first: win32 {"SystemRoot":"D:\\\\A","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives D:\\A
      ---
      duration_ms: 0.2965
      type: 'test'
      ...
    # Subtest: the exact spelling first, standing after another: win32 {"SYSTEMROOT":"E:\\\\B","SystemRoot":"D:\\\\A"} read as SystemRoot gives D:\\A
    ok 3 - the exact spelling first, standing after another: win32 {"SYSTEMROOT":"E:\\\\B","SystemRoot":"D:\\\\A"} read as SystemRoot gives D:\\A
      ---
      duration_ms: 0.2232
      type: 'test'
      ...
    # Subtest: an empty value is missing: win32 {"SystemRoot":"","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives E:\\B
    ok 4 - an empty value is missing: win32 {"SystemRoot":"","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives E:\\B
      ---
      duration_ms: 0.3175
      type: 'test'
      ...
    # Subtest: the other spellings in key order: win32 {"systemroot":"F:\\\\C","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives F:\\C
    ok 5 - the other spellings in key order: win32 {"systemroot":"F:\\\\C","SYSTEMROOT":"E:\\\\B"} read as SystemRoot gives F:\\C
      ---
      duration_ms: 0.1415
      type: 'test'
      ...
    # Subtest: no spelling gives undefined: win32 {} read as SystemRoot gives undefined
    ok 6 - no spelling gives undefined: win32 {} read as SystemRoot gives undefined
      ---
      duration_ms: 0.1025
      type: 'test'
      ...
    # Subtest: only the exact name off win32: linux {"SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives undefined
    ok 7 - only the exact name off win32: linux {"SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives undefined
      ---
      duration_ms: 0.2022
      type: 'test'
      ...
    # Subtest: an empty value is missing off win32: linux {"HOME":""} read as HOME gives undefined
    ok 8 - an empty value is missing off win32: linux {"HOME":""} read as HOME gives undefined
      ---
      duration_ms: 0.2756
      type: 'test'
      ...
    # Subtest: the exact name is read off win32: linux {"HOME":"/home/u"} read as HOME gives /home/u
    ok 9 - the exact name is read off win32: linux {"HOME":"/home/u"} read as HOME gives /home/u
      ---
      duration_ms: 0.3664
      type: 'test'
      ...
    # Subtest: a key of another name before a matching one does not count: win32 {"PATH":"C:\\\\bin","SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives D:\\Win
    ok 10 - a key of another name before a matching one does not count: win32 {"PATH":"C:\\\\bin","SYSTEMROOT":"D:\\\\Win"} read as SystemRoot gives D:\\Win
      ---
      duration_ms: 0.5719
      type: 'test'
      ...
    # Subtest: a key of another name alone gives undefined: win32 {"PATH":"C:\\\\bin"} read as SystemRoot gives undefined
    ok 11 - a key of another name alone gives undefined: win32 {"PATH":"C:\\\\bin"} read as SystemRoot gives undefined
      ---
      duration_ms: 0.1794
      type: 'test'
      ...
    # Subtest: a non-enumerable own key counts (R3 decision 1 F1): win32 {} read as SystemRoot gives D:\\Win
    ok 12 - a non-enumerable own key counts (R3 decision 1 F1): win32 {} read as SystemRoot gives D:\\Win
      ---
      duration_ms: 0.1123
      type: 'test'
      ...
    # Subtest: an inherited exact name is not an own key (R3 decision 1 F3): win32 {"SYSTEMROOT":"D:\\\\Own"} read as SystemRoot gives D:\\Own
    ok 13 - an inherited exact name is not an own key (R3 decision 1 F3): win32 {"SYSTEMROOT":"D:\\\\Own"} read as SystemRoot gives D:\\Own
      ---
      duration_ms: 0.0951
      type: 'test'
      ...
    1..13
ok 1 - envValue (card T0-ENV-CASE) [R1]
  ---
  duration_ms: 10.8281
  type: 'suite'
  ...
# Subtest: the three reads take an environment whose names are upper case (card T0-ENV-CASE, issue 307) [R2]
    # Subtest: killProcessTree on win32 with {"SYSTEMROOT":"D:\\\\Windows"} runs D:\\Windows\\System32\\taskkill.exe
    ok 1 - killProcessTree on win32 with {"SYSTEMROOT":"D:\\\\Windows"} runs D:\\Windows\\System32\\taskkill.exe
      ---
      duration_ms: 5.4217
      type: 'test'
      ...
    # Subtest: killProcessTree on win32 with {"WINDIR":"E:\\\\W"} runs E:\\W\\System32\\taskkill.exe
    ok 2 - killProcessTree on win32 with {"WINDIR":"E:\\\\W"} runs E:\\W\\System32\\taskkill.exe
      ---
      duration_ms: 0.4394
      type: 'test'
      ...
    # Subtest: listProcesses on win32 with {"SYSTEMROOT":"D:\\\\Windows\\\\"} runs D:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
    ok 3 - listProcesses on win32 with {"SYSTEMROOT":"D:\\\\Windows\\\\"} runs D:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
      ---
      duration_ms: 0.6813
      type: 'test'
      ...
    # Subtest: listProcesses on win32 with {"WINDIR":"E:\\\\W"} runs E:\\W\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
    ok 4 - listProcesses on win32 with {"WINDIR":"E:\\\\W"} runs E:\\W\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
      ---
      duration_ms: 0.1961
      type: 'test'
      ...
    # Subtest: resolveWorktreeRoot on win32 with an empty worktreeRoot and { SYSTEMDRIVE: "E:" } gives E:\\wt\\AIDLC
    ok 5 - resolveWorktreeRoot on win32 with an empty worktreeRoot and { SYSTEMDRIVE: "E:" } gives E:\\wt\\AIDLC
      ---
      duration_ms: 10.8466
      type: 'test'
      ...
    1..5
ok 2 - the three reads take an environment whose names are upper case (card T0-ENV-CASE, issue 307) [R2]
  ---
  duration_ms: 17.9575
  type: 'suite'
  ...
# Subtest: the change is recorded in changelog.d (card T0-ENV-CASE-2) [R3]
    # Subtest: changelog.d/T0-ENV-CASE-2.md carries the bugfix entry of issue 307
    ok 1 - changelog.d/T0-ENV-CASE-2.md carries the bugfix entry of issue 307
      ---
      duration_ms: 1.2455
      type: 'test'
      ...
    1..1
ok 3 - the change is recorded in changelog.d (card T0-ENV-CASE-2) [R3]
  ---
  duration_ms: 1.4046
  type: 'suite'
  ...
# Subtest: T0-ENV-NAMES-ONE acceptance 1: ENV_NAMES maps each key to the variable it names [R1]
not ok 4 - T0-ENV-NAMES-ONE acceptance 1: ENV_NAMES maps each key to the variable it names [R1]
  ---
  duration_ms: 2.5331
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-ENV-NAMES-ONE\\tests\\infra\\env-name.test.ts:93:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + undefined
    - {
    -   claudeSession: 'CLAUDE_CODE_SESSION_ID',
    -   fixTask: 'AIDLC_FIX_TASK',
    -   releaseApproval: 'RELEASE_APPROVAL',
    -   releaseApprovalAlias: 'AIDLC_RELEASE_APPROVAL',
    -   runNoShip: 'AIDLC_RUN_NO_SHIP',
    -   session: 'AIDLC_SESSION',
    -   stateDir: 'AIDLC_STATE_DIR',
    -   targetEnv: 'AIDLC_TARGET_ENV'
    - }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    session: 'AIDLC_SESSION'
    claudeSession: 'CLAUDE_CODE_SESSION_ID'
    stateDir: 'AIDLC_STATE_DIR'
    fixTask: 'AIDLC_FIX_TASK'
    releaseApproval: 'RELEASE_APPROVAL'
    releaseApprovalAlias: 'AIDLC_RELEASE_APPROVAL'
    targetEnv: 'AIDLC_TARGET_ENV'
    runNoShip: 'AIDLC_RUN_NO_SHIP'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ENV-NAMES-ONE/tests/infra/env-name.test.ts:94:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Suite.postRun (node:internal/test_runner/test:1173:19)
    Suite.run (node:internal/test_runner/test:1457:10)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-CLI-CWD-FILE-ARGS-2
    # Subtest: every child starts without the GIT_ variables of the test process, and repository discovery stops at the ceiling
    ok 1 - every child starts without the GIT_ variables of the test process, and repository discovery stops at the ceiling
      ---
      duration_ms: 6665.2977
      type: 'test'
      ...
    # Subtest: every child starts without the NODE_ variables of the test process, in any letter case, and reads no system or global git configuration
    ok 2 - every child starts without the NODE_ variables of the test process, in any letter case, and reads no system or global git configuration
      ---
      duration_ms: 2.003
      type: 'test'
      ...
    # Subtest: every child starts without the NODE_ variables of the test process: a refusal prints the same stderr with NODE_DEBUG set
    ok 3 - every child starts without the NODE_ variables of the test process: a refusal prints the same stderr with NODE_DEBUG set
      ---
      duration_ms: 2532.92
      type: 'test'
      ...
    # Subtest: the path function by input class [R3]
    ok 4 - the path function by input class [R3]
      ---
      duration_ms: 2.4171
      type: 'test'
      ...
    # Subtest: each file argument resolves against -C [R1] [R4]
    ok 5 - each file argument resolves against -C [R1] [R4]
      ---
      duration_ms: 2016.7024
      type: 'test'
      ...
    # Subtest: supplied values are refused before the command context is built [R4]
    ok 6 - supplied values are refused before the command context is built [R4]
      ---
      duration_ms: 387.6603
      type: 'test'
      ...
    # Subtest: supplied values are refused before any read or write [R3] [R4] [R6]
    ok 7 - supplied values are refused before any read or write [R3] [R4] [R6]
      ---
      duration_ms: 498.267
      type: 'test'
      ...
    # Subtest: supplied values: a value under a regular file fails with the error of main naming the resolved path [R6]
    ok 8 - supplied values: a value under a regular file fails with the error of main naming the resolved path [R6]
      ---
      duration_ms: 6387.5123
      type: 'test'
      ...
    # Subtest: supplied values: a drive-relative or incomplete UNC value is refused and a leading separator means the root of the -C drive [R3] [R6]
    ok 9 - supplied values: a drive-relative or incomplete UNC value is refused and a leading separator means the root of the -C drive [R3] [R6]
      ---
      duration_ms: 59.8828
      type: 'test'
      ...
    # Subtest: an invalid -C is refused for every command [R2] [R6]
    ok 10 - an invalid -C is refused for every command [R2] [R6]
      ---
      duration_ms: 131.9846
      type: 'test'
      ...
    # Subtest: an invalid -C is refused for every command: a parent that cannot be read [R2] [R6]
    ok 11 - an invalid -C is refused for every command: a parent that cannot be read [R2] [R6] # SKIP mode 0o000 does not deny a read on Windows
      ---
      duration_ms: 0.1082
      type: 'test'
      ...
    # Subtest: absent optional values [R5]
    ok 12 - absent optional values [R5]
      ---
      duration_ms: 230.6586
      type: 'test'
      ...
    # Subtest: plan_ref is the same with and without -C [R7]
    ok 13 - plan_ref is the same with and without -C [R7]
      ---
      duration_ms: 287.7973
      type: 'test'
      ...
    # Subtest: plan_ref is the same with and without -C: an 8.3 short name [R7]
    ok 14 - plan_ref is the same with and without -C: an 8.3 short name [R7]
      ---
      duration_ms: 198.6222
      type: 'test'
      ...
    # Subtest: -C selects the same repository and state directory in every form of the same directory [R1]
    ok 15 - -C selects the same repository and state directory in every form of the same directory [R1]
      ---
      duration_ms: 9409.2432
      type: 'test'
      ...
    # Subtest: -C selects the same repository and state directory in every form: a hook runs its guards in the -C directory [R1]
    ok 16 - -C selects the same repository and state directory in every form: a hook runs its guards in the -C directory [R1]
      ---
      duration_ms: 5570.7006
      type: 'test'
      ...
    # Subtest: -C leaves the process directory and the environment as they are [R1] [R8]
    ok 17 - -C leaves the process directory and the environment as they are [R1] [R8]
      ---
      duration_ms: 8736.65
      type: 'test'
      ...
    # Subtest: plan_ref is canonical when the plan is given through a link [R7]
    ok 18 - plan_ref is canonical when the plan is given through a link [R7]
      ---
      duration_ms: 418.9363
      type: 'test'
      ...
    # Subtest: plan_ref without -C is the one main drafts, and with -C both sides are canonical [R7] [R9]
    ok 19 - plan_ref without -C is the one main drafts, and with -C both sides are canonical [R7] [R9]
      ---
      duration_ms: 201.2858
      type: 'test'
      ...
    # Subtest: the CLI changes neither the process directory nor the environment [R1] [R8]
    ok 20 - the CLI changes neither the process directory nor the environment [R1] [R8]
      ---
      duration_ms: 160.5104
      type: 'test'
      ...
    # Subtest: the CLI changes neither the process directory nor the environment: the table of source texts [R1] [R8]
    not ok 21 - the CLI changes neither the process directory nor the environment: the table of source texts [R1] [R8]
      ---
      duration_ms: 4.3932
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-ENV-NAMES-ONE\\tests\\surface\\cli-cwd-paths.test.ts:775:3'
      failureType: 'testCodeFailure'
      error: |-
        "process.env[ENV_NAMES.session] || x"
        + actual - expected
        
        + [
        +   {
        +     line: 1,
        +     rule: 'c',
        +     text: 'process.env'
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          rule: 'c'
          line: 1
          text: 'process.env'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ENV-NAMES-ONE/tests/surface/cli-cwd-paths.test.ts:807:40)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: the CLI changes neither the process directory nor the environment: the default session token stays with the process directory [R1] [R8]
    ok 22 - the CLI changes neither the process directory nor the environment: the default session token stays with the process directory [R1] [R8]
      ---
      duration_ms: 219.4434
      type: 'test'
      ...
    # Subtest: plan_ref without -C is the one main drafts, and with -C both sides are canonical: a plan file that is a link [R7] [R9]
    ok 23 - plan_ref without -C is the one main drafts, and with -C both sides are canonical: a plan file that is a link [R7] [R9] # SKIP this host cannot create a file link: EPERM
      ---
      duration_ms: 66.3717
      type: 'test'
      ...
    # Subtest: without -C a value is passed as given [R6] [R9]
    ok 24 - without -C a value is passed as given [R6] [R9]
      ---
      duration_ms: 137.907
      type: 'test'
      ...
    # Subtest: without -C a value is passed as given: missing/../spec.md on POSIX [R9]
    ok 25 - without -C a value is passed as given: missing/../spec.md on POSIX [R9] # SKIP Windows reads missing\\..\\spec.md lexically, so only a POSIX file system shows the difference
      ---
      duration_ms: 0.1062
      type: 'test'
      ...
    1..25
not ok 5 - T0-CLI-CWD-FILE-ARGS-2
  ---
  duration_ms: 44331.8445
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-ENV-NAMES-ONE\\tests\\surface\\cli-cwd-paths.test.ts:296:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: task.ps1 argv (T0-TASK-PS1-ARGV)
    # Subtest: 1. one file under src/ holds the -ExecutionPolicy literal, src/delivery/ship.ts [R2]
    ok 1 - 1. one file under src/ holds the -ExecutionPolicy literal, src/delivery/ship.ts [R2]
      ---
      duration_ms: 901.8675
      type: 'test'
      ...
    # Subtest: 2. taskPs1Args puts the fixed flags, the script, the task id and the phase before the extra flags [R1]
    ok 2 - 2. taskPs1Args puts the fixed flags, the script, the task id and the phase before the extra flags [R1]
      ---
      duration_ms: 0.4368
      type: 'test'
      ...
    # Subtest: 3. the card phase action spawns pwsh with an argv from taskPs1Args and inherited stdio [R2] [R3]
    ok 3 - 3. the card phase action spawns pwsh with an argv from taskPs1Args and inherited stdio [R2] [R3]
      ---
      duration_ms: 58.1682
      type: 'test'
      ...
    1..3
ok 6 - task.ps1 argv (T0-TASK-PS1-ARGV)
  ---
  duration_ms: 962.1846
  type: 'suite'
  ...
# Subtest: T0-MERGE-TOKEN-ONE acceptance 4: one file under src/ holds the scaffold-merged literal, src/delivery/ship.ts [R5]
ok 7 - T0-MERGE-TOKEN-ONE acceptance 4: one file under src/ holds the scaffold-merged literal, src/delivery/ship.ts [R5]
  ---
  duration_ms: 514.4331
  type: 'test'
  ...
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 5: src/audit/verifier.ts holds no eventKey, operationId or leaseGeneration literal [R5]
ok 8 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 5: src/audit/verifier.ts holds no eventKey, operationId or leaseGeneration literal [R5]
  ---
  duration_ms: 6.1759
  type: 'test'
  ...
# Subtest: T0-JOURNAL-PAYLOAD-GOAL acceptance 6: src/loop/controller.ts holds no eventKey, operationId or leaseGeneration literal [R7]
ok 9 - T0-JOURNAL-PAYLOAD-GOAL acceptance 6: src/loop/controller.ts holds no eventKey, operationId or leaseGeneration literal [R7]
  ---
  duration_ms: 24.5824
  type: 'test'
  ...
# Subtest: T0-JOURNAL-PAYLOAD-CARD acceptance 1: of the src files only src/core/types.ts holds an eventKey, operationId or leaseGeneration literal [R2]
ok 10 - T0-JOURNAL-PAYLOAD-CARD acceptance 1: of the src files only src/core/types.ts holds an eventKey, operationId or leaseGeneration literal [R2]
  ---
  duration_ms: 1641.3723
  type: 'test'
  ...
# Subtest: T0-ENV-NAMES-ONE acceptance 2: outside src/core/env-name.ts no src literal or identifier is an environment variable name of aidlc [R2]
not ok 11 - T0-ENV-NAMES-ONE acceptance 2: outside src/core/env-name.ts no src literal or identifier is an environment variable name of aidlc [R2]
  ---
  duration_ms: 597.8967
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-ENV-NAMES-ONE\\tests\\surface\\task-ps1-argv.test.ts:95:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'CLAUDE_CODE_SESSION_ID'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_STATE_DIR'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_RUN_NO_SHIP'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'CLAUDE_CODE_SESSION_ID'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_RUN_NO_SHIP'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_RUN_NO_SHIP'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/cli/main.ts',
    +     'CLAUDE_CODE_SESSION_ID'
    +   ],
    +   [
    +     'src/delivery/ops.ts',
    +     'AIDLC_TARGET_ENV'
    +   ],
    +   [
    +     'src/delivery/web.ts',
    +     'AIDLC_STATE_DIR'
    +   ],
    +   [
    +     'src/evals/runner.ts',
    +     'AIDLC_STATE_DIR'
    +   ],
    +   [
    +     'src/evals/runner.ts',
    +     'AIDLC_STATE_DIR'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'RELEASE_APPROVAL'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'AIDLC_RELEASE_APPROVAL'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'AIDLC_FIX_TASK'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'AIDLC_FIX_TASK'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/hooks/index.ts',
    +     'CLAUDE_CODE_SESSION_ID'
    +   ],
    +   [
    +     'src/review/repro.ts',
    +     'AIDLC_STATE_DIR'
    +   ],
    +   [
    +     'src/state/journal.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/state/journal.ts',
    +     'AIDLC_SESSION'
    +   ],
    +   [
    +     'src/state/journal.ts',
    +     'CLAUDE_CODE_SESSION_ID'
    +   ],
    +   [
    +     'src/state/paths.ts',
    +     'AIDLC_STATE_DIR'
    +   ]
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0:
      0: 'src/cli/main.ts'
      1: 'AIDLC_SESSION'
    1:
      0: 'src/cli/main.ts'
      1: 'CLAUDE_CODE_SESSION_ID'
    2:
      0: 'src/cli/main.ts'
      1: 'AIDLC_STATE_DIR'
    3:
      0: 'src/cli/main.ts'
      1: 'AIDLC_RUN_NO_SHIP'
    4:
      0: 'src/cli/main.ts'
      1: 'AIDLC_SESSION'
    5:
      0: 'src/cli/main.ts'
      1: 'AIDLC_SESSION'
    6:
      0: 'src/cli/main.ts'
      1: 'CLAUDE_CODE_SESSION_ID'
    7:
      0: 'src/cli/main.ts'
      1: 'AIDLC_RUN_NO_SHIP'
    8:
      0: 'src/cli/main.ts'
      1: 'AIDLC_RUN_NO_SHIP'
    9:
      0: 'src/cli/main.ts'
      1: 'AIDLC_SESSION'
    10:
      0: 'src/cli/main.ts'
      1: 'CLAUDE_CODE_SESSION_ID'
    11:
      0: 'src/delivery/ops.ts'
      1: 'AIDLC_TARGET_ENV'
    12:
      0: 'src/delivery/web.ts'
      1: 'AIDLC_STATE_DIR'
    13:
      0: 'src/evals/runner.ts'
      1: 'AIDLC_STATE_DIR'
    14:
      0: 'src/evals/runner.ts'
      1: 'AIDLC_STATE_DIR'
    15:
      0: 'src/hooks/index.ts'
      1: 'RELEASE_APPROVAL'
    16:
      0: 'src/hooks/index.ts'
      1: 'AIDLC_RELEASE_APPROVAL'
    17:
      0: 'src/hooks/index.ts'
      1: 'AIDLC_FIX_TASK'
    18:
      0: 'src/hooks/index.ts'
      1: 'AIDLC_FIX_TASK'
    19:
      0: 'src/hooks/index.ts'
      1: 'AIDLC_SESSION'
    20:
      0: 'src/hooks/index.ts'
      1: 'AIDLC_SESSION'
    21:
      0: 'src/hooks/index.ts'
      1: 'CLAUDE_CODE_SESSION_ID'
    22:
      0: 'src/review/repro.ts'
      1: 'AIDLC_STATE_DIR'
    23:
      0: 'src/state/journal.ts'
      1: 'AIDLC_SESSION'
    24:
      0: 'src/state/journal.ts'
      1: 'AIDLC_SESSION'
    25:
      0: 'src/state/journal.ts'
      1: 'CLAUDE_CODE_SESSION_ID'
    26:
      0: 'src/state/paths.ts'
      1: 'AIDLC_STATE_DIR'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ENV-NAMES-ONE/tests/surface/task-ps1-argv.test.ts:107:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..11
# tests 53
# suites 5
# pass 47
# fail 3
# cancelled 0
# skipped 3
# todo 0
# duration_ms 46581.7056
```
