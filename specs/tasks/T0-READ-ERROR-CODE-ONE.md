---
id: T0-READ-ERROR-CODE-ONE
title: "`readErrorCode` and its three read codes are declared once, in `src/state/store.ts`; the planning-claims copy and the Stop hook copy go"
status: merged
branch: T0-READ-ERROR-CODE-ONE
worktree: D:\wt\AIDLC\T0-READ-ERROR-CODE-ONE
allow_paths:
  - src/state/store.ts
  - src/state/claims.ts
  - src/state/board.ts
  - src/state/bounds.ts
  - src/hooks/index.ts
  - src/cli/main.ts
  - tests/surface/read-error-code-once.test.ts
  - tests/surface/hook-lazy.test.ts
  - tests/infra/claims.test.ts
  - tests/surface/public-surface.txt
  - tests/surface/check-tree.test.ts
  - package.json
  - changelog.d/T0-READ-ERROR-CODE-ONE.md
  - specs/tasks/T0-READ-ERROR-CODE-ONE.md
dod_command: npm run typecheck && npm run bench -- --check && node --test tests/surface/read-error-code-once.test.ts tests/infra/store.test.ts tests/infra/claims.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/status.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/state/store.ts` shall export `readErrorCode`, which returns the code of a `StoreError` whose code is `READ_FAILED`, `MALFORMED_JSON` or `SCHEMA_VIOLATION`, and `UNREADABLE` for any other value.
  - R2. Under `src/`, the only array literal that holds the string literals `READ_FAILED`, `MALFORMED_JSON` and `SCHEMA_VIOLATION` shall be in `src/state/store.ts`.
  - R3. Neither `src/state/board.ts` nor `src/state/bounds.ts` shall import `src/state/claims.ts`.
  - R4. Except in the case of R8, every output that prints a read-failure code shall print, for the same error, the code the base prints.
  - R5. The library shall export `readErrorCode`.
  - R6. No journey of `npm run bench` shall load more modules on the candidate than on the base, in the same entry mode.
  - R7. `changelog.d/T0-READ-ERROR-CODE-ONE.md` shall hold one line that states the deliverable.
  - R8. When the Stop hook's planning check throws before it loads the planning claims, the hook shall add its planning note with the code, even when the planning claims cannot load.
acceptance:
  - 1. `tests/surface/read-error-code-once.test.ts`, new, test `acceptance 1`. A syntax-tree reader over every `.ts` file under `src/` returns `['src/state/store.ts']`. [R2] [dod arm 1]
  - 2. Same file, test `acceptance 2`. The reader finds the set when an element or the array carries parentheses, `as const`, `satisfies`, `<const>`, `!` or a template literal with no substitution. It finds no array that lacks one of the three. [R2] [dod arm 1]
  - 3. Same file, test `acceptance 3`, through `import * as store`. `store.readErrorCode` returns each of the three codes for a `StoreError` that carries it. It returns `UNREADABLE` for a `StoreError` with `LOCKED` or `NOT_FOUND`, a plain `Error` whose `code` is `READ_FAILED`, and a string. [R1] [dod arm 3]
  - 4. Same file, test `acceptance 4`. The relative imports of `src/state/board.ts` and `src/state/bounds.ts`, read from the syntax tree, include no `./claims.ts`. [R3] [dod arm 1]
  - 5. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the new file, so `npm run typecheck` runs it. [R2] [dod arm 1]
  - 6. `tests/surface/hook-lazy.test.ts`, new test `T0-READ-ERROR-CODE-ONE acceptance 6`. In the lazy package, with `state/claims.ts` broken and an `aidlc.config.json` that does not parse, a Stop exits 0 with empty stderr. Its stdout holds `The planning-artifacts check did not run (UNREADABLE)`. [R8] [dod arm 3]
  - 7. Existing tests pass with no assertion changed. They include `tests/surface/hooks.test.ts` (lease codes and the planning note), `T0-HOOK-FAIL-CLOSED acceptance 1` (a claims load error still reaches stderr), board, bounds, board-watch, status and claims tests. `tests/infra/claims.test.ts` changes its import declarations only. [R4] [dod arm 3]
  - 8. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` and `tests/surface/layers.test.ts`. [R5] [dod arm 1]
  - 9. `npm run bench -- --check` exits 0. The attempt evidence holds each journey's `modules` count from `npm run bench -- --json`, base and candidate, both in the `src` entry; none rises. [R6] [dod arm 2]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 3]
  - 11. RED receipt: the complete raw TAP of the new file and of item 6 on the base. Items 1, 3 and 4 fail; item 2 passes; item 6 records its base result. [R1] [R2] [R3] [R8]
  - 12. Reviewer-verified against the diff. Both copies of the set and function leave. Each former caller calls the store function. The catch at `src/hooks/index.ts:796` keeps `rethrowLoadError`. No other logic changes. [R3] [R4]
budget: 150
tdd: true
sweep: "Main 704406d6. `git grep -n -E 'STORE_READ_CODES|readErrorCode|LEASE_READ_CODES|leaseReadCode' -- src tests docs README.md templates .claude bench` finds: `src/state/claims.ts:257-262`, used at `:131`, `:270`, `:344`; `src/hooks/index.ts:687-692`, used at `:744`; `lazy.claims().readErrorCode` at `:798`; `src/state/board.ts:10`, `:115`; `src/state/bounds.ts:11`, `:166`; `src/cli/main.ts:14`, `:744`, `:767`; `tests/infra/claims.test.ts:3`, `:281`. No doc names them. The hook (`:41`) and the CLI (`:27`) already import `store.ts` statically, so neither loads a new module. `src/hooks/lazy.ts` keeps `claims` for its other uses. `src/index.ts:26` re-exports `store.ts`, so `readErrorCode` becomes public. On the base, `:798` loads the claims; a config that does not parse makes `loadProjectConfig` at `:836` throw before the check loads them."
forbid: [network, credentials]
non_goals:
  - "`src/cli/main.ts:1006`, which prints any `StoreError` code"
  - "a new read code, such as `NOT_FOUND` or `LOCKED`, in the set"
  - "moving `quoteId` or `quotePath` out of `src/state/claims.ts`"
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md, to T1-OUTCOME-HISTORY (2026-12-06): no test string holds a backslash; namespace import in the RED test; complete RED TAP, nested lines and error blocks included; TEMP and TMP outside the user profile for the RED run; a reader fixture for each wrapper form. Also T0-CARD-DRIFT-REPORT-2: the DoD runs `tests/surface/cli-cwd-paths.test.ts`. Issue 547, audit index 532."
---

# T0-READ-ERROR-CODE-ONE

## Deliverable
`readErrorCode` and its three read codes live once, in `src/state/store.ts` beside `StoreError`. The board, the bounds report, the planning claims, the CLI and the Stop hook call it there.

## Acceptance
```powershell
npm run typecheck && npm run bench -- --check && node --test tests/surface/read-error-code-once.test.ts tests/infra/store.test.ts tests/infra/claims.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/status.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 3 and 4 fail on the base and pass after; every base test passes with no assertion changed.
