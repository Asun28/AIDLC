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
