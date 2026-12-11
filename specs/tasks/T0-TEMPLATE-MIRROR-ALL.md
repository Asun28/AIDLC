---
id: T0-TEMPLATE-MIRROR-ALL
title: "The mirror test compares every file aidlc init writes with the repository file at the same path, with a named table of five exceptions"
status: merged
branch: T0-TEMPLATE-MIRROR-ALL
worktree: D:\wt\AIDLC\T0-TEMPLATE-MIRROR-ALL
allow_paths:
  - tests/surface/mirror.test.ts
  - specs/tasks/T0-TEMPLATE-MIRROR-ALL.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/mirror.test.ts tests/surface/templates.test.ts tests/surface/init-no-package.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/surface/mirror.test.ts` shall run `initProject` from `src/scaffold/init.ts` into a new empty temporary directory and shall fail, naming the path, for each file in `report.created` whose bytes differ from the repository file at the same relative path, or that has no repository file at that path, unless the path is in the exception table.
  - R2. The exception table is a named constant in the same file that maps each of exactly five paths to its reason: `.claude/settings.json`, `aidlc.config.json`, `docs/LESSONS.md`, `specs/tasks/_TEMPLATE.md`, `CLAUDE.md`. A test shall fail when an exception path is not in `report.created`, so a stale entry cannot stay.
  - R3. The comparison shall be a function separate from the test that calls it, and shall take the init output directory, the repository root, the created paths and the exception table as arguments, so tests can call it on fixture directories.
  - R4. The change shall leave the existing tests of `tests/surface/mirror.test.ts` as they are and shall create every temporary directory through `tmpDir` from `tests/infra/helpers.ts`, registering the test teardown with `cleanup` before any fixture write or initialization.
acceptance:
  - 1. Same file, three separate tests call the comparison function on fixture directories built in the test: a created file whose bytes differ from its repository copy gives one finding naming its path; a created file with no repository copy gives one finding naming its path; a differing file whose path is in the exception table gives no finding. RED is behavioural: the function is written first returning no finding, and the first two tests fail on their expected-finding assertion, not on an undefined name or a compile error; the RED receipt names both. [R1] [R3] [dod arm 3]
  - 2. Same file, GREEN on main: the comparison over the real `initProject` output gives no finding. [R1] [dod arm 3]
  - 3. Same file: the exception table keys, sorted, equal the five paths of R2; every key is in `report.created` of the real run. [R2] [dod arm 3]
  - 4. Guard sweep in the attempt evidence, each change made in the worktree, the test file run, then restored: removing one line from `templates/github/workflows/aidlc-ci.yml` alone fails the test of item 2 naming `.github/workflows/aidlc-ci.yml`; a new file `templates/intent/x.md` with no live copy fails it naming `intent/x.md`; deleting one entry from the exception table fails it. [R1] [R2] [dod arm 3]
  - 5. The existing tests of `tests/surface/mirror.test.ts` pass unchanged (the diff adds lines only, apart from imports), and `tests/surface/templates.test.ts` and `tests/surface/init-no-package.test.ts` pass. [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Issue 575, audit index 532, main at b76f3dad. `initProject` is `src/scaffold/init.ts:107`; into an empty directory it creates 38 files and merges `.gitignore` (`report.merged`, out of scope). A run on main compared with the repository finds exactly five differing paths, the five of R2, and no created path without a repository copy. Existing pair checks: `tests/surface/mirror.test.ts:32-76`, `tests/surface/templates.test.ts:81-87`, `tests/surface/command-lines.test.ts:55-64`, `tests/infra/ops.test.ts:233-237`; they stay. Test only, so there is no changelog fragment."
forbid: [network, shipping a change under templates/ (acceptance 4 allows only its named temporary template changes and restores them before the DoD and review), changing src/, removing an existing assertion]
non_goals:
  - "checking the content of the five excepted files (their own tests cover them)"
  - "a permission check of the installed workflow templates"
  - "the merged `.gitignore`"
---

# T0-TEMPLATE-MIRROR-ALL

## Deliverable
Issue 575: one test in `tests/surface/mirror.test.ts` that compares every file `aidlc init` writes with the repository copy, with a named table of the five files that differ on purpose.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/mirror.test.ts tests/surface/templates.test.ts tests/surface/init-no-package.test.ts
```
- Expected exit code: 0
