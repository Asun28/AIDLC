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
