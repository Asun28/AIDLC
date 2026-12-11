---
id: T0-RUN-RECORDS-MODULE
title: "`stripRunRecords` moves from `scripts/strip-run-records.ts` to `src/artifacts/run-records.ts` with the same body, and the script imports it"
status: todo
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
