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
