---
id: T0-CONVENTION-CHECKS
title: "A tree test refuses a shell-string child process in src/ and a new real-time read in tests/"
status: merged
branch: T0-CONVENTION-CHECKS
worktree: D:\wt\AIDLC\T0-CONVENTION-CHECKS
allow_paths:
  - tests/surface/convention-checks.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - changelog.d/T0-CONVENTION-CHECKS.md
  - specs/tasks/T0-CONVENTION-CHECKS.md
dod_command: npm run typecheck && node --test tests/surface/convention-checks.test.ts tests/surface/check-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a file under `src/` imports `node:child_process` or `child_process` by a namespace import, a default import, a `require` call, or a named import of `exec` or `execSync` (an alias included), `tests/surface/convention-checks.test.ts` shall fail and name the file and line.
  - R2. When a file under `src/` other than `src/probes/exec.ts` imports `node:child_process` or `child_process` and passes a process-option object with a property named `shell` (plain, shorthand or string key) whose value is not the literal `false`, the test shall fail and name the file and line.
  - R3. When a file under `tests/` that is not on the test's list of real-time files holds a call `Date.now()` or an expression `new Date()` with no argument, the test shall fail and name the file and line.
  - R4. The list of real-time files shall hold exactly the 17 files of section Real-time files, and the test shall fail when a listed file holds no call of R3.
  - R5. The test shall prove each reader of R1 to R3 on source fixtures it holds: each refused form of section Forms fails with its line, and each permitted form passes.
  - R6. `package.json` script `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` shall each hold `tests/surface/convention-checks.test.ts`.
  - R7. `changelog.d/T0-CONVENTION-CHECKS.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable.
acceptance:
  - 1. `tests/surface/convention-checks.test.ts`: the three readers over the candidate tree report no refusal, and the real-time list equals the files R3 finds. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file: the fixtures of section Forms, each a source string parsed alone; every refused form reports `<fixture>:<line>`, every permitted form reports nothing. [R5] [dod arm 2]
  - 3. Same file: `fragmentEntry(root, 'T0-CONVENTION-CHECKS')` from `tests/infra/changelog.ts` returns a line. It fails on main, where the fragment is absent. [R7] [dod arm 2]
  - 4. `tests/surface/check-tree.test.ts` passes with the new entry; `tests/surface/changelog-fragments.test.ts` passes with the new fragment. [R6] [R7] [dod arm 2]
  - 5. Guard sweep in the attempt evidence, each row one edit, the test run alone, then restored by copy: `execSync` added to the import of `src/loop/context-pack.ts` fails R1; `shell: true` added to the option object of `src/state/paths.ts:54` fails R2; `Date.now()` added to a test file not on the list fails R3; one listed file removed from the list fails R3; one unlisted file added to the list fails R4. [R1] [R2] [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 160
tdd: true
sweep: "Main cc056b17. Importers of `node:child_process`, all by named import: `src/cli/main.ts:10` (spawnSync), `src/loop/context-pack.ts:2` (execFileSync), `src/probes/exec.ts:7` (spawn, spawnSync, types), `src/state/paths.ts:9` (spawn, spawnSync). `grep -nE \"\\bshell\\b\" <the four files>`: `src/probes/exec.ts:136` (header field), `:143` (`shell: false`), `:198` and `:297` (shorthand `shell`, decided by `needsShell` at `:418`, which turns a shell on for Windows `.cmd` and `.bat` shims); in the other three files only a local `shell` variable at `src/loop/context-pack.ts:50` and option text at `src/cli/main.ts:1474`, no `shell` property. Real-time reads in `tests/`, by syntax tree: 17 files, 65 calls (51 `Date.now()`, 14 `new Date()`). `grep -rlE \"new Date\\(\\)|Date\\.now\\(\\)\" tests` finds 21 files: the four more hold the text only in a comment (`tests/core/_fixtures.ts:1`, `tests/surface/incident.test.ts:543`), a string (`tests/surface/claude-md-reuse.test.ts:15`) or an embedded program (`tests/scenarios/health-op.test.ts:529`). `JSON.parse` in `src/state/`: four sites, `store.ts:144` and `journal.ts:109,131,181`, each validated by a schema at or after the parse. The stdin-script rule is enforced by the PreToolUse hook `src/hooks/stdin-script.ts`."
forbid: [network, credentials]
non_goals:
  - "R2 for `src/probes/exec.ts`: it is the execution adapter and supports explicit shell requests (such as `src/review/mutants.ts:182` for the DoD) and automatic Windows shim handling through `needsShell` (`src/probes/exec.ts:418`); the test checks direct process use in other files, not shell use through that adapter"
  - "a call reached through a wrapper or an options object built elsewhere: the readers read syntax in one file and resolve nothing"
  - "a check that persisted records are parsed with zod: deferred to a follow-up issue; a narrow guard could refuse a new `JSON.parse` in `src/state/` outside the four reviewed sites, which covers the stores, not every persisted record"
  - "a check for the stdin-script rule: the PreToolUse hook `src/hooks/stdin-script.ts` enforces it"
  - "`performance.now()` in tests: it measures elapsed time and writes no timestamp"
  - "the text of a program held in a string, such as `tests/scenarios/health-op.test.ts:529`: R3 reads calls in the test source only"
  - "editing CLAUDE.md, and removing any existing real-time read"
hygiene: "Read sources with the TypeScript parser, as `tests/surface/layers.test.ts` and `tests/surface/task-ps1-argv.test.ts` do; no regular expression over source text. Name each refusal as `<file>:<line>`. Keep the `FILES` list of `tests/surface/check-tree.test.ts` and the `check:tree` line in their current order. Restore a guard-sweep edit by copy from a backup: the PreToolUse hook refuses `git checkout --`. Overlap, main cc056b17: `package.json` and `tests/surface/check-tree.test.ts` are in the allow_paths of T0-PUBLIC-SURFACE-LIST, and `package.json` in those of T1-INSTALL-GIT-DEP; this card runs in no parallel lane beside them."
doc_sync: none
---

# T0-CONVENTION-CHECKS

## Deliverable
A tree test refuses two convention breaks that only CLAUDE.md prose forbids today: a shell-string child process in `src/`, and a new real-time read in `tests/`.

## Why
CLAUDE.md states "commands are argv arrays, never shell strings" and "use fixed ISO timestamps". A model reading the prompt can forget either rule. A test that names the file and line does not forget. Both rules hold on main, so the test pins the current state and refuses the next break.

## Forms
R5. The fixtures prove these forms.

| Reader | Refused | Permitted |
|---|---|---|
| R1 | `import * as cp from 'node:child_process'`; `import cp from 'child_process'`; `require('node:child_process')`; `import { exec } ...`; `import { execSync as run } ...` | `import { spawn, spawnSync, execFile, execFileSync, fork } ...`; `import type { SpawnSyncReturns } ...`; the names in a comment or a string |
| R2 | as a process-option object: `{ shell: true }`; `{ shell }`; `{ 'shell': 'bash' }`; `{ shell: flag }` | `{ shell: false }`; a `shell` variable that is not an object property; `const metadata = { shell: 'pwsh' }` that no process call receives; any `shell` property in a file that does not import `child_process` |

A process-option object is an object literal passed as an argument to a call whose callee is a name imported from `child_process`, or a parameter declared with the type `typeof <that name>`, such as `spawner` at `src/state/paths.ts:53-54`.
| R3 | `Date.now()`; `new Date()`; `new Date` | `new Date('2026-12-05T00:00:00Z')`; `new Date(t)`; `Date.now` not called; `performance.now()`; the text in a comment or a string |

## Real-time files
R4. The files under `tests/` that hold a call of R3 on main cc056b17, by syntax tree:

`tests/infra/exec.test.ts`, `tests/infra/gh.test.ts`, `tests/infra/git-lookup-timeout.test.ts`, `tests/infra/goal-store.test.ts`, `tests/infra/lease.test.ts`, `tests/infra/ledger-update.test.ts`, `tests/infra/ship.test.ts`, `tests/infra/toolchain-probe.test.ts`, `tests/infra/update-json.test.ts`, `tests/infra/web-run-bin.test.ts`, `tests/scenarios/base-sync-committed.test.ts`, `tests/scenarios/base-sync-review.test.ts`, `tests/scenarios/dispute-running-attempt.test.ts`, `tests/scenarios/run-driver.test.ts`, `tests/scenarios/t0-flow.test.ts`, `tests/surface/doctor-interrupted-writes.test.ts`, `tests/surface/lesson-retire.test.ts`.

The lane re-runs the reader of R3 at its base, not a text grep. A file added or dropped since cc056b17 is listed as the base shows it, and the attempt evidence names the difference.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `tests/surface/convention-checks.test.ts`: file walk, three readers, the real-time list | 80 |
| Same file: the fixtures of section Forms and their assertions | 55 |
| Same file: the fragment test | 5 |
| `tests/surface/check-tree.test.ts`: one `FILES` entry | 1 |
| `package.json`: `check:tree` line replaced | 2 |
| Changelog fragment | 1 |
| Total | 144 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/convention-checks.test.ts tests/surface/check-tree.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 3 fails on main and passes after; items 1, 2, 4 and 6 pass after; each row of item 5 fails as named.

## PR summary

### What
A new tree test refuses two convention breaks by file and line. The first is a shell-string child process in `src/`. The second is a new real-time read in `tests/`.

### Why / Intent
CLAUDE.md says "commands are argv arrays, never shell strings" and "use fixed ISO timestamps". Only prose enforced these rules, and a model can forget prose. The option not taken: a regular expression over source text, which matches comments and strings.

### How / Behaviour
Three readers walk the TypeScript syntax tree of each file. R1 refuses a namespace, default or `require` import of `child_process`, and a named import of `exec` or `execSync`. R2 refuses a member named `shell` in an object passed to a process call, outside `src/probes/exec.ts`. Only the value `false` passes; a method or an accessor is refused. R3 refuses `Date.now()` and `new Date()` with no argument in a test file that is not on the list of 18 real-time files. Each reader reads through parentheses, `as`, `satisfies`, `<T>` and `!`. It takes a string, a template literal with no substitution and a computed key alike.

### System impact
Only the test suite changes. `npm run check:tree`, and so `npm run typecheck`, runs the new test file.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes.
Performance and resource lifetime: The test reads and parses every `.ts` file under `src/` and `tests/` once. It takes about 10 seconds on Windows and writes nothing.
Concurrency and locking: Not applicable: the test only reads files.

### Security
The test adds a check that a process call in `src/` does not use a shell.
Permissions and trust boundaries: Not applicable: no runtime path changes.
Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: Not applicable: a failure prints repository paths and line numbers only.
Dependency changes: Not applicable: the test uses the existing `typescript` package.

### Tests and review
`tests/surface/convention-checks.test.ts` holds three tests: the readers over the tree, the fixtures of section Forms, and the changelog fragment. `tests/surface/check-tree.test.ts` lists the new file.
Failure cases: Each refused form of section Forms fails with its line. The guard sweep in Attempt evidence shows each guard fails a test when loosened.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22.23.1 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change adds a test and changes no runtime code.
Failure and detection: A future change that breaks a rule fails `npm run typecheck` with the file and line.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-CONVENTION-CHECKS, goal g-20261206014814-7e594e.

### Docs
Not applicable: CLAUDE.md already states both rules. `changelog.d/T0-CONVENTION-CHECKS.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main 8602c082. Effort: medium, as the directive gave. RED commit 981fda5a holds the new test file alone. Attempt 2 repairs R3 decision 1, findings F1 and F2, on candidate a96d6366. Attempt 3 repairs R3 decision 2, findings F3 and F4, on candidate fa76e182.

| Item | Proof | Result |
|---|---|---|
| 1 | test "acceptance 1: no file under src/ refuses R1 or R2, and the real-time list equals the test files that read the clock [R1] [R2] [R3] [R4]" | pass |
| 2 | test "acceptance 2: each refused form of section Forms reports <fixture>:<line>, and each permitted form reports nothing [R5]" | pass |
| 3 | test "acceptance 3: changelog.d/T0-CONVENTION-CHECKS.md holds the entry of the card [R7]"; fails in the RED run below on `ENOENT` | fail on base, pass after |
| 4 | `tests/surface/check-tree.test.ts` (title now "twenty-three test files") and `tests/surface/changelog-fragments.test.ts` in the DoD run | pass |
| 5 | Guard sweep rows A to E below | each fails as named |
| 6 | `npm run typecheck` with `check:tree`, in the DoD run below | exit 0 |

Real-time files: the reader of R3 at base 8602c082 finds 18 files, not 17. `tests/surface/orch-cli.test.ts` was added after cc056b17 by commit e166060b (T1-ORCH-CLI, PR 775). The list holds it, as section Real-time files directs.

Budget: added plus deleted lines against 8602c082 outside this file: `tests/surface/convention-checks.test.ts` 163, `tests/surface/check-tree.test.ts` 3, `package.json` 2, fragment 1. Total 169 against the card's 144 and its budget field of 160. Attempt 1 used 140; the repairs of R3 decisions 1 and 2 add 23 and 6 lines.

### Guard sweep

Each row is one edit, then `node --test tests/surface/convention-checks.test.ts` alone, then a restore by copy from a backup. Script: a file outside the worktree.

| Row | Edit | Failed test |
|---|---|---|
| A | `execSync` added to the import of `src/loop/context-pack.ts` (R1) | acceptance 1 |
| B | `shell: true` added to the option object of `src/state/paths.ts:54` (R2) | acceptance 1 |
| C | `Date.now()` appended to `tests/core/router.test.ts`, not on the list (R3) | acceptance 1 |
| D | `tests/surface/lesson-retire.test.ts` removed from the list (R3) | acceptance 1 |
| E | `tests/core/router.test.ts` added to the list (R4) | acceptance 1 |
| F | R1: the `child_process` module filter of an import removed | acceptance 1, acceptance 2 |
| G | R1: the `exec` and `execSync` name filter removed | acceptance 1, acceptance 2 |
| H | R1: the source name of an alias replaced by the local name | acceptance 2 |
| I | R1: the `require` callee check removed | acceptance 2 |
| J | R1: the `child_process` module check of `require` removed | acceptance 2 |
| K | R1: the namespace import check removed | acceptance 2 |
| L | R2: the literal `false` exemption removed | acceptance 2 |
| M | R2: the process-callee check removed | acceptance 1, acceptance 2 |
| N | R2: the imported-name check of a `typeof` parameter removed | acceptance 2 |
| O | R2: `typeof` parameters no longer collected | acceptance 2 |
| P | R2: the `shell` name check of a member removed | acceptance 1, acceptance 2 |
| Q | R2: a spread member no longer skipped | acceptance 2 |
| R | R2: the string-key form removed | acceptance 2 |
| S | R2: the `src/probes/exec.ts` exemption removed | acceptance 1 |
| T | R3: the `now` name check removed | acceptance 1, acceptance 2 |
| U | R3: the `Date` receiver check of `now` removed | acceptance 1, acceptance 2 |
| V | R3: the no-argument check of `new Date` removed | acceptance 1, acceptance 2 |
| W | R3: the `Date` constructor check removed | acceptance 1, acceptance 2 |
| X | the `.ts` file filter of the walk removed | acceptance 1 |
| Y | the one-based line number made zero-based | acceptance 2 |
| AA to AE | the wrapper reader drops one of parentheses, `as`, `satisfies`, `<T>`, `!` (five rows) | acceptance 2 |
| AF | a template literal no longer read as a string | acceptance 2 |
| AG | R2: the computed key form removed | acceptance 2 |
| AH | R2: the wrapper of a computed key no longer read through | acceptance 2 |
| AI | R2: the wrapper of an argument no longer read through | acceptance 2 |
| AJ | R2: the wrapper of a callee no longer read through | acceptance 2 |
| AK | R1: the wrapper of a `require` argument no longer read through | acceptance 2 |
| AL | R3: the wrapper of a callee no longer read through | acceptance 2 |
| AM | R3: the element access form `Date['now']()` removed | acceptance 2 |
| AN | R3: the wrapper of an element key no longer read through | acceptance 2 |
| AO | R3: the `Date` receiver check of an element access removed | acceptance 2 |
| AP | the wrapper of a name no longer read through | acceptance 2 |
| AQ | R2: a parenthesized parameter type no longer read through | acceptance 2 |
| AR | R2: the literal `false` exemption no longer limited to a value member | acceptance 2 |

A first sweep found the `.sort()` of the walk equivalent: every assertion compares with an empty list. The candidate drops it. The sweep also led to three permitted fixtures: `require('node:fs')` with a `child_process` string, `{ cwd, windowsHide: true }` with a `typeof fetch` parameter, and `new Map()` with `Date.parse(s)`. In attempt 2 the first run of row AO passed; the permitted fixture `clock['now']()` now catches it.

### Repair of R3 decision 1

Each input form the repair hunks handle, and the fixture of acceptance 2 that covers it:

| Form | Fixture | Result |
|---|---|---|
| F1: `require` with a template literal specifier, callee and argument wrapped | ``(require)((`node:child_process`) as string)`` | refused, line 2 |
| F2: an option object in parentheses | `spawn('git', [], ({ shell: true }))` | refused, line 2 |
| F2: an option object with `as const` | `{ shell: true } as const` | refused, line 2 |
| F2: an option object with `satisfies` | `{ shell: true } satisfies object` | refused, line 2 |
| F2: an option object with `<T>` and `!` | `<object>{ shell: true }!` | refused, line 2 |
| F2 class: a wrapped callee and a computed template key | ``(spawn)('git', [], { [(`shell`)]: true })`` | refused, line 2 |
| F2 class: a computed key that is not `shell` | `({ [shell]: true, ['cwd']: '.' }) as const` | permitted |
| F1 and F2 class in R3: wrapped receiver and callee | `((Date).now)()`, `new (Date)()` | refused, line 2 |
| F1 class in R3: element access with a wrapped key | `Date[('now')]()` | refused, line 2 |
| F1 class in R3: element access on another receiver | `clock['now']()` | permitted |

Not read: a call through a namespace member such as `cp.spawn`, because R1 refuses the namespace import itself. An option object built elsewhere or spread is non-goal 2.

### Repair of R3 decision 2

Each input form the repair hunks of attempt 3 handle, and the fixture of acceptance 2 that covers it:

| Form | Fixture | Result |
|---|---|---|
| F3: a parameter type `typeof spawn` in parentheses, nested twice | `run: ((typeof spawn)) = spawn` | refused, line 2 |
| F4: a getter named `shell` | `{ get shell() { return true; } }` | refused, line 2 |
| F4 class: a method named `shell` | `{ shell() { return 'bash'; } }` | refused, line 2 |
| F4 class: a setter named `shell` | `{ set shell(v: boolean) {}, cwd: '.' }` | refused, line 2 |
| F4 class: a spread member beside other members | `{ cwd, windowsHide: true, ...opts }` | permitted |
| F4 class: the literal `false` as a value | `{ shell: false }` | permitted |

R2 now reads any member named `shell`: a value, a shorthand, a method or an accessor. Only a value that is the literal `false` passes.

### DoD

Attempt 3. Command `npm run typecheck && node --test tests/surface/convention-checks.test.ts tests/surface/check-tree.test.ts tests/surface/changelog-fragments.test.ts`, exit 0. Summary lines of the `check:tree` run, then of the DoD tests:

```text
# tests 196
# suites 34
# pass 196
# fail 0
# cancelled 0
# skipped 0
# todo 0
# tests 11
# suites 0
# pass 11
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

### RED

Commit 981fda5a. Command, with TEMP and TMP outside the user profile, and stdout and stderr redirected to `red-convention-checks.tap`:

```powershell
node --test tests/surface/convention-checks.test.ts
```

The complete content of `red-convention-checks.tap` (exit 1):

```text
TAP version 13
# Subtest: acceptance 1: no file under src/ refuses R1 or R2, and the real-time list equals the test files that read the clock [R1] [R2] [R3] [R4]
ok 1 - acceptance 1: no file under src/ refuses R1 or R2, and the real-time list equals the test files that read the clock [R1] [R2] [R3] [R4]
  ---
  duration_ms: 10411.0161
  type: 'test'
  ...
# Subtest: acceptance 2: each refused form of section Forms reports <fixture>:<line>, and each permitted form reports nothing [R5]
ok 2 - acceptance 2: each refused form of section Forms reports <fixture>:<line>, and each permitted form reports nothing [R5]
  ---
  duration_ms: 8.7303
  type: 'test'
  ...
# Subtest: acceptance 3: changelog.d/T0-CONVENTION-CHECKS.md holds the entry of the card [R7]
not ok 3 - acceptance 3: changelog.d/T0-CONVENTION-CHECKS.md holds the entry of the card [R7]
  ---
  duration_ms: 0.9925
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CONVENTION-CHECKS\\tests\\surface\\convention-checks.test.ts:129:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\wt\\AIDLC\\T0-CONVENTION-CHECKS\\changelog.d\\T0-CONVENTION-CHECKS.md'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    fragmentEntry (file:///D:/wt/AIDLC/T0-CONVENTION-CHECKS/tests/infra/changelog.ts:56:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CONVENTION-CHECKS/tests/surface/convention-checks.test.ts:130:16)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..3
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11376.1427
```
