---
id: T0-TYPECHECK-INCREMENTAL
title: "npm run typecheck keeps build info, so a repeated run checks only what changed"
status: merged
branch: T0-TYPECHECK-INCREMENTAL
worktree: D:\wt\AIDLC\T0-TYPECHECK-INCREMENTAL
allow_paths:
  - tsconfig.test.json
  - tests/surface/tsconfig-gate.test.ts
  - changelog.d/T0-TYPECHECK-INCREMENTAL.md
  - specs/tasks/T0-TYPECHECK-INCREMENTAL.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/tsconfig-gate.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `compilerOptions` of `tsconfig.test.json` shall hold `incremental` true and `tsBuildInfoFile` `./tsconfig.test.tsbuildinfo`, and no other key of the file shall change.
  - R2. `tsconfig.json` shall stay without `incremental`, `composite` and `tsBuildInfoFile`, which `scripts/build.ts` refuses.
  - R3. The build info file shall stay out of git and out of the package, by the `*.tsbuildinfo` line of `.gitignore` and the `files` list of `package.json`.
  - R4. `changelog.d/T0-TYPECHECK-INCREMENTAL.md` shall state the two options, where the file is written, and that the saving applies to a run that finds the build info of an earlier run, with no faster first run or CI run promised.
acceptance:
  - 1. `tests/surface/tsconfig-gate.test.ts`, one new test, reads both files as JSON. `tsconfig.test.json` has `incremental` true and `tsBuildInfoFile` equal to `./tsconfig.test.tsbuildinfo`; `tsconfig.json` has none of the three keys of R2. RED on main at the first assertion. The existing tests of the file pass unchanged. [R1] [R2] [dod arm 3]
  - 2. Same test. `.gitignore` holds the line `*.tsbuildinfo`, and no entry of the `files` list of `package.json` is `.` or names a `.tsbuildinfo` file. [R3] [dod arm 3]
  - 3. The attempt evidence gives, from the card worktree with the candidate committed: the output of `git status --porcelain` before the measurement; the wall time of two `npm run typecheck` runs in a row and of a third after one edit of a test file; that edit put back byte for byte and a fourth run; `git status --porcelain` after it, equal to the first output, so the build info file shows in neither; `npm run build` exit 0; and the lines of `npm pack --dry-run --json` that name a `.tsbuildinfo` file (none) (reviewer-verified). [R1] [R2] [R3]
  - 4. `changelog.d/T0-TYPECHECK-INCREMENTAL.md` holds one line in the form of `changelog.d/README.md` that states R4 (reviewer-verified against the diff). [R4] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 30
tdd: true
forbid: [network, a change to tsconfig.json, a change to scripts/build.ts]
non_goals:
  - "a faster first run or a faster CI run: both start with no build info"
  - "one build info file shared by the card worktrees"
  - "`tsc --build` or project references"
hygiene: "Issue 607 (audit of 2026-11-29, index issue 600), accepted by both planners. Measured on main with the two options given on the command line and the file in a scratch directory: 14.1 s plain, 14.8 s the first incremental run (it writes 170 KB), 2.7 s the second; 2.6 to 4.0 s after one test file changed, 9.4 to 12.7 s after a body change in `src/loop/card-runner.ts`, no gain after a change of the exports of `src/core/types.ts`. The loop's DoD takes 48 s at p50. The file is named because `tsconfig.test.json` inherits `outDir: dist`, and the default build info path would then lie under `dist/`, which `npm pack` ships. `tests/surface/tsconfig-gate.test.ts:17-20` reads only `extends` and the absence of the two unused-code keys."
doc_sync: none
---

# T0-TYPECHECK-INCREMENTAL

## Deliverable
Issue 607. Two options in `tsconfig.test.json`. The typecheck of every DoD run after the first reads `tsconfig.test.tsbuildinfo` in the worktree and checks only the files a change reaches.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/tsconfig-gate.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
