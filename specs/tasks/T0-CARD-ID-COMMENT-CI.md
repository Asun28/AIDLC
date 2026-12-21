---
id: T0-CARD-ID-COMMENT-CI
title: "`scripts/card-id-comment-ci.ts` prints the file, line and id of each card, requirement or acceptance reference that HEAD adds to a comment of a `src/**/*.ts` file, and exits 1 on one and 2 on a git error (issue 1385, card 1 of 2)"
status: todo
branch: T0-CARD-ID-COMMENT-CI
worktree: D:\wt\AIDLC\T0-CARD-ID-COMMENT-CI
allow_paths:
  - scripts/card-id-comment-ci.ts
  - tests/surface/card-id-comment-ci.test.ts
  - changelog.d/T0-CARD-ID-COMMENT-CI.md
  - specs/tasks/T0-CARD-ID-COMMENT-CI.md
dod_command: npm run typecheck && node --test tests/surface/card-id-comment-ci.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a line that HEAD adds against `HEAD^1` to a `src/**/*.ts` file holds a reference that `findCardIdComments` returns, `scripts/card-id-comment-ci.ts` shall print `<file>:<line>: <id>` on stdout and exit 1.
  - R2. The script shall list changed files from a NUL-delimited, rename-aware raw diff, run `findCardIdComments` on each whole HEAD blob, and take added lines from the zero-context diff of its old and new blob.
  - R3. The script shall report no reference on an unchanged line, a deleted line or file, a pure rename, or a path that does not match `src/**/*.ts`.
  - R4. IF a git command fails, such as when HEAD has no first parent, THEN the script shall write `card-id comment check error: <message>` on stderr and exit 2.
  - R5. WHEN git succeeds and no added line holds a reference, the script shall print nothing and exit 0.
  - R6. `changelog.d/T0-CARD-ID-COMMENT-CI.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The new test `T0-CARD-ID-COMMENT-CI acceptance 1` passes. RED with the stand-in: it fails at its `deepEqual`. [R1] [R2] [R3] [dod arm 2]
  - 2. The new test `T0-CARD-ID-COMMENT-CI acceptance 2` passes. RED with the stand-in: it fails at its first `deepEqual`. [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4] [R5]
  - 4. Reviewer-verified against the diff: the script imports `findCardIdComments` from `scripts/card-id-comments.ts` and runs git with argv arrays. It replaces no code. [R2]
  - 5. Reviewer-verified against the diff: the fragment meets R6. `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-CARD-ID-COMMENT-DETECTOR
budget: 65
tdd: true
sweep: "On 0bde0716 `.github/workflows/ci.yml` equals the file at 6caeb21e that issue 1385 cites; its `check` job (lines 27-56) checks out one commit and runs no comment check. `scripts/card-id-comments.ts` is absent on main; T0-CARD-ID-COMMENT-DETECTOR (registered, not run) adds it. No script reads the added lines of a diff. On the 30 last main commits that changed `src/**/*.ts`, the prototype reports a new reference on 14 (history.txt)."
forbid:
  - network
  - "a new dependency or a change to package.json"
  - "a change to `.github/`, `docs/`, `src/` or `scripts/card-id-comments.ts`: T0-CARD-ID-COMMENT-CI-2 runs the script in CI and documents it; T0-CARD-ID-COMMENT-DETECTOR owns the detector"
non_goals:
  - "a CI step: T0-CARD-ID-COMMENT-CI-2 adds it; until then nothing runs the script"
  - "a comparison of ids: a reference on an edited line counts as new, though the old line held it, since the check compares lines, as issue 1385 asks"
  - "historical references, files outside `src/**/*.ts`, and the number of references: issue 1394 tracks the count"
  - "copies and type changes: `--diff-filter=AMR` leaves them out"
hygiene: "Prototype on 0bde0716 with the T0-CARD-ID-COMMENT-DETECTOR prototype applied: 58 changed lines outside the card file (script 24, test 33, fragment 1). Budget 65 is 112% of 58. Codex card rounds: see Decision and Draft evidence."
doc_sync: "The changelog fragment and the head comment of the script. T0-CARD-ID-COMMENT-CI-2 documents the CI step in docs/OPERATIONS.md."
---

# T0-CARD-ID-COMMENT-CI

Issue: 1385 (card 1 of 2; T0-CARD-ID-COMMENT-CI-2 is card 2)

## Deliverable
`node scripts/card-id-comment-ci.ts` fails when HEAD adds a card, requirement or acceptance reference to a comment of a `src/**/*.ts` file. It prints `<file>:<line>: <id>` for each one and exits 1. A git error exits 2.

## Decision
Codex's answer A19 (`_local/orch-2026-12-19/solutions/answer-A19.txt`, "#1385") is the decision under the owner's delegation: READY, after #1384, one card of 71 lines. Answer A20 orders T0-CARD-ID-COMMENT-DETECTOR, then this check, then issue 1394. The issue was edited at 2026-12-21T04:48Z, after A19. The edit makes all three kinds of reference new matches, keeps review stages and ordinary text out, and adds an `[R3]` fixture and an `R3 review` control. The detector returns all three kinds, so the script reports each finding unchanged.

In card round 1 Codex settled the differences from A19:
- All three kinds are reported. This supersedes A20's "Keep #1385's default card-only output unchanged". The order is T0-CARD-ID-COMMENT-DETECTOR, this card, T0-CARD-ID-COMMENT-CI-2, then issue 1394, which reuses the registered matcher and does not narrow this check.
- The `[R3]` fixture and the `R3 review` control stand as drafted.
- Findings are intersected with added lines, as the issue's first item asks. An existing id on an edited line counts as new; no per-hunk id comparison.
- The prototype measured 76 lines, above one card's room. Codex accepted the split: this card holds the script, and card 2 holds the CI step.
- The path test uses `startsWith` and `endsWith`, since a regex dot misses a path that holds U+2028.

## Design
- Base: `git rev-parse --verify --end-of-options HEAD^1^{commit}`. In CI, HEAD is the merge commit of the pull request.
- Files: `git diff -z --raw --no-abbrev -M --diff-filter=AMR <base> HEAD`. A record gives the old blob, the new blob, the status and the path; a rename gives both paths, and the new one is kept. `-z` keeps each path as git stores it.
- Scope: a new path that starts with `src/` and ends with `.ts`. A git path may hold any character but NUL, U+2028 and LF included.
- Added lines: every line of a new file (old blob all zeros). Otherwise each `+<start>[,<count>]` range of `git diff -U0 --no-color --no-ext-diff <old blob> <new blob>`. A pure rename diffs equal blobs, so it adds no line.
- Findings: `findCardIdComments` on the whole new blob from `git cat-file blob`. A finding on an added line is printed. Lines count LF in git and in the detector.
- Errors: any git failure throws. The script writes `card-id comment check error: <message>` on stderr and exits 2.

## Test cases
Both tests are in `tests/surface/card-id-comment-ci.test.ts`. Each builds a repository in a temporary directory and runs the script there.

| Test | HEAD against its parent | Output |
|---|---|---|
| acceptance 1 | `src/keep.ts`: a deleted first line `// T0-CUT`; a line added inside the block comment that names `T0-OLD`; edits on the lines above and below an unchanged `// T0-NEAR` | `src/keep.ts:2: T0-ADDED` |
| acceptance 1 | the edit above `T0-NEAR` adds `// [R3], acceptance 2, after the R3 review` | `src/keep.ts:4: R3`, `src/keep.ts:4: acceptance 2`; the `R3 review` gives nothing |
| acceptance 1 | `src/gone.ts` deleted; `src/move.ts` renamed unchanged | nothing |
| acceptance 1 | `src/edit.ts` renamed to `src/edited.ts`: its first line `// T0-EDIT` edited, `// T0-KEPT` unchanged, `// T0-RENAMED` added as line 9 | `src/edited.ts:1: T0-EDIT`, `src/edited.ts:9: T0-RENAMED` |
| acceptance 1 | new `src/new é<U+2028>.ts` with an id in a string and one in a comment; new `x.ts` and `src/x.md` | `src/new é<U+2028>.ts:1: T0-NEW` |
| acceptance 1 | all of the above | exit 1, stderr empty |
| acceptance 2 | one commit, no first parent | exit 2, stdout empty, stderr `card-id comment check error: ` and a diagnostic |
| acceptance 2 | a second commit adds `// the R3 review of a rationale` | exit 0, no output |

## RED
Stand-in: `scripts/card-id-comment-ci.ts` holds only its head comment, so it prints nothing and exits 0. Each test fails at an assertion, not at load. The RED commit holds the test and the stand-in. The fix commit replaces the stand-in.

The RED evidence is the `not ok` line and the first error line of each failing test, verbatim. Draft RED (card1/red.txt):

```text
not ok 1 - T0-CARD-ID-COMMENT-CI acceptance 1: only references on lines HEAD adds to a comment of src/**/*.ts fail, each with file, line and id [R1] [R2] [R3]
Expected values to be strictly deep-equal:
not ok 2 - T0-CARD-ID-COMMENT-CI acceptance 2: with no first parent of HEAD the check errs with exit 2, and with no added reference it exits 0 [R4] [R5]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `scripts/card-id-comment-ci.ts` of the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | raw diff without `-z` | acceptance 1 |
| M2 | `--no-renames` in place of `-M` | acceptance 1 |
| M3 | renames left out (`AM`) | acceptance 1 |
| M4 | deleted files read (`AMRD`) | acceptance 1 |
| M5 | any `.ts` path | acceptance 1 |
| M6 | any path under `src/` | acceptance 1 |
| M16 | the path test as `/^src\/.+\.ts$/` | acceptance 1 |
| M17 | a renamed file read whole, as a new file | acceptance 1 |
| M7 | `-U3` in place of `-U0` | acceptance 1, 2 |
| M8 | a hunk with no count adds no line | acceptance 1 |
| M9 | every finding of a changed file | acceptance 1, 2 |
| M10 | a new file adds no line | acceptance 1 |
| M11 | the old path of a rename | acceptance 1 |
| M12 | `HEAD^2` as base | acceptance 1, 2 |
| M13 | a reference exits 0 | acceptance 1 |
| M14 | a git error exits 1 | acceptance 2 |
| M15 | a card-id grep of each line in place of the detector | acceptance 1 |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 58 lines outside this file, which leaves 41 for run records and R3 repairs. Keep one line per PR summary label and one Attempt evidence row per item. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-id-comment-ci.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 5 and 6 pass; with the stand-in, acceptance 1 and 2 fail at their `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1385/`, on 0bde0716 with the T0-CARD-ID-COMMENT-DETECTOR prototype: `card1/red.txt` (excerpt) and `card1/red-full.txt`, `red-stand-in.ts`, `card1/green.txt`, `card1/dod.txt`, `mutants.txt` (by `mutants.mjs`), `history.txt` (by `history.sh`), `card1/proto.diff`, `card1/numstat.txt`, `card1/impact.txt`, `card1/validate.txt`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-id-comment-ci.test.ts`; RED on b16b3fc6 (`_local/lanes/T0-CARD-ID-COMMENT-CI/red-full.txt`): `not ok 1 - T0-CARD-ID-COMMENT-CI acceptance 1: only references on lines HEAD adds to a comment of src/**/*.ts fail, each with file, line and id [R1] [R2] [R3]` / `Expected values to be strictly deep-equal:` | pass |
| 2 | the same file; RED on b16b3fc6: `not ok 2 - T0-CARD-ID-COMMENT-CI acceptance 2: with no first parent of HEAD the check errs with exit 2, and with no added reference it exits 0 [R4] [R5]` / `Expected values to be strictly deep-equal:` | pass |
| 3 | `mutants.mjs` on the candidate; guard sweep: loop bound `i <` fails 1, 2; unanchored `/0+/` fails 1, 2; `includes('R')` equivalent: with `AMR` only an `R` status holds R. R3 repairs, each removed: the fetch env fails 2; `--inter-hunk-context=0`, `--text`, the LF anchor, each `--no-relative` fail 1; the `GIT_DIFF_OPTS` filter, or its `i` flag on Windows, fails 1, 2; with the test's `GIT_` filter removed, a parent's `GIT_DIR` fails 1, 2; one fetch variable alone equivalent: each stops a fetch from a file remote, and `GIT_ALLOW_PROTOCOL=''` stops every transport | M1 to M17 each fail the tests of their row |
| 4 | the diff: one import of `findCardIdComments`; `execFileSync('git', args)` | for review |
| 5 | `tests/surface/changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` | exit 0 |
## PR summary
### What
`node scripts/card-id-comment-ci.ts` prints `<file>:<line>: <id>` for each reference that HEAD adds to a `src/**/*.ts` comment. It exits 1 on one, 2 on a git error, else 0.
### Why / Intent
Issue 1385: new card, requirement and acceptance references in source comments must fail a check. A grep of the diff was not taken: it reads strings and old lines.
### How / Behaviour
A NUL-delimited, rename-aware raw diff against `HEAD^1` lists files. `findCardIdComments` reads each new blob; a finding counts only on a line of the zero-context blob diff.
### System impact
CLI/API/state compatibility: A new script; nothing runs it until T0-CARD-ID-COMMENT-CI-2 adds the CI step.
Performance and resource lifetime: It ignores `GIT_DIFF_OPTS` and `diff.relative`. Two git calls per changed source file; each call ends before the next. A missing object exits 2; git fetches none.
Concurrency and locking: Not applicable: it only reads git objects.
### Security
Permissions and trust boundaries: It reads local git objects only; no network and no secret.
Untrusted input: Paths and blobs come from git as data; git runs from argv arrays, never a shell.
Secrets and personal data: Not applicable: it prints paths, line numbers and ids only.
Dependency changes: Not applicable: no package change.
### Tests and review
`tests/surface/card-id-comment-ci.test.ts` builds temporary repositories: acceptance 1 checks added, deleted, renamed and out-of-scope files; acceptance 2 checks exits 2 and 0.
Failure cases: A deleted line, a pure rename, a string, `x.ts`, `src/x.md`, a merged hunk, a forged `@@` line, `--unified=3` and a run from `src/` give nothing new; a NUL still diffs; 17 mutants each fail a test.
Evidence and verification limits: The DoD passed on Windows with Node 22. The full suite and build run in CI.
### Risk
Low: a new script that nothing calls yet.
Failure and detection: A wrong result shows as a failed assertion in the card's tests.
Rollback and state recovery: Revert the commit; the change leaves no state.
### Ownership
Card T0-CARD-ID-COMMENT-CI, goal g-20261221071519-d13ce9, issue 1385.
### Docs
The changelog fragment. T0-CARD-ID-COMMENT-CI-2 documents the CI step in docs/OPERATIONS.md.
