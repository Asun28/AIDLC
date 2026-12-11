---
id: T1-RUNNER-SPLIT-BYTES
title: "The family test fails when a file of the card runner holds more than 53000 bytes, as a guard against files outgrowing one call of the Read tool"
status: todo
branch: T1-RUNNER-SPLIT-BYTES
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-BYTES
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - tests/infra/card-family.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-BYTES.md
  - specs/tasks/T1-RUNNER-SPLIT-BYTES.md
dod_command: npm run typecheck && node --test tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a family file holds more than 53000 bytes, THEN `familyProblems` shall return the problem `A9 <file>: <n> bytes, above 53000`, where `<n>` counts the UTF-8 bytes of the file's text.
  - R2. `familyProblems` shall return no `A9` problem for a family file of 53000 bytes or fewer, nor for a file that is not a family file.
  - R3. The table of the test `acceptance 2: each rule names its counterexample` shall hold the four rows of section Counterexamples.
  - R4. `docs/ARCHITECTURE.md` shall state (a) the limit of 53000 bytes for a file of the card runner, (b) rule A9 and this card as its source, and (c) that the byte limit is a measured guard against the Read tool's cap of 25000 tokens a call, not a guarantee that every file fits within that cap.
  - R5. `changelog.d/T1-RUNNER-SPLIT-BYTES.md` shall state the deliverable of this card in one line.
  - R6. The candidate shall change no rule A0 to A8, no expected list of the family test and no file under `src/`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, test `acceptance 2: each rule names its counterexample`, rows 1 and 3 of section Counterexamples: fail on the base and pass on the candidate. RED on the base. [R1] [R3] [dod arm 1]
  - 2. Same test, rows 2 and 4 of section Counterexamples: pass on the candidate. [R2] [R3] [dod arm 1]
  - 3. Same file, test `acceptance 1: the card runner family holds its rules`: passes on the candidate with the lists of the base. [R2] [R6] [dod arm 1]
  - 4. RED receipt: the complete raw TAP of `node --test tests/surface/card-runner-family.test.ts` on the base with the candidate's `tests/surface/card-runner-family.test.ts`. Rows 1 and 3 fail, and rows 2 and 4 pass. [R1]
  - 5. Guard sweep G1 to G4 of this card: the Attempt evidence states, for each change, the test that failed. [R1] [R2]
  - 6. The `docs/ARCHITECTURE.md` text states R4 (a), (b) and (c) (reviewer-verified against the diff). [R4]
  - 7. `tests/surface/changelog-fragments.test.ts` passes, and the fragment states R5 (reviewer-verified against the diff). [R5] [dod arm 2]
depends_on: [T1-RUNNER-SPLIT-ACT]
budget: 40
tdd: true
sweep: "Trial end state of `plans/card-runner-split-2.md`: the thirteen family files hold 4624 to 48053 bytes, and the largest are `src/loop/card-ship-result.ts` (48053) and `src/loop/card-formal-review.ts` (47899). On main a8389063 `src/loop/card-runner.ts` holds 115901 bytes; in the trial it holds 57995 after N3 and 35235 after N4. `tests/infra/card-family.ts` holds the rules A0 to A8 in `familyProblems`, and no other test calls that function. The paragraph of `docs/ARCHITECTURE.md`, Module map, that names the family test states the 2000-line limit. Cards that have not started and list a family file with less than 6000 bytes of room: T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN."
forbid: [network, credentials]
non_goals:
  - "a token count in a test: the repository holds no tokenizer of the Read tool"
  - "a byte limit for a file outside the family, such as src/loop/controller.ts"
  - "an exception list for rule A9"
  - "a change to rule A8 or to the 2000-line limit"
hygiene: "Lessons checked 2026-12-11: the rows of a table test run as subtests of one test, so the RED receipt and a review repro take the whole test file (T0-FAMILY-CHECK-FORMS); raw TAP in the Attempt evidence, not a summary (T1-ORCH-CLI); the Attempt evidence table and the PR summary are written before the final DoD run (T1-CONTEXT-PACK-POSIX). The owner (asun28) approved the guard test in the session of 2026-12-11 (decision D6 of intent/card-runner-split-2.md): the second 'yes' of the answer 'yes, yes, yes' to three questions, of which the second was 'add a guard test for the size of each card-runner file'. The planners chose the limit of 53000 bytes."
doc_sync: "docs/ARCHITECTURE.md (Module map, the paragraph that states the 2000-line limit)"
---

# T1-RUNNER-SPLIT-BYTES

Plan `plans/card-runner-split-2.md`, step 8. Spec `specs/card-runner-split-2.md`, R17 and section Follow-up cards.

## Deliverable
`familyProblems` returns a problem for a family file of more than 53000 bytes (rule A9). This limits bytes; it does not guarantee a token count below the Read tool's cap.

## Context
The Read tool returns at most 25000 tokens for one call, and a longer file comes back in part.
Stage 2 brings each family file within that cap, and no test keeps it there.
Rule A8 limits lines: the 995 lines of `src/loop/card-runner.ts` after N2 counted 29860 tokens.

The limit is in bytes because a test cannot count the tokens of the Read tool.
On 2026-12-11 that tool counted 0.3963 to 0.4212 tokens a byte on five texts made from family files (`plans/card-runner-split-2.md`, Trial results).
At 0.4212 tokens a byte, 53000 bytes count about 22300 tokens.
One call returned a text of 53000 bytes whole; the text came from `src/loop/card-pre-review.ts`, the file with the highest count a byte.

## Rule
A9. Each family file holds at most 53000 bytes, counted as the UTF-8 bytes of its text. The rule has no exception list.

A family file is a file that `familyProblems` reads as one: `src/loop/card-*.ts`, directly under `src/loop/`.
The problem text is `A9 <file>: <n> bytes, above 53000`.

## Counterexamples
Rows of the table of `acceptance 2: each rule names its counterexample`, on the inline family of that test.

| Row | Name | Inline source | Problems |
|---|---|---|---|
| 1 | `X9 a family file of 53001 bytes` | `src/loop/card-host.ts` with one more comment line, 53001 bytes | `A9 src/loop/card-host.ts: 53001 bytes, above 53000` |
| 2 | `X9 a family file of 53000 bytes` | the same file with 53000 bytes | none |
| 3 | `X9 a family file of 53000 characters and 53001 bytes` | the same file with 53001 bytes, one character of which takes two bytes | `A9 src/loop/card-host.ts: 53001 bytes, above 53000` |
| 4 | `X9 a file of src/loop/ outside the family of 53001 bytes` | `src/loop/big.ts` with 53001 bytes | none |

## Guard sweep
Each change alone, on the candidate's `tests/infra/card-family.ts`. A row is a row of section Counterexamples.
- G1. The limit is 53001: rows 1 and 3 fail.
- G2. The comparison refuses 53000 bytes (`>=`): row 2 fails.
- G3. The count is of characters (`.length`): row 3 fails.
- G4. The rule reads each `.ts` file directly under `src/loop/`: row 4 fails, and `acceptance 1` fails on `src/loop/controller.ts`.

## Steps
1. On the base, count the bytes of each family file. Where one holds more than 53000, stop and report it: this card cannot pass, and the owner decides.
2. Add the four rows and their helper to `tests/surface/card-runner-family.test.ts`. Run the file: rows 1 and 3 fail. That run is the RED receipt.
3. Add rule A9 to `familyProblems` in `tests/infra/card-family.ts`, after rule A8.
4. Add the text of R4 to the paragraph of `docs/ARCHITECTURE.md` that states the 2000-line limit, and write the changelog fragment.
5. Run the guard sweep.
6. Write the Attempt evidence table and the PR summary.
7. Run the final DoD.

## Size estimate
The planner's prototype changed 25 counted lines: 15 in `tests/infra/card-family.ts`, 7 in the test file, 2 in `docs/ARCHITECTURE.md` and 1 in the changelog fragment. Budget 40.
The card file does not count (docs/OPERATIONS.md, Budget count).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the family test passes with the four rows of section Counterexamples, and the family files of the repository hold no `A9` problem.
