---
id: T0-CONFIG-DEFAULTS-ONE
title: "`src/config.ts` exports the defaults of the card directory, the hook pattern lists and the CI wait limits, and every read site uses them"
status: merged
branch: T0-CONFIG-DEFAULTS-ONE
worktree: D:\wt\AIDLC\T0-CONFIG-DEFAULTS-ONE
allow_paths:
  - src/config.ts
  - src/hooks/index.ts
  - src/cli/main.ts
  - src/scaffold/init.ts
  - src/delivery/github-ship.ts
  - tests/core/config.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/infra/github-ship.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-CONFIG-DEFAULTS-ONE.md
  - specs/tasks/T0-CONFIG-DEFAULTS-ONE.md
dod_command: npm run typecheck && node --test tests/core/config.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts tests/surface/pr-template.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/fix-task-clear.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-name-fail-closed.test.ts tests/infra/pr-summary.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-no-package.test.ts tests/surface/config.test.ts tests/surface/templates.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/core/config.test.ts`, new test `T0-CONFIG-DEFAULTS-ONE acceptance 1`, through a namespace import of `src/config.ts`. Each constant equals the literal of section Defaults; the two lists are compared with `deepEqual` against `DEFAULT_HOOK_CONFIG` of `src/hooks/index.ts`. [R1] [R8] [dod arm 2]
  - 2. Same file, test `acceptance 2`. The two hook lists of `templates/aidlc.config.json`, read as JSON, deep-equal `DEFAULT_TEST_PATH_PATTERNS` and `DEFAULT_PRODUCTION_PATTERNS`. [R3] [dod arm 2]
  - 3. `tests/surface/task-ps1-argv.test.ts`, new test `T0-CONFIG-DEFAULTS-ONE acceptance 3`, with the file's `sourceFiles` and `parse` and a new helper that counts the string literals of a text. For each string of the two lists, read through a namespace import, the files that hold it are `['src/config.ts']`. [R4] [dod arm 2]
  - 4. Same file, test `acceptance 4`. The files under `src/` with a string literal `specs/tasks`, with their counts, are `[['src/config.ts', 1], ['src/delivery/github-ship.ts', 1]]`. [R5] [dod arm 2]
  - 5. Same file, test `acceptance 5`. Counted by `split` on the plain text, `src/delivery/github-ship.ts` holds `30 * 60 * 1000` 0 times and `?? 20_000` 0 times; `GH_MS = 120_000` at :80 stays. [R6] [dod arm 2]
  - 6. `tests/infra/github-ship.test.ts`, new test `T0-CONFIG-DEFAULTS-ONE acceptance 6`, in the pattern of the `drive` helper at :2089: the `Date` clock mocked, `sleep` ticks it, no `ciTimeoutMs` or `ciPollMs` in the options, no `mergeBy` in the request, every check read pending. The ship ends `ci-timeout`; each wait is 20000 ms; the number of waits is main's count, as a literal. Passes on the base. [R7] [dod arm 2]
  - 7. Receipt in Attempt evidence. A script file outside the worktree prints `JSON.stringify(ProjectConfig.parse({}))`. Its output with the base sources equals its output with the candidate sources. [R2]
  - 8. The base tests of the DoD files pass with no line changed, among them the `prBody` and `shipWroteBody` rows of `pr-summary.test.ts`, the `cardsDir` rows of `init.test.ts:33` and :75, the github defaults of `tests/core/config.test.ts:13-19` and the hook config rows of `hooks.test.ts`. [R2] [R8] [dod arm 2]
  - 9. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the five names), `export-importers.test.ts` and `layers.test.ts`. [R9] [dod arm 1]
  - 10. Receipt in Attempt evidence: after `npm run build` in the worktree, `npm run bench -- --check` exits 0, and the `modules` count of each journey equals the count of a scratch build of the base. [R8]
  - 11. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R10] [dod arm 2]
  - 12. RED receipt: the complete raw TAP of items 1 to 6 on the base. Items 1 to 5 fail; item 6 passes. [R1] [R3] [R4] [R5] [R6] [R7]
  - 13. Guard sweep in the attempt evidence. Each row is an edit, run alone against the named test file, then restored by copy. `DEFAULT_CI_POLL_MS + 1` at the poll read fails item 6. `DEFAULT_CI_TIMEOUT_MS * 2` at the timeout read fails item 6. `'specs/task'` as the `prBody` fallback fails `pr-summary.test.ts`. [R7] [R8] [dod arm 2]
  - 14. Reviewer-verified against the diff. `config.ts:120`, `cli/main.ts:443`, `scaffold/init.ts:125`, `github-ship.ts:258`, the first entry of :290 and :484 read `DEFAULT_CARDS_DIR`; `github-ship.ts:504-505` read the two CI constants; `DEFAULT_HOOK_CONFIG` takes its two lists from the constants. The schema keeps `hooks.testPathPatterns`, `hooks.productionPatterns`, `github.ciTimeoutMs` and `github.ciPollMs` optional with no default. [R2] [R8]
requirements:
  - R1. `src/config.ts` shall export the five constants of section Defaults with the values that section gives.
  - R2. `ProjectConfig.parse({})` shall give on the candidate a value deep-equal to the value it gives on the base.
  - R3. The `hooks.testPathPatterns` and `hooks.productionPatterns` lists of `templates/aidlc.config.json` shall equal `DEFAULT_TEST_PATH_PATTERNS` and `DEFAULT_PRODUCTION_PATTERNS`.
  - R4. Under `src/`, each string of `DEFAULT_TEST_PATH_PATTERNS` and `DEFAULT_PRODUCTION_PATTERNS` shall occur as a string literal only in `src/config.ts`.
  - R5. Under `src/`, the string literal `specs/tasks` shall occur once in `src/config.ts` and once in `src/delivery/github-ship.ts`, the past card path that `shipWroteBody` accepts, and in no other file.
  - R6. `src/delivery/github-ship.ts` shall hold neither the text `30 * 60 * 1000` nor the text `?? 20_000`.
  - R7. WHEN the `GitHubShipPath` options set neither `ciTimeoutMs` nor `ciPollMs`, the request has no `mergeBy`, and the checks stay pending, the CI gate shall wait `DEFAULT_CI_POLL_MS` between pending reads and end as `ci-timeout` after `DEFAULT_CI_TIMEOUT_MS`.
  - R8. For the same options, files and runner, `DEFAULT_HOOK_CONFIG`, `prBody`, `shipWroteBody`, `GitHubShipPath`, `initProject` and `aidlc init` shall give what they give on the base.
  - R9. The library shall export the five constants of section Defaults.
  - R10. `changelog.d/T0-CONFIG-DEFAULTS-ONE.md` shall hold one line that states the deliverable.
depends_on: [T0-CONFIG-PARSE-ONE]
budget: 125
tdd: true
sweep: "Main 429b550a. `git grep -n -E \"specs/tasks'|30 \\* 60 \\* 1000|20_000|ciTimeoutMs|ciPollMs|testPathPatterns|productionPatterns\" -- src`. Card directory: `src/config.ts:120` (schema default), `src/cli/main.ts:443` (`--cards-dir` default), `src/scaffold/init.ts:125`, `src/delivery/github-ship.ts:258` (`prBody`), :290 (`shipWroteBody`: the first entry is the default, the second the past path, which stays), :484 (the card file read). `github-ship.ts:392` writes `See specs/tasks/<id>.md` in a template literal whatever `cardsDir` is: a behaviour, out of scope. Comments at `github-ship.ts:55`, :255, :283-284 name the path and stay. CI limits: `github-ship.ts:504-505`; schema `config.ts:113-115` (comment :113). Hook lists: `DEFAULT_HOOK_CONFIG` `src/hooks/index.ts:98-102`; schema `config.ts:142-143` with no default; the same lists in `aidlc.config.json` and `templates/aidlc.config.json` :26-39. `src/core/ci-policy.ts` exports `DEFAULT_TRANSIENT_STEPS` the same way, read by the schema through a copy. Layers: the repository imports of `config.ts` are only `core/` files, so `scaffold/init.ts` and `delivery/github-ship.ts` may import it with no cycle (`docs/ARCHITECTURE.md:48`, rule 3). `probes/hook-wiring.ts:10` imports `init.ts`; every journey that loads `init.ts` or `github-ship.ts` already loads `config.ts` (hooks through `hooks/index.ts:43`, the CLI through `cli/main.ts:11`). Issue 545 cited `config.ts:120`, `main.ts:307`, `init.ts:111`, `github-ship.ts:247`, :279, :415, :435-436 and `hooks/index.ts:97-101` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the parse result and the issue formatter of the two loaders: card T0-CONFIG-PARSE-ONE"
  - "the owner decision of issue 545: whether `aidlc init --ship-path` refuses a value outside the three ship paths"
  - "the commit message of `github-ship.ts:392`, which names `specs/tasks` for every `cardsDir`; a change is a behaviour change and a follow-up issue"
  - "a schema default for the two hook lists or the CI limits: `ProjectConfig.parse({})` stays as on the base"
  - "a check that `aidlc.config.json` of this repository holds the default hook lists"
  - "a new module under `src/`, a doc change and a raise of a bench ceiling"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. The pattern strings hold backslashes: move the two lines of `hooks/index.ts:100-101` to `config.ts` by a script file that copies the bytes, never retyped, and read them back with `cat -A`; item 2 proves the bytes against the unchanged template (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Items 1 and 3 read the constants through a namespace import, so no new test line holds a backslash and a missing export fails each test alone (T1-ORCH-SELECT). Items 3 to 5 assert on the matched lists and counts (T0-TEMP-CHECKOUT-BENCH). Item 6 expects literals from main. Item 13 sweeps the read sites, not only the constants (T0-JOURNAL-PAYLOAD-AUDIT). If the constants are `readonly`, `DEFAULT_HOOK_CONFIG` takes copies. `src/cli/main.ts` changes, so `cli-cwd-paths.test.ts` is in the DoD (T0-CARD-DRIFT-REPORT-2). Text readers in the DoD: `enum-once.test.ts:24` and :78 (`config.ts`, `main.ts`, `github-ship.ts`); `doc-claims.test.ts:24`, `release-version.test.ts:44` and `providers.test.ts:402` (`main.ts`); `github-ship.test.ts:1295` and `budget-doc.test.ts:31` (`github-ship.ts`); `init-base-ci.test.ts:260` (`init.ts`); `bench.test.ts:253` and `review-bench.test.ts:424` (every src file); `task-ps1-argv.test.ts`, `lease-ttl-once.test.ts` and `layers.test.ts` run in `check:tree`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); edit no test while a background run reads it (T0-LOCK-ORDER-HARNESS); keep the `loopDod` duration of `card attempt` in the evidence (T0-SHIP-CI-WAIT-FAULTS), check `loopDod.timedOut` and keep the full session DoD output (T0-JOURNAL-PAYLOAD-GOAL). No verify-card-run-writes file changes. Overlap: `src/config.ts` with T1-R3-PANEL and T1-SHIP-SCAN; `src/delivery/github-ship.ts` with T1-SHIP-PUBLISH and T1-SHIP-SCAN; `src/cli/main.ts` with T1-DOD-GATE and T1-INIT-PROFILE; `src/scaffold/init.ts` with T1-INIT-PROFILE; `tests/surface/public-surface.txt` with T0-EFFORT-LADDER-ONE; `src/cli/main.ts`, `src/hooks/index.ts` and `tests/surface/task-ps1-argv.test.ts` with T0-ENV-NAMES-ONE (all todo). Issue 545, audit index 532; card 2 of 2."
---

# T0-CONFIG-DEFAULTS-ONE

From issue 545 (audit index 532). Card 2 of 2, after T0-CONFIG-PARSE-ONE.

## Deliverable
Each default of `aidlc.config.json` that a read site applies outside the schema is one exported constant of `src/config.ts`, and every site and the template test use it.

## Defaults
| Constant | Value | Read at |
|---|---|---|
| `DEFAULT_CARDS_DIR` | `'specs/tasks'` | the schema `cardsDir`, `aidlc init --cards-dir`, `initProject`, `prBody`, `shipWroteBody`, the card file read of the GitHub ship |
| `DEFAULT_TEST_PATH_PATTERNS` | the five strings of `DEFAULT_HOOK_CONFIG.testPathPatterns` on main | `DEFAULT_HOOK_CONFIG` |
| `DEFAULT_PRODUCTION_PATTERNS` | the two strings of `DEFAULT_HOOK_CONFIG.productionPatterns` on main | `DEFAULT_HOOK_CONFIG` |
| `DEFAULT_CI_TIMEOUT_MS` | `1_800_000` | the CI wait of the GitHub ship |
| `DEFAULT_CI_POLL_MS` | `20_000` | the CI wait of the GitHub ship |

## Decision: `scaffold/init.ts` imports `config.ts`
Issue 545 left this to the card. `src/scaffold/init.ts` imports `DEFAULT_CARDS_DIR` from `src/config.ts`. The repository imports of `config.ts` are only `core/` files; it also imports zod, `node:fs` and `node:path`. So the layer rules hold. Every bench journey that loads `init.ts` already loads `config.ts`, so no journey loads a new module (item 10).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/config.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts tests/surface/pr-template.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/fix-task-clear.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-name-fail-closed.test.ts tests/infra/pr-summary.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-no-package.test.ts tests/surface/config.test.ts tests/surface/templates.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 fail on the base and pass after; item 6 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/config.ts` | 14 |
| `src/hooks/index.ts` | 6 |
| `src/cli/main.ts` | 4 |
| `src/scaffold/init.ts` | 3 |
| `src/delivery/github-ship.ts` | 11 |
| `tests/core/config.test.ts` | 20 |
| `tests/surface/task-ps1-argv.test.ts` | 25 |
| `tests/infra/github-ship.test.ts` | 20 |
| `tests/surface/public-surface.txt` | 5 |
| Changelog fragment | 1 |
| Margin | 16 |

## PR summary

### What
`src/config.ts` exports five defaults: the card directory, the two hook pattern lists and the two CI wait limits. Every site that applied one of these values as its own literal now reads the constant. No value changes.

### Why / Intent
Issue 545 found the same defaults written at several sites, so a change at one site could miss the others. This is card 2 of 2, after T0-CONFIG-PARSE-ONE. A schema default for the hook lists and the CI limits was not taken, because `ProjectConfig.parse({})` must stay as it was.

### How / Behaviour
`DEFAULT_CARDS_DIR` feeds the schema `cardsDir`, `aidlc init --cards-dir`, `initProject`, `prBody`, `shipWroteBody` and the card read of the GitHub ship. `DEFAULT_HOOK_CONFIG` copies the two pattern lists, and the GitHub ship CI gate reads the two limits.
Read in this order: `src/config.ts`, `src/hooks/index.ts`, `src/delivery/github-ship.ts`, `src/scaffold/init.ts`, `src/cli/main.ts`, then the tests.

### System impact
The library exports five more names. No message, exit code, option default or stored record changes.
CLI/API/state compatibility: the five names join the public surface. No command, option, configuration key or stored record changes.
Performance and resource lifetime: no new process, file or module. The bench `modules` count of each journey equals the base count.
Concurrency and locking: Not applicable: the change adds constants and takes no lock.

### Security
The hook guards keep the same pattern lists, so they refuse the same commands and paths as before.
Permissions and trust boundaries: Not applicable: no new path to run, read or write.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Six new tests: the constant values, the template hook lists, one source of each pattern and of the `specs/tasks` literal, no CI literal in the ship, and the default CI wait of a ship. The base tests of each read site run unchanged.
Failure cases: pending checks with no CI options end as `ci-timeout` after 91 waits of 20000 ms. A guard sweep of each read site is in the Attempt evidence.
Evidence and verification limits: the DoD result is in the Attempt evidence. CI runs the full suite and the build.

### Risk
Low: each site reads a constant that holds its old literal, and tests pin each value.
Failure and detection: a wrong constant shows as a changed card path, hook decision or CI wait, and the read-site tests fail.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-CONFIG-DEFAULTS-ONE, goal g-20261206234127-b2d243, issue 545.

### Docs
Not applicable: no command, flag or file name changes; the changelog fragment records the change.

## Attempt evidence

Base 11e3f8a4. RED commit 32eaca5b (tests only). Diff outside this card file: 108 lines (budget 125).

Site moves on base 11e3f8a4 against the card sweep (main 429b550a): `github-ship.ts:484` is now :483 and `github-ship.ts:504-505` are now :503-504; `hooks/index.ts:98-102` holds the lists at :101-102. Each site keeps its form.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/config.test.ts` `T0-CONFIG-DEFAULTS-ONE acceptance 1` | fails on base, passes |
| 2 | same file, `acceptance 2` | fails on base, passes |
| 3 | `tests/surface/task-ps1-argv.test.ts` `acceptance 3` | fails on base (not iterable: no export), passes |
| 4 | same file, `acceptance 4` | fails on base (main.ts 1, config.ts 1, github-ship.ts 4, init.ts 1), passes |
| 5 | same file, `acceptance 5` | fails on base, passes |
| 6 | `tests/infra/github-ship.test.ts` `acceptance 6`; 91 waits is the base count | passes on base and after |
| 7 | `D:\tmp\aidlc-cfgdef\parse-empty.ts` (outside the worktree) run on the base and the candidate sources | outputs byte-identical, 1052 bytes, sha256 0bbd8806...759f |
| 8 | DoD files run with no base line changed; `git diff 11e3f8a4 --stat -- tests` shows added lines only | passes, DoD exit 0 |
| 9 | `npm run typecheck` (tsc, `check:tree`) in the DoD; `public-surface.txt` gains the five names; `export-importers.test.ts`, `layers.test.ts`, `public-surface.test.ts`, `removed-surface.test.ts` run alone | passes, DoD exit 0; 44 of 44 |
| 10 | `npm run build` then `npm run bench -- --check` in the worktree, on the base sources before GREEN and on the candidate | both exit 0; `modules` 114, 114, 115, 118, 118, 263 in each |
| 11 | `tests/surface/changelog-fragments.test.ts` in the DoD | passes, DoD exit 0 |
| 12 | RED TAP below | items 1 to 5 fail; item 6 passes |
| 13 | guard sweep table below | G1, G2, G3 fail their named test |
| 14 | reviewer, against the diff | for R3 |

### Guard sweep
Each edit was run alone against the named test file, then restored by copy (`D:\tmp\aidlc-cfgdef\sweep.ts`, outside the worktree, anchor checked to occur once).

| Guard | Loosened form | Test file | Result |
|---|---|---|---|
| G1 CI poll read | `DEFAULT_CI_POLL_MS + 1` | `tests/infra/github-ship.test.ts` | fails `acceptance 6` |
| G2 CI timeout read | `DEFAULT_CI_TIMEOUT_MS * 2` | `tests/infra/github-ship.test.ts` | fails `acceptance 6` |
| G3 `prBody` fallback | `'specs/task'` | `tests/infra/pr-summary.test.ts` | 9 of 14 fail |
| G4 `shipWroteBody` first entry | `'specs/task'` | `tests/infra/pr-summary.test.ts` | equivalent: with `cardsDir` undefined the second entry `'specs/tasks'` gives the same result, so no input tells them apart |
| G5 card file read of the ship | `'specs/task'` | `tests/infra/pr-summary.test.ts` | 8 of 14 fail |
| G6 `initProject` fallback | `'specs/task'` | `tests/infra/init.test.ts` | 1 fails |
| G7 `--cards-dir` default | `'specs/task'` | `init-cli-path.test.ts`, `init-base-ci.test.ts`, `init-no-package.test.ts` | survives in each: no DoD test reads the option default; base gap, acceptance 4 and 14 cover the read |
| G8 `DEFAULT_HOOK_CONFIG.testPathPatterns` | `DEFAULT_TEST_PATH_PATTERNS.slice(1)` | `tests/core/config.test.ts` | fails `acceptance 1` (survives `hooks.test.ts`) |
| G9 `DEFAULT_HOOK_CONFIG.productionPatterns` | `DEFAULT_PRODUCTION_PATTERNS.slice(1)` | `tests/surface/hooks.test.ts` | 8 fail |
| G10 schema `cardsDir` default | `'specs/task'` | `init.test.ts`, `tests/surface/config.test.ts`, `t0-flow.test.ts` | survives in each DoD file named; base gap, acceptance 4 and 14 cover the read |

### DoD
Session run in the worktree at the candidate sources, TEMP and TMP at their defaults, exit 0 in 191 s.

- `npm run typecheck`: `tsc -p tsconfig.test.json --noEmit` clean; `check:tree` `# tests 236`, `# pass 236`, `# fail 0`.
- `node --test` of the 37 DoD files: `# tests 1154`, `# suites 95`, `# pass 1142`, `# fail 0`, `# cancelled 0`, `# skipped 12`, `# duration_ms 177431.1172`.
- The 12 skips are base platform skips on Windows (POSIX mode bits, links, chmod, a line break in a file name). CI on ubuntu runs them.

### RED receipt
`node --test --test-reporter=tap --test-name-pattern "T0-CONFIG-DEFAULTS-ONE" tests/core/config.test.ts tests/surface/task-ps1-argv.test.ts tests/infra/github-ship.test.ts` on the base sources with the tests of 32eaca5b, exit 1:

```text
TAP version 13
# Subtest: src/config.ts exports the defaults its read sites apply (T0-CONFIG-DEFAULTS-ONE)
    # Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 1: each default constant holds the value of the card [R1] [R8]
    not ok 1 - T0-CONFIG-DEFAULTS-ONE acceptance 1: each default constant holds the value of the card [R1] [R8]
      ---
      duration_ms: 1.8898
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\core\\config.test.ts:118:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   undefined,
        +   undefined,
        +   undefined
        -   'specs/tasks',
        -   1800000,
        -   20000
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'specs/tasks'
        1: 1800000
        2: 20000
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONFIG-DEFAULTS-ONE/tests/core/config.test.ts:119:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 2: the hook lists of the installed template equal the default lists [R3]
    not ok 2 - T0-CONFIG-DEFAULTS-ONE acceptance 2: the hook lists of the installed template equal the default lists [R3]
      ---
      duration_ms: 0.7911
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\core\\config.test.ts:124:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   [
        +     '(^|/)tests?/',
        +     '\\.test\\.[cm]?[jt]sx?$',
        +     '\\.spec\\.[cm]?[jt]sx?$',
        +     '_test\\.(py|go|kt)$',
        +     '(^|/)src/test/'
        +   ],
        +   [
        +     '\\b(deploy|release|rollout|promote|apply)\\b[^\\n]*\\b(prod|production|live)\\b',
        +     '\\b(prod|production)\\b[^\\n]*\\b(deploy|release|rollout|promote|apply)\\b'
        +   ]
        -   undefined,
        -   undefined
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          0: '(^|/)tests?/'
          1: '\\.test\\.[cm]?[jt]sx?$'
          2: '\\.spec\\.[cm]?[jt]sx?$'
          3: '_test\\.(py|go|kt)$'
          4: '(^|/)src/test/'
        1:
          0: '\\b(deploy|release|rollout|promote|apply)\\b[^\\n]*\\b(prod|production|live)\\b'
          1: '\\b(prod|production)\\b[^\\n]*\\b(deploy|release|rollout|promote|apply)\\b'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONFIG-DEFAULTS-ONE/tests/core/config.test.ts:126:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 1 - src/config.ts exports the defaults its read sites apply (T0-CONFIG-DEFAULTS-ONE)
  ---
  duration_ms: 3.4279
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\core\\config.test.ts:117:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# (node:36764) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: GitHubShipPath waits with the default CI limits when its options set none (T0-CONFIG-DEFAULTS-ONE)
    # Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 6: pending checks end the ship as ci-timeout after 91 waits of 20000 ms [R7]
    ok 1 - T0-CONFIG-DEFAULTS-ONE acceptance 6: pending checks end the ship as ci-timeout after 91 waits of 20000 ms [R7]
      ---
      duration_ms: 11.1555
      type: 'test'
      ...
    1..1
ok 2 - GitHubShipPath waits with the default CI limits when its options set none (T0-CONFIG-DEFAULTS-ONE)
  ---
  duration_ms: 13.7908
  type: 'suite'
  ...
# Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 3: each default hook pattern is a string literal of src/config.ts only [R4]
not ok 3 - T0-CONFIG-DEFAULTS-ONE acceptance 3: each default hook pattern is a string literal of src/config.ts only [R4]
  ---
  duration_ms: 0.8205
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\surface\\task-ps1-argv.test.ts:122:1'
  failureType: 'testCodeFailure'
  error: 'config.DEFAULT_TEST_PATH_PATTERNS is not iterable'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONFIG-DEFAULTS-ONE/tests/surface/task-ps1-argv.test.ts:123:31)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 4: the specs/tasks literal is once in src/config.ts and once, the past card path, in src/delivery/github-ship.ts [R5]
not ok 4 - T0-CONFIG-DEFAULTS-ONE acceptance 4: the specs/tasks literal is once in src/config.ts and once, the past card path, in src/delivery/github-ship.ts [R5]
  ---
  duration_ms: 406.4744
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\surface\\task-ps1-argv.test.ts:130:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
    +     'src/cli/main.ts',
    +     1
    +   ],
    +   [
          'src/config.ts',
          1
        ],
        [
          'src/delivery/github-ship.ts',
    +     4
    +   ],
    +   [
    +     'src/scaffold/init.ts',
          1
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'src/config.ts'
      1: 1
    1:
      0: 'src/delivery/github-ship.ts'
      1: 1
  actual:
    0:
      0: 'src/cli/main.ts'
      1: 1
    1:
      0: 'src/config.ts'
      1: 1
    2:
      0: 'src/delivery/github-ship.ts'
      1: 4
    3:
      0: 'src/scaffold/init.ts'
      1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONFIG-DEFAULTS-ONE/tests/surface/task-ps1-argv.test.ts:132:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-CONFIG-DEFAULTS-ONE acceptance 5: src/delivery/github-ship.ts holds no CI wait default of its own, and GH_MS stays [R6]
not ok 5 - T0-CONFIG-DEFAULTS-ONE acceptance 5: src/delivery/github-ship.ts holds no CI wait default of its own, and GH_MS stays [R6]
  ---
  duration_ms: 0.8954
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CONFIG-DEFAULTS-ONE\\tests\\surface\\task-ps1-argv.test.ts:135:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    -   0,
    -   0,
        1,
    +   1,
    +   1
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 0
    1: 0
    2: 1
  actual:
    0: 1
    1: 1
    2: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONFIG-DEFAULTS-ONE/tests/surface/task-ps1-argv.test.ts:138:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..5
# tests 6
# suites 2
# pass 1
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1056.1355
```
