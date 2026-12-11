---
id: T0-FIX-TASK-PATH
title: "One function in state/paths.ts gives the fix-task marker path to the CLI and the protect-tests hook"
status: merged
branch: T0-FIX-TASK-PATH
worktree: D:\wt\AIDLC\T0-FIX-TASK-PATH
allow_paths:
  - src/state/paths.ts
  - src/cli/main.ts
  - src/hooks/index.ts
  - tests/surface/fix-task-path.test.ts
  - specs/tasks/T0-FIX-TASK-PATH.md
dod_command: npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/fix-task-path.test.ts tests/surface/fix-task-clear.test.ts tests/surface/hooks.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/state/paths.ts` shall export `fixTaskMarkerPath(root: string): string`, which returns `path.join(root, 'fix-task')`.
  - R2. `aidlc card fix-task` in `src/cli/main.ts` and `fixTaskMarker` in `src/hooks/index.ts` shall each get the marker path from `fixTaskMarkerPath` with the state root they use today (`c.paths.root` and `resolveStatePaths(cwd, env).root`), and neither shall join `'fix-task'` to a path itself.
  - R3. The change shall leave the marker behaviour as it is: the `AIDLC_FIX_TASK` override, an empty marker read as `fix-task`, the swallowed error when no state resolves, the write and the `--clear` delete. `StatePaths` and `STATE_DIRS` shall not change.
acceptance:
  - 1. `tests/surface/fix-task-path.test.ts`, new file, reads every `.ts` file under `src/` with the TypeScript syntax tree (the approach of `tests/surface/layers.test.ts`) and asserts that the string literal `'fix-task'` occurs as an argument of a `path.join` or `path.resolve` call in exactly one file, `src/state/paths.ts`. RED on main on that assertion (main has it in `src/cli/main.ts` and `src/hooks/index.ts`). A positive control asserts the same finder reports a `path.join(x, 'fix-task')` call in a source string built in the test. [R1] [R2] [dod arm 4]
  - 2. Same file, `fixTaskMarkerPath(root)` equals `path.join(root, 'fix-task')` for a synthetic root string (no temporary directory). Add this test and its import of the helper after the RED of item 1 is recorded, because that import fails at load on main. [R1] [dod arm 4]
  - 3. `tests/surface/fix-task-clear.test.ts` and `tests/surface/hooks.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the new file. [R3] [dod arm 4]
  - 4. `npm run bench -- --check` passes; the attempt evidence records the hook module counts of `npm run bench -- --check --json` before and after the change, in the same entry mode, and no count rises (`src/hooks/index.ts` already imports `src/state/paths.ts`). [R2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change made, the named test file run directly and its assertion failure recorded, then restored before the full DoD: the hook site put back to `path.join(paths.root, 'fix-task')` fails acceptance 1; `fixTaskMarkerPath` changed to join `'fix-task2'` fails `tests/surface/fix-task-clear.test.ts` or acceptance 2. [R1] [R2] [dod arm 4]
  - 6. The typecheck is clean and `npm run check:tree` passes (`cli/` and `hooks/` may import `state/`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
sweep: "Issue 574, audit index 532, main at 0e3748a6. The CLI site is `src/cli/main.ts:944` (`path.join(c.paths.root, 'fix-task')`, write at `:949`, clear at `:946`); the hook site is `src/hooks/index.ts:515` inside `fixTaskMarker` (`:511-521`). `src/hooks/index.ts:39` already imports `resolveStatePaths` and others from `../state/paths.ts`. The other `'fix-task'` literals in `src/` are marker contents, not path segments (`src/cli/main.ts:949`, `:951`, `src/hooks/index.ts:516`); acceptance 1 counts path-call arguments only. Docs name the file `.aidlc/fix-task` (`docs/ARCHITECTURE.md:219`, `docs/OPERATIONS.md:401`), which stays true. The card T0-LEASE-TTL-ONCE changes the body of `src/hooks/index.ts:573-631`, separate from this card's body edit, but the import lines `src/hooks/index.ts:37` and `:39` are adjacent and may conflict: the second card to ship syncs its base, keeps both imports and reruns its DoD. No behaviour changes, so there is no changelog fragment."
forbid: [network, changing the marker file name or place, changing StatePaths or STATE_DIRS, changing the protect-tests decision]
non_goals:
  - "moving `fixTaskMarker` out of the hook module"
  - "a marker path in StatePaths"
---

# T0-FIX-TASK-PATH

## Deliverable
Issue 574: `fixTaskMarkerPath` in `src/state/paths.ts`, called by the `card fix-task` command and the protect-tests hook, and a test that keeps the `'fix-task'` path segment in that one place.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && npm run bench -- --check && node --test tests/surface/fix-task-path.test.ts tests/surface/fix-task-clear.test.ts tests/surface/hooks.test.ts
```
- Expected exit code: 0
