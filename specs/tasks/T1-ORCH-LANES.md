---
id: T1-ORCH-LANES
title: "`laneTarget` in `src/core/orch.ts` sizes the lanes from a CPU busy percentage, `sampleCpuBusy` in `src/probes/cpu.ts` samples `os.cpus()` twice, and `ProjectConfig` holds the `orch` keys"
status: merged
branch: T1-ORCH-LANES
worktree: D:\wt\AIDLC\T1-ORCH-LANES
allow_paths:
  - src/core/orch.ts
  - src/probes/cpu.ts
  - src/config.ts
  - tests/core/orch.test.ts
  - tests/infra/cpu.test.ts
  - bench/baseline.json
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T1-ORCH-LANES.md
  - specs/tasks/T1-ORCH-LANES.md
dod_command: npm run typecheck && node --test tests/core/orch.test.ts tests/infra/cpu.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/templates.test.ts tests/infra/stray-processes.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/core/roles.test.ts tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The function `laneTarget(cpuBusy, minLanes, maxLanes)` of `src/core/orch.ts` shall return `maxLanes` for `cpuBusy` below 40, the larger of `maxLanes - 1` and `minLanes` from 40 to 70 inclusive, and `minLanes` above 70. (spec R1)
  - R2. IF `cpuBusy` is `NaN`, THEN the function `laneTarget` shall return `minLanes`.
  - R3. The function `sampleCpuBusy` of `src/probes/cpu.ts` shall read the CPUs, await one interval, read again, and return 100 times the summed busy time difference over the summed total time difference of all CPUs. (spec R2)
  - R4. The total time of a CPU shall be the sum of its `user`, `nice`, `sys`, `idle` and `irq` times, and its busy time that sum less `idle`. (spec R2)
  - R5. The function `sampleCpuBusy` shall take the reader, the wait and the interval as options, with `os.cpus`, a `setTimeout` wait and 1000 ms as their defaults. (spec R2)
  - R6. IF the two readings differ in CPU count, or their summed total time difference is 0 or less, THEN the function `sampleCpuBusy` shall return 100. (spec R3)
  - R7. IF the computed percentage is below 0 or above 100, THEN the function `sampleCpuBusy` shall return 0 or 100.
  - R8. WHEN `orch` or one of its keys is absent, the schema `ProjectConfig` of `src/config.ts` shall give `orch.minLanes` 3, `orch.maxLanes` 5, `orch.claimTtlMs` 1800000, `orch.agree.command` `[]` and `orch.agree.timeoutMs` 600000. (spec R4)
  - R9. The schema `ProjectConfig` shall accept integers only for the four numbers, positive ones for the two times, and for `orch.agree.command` an array of strings that each hold a character that is not white space. (spec R4)
  - R10. IF `orch.minLanes` is below 1, `orch.maxLanes` is above 16, or `orch.minLanes` is above `orch.maxLanes`, THEN the schema `ProjectConfig` shall refuse the configuration, with the issue path `orch.maxLanes` for the second case and `orch.minLanes` otherwise. (spec R5)
  - R11. Each `startFsCalls` ceiling of `bench/baseline.json` shall be the count that `npm run bench -- --check` measures on the candidate after `npm run build` less the `startFsCalls` allowance of that file (25), the least ceiling the check passes, and no other value of the file shall change. (spec, Flagged concerns; T0-PATH-MATCH-CORE precedent)
  - R12. The `src/core/` paragraph of the Module map of `docs/ARCHITECTURE.md` shall state (a) that `orch.ts` holds `laneTarget`, the lane count for a CPU busy percentage.
  - R13. The `src/probes/` paragraph shall state, in a sentence before the one that starts with `processes.ts` gives, (b) that `cpu.ts` holds `sampleCpuBusy`, which reads `os.cpus()` twice, and (c) that `os.loadavg()` reads zeros on Windows.
  - R14. The `aidlc.config.json` keys sentence of `docs/OPERATIONS.md` (Setup) shall name (d) `orch.minLanes|maxLanes|claimTtlMs` and `orch.agree.command|timeoutMs`.
  - R15. `changelog.d/T1-ORCH-LANES.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/core/orch.test.ts`, new, one test per `laneTarget` row of section Test cases, each with its literal answer. [R1] [R2] [dod arm 2]
  - 2. `tests/infra/cpu.test.ts`, new, one test per row of section Test cases with a scripted reader and wait. Each asserts the answer, and the trace rows assert the whole call sequence. [R3] [R4] [R5] [R6] [R7] [dod arm 2]
  - 3. `tests/core/orch.test.ts`, one test per config row of section Test cases. An accepted row compares the whole `orch` object; a refused row asserts the path of the first issue. [R8] [R9] [R10] [dod arm 2]
  - 4. RED receipt: both new test files run against a seam commit whose `laneTarget` returns `maxLanes`, whose `sampleCpuBusy` reads twice and returns 0, and whose `ProjectConfig` is main's. Every row whose answer differs fails on its assertion. [R1] [R3] [R8]
  - 5. `npm run bench -- --check` after `npm run build` exits 0. The Attempt evidence holds its whole output with each `startFsCalls` count and ceiling. [R11] [dod arm 3]
  - 6. The diff of `bench/baseline.json` changes the six `startFsCalls` lines and no other line (reviewer-verified against the diff). [R11]
  - 7. `tests/surface/module-map.test.ts` and `tests/surface/layers.test.ts` pass in `check:tree` with the two new files. [R12] [R13] [dod arm 1]
  - 8. The tests that read the two Module map paragraphs pass with no line changed: `stray-processes`, `exec`, `exec-sync-tree`, `dispute-running-attempt` and `roles`. [R12] [R13] [dod arm 2]
  - 9. The two paragraphs hold (a) to (c), `docs/OPERATIONS.md` holds (d), and no other line of the two files changes (reviewer-verified against the diff). [R12] [R13] [R14]
  - 10. `aidlc.config.json` and `templates/aidlc.config.json` are unchanged, and `tests/surface/templates.test.ts` and both config test files pass with no line changed. [R8] [dod arm 2]
  - 11. The fragment holds its one line, and `tests/surface/changelog-fragments.test.ts` passes. [R15] [dod arm 2]
  - 12. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
plan_ref: plans/orchestrator.md
depends_on: []
budget: 150
tdd: true
sweep: "Main 67832230. After `npm run build`, `npm run bench -- --check` reports `startFsCalls 139/114` for all six journeys; the limit is 114 plus the allowance 25, so one new file under `src/` fails the check (lesson 2026-12-02 T0-PATH-MATCH-CORE). `src/` holds 91 `.ts` files; `cli.start` loads 263 modules against 254 (limit 264). `ProjectConfig` is `src/config.ts:118-157`; its blocks use `.prefault({})` (:147-156), its cross-key checks sit in `superRefine` at :158, and `nonBlank` is :12. Neither config file sets `orch`; `tests/surface/templates.test.ts:121` parses the template config. `docs/ARCHITECTURE.md:12` is the `src/core/` paragraph and `:22` the `src/probes/` one. `tests/infra/stray-processes.test.ts:662` requires the probes paragraph to end with the `processes.ts` sentence. `exec.test.ts:792`, `exec-sync-tree.test.ts:95`, `dispute-running-attempt.test.ts:667` and `roles.test.ts:103` require sentences inside the two paragraphs. `docs/OPERATIONS.md:73` (Setup) lists the config keys; only `templates.test.ts:109` pins a part of it, the `github.` keys. `aidlc cards impact` lists 22 tests that import `src/config.ts`; none compares a whole parsed `ProjectConfig` (`hooks.test.ts:639` compares the hook config), so the added `orch` key leaves them as on main. Of the 34 tests that name `docs/ARCHITECTURE.md`, the five above read the two paragraphs, `module-map`, `layers` and `prose` run in `check:tree`, and the rest pin other paragraphs. Of the 80 that name `docs/OPERATIONS.md`, the Setup readers `readme.test.ts:106`, `init.test.ts:177` and `review-resolve.test.ts:1003` pin sentences other than :73. `bench.test.ts` and `hook-lazy.test.ts:110` read `bench/baseline.json` and are in the DoD. No test pins the sentences beside the end of the `src/core/` paragraph or before the `processes.ts` sentence. `tests/surface/layers.test.ts` lets `src/core/` import no Node built-in but `crypto`. `tests/infra/update-json.test.ts:230` allows `Atomics.wait` and `sleepSync` only in `src/state/store.ts`. No file under `src/` calls `os.cpus()` or names `orch`."
forbid: [network, credentials]
non_goals:
  - "`selectOrch`, the ledger and the `aidlc orch` commands (later cards of `plans/orchestrator.md`): no file under `src/` imports `orch.ts` or `cpu.ts` yet"
  - "a change to `aidlc.config.json` or `templates/aidlc.config.json`: each lists only the keys it sets, and R8 gives the defaults"
  - "a refusal of unknown keys under `orch`: `ProjectConfig` drops them, as it does in its other blocks"
  - "`os.loadavg()`, a moving average, or a sample of more than two readings"
  - "a check of the `laneTarget` arguments beyond R2: `ProjectConfig` bounds `minLanes` and `maxLanes`"
  - "any bench ceiling other than `startFsCalls`"
hygiene: "Write every expected value as a literal. Register each row as its own `test` from a table (lesson 2026-11-29 T0-HOOK-STDIN-EOF). Commit the seam before the RED run (lesson 2026-09-26 T1-PARSE-GUARD). The wait default awaits a `setTimeout` promise, never `Atomics.wait`. Put (a) after the last sentence of the `src/core/` paragraph and (b) and (c) directly before the `processes.ts` sentence, so no pinned sentence pair is split. Run `npm test` once before the first review: the guards that scan all of `src/` run in no card DoD (lesson 2026-11-26 T0-PROTECT-GIT). The PR summary names the owner ruling of 2026-12-05 as the reason for the bench raise (`docs/OPERATIONS.md`, Loop benchmark)."
doc_sync: none
---

# T1-ORCH-LANES

## Deliverable
`laneTarget` turns a CPU busy percentage into 3 to 5 lanes, `sampleCpuBusy` measures that percentage, and `ProjectConfig` holds the five `orch` keys.

## Why
The orchestrator keeps 3 to 5 lanes busy, fewer when the CPU is busy (intent D1). `os.loadavg()` returns zeros on Windows, so the probe samples `os.cpus()` times. This card runs in W1 beside T1-ORCH-CONTRACT and T1-ORCH-EFFORT-RULE. T1-ORCH-SELECT and T1-ORCH-LEDGER build on it.

## Configuration
The five keys live in `ProjectConfig` (`src/config.ts`) only. A refusal of R10 is a refusal of the whole configuration: `loadProjectConfig` throws `ConfigError`, as for any key. A configuration that sets only `orch.maxLanes` below 3 is refused, since the default `minLanes` 3 is then above it.

## Bench
The bin freshness check stats every file under `src/`, so the two new files add 2 to `startFsCalls`: 141 expected. The owner ruling of 2026-12-05 (spec, Flagged concerns; plan, Risks) has each card that adds a `src/` file raise the ceiling by hand. R11 raises each of the six ceilings by the least that passes: 141 less the allowance 25, 116 expected.

## Test cases
`laneTarget` rows (acceptance 1), as `(minLanes, maxLanes) cpuBusy -> answer`:
- `(3, 5)`: 0 -> 5, 39.9 -> 5, 40 -> 4, 70 -> 4, 70.1 -> 3, 100 -> 3, `NaN` -> 3.
- `(4, 4)`: 0 -> 4, 50 -> 4, 100 -> 4.
- `(3, 4)`: 0 -> 4, 50 -> 3, 100 -> 3.
- `(1, 16)`: 50 -> 15.

`sampleCpuBusy` rows (acceptance 2). A reading lists CPUs as `{ user, nice, sys, idle, irq }`:
- (a) two CPUs, total differences 1000 each, idle differences 600 and 900: 25.
- (b) one CPU with differences `nice` 100, `irq` 200, `idle` 100, others 0: 75.
- (c) two CPUs, then one: 100. (d) the same reading twice: 100. (e) a second reading with every time lower: 100.
- (f) differences `user` -100 and `idle` 200: 0. (g) only `idle` grows: 0. (h) `idle` unchanged, `user` grows: 100.
- (i) an empty list twice: 100.
- (j) trace with no `intervalMs`: the calls are read, wait 1000, read. (k) trace with `intervalMs` 250: read, wait 250, read.
- (l) no reader and no wait, `intervalMs` 1: the answer is a number from 0 to 100.

Config rows (acceptance 3). Accepted, each with its whole `orch` object:
- `{}`; `{ orch: { agree: {} } }`; `{ orch: { minLanes: 4, maxLanes: 4 } }`; `{ orch: { minLanes: 1, maxLanes: 16, agree: { command: ["codex", "exec"] } } }`.

Refused, with the path of the first issue:
- `minLanes` 0 and 2.5 (`orch.minLanes`); `maxLanes` 17 and 4.5 (`orch.maxLanes`).
- `minLanes` 4 with `maxLanes` 3, and `maxLanes` 2 alone (`orch.minLanes`).
- `claimTtlMs` 0 (`orch.claimTtlMs`); `agree.timeoutMs` 0 (`orch.agree.timeoutMs`).
- `agree.command` `[""]` and `["  "]` (`orch.agree.command.0`); `agree.command` `"codex"` (`orch.agree.command`).

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count.

| Part | Lines |
|---|---|
| `src/core/orch.ts`: header and `laneTarget` | 14 |
| `src/probes/cpu.ts`: header, options type, `sampleCpuBusy` | 26 |
| `src/config.ts`: the `orch` block and its three checks | 14 |
| `tests/core/orch.test.ts`: 14 lane rows and 15 config rows as table rows | 38 |
| `tests/infra/cpu.test.ts`: reading helper and 12 rows | 32 |
| `bench/baseline.json`: six lines | 12 |
| `docs/ARCHITECTURE.md` (two lines), `docs/OPERATIONS.md` (one line), the fragment | 7 |
| Total | 143 |

Owner ruling 2026-12-05: the budget counts the src, test and doc diff. This file and the sections the lane adds to it do not count.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/orch.test.ts tests/infra/cpu.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/templates.test.ts tests/infra/stray-processes.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/core/roles.test.ts tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: every row answers its literal, the doc readers and config tests pass unchanged, and the bench check passes at the raised `startFsCalls` ceilings.

## PR summary

### What
The orchestrator gets its lane rule, its CPU probe and its configuration keys. `laneTarget` maps a CPU busy percentage to a lane count. `sampleCpuBusy` measures that percentage. `ProjectConfig` gains the `orch` block.

### Why / Intent
`aidlc orch` keeps 3 to 5 lanes busy and fewer when the CPU is busy (plans/orchestrator.md, intent D1). `os.loadavg()` returns zeros on Windows, so the probe reads `os.cpus()` times twice. A moving average and `os.loadavg()` were not taken; the plan asks for one two-reading sample.

### How / Behaviour
`laneTarget` returns `maxLanes` below 40, the larger of `maxLanes - 1` and `minLanes` from 40 to 70, and `minLanes` above 70 or for `NaN`. `sampleCpuBusy` reads, waits one interval (1000 ms by default), reads again, and returns 100 times busy over total, clamped to 0 to 100. A change in CPU count or a total of 0 or less gives 100.
Read in this order: `src/core/orch.ts`, `src/probes/cpu.ts`, `src/config.ts`, `bench/baseline.json`.

### System impact
No code calls the two new functions yet; later cards of the plan do.
CLI/API/state compatibility: the configuration key `orch` is new and optional; a configuration without it parses as before. A configuration with `orch.minLanes` above `orch.maxLanes`, or outside 1 to 16, is refused with `ConfigError`.
Performance and resource lifetime: the probe holds one timer for its interval and starts no process. The entry resolver stats two more `src/` files at every start: `startFsCalls` goes from 139 to 141. By the owner ruling of 2026-12-05 to raise the ceiling, each of the six `startFsCalls` ceilings goes from 114 to 116, the least value the check passes (`docs/OPERATIONS.md`, Loop benchmark).
Concurrency and locking: Not applicable: no lock, file or state is written.

### Security
Permissions and trust boundaries: Not applicable: the code reads CPU times only and writes nothing.
Untrusted input: `aidlc.config.json` values pass the zod schema; `orch.agree.command` must hold strings that are not blank.
Secrets and personal data: Not applicable: no secret or personal data is read or logged.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/orch.test.ts` holds one test per lane row and per config row, each with its literal answer. `tests/infra/cpu.test.ts` holds one test per sample row with a scripted reader and wait, and two call-sequence traces.
Failure cases: `NaN`, the 40 and 70 edges, a CPU count change, a zero or negative total, both clamps, a wait that has not settled, and each refused config row with its issue path.
Evidence and verification limits: the DoD passed on Windows 11, Node 22 (Attempt evidence of the card). R3 decision 1 asked for four more test checks; the repair adds them. CI runs the full suite on Ubuntu and Windows.

### Risk
Low: no caller uses the new code, and the config block only adds defaults.
Failure and detection: a wrong rule shows as a failing row in the two new test files; a bad configuration fails `loadProjectConfig` with the issue path.
Rollback and state recovery: revert the merge commit; no state is left behind.

### Ownership
Card T1-ORCH-LANES, goal g-20261205053424-58ed4d, plan `plans/orchestrator.md`.

### Docs
`docs/ARCHITECTURE.md` (Module map, `src/core/` and `src/probes/`), `docs/OPERATIONS.md` (Setup, the config keys) and `changelog.d/T1-ORCH-LANES.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/orch.test.ts`, 14 `laneTarget` rows, one test each | pass |
| 2 | `tests/infra/cpu.test.ts`, rows (a) to (l) and the guard row (m), one test each; (j) and (k) assert the answer 100 and the whole trace, where the scripted wait records `waited` one turn after its call | pass |
| 3 | `tests/core/orch.test.ts`, 4 accepted rows (whole `orch` object) and 13 refused rows (path of the first issue), with `claimTtlMs` 1.5 and `agree.timeoutMs` 1.5 added at R3 decision 1 | pass |
| 4 | RED on seam 6150ce18: 32 of 41 tests failed, each with `ERR_ASSERTION`; the 9 that passed are rows whose answer equals the seam's (`maxLanes`, or 0) | fail as expected |
| 5 | `npm run build && npm run bench -- --check` exits 0; every journey reads `startFsCalls 141/116` (output below) | pass |
| 6 | `git diff origin/main -- bench/baseline.json`: six `startFsCalls` lines, 114 to 116; 115 fails, since 115 + 25 = 140 < 141 | reviewer reads the diff |
| 7 | `npm run typecheck` runs `check:tree` with `module-map` and `layers`: 0 failed | pass |
| 8 | `stray-processes`, `exec`, `exec-sync-tree`, `dispute-running-attempt`, `roles` in the DoD, no line changed | pass |
| 9 | (a) ends the `src/core/` paragraph; (b) and (c) sit right before the `processes.ts` sentence; (d) ends the `docs/OPERATIONS.md` keys sentence | reviewer reads the diff |
| 10 | Neither config file changed; `templates`, `tests/core/config.test.ts` and `tests/surface/config.test.ts` pass in the DoD | pass |
| 11 | `changelog.d/T1-ORCH-LANES.md`, one line; `changelog-fragments` passes | pass |
| 12 | `npm run typecheck`: `tsc` clean and `check:tree` 0 failed | pass |

Guard sweep (each guard loosened in turn, its test file run, then restored):
- `Number.isNaN(cpuBusy) ||` removed: `(3, 5) at NaN% busy gives 3 lanes` failed.
- `cpuBusy > 70` to `>= 70`: `(3, 5) at 70% busy gives 4 lanes` failed.
- `cpuBusy >= 40` to `> 40`: `(3, 5) at 40% busy gives 4 lanes` failed.
- `Math.max(maxLanes - 1, minLanes)` to `maxLanes - 1`: `(4, 4) at 50% busy gives 4 lanes` failed.
- CPU count check removed: `(c) two CPUs, then one` failed. Its second reading holds idle time only, so a loop over the shorter list gives 0.
- `all <= 0` to `all < 0`: rows (d) and (i) failed.
- Lower clamp removed: row (f) failed. Upper clamp removed: row (m) failed; (m) was added for this guard, since no listed row exceeds 100.
- Default interval 1000 to 999: row (j) failed.
- `minLanes` `.min(1)` to `.min(0)`, `.int()` removed: rows `minLanes` 0 and 2.5 failed.
- `maxLanes` `.max(16)` to `.max(17)`, `.int()` removed: rows `maxLanes` 17 and 4.5 failed.
- `.positive()` removed from `claimTtlMs` and from `agree.timeoutMs`: their 0 rows failed. `.int()` removed from each: its 1.5 row failed (R3 decision 1).
- `await wait(...)` to `void wait(...)`: rows (j) and (k) failed, since the second read came before `waited` (R3 decision 1).
- `nonBlank` to `z.string()` in `agree.command`: rows `[""]` and `["  "]` failed.
- `minLanes > maxLanes` to `>=`: accepted row `{ minLanes: 4, maxLanes: 4 }` failed. Issue path `minLanes` to `maxLanes`: both cross-key rows failed.

R3 decision 1 (block, 4 findings in `tests/`): the wait completion, the answers of (j) and (k) and the integer checks of the two times were untested. The repair adds those assertions and rows; no source line changed.

Other checks: `npm test` on 6c3c9fa4 gave 7080 tests, 7038 passed, 0 failed, 42 skipped.

DoD on 6c3c9fa4 (Windows 11, Node 22): exit 0; `node --test` 369 tests, 368 passed, 0 failed, 1 skipped (POSIX only). Bench output:

```text
> aidlc@0.2.0 bench
> node bench/run.ts --check
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 141/116  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 141/116  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 141/116  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 141/116  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 141/116  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 141/116  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```
