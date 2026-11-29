---
id: T0-TASK-PS1-ARGV
title: "One function in delivery/ship.ts builds the task.ps1 argv for the scaffold adapter and the card phase commands"
status: merged
branch: T0-TASK-PS1-ARGV
worktree: D:\wt\AIDLC\T0-TASK-PS1-ARGV
allow_paths:
  - src/delivery/ship.ts
  - src/cli/main.ts
  - tests/surface/task-ps1-argv.test.ts
  - specs/tasks/T0-TASK-PS1-ARGV.md
dod_command: npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/task-ps1-argv.test.ts tests/infra/ship.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card-phase-doc.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/ship.ts` shall export a pure function `taskPs1Args(script: string, cardId: string, phase: 'start' | 'red' | 'ship' | 'cleanup', extra: string[] = []): string[]` that returns `['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-TaskId', cardId, '-Phase', phase, ...extra]`.
  - R2. `ScaffoldShipPath.phase` and the `card start|red|ship|cleanup` action of `src/cli/main.ts` shall each build the argv with `taskPs1Args`, and no other file under `src/` shall hold the `-ExecutionPolicy` literal.
  - R3. The CLI action shall keep `spawnSync('pwsh', ..., { cwd: c.root, stdio: 'inherit', windowsHide: true })`, its `-Base` and `-Local` rules and its exit status, with a one-line comment that says why it does not use the adapter: the operator sees the output of `task.ps1` as it is printed.
acceptance:
  - 1. `tests/surface/task-ps1-argv.test.ts`, new file, reads every `.ts` file under `src/` with the TypeScript syntax tree (the approach of `tests/surface/layers.test.ts`) and asserts that the string literal `'-ExecutionPolicy'` occurs in exactly one file, `src/delivery/ship.ts`. RED on main on that assertion (main has it in `src/cli/main.ts` and `src/delivery/ship.ts`), recorded before the test imports `taskPs1Args`. [R2] [dod arm 4]
  - 2. Same file, added after the RED of item 1: `taskPs1Args('S', 'T1-X', 'ship', ['-Base', 'b', '-Local'])` equals `['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'S', '-TaskId', 'T1-X', '-Phase', 'ship', '-Base', 'b', '-Local']`, and with no `extra` it ends at `'ship'`. This pins the argv order, a contract with `task.ps1`. [R1] [dod arm 4]
  - 3. Same file: in `src/cli/main.ts` the `spawnSync('pwsh', ...)` call of the card phase action gets an argv that comes from a `taskPs1Args` call (read from the syntax tree), and its options object keeps `stdio: 'inherit'`. The reviewer checks the diff for the comment of R3, unchanged spawn options, no timeout and an unchanged exit-status expression. [R2] [R3] [dod arm 4]
  - 4. `tests/infra/ship.test.ts` (its argv assertion at `:268`) and `tests/infra/cli-inprocess.test.ts` (the card phase runs through a stub `task.ps1`) pass unchanged, and so does `tests/surface/card-phase-doc.test.ts` (all four phases, the explicit and configured flags, cwd, exit status and the non-scaffold refusal); `git diff origin/main --stat -- tests/` lists only the new file. [R1] [R3] [dod arm 4]
  - 5. `npm run bench -- --check` passes, and the attempt evidence records the `cli.start` module count of `npm run bench -- --check --json` before and after (`src/cli/main.ts` already reaches `src/delivery/ship.ts` through `src/loop/card-runner.ts`, so it must not rise). [R2] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each change made, the named test file run directly and its assertion failure recorded, then restored before the full DoD: the CLI argv literal put back fails item 1; `'-NoProfile'` moved after `'-File'` in `taskPs1Args` fails item 2 and `tests/infra/ship.test.ts`. [R1] [R2] [dod arm 4]
  - 7. The typecheck is clean and `npm run check:tree` passes (`cli/` may import `delivery/`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
sweep: "Issue 556, audit index 532, main at 6123d841. The adapter argv is `src/delivery/ship.ts:329` in `ScaffoldShipPath.phase` (`:328-331`, script path from `script()` at `:324-326`). The CLI argv is `src/cli/main.ts:963` in the `card start|red|ship|cleanup` loop (`:953-968`), which pushes `-Base` at `:964` and `-Local` at `:965` and spawns at `:966`. `grep -rn ExecutionPolicy src` finds only these two. The phase commands are pinned by `tests/surface/card-phase-doc.test.ts:136` and `:156` and described in `docs/OPERATIONS.md:146`, which stays true. `src/cli/main.ts` does not import `src/delivery/ship.ts` today but loads it through `src/loop/card-runner.ts`. The other session's card T0-VALIDATE-ONE-CARD changes `src/cli/main.ts` in the `cards validate` action (`:972` on), a different hunk; the second card to ship syncs its base and reruns its DoD. No behaviour changes, so there is no changelog fragment."
forbid: [network, changing the argv order or a flag, changing the CLI stdio or exit status, changing task.ps1]
non_goals:
  - "running the CLI phase commands through the ship path adapter"
  - "a timeout for the CLI phase commands"
---

# T0-TASK-PS1-ARGV

## Deliverable
Issue 556: `taskPs1Args` in `src/delivery/ship.ts`, called by the scaffold adapter and the `card` phase commands, and a test that pins the argv order and keeps the builder in one place.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/task-ps1-argv.test.ts tests/infra/ship.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card-phase-doc.test.ts
```
- Expected exit code: 0

## PR summary

### What
`src/delivery/ship.ts` now exports `taskPs1Args`. The scaffold adapter and the `card start|red|ship|cleanup` commands build the `task.ps1` argv with it.

### Why / Intent
Issue 556. Before this change, two files each built the same argv. A change to one site alone would split the two callers of `task.ps1`.

### How / Behaviour
`taskPs1Args` returns the fixed flags, the script, the task id, the phase and the extra flags, in that order. The CLI action keeps its spawn options, its `-Base` and `-Local` rules and its exit status. A comment says why the CLI does not use the adapter.

### System impact
No behaviour change. The CLI already loaded `src/delivery/ship.ts` through `src/loop/card-runner.ts`, so the module counts stay the same.

### Security
No security impact. The flags, including `-ExecutionPolicy Bypass`, do not change.

### Tests and review
New file `tests/surface/task-ps1-argv.test.ts` with three tests. RED at 601868ac on the deepEqual assertion. The guard sweep below shows each mutation fails a test.

### Risk
Low. Card T0-VALIDATE-ONE-CARD changes a different hunk of `src/cli/main.ts`. The second card to ship syncs its base and reruns its DoD.

### Ownership
Card T0-TASK-PS1-ARGV, issue 556.

### Docs
No docs change. `docs/OPERATIONS.md` describes the phase commands, and that text stays true.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `one file under src/ holds the -ExecutionPolicy literal, src/delivery/ship.ts`: syntax-tree search of every `.ts` file under `src/`. RED at 601868ac on the deepEqual assertion (actual `['src/cli/main.ts', 'src/delivery/ship.ts']`), typecheck clean, no import of `taskPs1Args` | pass |
| 2 | `taskPs1Args puts the fixed flags, the script, the task id and the phase before the extra flags`: the argv with `['-Base', 'b', '-Local']` and with no extra; added after the RED commit | pass |
| 3 | `the card phase action spawns pwsh with an argv from taskPs1Args and inherited stdio`: the one `spawnSync('pwsh', ...)` call in `src/cli/main.ts` takes `args`, declared from a `taskPs1Args` call; its options keep `stdio: 'inherit'`. Spawn options, the absence of a timeout and `process.exit(r.status ?? 1)` are unchanged in the diff | pass |
| 4 | `tests/infra/ship.test.ts`, `tests/infra/cli-inprocess.test.ts` and `tests/surface/card-phase-doc.test.ts` unchanged and green in the DoD; `git diff origin/main --stat -- tests/` lists only `tests/surface/task-ps1-argv.test.ts` | pass |
| 5 | `npm run bench -- --check --json`, entry `src` before and after. Modules before: hook.pre-bash 114, hook.pre-edit 114, hook.prompt 115, hook.stop 118, hook.stop.200-goals 118, cli.start 260. After: the same six counts. No count rises | pass |
| 6 | guard sweep below; each file restored from a backup copy and compared byte for byte | pass |
| 7 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each change made, test file run directly, restored from a backup copy):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| CLI argv from `taskPs1Args` | the argv literal put back in the card phase action | `task-ps1-argv.test.ts` item 1 (actual `['src/cli/main.ts', 'src/delivery/ship.ts']`) and item 3 (`the pwsh argv comes from a taskPs1Args call`) |
| argv order in `taskPs1Args` | `'-NoProfile'` moved after `'-File'` | `task-ps1-argv.test.ts` item 2 (deepEqual, `'-NoProfile'` missing at index 0); `tests/infra/ship.test.ts` `ship() drives task.ps1 from the main checkout with preserved base and mode` (same deepEqual) |
| CLI stdio | `stdio: 'pipe'` | `task-ps1-argv.test.ts` item 3 (`stdio stays inherit`) |
