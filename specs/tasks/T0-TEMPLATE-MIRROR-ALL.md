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

## PR summary

### What
The mirror test now compares every file that `aidlc init` writes with the repository file at the same path. A named table holds the five files that differ on purpose.

### Why / Intent
Issue 575. Before this change, only some template pairs had a test. A drift in another installed file, such as a workflow, went unseen.

### How / Behaviour
`mirrorFindings` reports each created path whose bytes differ from the repository copy, or that has no repository copy. It skips the own keys of `MIRROR_EXCEPTIONS`. The test runs `initProject` into a new temporary directory and expects no finding.

### System impact
Test only. No change to `src/`, to `templates/` or to the existing mirror tests.

### Security
No security impact. The test writes only to a temporary directory and starts no process.

### Tests and review
Six new tests in `tests/surface/mirror.test.ts`. RED at 420275e3 on the two deepEqual assertions; GREEN with the guard sweep below.

### Risk
Low. A future edit to a template or to its live copy alone now fails the test, as intended.

### Ownership
Card T0-TEMPLATE-MIRROR-ALL, issue 575.

### Docs
No docs change. The exception table gives the reason for each of the five paths.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | fixture tests 1 to 3 of `mirror (aidlc init output == repository)`: differing bytes and a missing copy each give one finding naming the path; an excepted path gives none. RED at 420275e3 on the deepEqual assertion of tests 1 and 2 (stub returned `[]`) | pass |
| 2 | `every file aidlc init writes equals the repository file at the same path, apart from the exception table`: no finding over the real `initProject` output | pass |
| 3 | `the exception table holds exactly the five paths of R2, each created by aidlc init` | pass |
| 4 | guard sweep below, rows A1 to A3; `git status` showed no `templates/` change after each restore | pass |
| 5 | the five tests of `mirror (templates/claude == .claude)` unchanged (the diff removes only three import lines); `templates.test.ts` and `init-no-package.test.ts` in the DoD | pass |
| 6 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each change made, test file run, restored):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| A1 template equals live copy | one line removed from `templates/github/workflows/aidlc-ci.yml` | item 2, finding `.github/workflows/aidlc-ci.yml: differs from the repository copy` |
| A2 every created file has a live copy | new `templates/intent/x.md` | item 2, finding `intent/x.md: no repository copy` |
| A3 exception table entry | `docs/LESSONS.md` entry deleted | item 2 (finding `docs/LESSONS.md`) and item 3 |
| exception skip | removed | fixture test 3 and item 2 |
| own-key lookup | `rel in exceptions` | test 4 (`toString` path, added after the sweep found it) |
| missing-copy finding | `continue` without a finding | fixture test 2 and test 4 |
| byte comparison | removed (always a finding) | fixture tests 1 and 2, item 2 |
| byte comparison | negated | fixture tests 1 and 2, item 2 |
