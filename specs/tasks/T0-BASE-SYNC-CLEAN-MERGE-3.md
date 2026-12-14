---
id: T0-BASE-SYNC-CLEAN-MERGE-3
title: "A real-git row pins that firstAfter accepts a later merge whose first-parent diff names only the card file (issue 1076)"
status: merged
branch: T0-BASE-SYNC-CLEAN-MERGE-3
worktree: D:\wt\AIDLC\T0-BASE-SYNC-CLEAN-MERGE-3
allow_paths:
  - tests/infra/git.test.ts
  - specs/tasks/T0-BASE-SYNC-CLEAN-MERGE-3.md
dod_command: npm run typecheck && node --test tests/infra/git.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `firstAfter` real-git test of `tests/infra/git.test.ts` shall hold a row in which `firstAfter` returns the base merge for a later `--no-ff` merge whose first-parent diff names only `card.md`.
  - R2. The merged branch of R1 shall hold a commit that changes `a.txt` and a later commit that restores it.
acceptance:
  - 1. `tests/infra/git.test.ts`, test `firstAfter finds the merge under commits that change only the card file`, new row: `firstAfter` returns `merge` for the later merge. The row passes on main with no source change. [R1] [R2] [dod arm 2]
  - 2. Mutant sweep in the attempt evidence, each mutant of `firstAfter` alone: K1 (any later merge refused) and K2 (the names read without `--first-parent`) pass the existing real-git `firstAfter` rows and fail the new row. [R1] [R2]
  - 3. Every other row and test of the file passes with its expected value unchanged. With `GIT_CONFIG_GLOBAL` set to an empty file and `GIT_CONFIG_NOSYSTEM=1`, the file passes. [R1] [dod arm 2]
  - 4. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-BASE-SYNC-CLEAN-MERGE-2]
budget: 8
tdd: false
sweep: "Main d1fff073. `firstAfter` is `src/probes/git.ts:362`. Its test is `tests/infra/git.test.ts:186`; its repository is built on lines 191 to 201, and lines 202 and 203 read and assert the rows. The shared helper `git` of `tests/infra/helpers.ts:171` passes `-c user.name` and `-c user.email`, so the new merge needs no identity of its own (LESSONS 2026-12-14). `git-semantics.txt`: for the later merge, the probe read lists `card.md` three times; without `--first-parent` it also lists `a.txt` twice; `rev-list --first-parent` ends at the base merge."
forbid:
  - network
  - "a change to `src/`, `docs/` or another test file"
  - "a change to the expected value of an existing row"
non_goals:
  - "a row that tells `--diff-merges=first-parent` from no `--diff-merges`: git 2.56.1 `git log --first-parent` implies first-parent diffs for merges, so the two read the same (mutant E1)"
  - "a merge whose second-parent diff names another file: `firstAfter` reads first-parent diffs only, so `--diff-merges=separate` reads the same here"
  - "a new scripted row in `tests/scenarios/base-sync-clean-merge.test.ts`: its keys match argv prefixes, not git semantics"
hygiene: "Issue 1076, the follow-up that T0-BASE-SYNC-CLEAN-MERGE-2 names in its non_goals (owner, 2026-12-14). tdd false: the row pins what main already does, so no RED exists on main; mutants K1 and K2 are the RED against the removed behaviour. Prototype on a scratch worktree detached at d1fff073: 6 changed lines outside the card file (4 added, 2 deleted) in 1 file; budget 8, ceil(6 x 1.25). No behaviour of aidlc changes, so no changelog fragment and no doc change."
doc_sync: none
---

# T0-BASE-SYNC-CLEAN-MERGE-3

Issue: 1076

## Deliverable
`tests/infra/git.test.ts` pins on a real repository that `firstAfter` accepts a later merge whose first-parent diff names only the card file.

## Context
T0-BASE-SYNC-CLEAN-MERGE-2 judges each later commit by the names it changes against its first parent. Its real-git test covers card-file commits and a second base merge. No row covers a later merge whose first-parent diff names only the card file. By the rule, `firstAfter` accepts that merge.

The new row merges a side branch with `--no-ff`. The branch changes `a.txt`, restores it, and changes `card.md`. So the merge's first-parent diff names `card.md` only, and the branch's own commits name `a.txt`.

Mutants of `firstAfter`, each alone:
- K1 inserts a `rev-list --merges` read and refuses a hit. It passes main's firstAfter tests and the scenario file `tests/scenarios/base-sync-clean-merge.test.ts`. It fails the new row.
- K2 drops `--first-parent` from the names read. It passes the real-git rows of main and fails the new row. On main only the argv-prefix keys of the scenario file catch it.
- E1 drops `--diff-merges=first-parent`. It passes every test, the new row included: git 2.56.1 implies the flag.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/git.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck is clean and every test of the file passes, the new row among them.

## Draft evidence
| Check | Result |
|---|---|
| The file on main, empty global config, `GIT_CONFIG_NOSYSTEM=1` (`base.txt`) | exit 0; tests 35, pass 35 |
| The file with the new row, same config, no source change (`green.txt`) | exit 0; tests 35, pass 35 |
| The `dod_command`, this card in the scratch worktree's specs/tasks (`dod.txt`) | exit 0; typecheck clean, check:tree 466 of 466; tests 35, pass 35 |
| Mutants K1, K2, E1 (`mutants.txt`) | K1: main 2 of 2, new 1 of 2, scenario 15 of 15. K2: main 2 of 2, new 1 of 2, scenario 12 of 15. E1: all pass. The failing value is the new row's: undefined for `merge`. |
| `aidlc cards validate --worktree` (`validate.txt`) | ok, 874 cards; one `[CARD-TIER]` warn for this card |
| Files | `_local/issue-cards-2026-12-14/1076/` |

## Attempt evidence
Base f320a3ce. Files: `_local/lanes/T0-BASE-SYNC-CLEAN-MERGE-3/`. All runs: `GIT_CONFIG_GLOBAL` an empty file, `GIT_CONFIG_NOSYSTEM=1`.

| Check | Result |
|---|---|
| The file with the new row, no source change (`cleanconfig.log`) | exit 0; tests 35, pass 35 |
| K1 (`rev-list --merges` hit refused), main firstAfter tests (`K1-git-main.log`) | exit 0; 2 of 2 |
| K1, new file (`K1-git.log`) | exit 1; 1 of 2; only the new third row fails: undefined for `merge` |
| K2 (names read without `--first-parent`), main firstAfter tests (`K2-git-main.log`) | exit 0; 2 of 2 |
| K2, new file (`K2-git.log`) | exit 1; 1 of 2; only the new third row fails: undefined for `merge` |
| Guard sweep | The card adds no guard: one test row, no source change. E1 stays a non-goal. |
