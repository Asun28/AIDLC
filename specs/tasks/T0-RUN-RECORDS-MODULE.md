---
id: T0-RUN-RECORDS-MODULE
title: "`stripRunRecords` moves from `scripts/strip-run-records.ts` to `src/artifacts/run-records.ts` with the same body, and the script imports it"
status: merged
branch: T0-RUN-RECORDS-MODULE
worktree: D:\wt\AIDLC\T0-RUN-RECORDS-MODULE
allow_paths:
  - src/artifacts/run-records.ts
  - scripts/strip-run-records.ts
  - tests/infra/strip-run-records.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RUN-RECORDS-MODULE.md
  - specs/tasks/T0-RUN-RECORDS-MODULE.md
dod_command: npm run typecheck && node --test tests/infra/strip-run-records.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/artifacts/run-records.ts` shall export `stripRunRecords` and hold the constants `STARTS`, `HEADING`, `FENCE_OPEN` and `FENCE_CLOSE`, each with the body and the comment that `scripts/strip-run-records.ts` holds on main.
  - R2. `scripts/strip-run-records.ts` shall import `stripRunRecords` from `src/artifacts/run-records.ts`, export that same function, and hold no other definition of it.
  - R3. The script shall print the same line, write the same files and exit with the same codes as before the move.
  - R4. `docs/ARCHITECTURE.md` shall name `run-records.ts` and what it does in the paragraph on `src/artifacts/`.
  - R5. `changelog.d/T0-RUN-RECORDS-MODULE.md` shall hold one line that states the move.
acceptance:
  - 1. `tests/infra/strip-run-records.test.ts` gains one test. The function the script exports is the function `src/artifacts/run-records.ts` exports, compared with `assert.equal`, and the script text holds neither `function stripRunRecords` nor `splitFrontMatter`. RED on main, where the module does not exist. [R1] [R2] [dod arm 2]
  - 2. The six tests the file holds on main pass with no line of them changed. [R3] [dod arm 2]
  - 3. Reviewer-verified against the diff. Every line the diff adds to `src/artifacts/run-records.ts`, apart from its header comment, its import and blank lines, is a line the diff deletes from the script, in the same order. [R1]
  - 4. The attempt evidence gives the line `node scripts/strip-run-records.ts` prints in the card worktree on the candidate and on its merge base. The two lines are equal. [R3]
  - 5. The typecheck and `npm run check:tree` pass, among them `tests/surface/export-importers.test.ts` and the module map check. [R1] [R4] [dod arm 1]
  - 6. Reviewer-verified against the diff. `docs/ARCHITECTURE.md` states R4 and the fragment states R5 in one line; `tests/surface/changelog-fragments.test.ts` passes. [R4] [R5] [dod arm 2]
depends_on: [T0-RUN-RECORDS-STRIP]
budget: 100
tdd: true
sweep: "Main d28747f2. `git grep -n stripRunRecords -- src scripts bin bench tests` gives `scripts/strip-run-records.ts:23` and `:66` and `tests/infra/strip-run-records.test.ts:16`, which loads the function through the script. The block that moves is lines 11 to 43 of the script. No file under `src/` imports from `scripts/`."
forbid: [network, credentials, a changed line inside the moved block, a run of the script with --write in the card worktree]
non_goals:
  - "closure: `writeMergedStatus` is unchanged; card T0-CLOSE-RUN-RECORDS makes it call the function"
  - "the rule: no line of `stripRunRecords` or of its four constants changes"
  - "the six tests of the function and of the script: they stay in `tests/infra/strip-run-records.test.ts` and load the function through the script"
  - "`docs/OPERATIONS.md`: unchanged; the script behaves as before"
hygiene: "Prototype on a clone of main d28747f2, `git diff --numstat` and `wc -l`: src/artifacts/run-records.ts 37 lines, scripts/strip-run-records.ts 2 added and 34 deleted, tests/infra/strip-run-records.test.ts 6 added, docs/ARCHITECTURE.md 1 added and 1 deleted, the fragment 1; the estimate is 82 and budget 100 adds 22%. A moved line counts twice. The card exists because the closure change needs the function under `src/`: `src/` cannot import from `scripts/`, and one card with the move and the closure change measures 186 lines against the cap of 150 for a card that changes `src/`. Mutant the new test catches: the script keeps its own copy of the function beside the import."
doc_sync: docs/ARCHITECTURE.md
---

# T0-RUN-RECORDS-MODULE

## Deliverable
`stripRunRecords` lives in `src/artifacts/run-records.ts`. The script imports it and behaves as before.

## Context
Card T0-RUN-RECORDS-STRIP (PR 1041) shipped `stripRunRecords` inside `scripts/strip-run-records.ts`. At that time no code under `src/` called it, and an exported value of a `src/` module needs an importer outside tests (`tests/surface/export-importers.test.ts`).

The owner decided on 2026-12-11 that closure removes the two run-record sections from each card it marks merged (`_local/four-goals-consensus/consensus.md`, section 6, answer 2). Closure is `src/loop/card-closure.ts`. It cannot import from `scripts/`: the build compiles `src/` only.

This card moves the function and changes no behaviour. The script is its importer, so the export check passes. Card T0-CLOSE-RUN-RECORDS then makes closure call it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/strip-run-records.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes, the six earlier tests pass unchanged, and the script prints the same line as on the merge base.

## Draft evidence
| Check | Result |
|---|---|
| Prototype on a clone of main d28747f2: `tests/infra/strip-run-records.test.ts` with the new test | 7 of 7 pass |
| The new test on main, where the module does not exist | the new test fails; the six earlier tests pass |
| `npm run typecheck` on the prototype (`export-importers` and the module map included) | exit 0; 466 tree tests pass |
| Counts for the tracked-card set of main d28747f2, using the unchanged transformation | `{"cards":836,"changed":535,"lines":80715,"bytes":5397340,"written":false}`; the supplied prototype commit cdbc4f53 additionally tracks the two draft cards, so its card count is 838, with the other fields unchanged. |
| Codex agreement | round 6 AGREE on the outline that moves the function when closure calls it; round 10 AGREE on the split and on the card, AMEND on one evidence row (applied); round 11 AGREE, "Agreed for registration as written" |

## Attempt evidence
Attempt 1, branch point main 927ac9ae, merged with main 6ca52eb6 (the merge base of the candidate), Windows 11, Node 22.23.1, card worktree `D:\wt\AIDLC\T0-RUN-RECORDS-MODULE`.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/strip-run-records.test.ts`, test `T0-RUN-RECORDS-MODULE acceptance 1`; RED commit e80067ab (the test on main 927ac9ae) | RED: `not ok 7`, `ERR_MODULE_NOT_FOUND` for `src/artifacts/run-records.ts`, the six earlier tests pass; GREEN: 7 of 7 pass |
| 2 | the same file; `git diff 927ac9ae -- tests/infra/strip-run-records.test.ts` adds 7 lines after line 190 and changes no other line | the six earlier tests pass |
| 3 | `sed -n 11,43p` of the script at 927ac9ae against `sed -n 5,37p src/artifacts/run-records.ts`: `diff` exit 0, both sha256 prefixes `3a94e66e2f0f36a4`. Lines 1 to 4 of the module are its two header comment lines, its import and a blank line. The script loses lines 11 to 43 and its `frontmatter.ts` import, and gains the `run-records.ts` import and `export { stripRunRecords };` | identical, same order |
| 4 | `node scripts/strip-run-records.ts` in the card worktree, with the candidate script and with the script of the merge base 6ca52eb6 checked out in its place; before the merge, against 927ac9ae, both printed `{"cards":851,"changed":1,"lines":59,"bytes":3329,"written":false}` | both print `{"cards":851,"changed":2,"lines":112,"bytes":6968,"written":false}`, exit 0 |
| 5 | `npm run typecheck` (tsc, then `check:tree` with `export-importers.test.ts` and `module-map.test.ts`) | exit 0; 466 of 466 tree tests pass |
| 6 | `tests/surface/changelog-fragments.test.ts`; the `src/artifacts/` paragraph of `docs/ARCHITECTURE.md` gains one sentence on `run-records.ts` | pass |
| DoD | `npm run typecheck && node --test tests/infra/strip-run-records.test.ts tests/surface/changelog-fragments.test.ts` | exit 0; typecheck 466 of 466; 11 of 11 |
| Start cost | `npm run build && npm run bench -- --check` on the candidate and on 927ac9ae in a temporary detached worktree (removed) | `cli.start` modules 272 on both; `git grep run-records -- src bin bench` finds no importer under `src/`, `bin/` or `bench/` |

Guard sweep: the change adds no guard; the moved lines are unchanged. The new test was checked against the mutant the card names. With the script of 927ac9ae (its own copy, no import) in place, the new test fails on `assert.equal` (`Expected "actual" to be reference-equal`). A script that imports the module and keeps a second copy fails the text assertion, since the copy needs `function stripRunRecords` or `splitFrontMatter`.

## PR summary

### What
`stripRunRecords` and its four constants move from `scripts/strip-run-records.ts` to the new module `src/artifacts/run-records.ts`. The script imports the function and exports it again. The script prints, writes and returns the same as before.

### Why / Intent
Card T0-CLOSE-RUN-RECORDS makes closure call the function, and `src/` cannot import from `scripts/`. One card with the move and the closure change exceeds the 150-line cap, so the move is its own card.

### How / Behaviour
The module holds lines 11 to 43 of the script byte for byte, under a header comment and an import of `./frontmatter.ts`. The script replaces those lines with an import and `export { stripRunRecords };`.
Read `src/artifacts/run-records.ts`, then `scripts/strip-run-records.ts`, then the new test.

### System impact
No command, option, exit code, configuration key or stored record changes.
CLI/API/state compatibility: Not applicable: the script output is the same line on the candidate and on its base.
Performance and resource lifetime: No file under `src/` imports the module yet, so the CLI loads the same 272 modules at start.
Concurrency and locking: Not applicable: the function is pure and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path runs or reads anything.
Untrusted input: Not applicable: the function reads the same card text as before.
Secrets and personal data: Not applicable: no output changes.
Dependency changes: Not applicable: no package changes.

### Tests and review
One test checks that the script exports the same function object as the module. It also checks that the script text holds no copy of the function. The six earlier tests pass unchanged.
Failure cases: the test fails when the script keeps its own copy, with or without the import.
Evidence and verification limits: The DoD passed on the candidate on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: the moved lines are identical, and the same tests pass through the script.
Failure and detection: A wrong move fails the typecheck or the six tests of `tests/infra/strip-run-records.test.ts`.
Rollback and state recovery: Revert the commit. The change leaves no state behind.

### Ownership
Card T0-RUN-RECORDS-MODULE, goal g-20261211093426-06d4a5. No issue.

### Docs
`docs/ARCHITECTURE.md` names `run-records.ts` in the `src/artifacts/` paragraph. `changelog.d/T0-RUN-RECORDS-MODULE.md` states the move.
