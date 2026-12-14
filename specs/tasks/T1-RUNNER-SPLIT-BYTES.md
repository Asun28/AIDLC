---
id: T1-RUNNER-SPLIT-BYTES
title: "The family test fails when a file of the card runner holds more than 53000 bytes, as a guard against files outgrowing one call of the Read tool"
status: merged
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

## Attempt evidence
Base: main c9ce29f6 (after T1-RUNNER-SPLIT-ACT, PR 1082). RED commit: dbd4af65.

Step 1, bytes of each family file on the base (`wc -c`): card-host 4624, card-findings 14965, card-attempt 18815, card-ship 20912, card-formal-gate 21849, card-act 23890, card-assess 31802, card-closure 33330, card-pre-review 34319, card-runner 35235, card-review-common 38994, card-formal-review 47899, card-ship-result 48053. No file holds more than 53000.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts`, rows X9 53001 bytes and X9 53000 characters and 53001 bytes | fail on the base (RED, `not ok 43`, `not ok 45`), pass on the candidate |
| 2 | Same run, rows X9 53000 bytes and X9 outside the family | pass on the base (`ok 44`, `ok 46`) and on the candidate |
| 3 | Same run, `acceptance 1`, lists unchanged | pass on the candidate |
| 4 | RED receipt below | rows 1 and 3 fail, rows 2 and 4 pass |
| 5 | Guard sweep below | each change fails the test the card names |
| 6 | `docs/ARCHITECTURE.md`, Module map, paragraph of the 2000-line limit | states (a), (b) and (c) |
| 7 | `node --test tests/surface/changelog-fragments.test.ts` (DoD arm 2) | pass |

RED receipt (base c9ce29f6 with the candidate's test file), the lines of the X9 rows and the counts of the raw TAP:
```
    not ok 43 - X9 a family file of 53001 bytes
    ok 44 - X9 a family file of 53000 bytes
    not ok 45 - X9 a family file of 53000 characters and 53001 bytes
    ok 46 - X9 a file of src/loop/ outside the family of 53001 bytes
not ok 2 - acceptance 2: each rule names its counterexample [R1] [R3] [R9]
# pass 197
# fail 3
```
Both failures report `actual: []` against the expected `A9 src/loop/card-host.ts: 53001 bytes, above 53000`.

<details><summary>Complete raw TAP of the RED run</summary>

```
TAP version 13
# Subtest: acceptance 1: the card runner family holds its rules [R1] [R2]
ok 1 - acceptance 1: the card runner family holds its rules [R1] [R2]
  ---
  duration_ms: 618.0156
  type: 'test'
  ...
# Subtest: acceptance 2: each rule names its counterexample [R1] [R3] [R9]
    # Subtest: the inline family
    ok 1 - the inline family
      ---
      duration_ms: 7.5193
      type: 'test'
      ...
    # Subtest: X1 a family file FAMILY does not name
    ok 2 - X1 a family file FAMILY does not name
      ---
      duration_ms: 4.5724
      type: 'test'
      ...
    # Subtest: X1 a FAMILY name with no file
    ok 3 - X1 a FAMILY name with no file
      ---
      duration_ms: 4.7454
      type: 'test'
      ...
    # Subtest: X2 one more export
    ok 4 - X2 one more export
      ---
      duration_ms: 4.3565
      type: 'test'
      ...
    # Subtest: X2 one more type export
    ok 5 - X2 one more type export
      ---
      duration_ms: 3.5878
      type: 'test'
      ...
    # Subtest: X2 one more re-export
    ok 6 - X2 one more re-export
      ---
      duration_ms: 3.6904
      type: 'test'
      ...
    # Subtest: X2 one fewer export
    ok 7 - X2 one fewer export
      ---
      duration_ms: 2.9088
      type: 'test'
      ...
    # Subtest: X3 a MOVED name the class still declares
    ok 8 - X3 a MOVED name the class still declares
      ---
      duration_ms: 3.6254
      type: 'test'
      ...
    # Subtest: X3 a MOVED name with no function
    ok 9 - X3 a MOVED name with no function
      ---
      duration_ms: 3.0609
      type: 'test'
      ...
    # Subtest: X4 an entry save: this.save
    ok 10 - X4 an entry save: this.save
      ---
      duration_ms: 3.1338
      type: 'test'
      ...
    # Subtest: X4 an entry that calls another member
    ok 11 - X4 an entry that calls another member
      ---
      duration_ms: 3.7647
      type: 'test'
      ...
    # Subtest: X4 an entry that reorders its parameters
    ok 12 - X4 an entry that reorders its parameters
      ---
      duration_ms: 3.3561
      type: 'test'
      ...
    # Subtest: X4 an alias entry that does not spread its rest parameter
    ok 13 - X4 an alias entry that does not spread its rest parameter
      ---
      duration_ms: 3.229
      type: 'test'
      ...
    # Subtest: X4 an alias entry that calls the key
    ok 14 - X4 an alias entry that calls the key
      ---
      duration_ms: 2.943
      type: 'test'
      ...
    # Subtest: X4 two host assignments
    ok 15 - X4 two host assignments
      ---
      duration_ms: 4.2979
      type: 'test'
      ...
    # Subtest: X4 a statement after the assignment
    ok 16 - X4 a statement after the assignment
      ---
      duration_ms: 3.7213
      type: 'test'
      ...
    # Subtest: X4 storedState in CardHost
    ok 17 - X4 storedState in CardHost
      ---
      duration_ms: 3.2314
      type: 'test'
      ...
    # Subtest: X4 a host file and a constructor that assigns no host
    ok 18 - X4 a host file and a constructor that assigns no host
      ---
      duration_ms: 2.6284
      type: 'test'
      ...
    # Subtest: X4 a field host without private readonly
    ok 19 - X4 a field host without private readonly
      ---
      duration_ms: 2.3006
      type: 'test'
      ...
    # Subtest: X4 a field host of another type
    ok 20 - X4 a field host of another type
      ---
      duration_ms: 3.3891
      type: 'test'
      ...
    # Subtest: X4 no host file and a field host
    ok 21 - X4 no host file and a field host
      ---
      duration_ms: 2.1346
      type: 'test'
      ...
    # Subtest: X4 no host file and an assignment of this.host
    ok 22 - X4 no host file and an assignment of this.host
      ---
      duration_ms: 1.3117
      type: 'test'
      ...
    # Subtest: X5 a host file with a const
    ok 23 - X5 a host file with a const
      ---
      duration_ms: 2.633
      type: 'test'
      ...
    # Subtest: X5 an import { type CardHost }
    ok 24 - X5 an import { type CardHost }
      ---
      duration_ms: 2.7773
      type: 'test'
      ...
    # Subtest: X6 a Pick key the file never reads
    ok 25 - X6 a Pick key the file never reads
      ---
      duration_ms: 3.1601
      type: 'test'
      ...
    # Subtest: X6 a member the file reads that the Pick lacks
    ok 26 - X6 a member the file reads that the Pick lacks
      ---
      duration_ms: 4.1932
      type: 'test'
      ...
    # Subtest: X6 a missing intersection
    ok 27 - X6 a missing intersection
      ---
      duration_ms: 3.2138
      type: 'test'
      ...
    # Subtest: X6 an intersection with CardHost itself
    ok 28 - X6 an intersection with CardHost itself
      ---
      duration_ms: 2.6741
      type: 'test'
      ...
    # Subtest: X6 an intersection with a type that is not a Deps type of the family
    ok 29 - X6 an intersection with a type that is not a Deps type of the family
      ---
      duration_ms: 2.6113
      type: 'test'
      ...
    # Subtest: X6 an intersection with a Deps type the file does not call
    ok 30 - X6 an intersection with a Deps type the file does not call
      ---
      duration_ms: 2.7863
      type: 'test'
      ...
    # Subtest: X6 an intersection of a type with itself
    ok 31 - X6 an intersection of a type with itself
      ---
      duration_ms: 3.5098
      type: 'test'
      ...
    # Subtest: X6 a Deps type that is not a Pick of CardHost
    ok 32 - X6 a Deps type that is not a Pick of CardHost
      ---
      duration_ms: 2.5521
      type: 'test'
      ...
    # Subtest: X6 a MOVED function that takes deps and reaches no read
    ok 33 - X6 a MOVED function that takes deps and reaches no read
      ---
      duration_ms: 2.5154
      type: 'test'
      ...
    # Subtest: X6 a function without deps that calls a function taking deps
    ok 34 - X6 a function without deps that calls a function taking deps
      ---
      duration_ms: 2.5103
      type: 'test'
      ...
    # Subtest: X7 a value import of card-runner.ts
    ok 35 - X7 a value import of card-runner.ts
      ---
      duration_ms: 2.6369
      type: 'test'
      ...
    # Subtest: X7 two family files that import a value from each other
    ok 36 - X7 two family files that import a value from each other
      ---
      duration_ms: 3.027
      type: 'test'
      ...
    # Subtest: X8 a file of 2001 lines
    ok 37 - X8 a file of 2001 lines
      ---
      duration_ms: 13.2729
      type: 'test'
      ...
    # Subtest: X8 a file of 2001 lines with no final line feed
    ok 38 - X8 a file of 2001 lines with no final line feed
      ---
      duration_ms: 10.3692
      type: 'test'
      ...
    # Subtest: X8 a file of 2000 lines that OVER_LIMIT names
    ok 39 - X8 a file of 2000 lines that OVER_LIMIT names
      ---
      duration_ms: 8.5414
      type: 'test'
      ...
    # Subtest: X8 a file of 2000 lines with no final line feed that OVER_LIMIT names
    ok 40 - X8 a file of 2000 lines with no final line feed that OVER_LIMIT names
      ---
      duration_ms: 8.9827
      type: 'test'
      ...
    # Subtest: X8 a file of 2000 lines
    ok 41 - X8 a file of 2000 lines
      ---
      duration_ms: 7.4803
      type: 'test'
      ...
    # Subtest: X8 a file of 2001 lines that OVER_LIMIT names
    ok 42 - X8 a file of 2001 lines that OVER_LIMIT names
      ---
      duration_ms: 9.0987
      type: 'test'
      ...
    # Subtest: X9 a family file of 53001 bytes
    not ok 43 - X9 a family file of 53001 bytes
      ---
      duration_ms: 5.8272
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-BYTES\\tests\\surface\\card-runner-family.test.ts:360:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + []
        - [
        -   'A9 src/loop/card-host.ts: 53001 bytes, above 53000'
        - ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A9 src/loop/card-host.ts: 53001 bytes, above 53000'
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-BYTES/tests/surface/card-runner-family.test.ts:360:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-BYTES/tests/surface/card-runner-family.test.ts:360:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X9 a family file of 53000 bytes
    ok 44 - X9 a family file of 53000 bytes
      ---
      duration_ms: 6.9183
      type: 'test'
      ...
    # Subtest: X9 a family file of 53000 characters and 53001 bytes
    not ok 45 - X9 a family file of 53000 characters and 53001 bytes
      ---
      duration_ms: 4.0022
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-BYTES\\tests\\surface\\card-runner-family.test.ts:360:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + []
        - [
        -   'A9 src/loop/card-host.ts: 53001 bytes, above 53000'
        - ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A9 src/loop/card-host.ts: 53001 bytes, above 53000'
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-BYTES/tests/surface/card-runner-family.test.ts:360:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-BYTES/tests/surface/card-runner-family.test.ts:360:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X9 a file of src/loop/ outside the family of 53001 bytes
    ok 46 - X9 a file of src/loop/ outside the family of 53001 bytes
      ---
      duration_ms: 3.0529
      type: 'test'
      ...
    # Subtest: a file in a subdirectory and a .tsx file are neither family files nor checked for lines
    ok 47 - a file in a subdirectory and a .tsx file are neither family files nor checked for lines
      ---
      duration_ms: 14.2275
      type: 'test'
      ...
    # Subtest: X8 an empty file that OVER_LIMIT names
    ok 48 - X8 an empty file that OVER_LIMIT names
      ---
      duration_ms: 2.3505
      type: 'test'
      ...
    # Subtest: X4 an entry that forwards to another member
    ok 49 - X4 an entry that forwards to another member
      ---
      duration_ms: 2.5927
      type: 'test'
      ...
    # Subtest: X4 a host that is no object literal
    ok 50 - X4 a host that is no object literal
      ---
      duration_ms: 3.1914
      type: 'test'
      ...
    # Subtest: X2 an export *
    ok 51 - X2 an export *
      ---
      duration_ms: 1.6214
      type: 'test'
      ...
    # Subtest: X2 an export default
    ok 52 - X2 an export default
      ---
      duration_ms: 2.4218
      type: 'test'
      ...
    # Subtest: X4 a BY_REFERENCE entry that reads another member
    ok 53 - X4 a BY_REFERENCE entry that reads another member
      ---
      duration_ms: 2.583
      type: 'test'
      ...
    # Subtest: X4 an entry that passes an extra argument
    ok 54 - X4 an entry that passes an extra argument
      ---
      duration_ms: 2.9703
      type: 'test'
      ...
    # Subtest: X4 an entry with a parameter default
    ok 55 - X4 an entry with a parameter default
      ---
      duration_ms: 2.9726
      type: 'test'
      ...
    # Subtest: X4 a field host without readonly
    ok 56 - X4 a field host without readonly
      ---
      duration_ms: 3.5018
      type: 'test'
      ...
    # Subtest: X4 another type of the host file with a FORBIDDEN name
    ok 57 - X4 another type of the host file with a FORBIDDEN name
      ---
      duration_ms: 2.9374
      type: 'test'
      ...
    # Subtest: X5 a host file with a value import
    ok 58 - X5 a host file with a value import
      ---
      duration_ms: 2.9809
      type: 'test'
      ...
    # Subtest: X6 a Pick key that is not a string literal
    ok 59 - X6 a Pick key that is not a string literal
      ---
      duration_ms: 2.7828
      type: 'test'
      ...
    # Subtest: X6 a call that does not pass deps adds no intersection
    ok 60 - X6 a call that does not pass deps adds no intersection
      ---
      duration_ms: 2.7636
      type: 'test'
      ...
    # Subtest: X7 an import of type elements in a cycle is a value import
    ok 61 - X7 an import of type elements in a cycle is a value import
      ---
      duration_ms: 4.0617
      type: 'test'
      ...
    # Subtest: X7 a namespace import that closes a cycle
    ok 62 - X7 a namespace import that closes a cycle
      ---
      duration_ms: 3.1255
      type: 'test'
      ...
    # Subtest: X2 destructured exports
    ok 63 - X2 destructured exports
      ---
      duration_ms: 3.4157
      type: 'test'
      ...
    # Subtest: X3 a MOVED name the class declares under a computed name
    ok 64 - X3 a MOVED name the class declares under a computed name
      ---
      duration_ms: 3.4413
      type: 'test'
      ...
    # Subtest: X4 storedState in CardHost under a computed name
    ok 65 - X4 storedState in CardHost under a computed name
      ---
      duration_ms: 3.5252
      type: 'test'
      ...
    # Subtest: X4 a field host with an initializer
    ok 66 - X4 a field host with an initializer
      ---
      duration_ms: 6.5935
      type: 'test'
      ...
    # Subtest: X4 a CardHost composed of two types
    ok 67 - X4 a CardHost composed of two types
      ---
      duration_ms: 3.1429
      type: 'test'
      ...
    # Subtest: X4 a CardHost that extends another interface
    ok 68 - X4 a CardHost that extends another interface
      ---
      duration_ms: 2.7912
      type: 'test'
      ...
    # Subtest: X5 an import() of the host file
    ok 69 - X5 an import() of the host file
      ---
      duration_ms: 4.4869
      type: 'test'
      ...
    # Subtest: X6 a function without deps that calls a deps reader through a namespace
    ok 70 - X6 a function without deps that calls a deps reader through a namespace
      ---
      duration_ms: 3.3958
      type: 'test'
      ...
    # Subtest: S3 a local function that hides a family function
    ok 71 - S3 a local function that hides a family function
      ---
      duration_ms: 4.2775
      type: 'test'
      ...
    # Subtest: S3 a parameter that hides a family function
    ok 72 - S3 a parameter that hides a family function
      ---
      duration_ms: 2.9961
      type: 'test'
      ...
    # Subtest: S3 a nested function that hides a family function
    ok 73 - S3 a nested function that hides a family function
      ---
      duration_ms: 6.3572
      type: 'test'
      ...
    # Subtest: S2 a namespace import hidden by a parameter
    ok 74 - S2 a namespace import hidden by a parameter
      ---
      duration_ms: 2.7414
      type: 'test'
      ...
    # Subtest: X6 an intersection with a Deps type of a file outside the family
    ok 75 - X6 an intersection with a Deps type of a file outside the family
      ---
      duration_ms: 2.7532
      type: 'test'
      ...
    # Subtest: X6 an intersection with a Deps name its file does not declare
    ok 76 - X6 an intersection with a Deps name its file does not declare
      ---
      duration_ms: 2.4614
      type: 'test'
      ...
    # Subtest: X6 a deps parameter of type CardHost
    ok 77 - X6 a deps parameter of type CardHost
      ---
      duration_ms: 8.7349
      type: 'test'
      ...
    # Subtest: X6 an intersection with a family type whose name does not end in Deps
    ok 78 - X6 an intersection with a family type whose name does not end in Deps
      ---
      duration_ms: 4.2652
      type: 'test'
      ...
    # Subtest: A6 an interface CardRunnerDeps outside card-runner.ts is supported (issue 991)
    ok 79 - A6 an interface CardRunnerDeps outside card-runner.ts is supported (issue 991)
      ---
      duration_ms: 2.9548
      type: 'test'
      ...
    # Subtest: S8 a Deps type imported under another name
    ok 80 - S8 a Deps type imported under another name
      ---
      duration_ms: 6.2543
      type: 'test'
      ...
    # Subtest: X6 a deps parameter of a type that is not a Deps type
    ok 81 - X6 a deps parameter of a type that is not a Deps type
      ---
      duration_ms: 2.802
      type: 'test'
      ...
    # Subtest: X6 a Deps interface
    ok 82 - X6 a Deps interface
      ---
      duration_ms: 3.2082
      type: 'test'
      ...
    # Subtest: X6 a file that reads no member picks never
    ok 83 - X6 a file that reads no member picks never
      ---
      duration_ms: 2.5365
      type: 'test'
      ...
    # Subtest: X3 a MOVED name the class declares under a constant key
    ok 84 - X3 a MOVED name the class declares under a constant key
      ---
      duration_ms: 2.7697
      type: 'test'
      ...
    # Subtest: X3 a class member whose computed name has no known text
    ok 85 - X3 a class member whose computed name has no known text
      ---
      duration_ms: 3.6686
      type: 'test'
      ...
    # Subtest: X4 a CardHost member whose computed name has no known text
    ok 86 - X4 a CardHost member whose computed name has no known text
      ---
      duration_ms: 2.6241
      type: 'test'
      ...
    # Subtest: X4 an assignment of this['host'] before the host assignment
    ok 87 - X4 an assignment of this['host'] before the host assignment
      ---
      duration_ms: 3.0552
      type: 'test'
      ...
    # Subtest: X4 an assignment this.host ??= before the host assignment
    ok 88 - X4 an assignment this.host ??= before the host assignment
      ---
      duration_ms: 2.568
      type: 'test'
      ...
    # Subtest: X4 an assignment of a member of this whose key has no known text
    ok 89 - X4 an assignment of a member of this whose key has no known text
      ---
      duration_ms: 2.4843
      type: 'test'
      ...
    # Subtest: X5 a type import() of the host file
    ok 90 - X5 a type import() of the host file
      ---
      duration_ms: 4.7856
      type: 'test'
      ...
    # Subtest: X6 a Pick the file declares
    ok 91 - X6 a Pick the file declares
      ---
      duration_ms: 3.2655
      type: 'test'
      ...
    # Subtest: X6 a destructuring of deps
    ok 92 - X6 a destructuring of deps
      ---
      duration_ms: 2.8844
      type: 'test'
      ...
    # Subtest: X6 a key of deps with no known text
    ok 93 - X6 a key of deps with no known text
      ---
      duration_ms: 2.4823
      type: 'test'
      ...
    # Subtest: S5 deps['k']
    ok 94 - S5 deps['k']
      ---
      duration_ms: 4.1594
      type: 'test'
      ...
    # Subtest: X6 a call ns['f'] of a deps reader from a function without deps
    ok 95 - X6 a call ns['f'] of a deps reader from a function without deps
      ---
      duration_ms: 3.8713
      type: 'test'
      ...
    # Subtest: S2 a default import of a deps reader
    ok 96 - S2 a default import of a deps reader
      ---
      duration_ms: 3.0035
      type: 'test'
      ...
    # Subtest: S2 a function and a Deps type imported through re-exports
    ok 97 - S2 a function and a Deps type imported through re-exports
      ---
      duration_ms: 2.9602
      type: 'test'
      ...
    # Subtest: X6 a call through export * and a namespace from a function without deps
    ok 98 - X6 a call through export * and a namespace from a function without deps
      ---
      duration_ms: 2.8816
      type: 'test'
      ...
    # Subtest: S3 a loop variable that hides a family function
    ok 99 - S3 a loop variable that hides a family function
      ---
      duration_ms: 2.9669
      type: 'test'
      ...
    # Subtest: S3 a catch variable that hides a family function
    ok 100 - S3 a catch variable that hides a family function
      ---
      duration_ms: 6.3406
      type: 'test'
      ...
    # Subtest: S3 a function expression name that hides a family function
    ok 101 - S3 a function expression name that hides a family function
      ---
      duration_ms: 4.4569
      type: 'test'
      ...
    # Subtest: S3 a case clause declaration that hides a family function
    ok 102 - S3 a case clause declaration that hides a family function
      ---
      duration_ms: 2.5476
      type: 'test'
      ...
    # Subtest: X3 a class member under a let key has no known text
    ok 103 - X3 a class member under a let key has no known text
      ---
      duration_ms: 3.3841
      type: 'test'
      ...
    # Subtest: X6 an intersection with a Deps interface
    ok 104 - X6 an intersection with a Deps interface
      ---
      duration_ms: 2.4521
      type: 'test'
      ...
    # Subtest: S2 a function exported under another name by an export list
    ok 105 - S2 a function exported under another name by an export list
      ---
      duration_ms: 2.6554
      type: 'test'
      ...
    # Subtest: X6 a name of a module that exports * from itself
    ok 106 - X6 a name of a module that exports * from itself
      ---
      duration_ms: 2.5977
      type: 'test'
      ...
    # Subtest: X6 a key named deps is not the parameter
    ok 107 - X6 a key named deps is not the parameter
      ---
      duration_ms: 3.1973
      type: 'test'
      ...
    # Subtest: X7 an export {} from that closes a cycle
    ok 108 - X7 an export {} from that closes a cycle
      ---
      duration_ms: 4.0843
      type: 'test'
      ...
    # Subtest: X7 an import {} that closes a cycle
    ok 109 - X7 an import {} that closes a cycle
      ---
      duration_ms: 3.1961
      type: 'test'
      ...
    # Subtest: X7 a re-export that closes a cycle
    ok 110 - X7 a re-export that closes a cycle
      ---
      duration_ms: 3.4133
      type: 'test'
      ...
    # Subtest: S1 import.meta
    ok 111 - S1 import.meta
      ---
      duration_ms: 3.4203
      type: 'test'
      ...
    # Subtest: S1 require
    ok 112 - S1 require
      ---
      duration_ms: 2.5053
      type: 'test'
      ...
    # Subtest: S1 a module declaration that augments CardHost
    ok 113 - S1 a module declaration that augments CardHost
      ---
      duration_ms: 5.021
      type: 'test'
      ...
    # Subtest: S1 export =
    ok 114 - S1 export =
      ---
      duration_ms: 2.8767
      type: 'test'
      ...
    # Subtest: S2 a side-effect import of a family file
    ok 115 - S2 a side-effect import of a family file
      ---
      duration_ms: 2.4945
      type: 'test'
      ...
    # Subtest: S8 an imported Pick
    ok 116 - S8 an imported Pick
      ---
      duration_ms: 2.5354
      type: 'test'
      ...
    # Subtest: S8 CardHost imported under another name
    ok 117 - S8 CardHost imported under another name
      ---
      duration_ms: 6.5547
      type: 'test'
      ...
    # Subtest: S8 a type parameter named as a Deps type
    ok 118 - S8 a type parameter named as a Deps type
      ---
      duration_ms: 4.0984
      type: 'test'
      ...
    # Subtest: S4 a family function passed as a value
    ok 119 - S4 a family function passed as a value
      ---
      duration_ms: 2.9283
      type: 'test'
      ...
    # Subtest: S4 a family function called in parentheses
    ok 120 - S4 a family function called in parentheses
      ---
      duration_ms: 2.4495
      type: 'test'
      ...
    # Subtest: S4 an optional call of a family function
    ok 121 - S4 an optional call of a family function
      ---
      duration_ms: 2.66
      type: 'test'
      ...
    # Subtest: S4 a family function called through call
    ok 122 - S4 a family function called through call
      ---
      duration_ms: 3.1951
      type: 'test'
      ...
    # Subtest: S5 deps?.k
    ok 123 - S5 deps?.k
      ---
      duration_ms: 2.73
      type: 'test'
      ...
    # Subtest: S5 deps as a later argument
    ok 124 - S5 deps as a later argument
      ---
      duration_ms: 2.7404
      type: 'test'
      ...
    # Subtest: S5 deps passed to a function outside the family
    ok 125 - S5 deps passed to a function outside the family
      ---
      duration_ms: 2.4329
      type: 'test'
      ...
    # Subtest: S5 a parameter deps of a nested function
    ok 126 - S5 a parameter deps of a nested function
      ---
      duration_ms: 3.3357
      type: 'test'
      ...
    # Subtest: S5 typeof deps
    ok 127 - S5 typeof deps
      ---
      duration_ms: 4.5453
      type: 'test'
      ...
    # Subtest: S6 a destructuring write of this.host
    ok 128 - S6 a destructuring write of this.host
      ---
      duration_ms: 2.7617
      type: 'test'
      ...
    # Subtest: S6 (this).host
    ok 129 - S6 (this).host
      ---
      duration_ms: 2.2486
      type: 'test'
      ...
    # Subtest: S6 a read of this.host that is not a call argument
    ok 130 - S6 a read of this.host that is not a call argument
      ---
      duration_ms: 2.3126
      type: 'test'
      ...
    # Subtest: S6 a function expression in CardRunner
    ok 131 - S6 a function expression in CardRunner
      ---
      duration_ms: 2.2573
      type: 'test'
      ...
    # Subtest: S6 a heritage clause of CardRunner
    ok 132 - S6 a heritage clause of CardRunner
      ---
      duration_ms: 1.4157
      type: 'test'
      ...
    # Subtest: S6 a second declaration of CardRunner
    ok 133 - S6 a second declaration of CardRunner
      ---
      duration_ms: 1.1733
      type: 'test'
      ...
    # Subtest: X4 CardHost declared twice
    ok 134 - X4 CardHost declared twice
      ---
      duration_ms: 1.4997
      type: 'test'
      ...
    # Subtest: X4 a CardHost with an index signature
    ok 135 - X4 a CardHost with an index signature
      ---
      duration_ms: 5.5529
      type: 'test'
      ...
    # Subtest: X4 a CardHost with a type parameter
    ok 136 - X4 a CardHost with a type parameter
      ---
      duration_ms: 2.194
      type: 'test'
      ...
    # Subtest: X4 an async arrow entry
    ok 137 - X4 an async arrow entry
      ---
      duration_ms: 2.0536
      type: 'test'
      ...
    # Subtest: X4 a getter host beside the field
    ok 138 - X4 a getter host beside the field
      ---
      duration_ms: 2.8987
      type: 'test'
      ...
    # Subtest: X6 a deps parameter typed with the Deps type of another file
    ok 139 - X6 a deps parameter typed with the Deps type of another file
      ---
      duration_ms: 3.5296
      type: 'test'
      ...
    # Subtest: X6 a generic Deps type
    ok 140 - X6 a generic Deps type
      ---
      duration_ms: 2.2652
      type: 'test'
      ...
    # Subtest: X7 an import of type elements is a value import
    ok 141 - X7 an import of type elements is a value import
      ---
      duration_ms: 1.8683
      type: 'test'
      ...
    # Subtest: S6 a parameter property with a MOVED name
    ok 142 - S6 a parameter property with a MOVED name
      ---
      duration_ms: 1.9523
      type: 'test'
      ...
    # Subtest: S6 CardRunner as a class expression
    ok 143 - S6 CardRunner as a class expression
      ---
      duration_ms: 2.4528
      type: 'test'
      ...
    # Subtest: S1 an import of card-runner.ts by a file URL
    ok 144 - S1 an import of card-runner.ts by a file URL
      ---
      duration_ms: 1.9979
      type: 'test'
      ...
    # Subtest: S1 a bare package specifier
    ok 145 - S1 a bare package specifier
      ---
      duration_ms: 1.9066
      type: 'test'
      ...
    # Subtest: S1 a family specifier in another case
    ok 146 - S1 a family specifier in another case
      ---
      duration_ms: 2.1875
      type: 'test'
      ...
    # Subtest: S8 a double-quoted import of the host file is supported
    ok 147 - S8 a double-quoted import of the host file is supported
      ---
      duration_ms: 3.2137
      type: 'test'
      ...
    # Subtest: X6 a Pick with one type argument
    ok 148 - X6 a Pick with one type argument
      ---
      duration_ms: 1.8617
      type: 'test'
      ...
    # Subtest: S6 an object literal method in CardRunner
    ok 149 - S6 an object literal method in CardRunner
      ---
      duration_ms: 2.3465
      type: 'test'
      ...
    # Subtest: S6 a static block in CardRunner
    ok 150 - S6 a static block in CardRunner
      ---
      duration_ms: 2.0522
      type: 'test'
      ...
    # Subtest: S4 an overload signature of a family function
    ok 151 - S4 an overload signature of a family function
      ---
      duration_ms: 2.1722
      type: 'test'
      ...
    # Subtest: S5 a write of deps.<k>
    ok 152 - S5 a write of deps.<k>
      ---
      duration_ms: 1.9158
      type: 'test'
      ...
    # Subtest: S5 a destructuring write of deps.<k>
    ok 153 - S5 a destructuring write of deps.<k>
      ---
      duration_ms: 2.6683
      type: 'test'
      ...
    # Subtest: X6 a Pick key given by a type alias
    ok 154 - X6 a Pick key given by a type alias
      ---
      duration_ms: 1.9571
      type: 'test'
      ...
    # Subtest: A5 an export type of a host type is supported
    ok 155 - A5 an export type of a host type is supported
      ---
      duration_ms: 2.1909
      type: 'test'
      ...
    # Subtest: X5 a value re-export of a host type
    ok 156 - X5 a value re-export of a host type
      ---
      duration_ms: 2.3645
      type: 'test'
      ...
    # Subtest: S5 a write of deps.<k> through !
    ok 157 - S5 a write of deps.<k> through !
      ---
      duration_ms: 2.0732
      type: 'test'
      ...
    # Subtest: S5 a write of deps.<k> through as
    ok 158 - S5 a write of deps.<k> through as
      ---
      duration_ms: 1.8786
      type: 'test'
      ...
    # Subtest: S5 a write of deps.<k> through a type assertion
    ok 159 - S5 a write of deps.<k> through a type assertion
      ---
      duration_ms: 2.6602
      type: 'test'
      ...
    # Subtest: S5 a delete of deps.<k> through as
    ok 160 - S5 a delete of deps.<k> through as
      ---
      duration_ms: 3.3834
      type: 'test'
      ...
    # Subtest: S5 a destructuring write of deps.<k> through !
    ok 161 - S5 a destructuring write of deps.<k> through !
      ---
      duration_ms: 3.1793
      type: 'test'
      ...
    # Subtest: S5 a read of deps.<k> through ! and as is supported
    ok 162 - S5 a read of deps.<k> through ! and as is supported
      ---
      duration_ms: 2.1998
      type: 'test'
      ...
    # Subtest: S3 a var in a nested block with the name of a family function
    ok 163 - S3 a var in a nested block with the name of a family function
      ---
      duration_ms: 2.7376
      type: 'test'
      ...
    # Subtest: S6 a bare this in CardRunner
    ok 164 - S6 a bare this in CardRunner
      ---
      duration_ms: 2.4906
      type: 'test'
      ...
    # Subtest: S8 a parameter of a Deps type that is not deps
    ok 165 - S8 a parameter of a Deps type that is not deps
      ---
      duration_ms: 2.8673
      type: 'test'
      ...
    # Subtest: X6 two Deps types in one file
    ok 166 - X6 two Deps types in one file
      ---
      duration_ms: 1.7048
      type: 'test'
      ...
    # Subtest: S1 new.target is supported
    ok 167 - S1 new.target is supported
      ---
      duration_ms: 1.7629
      type: 'test'
      ...
    # Subtest: S4 an enum member with the name of a family function is supported
    ok 168 - S4 an enum member with the name of a family function is supported
      ---
      duration_ms: 1.9355
      type: 'test'
      ...
    # Subtest: S6 a class CardRunner in another family file is not restricted
    ok 169 - S6 a class CardRunner in another family file is not restricted
      ---
      duration_ms: 3.2434
      type: 'test'
      ...
    # Subtest: S6 (this.host) =
    ok 170 - S6 (this.host) =
      ---
      duration_ms: 2.5821
      type: 'test'
      ...
    # Subtest: S8 a Deps type qualified by a namespace
    ok 171 - S8 a Deps type qualified by a namespace
      ---
      duration_ms: 2.2683
      type: 'test'
      ...
    # Subtest: S1 import = and export as namespace
    ok 172 - S1 import = and export as namespace
      ---
      duration_ms: 4.1275
      type: 'test'
      ...
    # Subtest: S1 export * as a namespace
    ok 173 - S1 export * as a namespace
      ---
      duration_ms: 2.7344
      type: 'test'
      ...
    # Subtest: S1 specifiers with ?, \#, \\, :, // and a node: path
    ok 174 - S1 specifiers with ?, \#, \\, :, // and a node: path
      ---
      duration_ms: 3.0829
      type: 'test'
      ...
    # Subtest: S1 a member named require is supported
    ok 175 - S1 a member named require is supported
      ---
      duration_ms: 2.3783
      type: 'test'
      ...
    # Subtest: S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function
    ok 176 - S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function
      ---
      duration_ms: 3.1943
      type: 'test'
      ...
    # Subtest: S8 a Pick outside a Deps type
    ok 177 - S8 a Pick outside a Deps type
      ---
      duration_ms: 3.0691
      type: 'test'
      ...
    # Subtest: S8 a field of type CardHost other than host
    ok 178 - S8 a field of type CardHost other than host
      ---
      duration_ms: 3.4555
      type: 'test'
      ...
    # Subtest: S8 CardHost imported from a file other than the host file
    ok 179 - S8 CardHost imported from a file other than the host file
      ---
      duration_ms: 2.4806
      type: 'test'
      ...
    # Subtest: S5 deps as a second parameter
    ok 180 - S5 deps as a second parameter
      ---
      duration_ms: 1.966
      type: 'test'
      ...
    # Subtest: S5 deps as a parameter of a constructor outside CardRunner
    ok 181 - S5 deps as a parameter of a constructor outside CardRunner
      ---
      duration_ms: 2.308
      type: 'test'
      ...
    # Subtest: S5 deps passed to a family function that takes no deps
    ok 182 - S5 deps passed to a family function that takes no deps
      ---
      duration_ms: 2.0213
      type: 'test'
      ...
    # Subtest: S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in
    ok 183 - S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in
      ---
      duration_ms: 4.1662
      type: 'test'
      ...
    # Subtest: S6 a function declaration, a class expression and an object literal accessor in CardRunner
    ok 184 - S6 a function declaration, a class expression and an object literal accessor in CardRunner
      ---
      duration_ms: 3.3522
      type: 'test'
      ...
    # Subtest: S6 this?.store
    ok 185 - S6 this?.store
      ---
      duration_ms: 2.1431
      type: 'test'
      ...
    # Subtest: S6 this.host as a later argument
    ok 186 - S6 this.host as a later argument
      ---
      duration_ms: 2.1572
      type: 'test'
      ...
    # Subtest: S6 this.host ??= as the last statement
    ok 187 - S6 this.host ??= as the last statement
      ---
      duration_ms: 2.0427
      type: 'test'
      ...
    # Subtest: S8 a Deps type that is another Deps type alone
    ok 188 - S8 a Deps type that is another Deps type alone
      ---
      duration_ms: 1.8805
      type: 'test'
      ...
    # Subtest: X4 an entry with an optional call
    ok 189 - X4 an entry with an optional call
      ---
      duration_ms: 2.9413
      type: 'test'
      ...
    # Subtest: X6 a deps parameter of a Deps type with a type argument
    ok 190 - X6 a deps parameter of a Deps type with a type argument
      ---
      duration_ms: 1.9839
      type: 'test'
      ...
    # Subtest: X6 two Picks in one Deps type
    ok 191 - X6 two Picks in one Deps type
      ---
      duration_ms: 1.5505
      type: 'test'
      ...
    # Subtest: X6 a Deps type that intersects itself
    ok 192 - X6 a Deps type that intersects itself
      ---
      duration_ms: 2.3231
      type: 'test'
      ...
    # Subtest: S1 a namespace nested in a namespace (issue 991)
    ok 193 - S1 a namespace nested in a namespace (issue 991)
      ---
      duration_ms: 2.72
      type: 'test'
      ...
    # Subtest: S6 a this type in CardRunner (issue 991)
    ok 194 - S6 a this type in CardRunner (issue 991)
      ---
      duration_ms: 2.9548
      type: 'test'
      ...
    # Subtest: S6 a this parameter in CardRunner (issue 991)
    ok 195 - S6 a this parameter in CardRunner (issue 991)
      ---
      duration_ms: 5.5308
      type: 'test'
      ...
    # Subtest: A4 a numeric member of CardHost is supported (issue 991)
    ok 196 - A4 a numeric member of CardHost is supported (issue 991)
      ---
      duration_ms: 2.0996
      type: 'test'
      ...
    # Subtest: X5 an import() of the host file outside the family (issue 991)
    ok 197 - X5 an import() of the host file outside the family (issue 991)
      ---
      duration_ms: 2.9388
      type: 'test'
      ...
    # Subtest: X5 a type import() of the host file outside the family (issue 991)
    ok 198 - X5 a type import() of the host file outside the family (issue 991)
      ---
      duration_ms: 1.9726
      type: 'test'
      ...
    1..198
not ok 2 - acceptance 2: each rule names its counterexample [R1] [R3] [R9]
  ---
  duration_ms: 710.5427
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-BYTES\\tests\\surface\\card-runner-family.test.ts:359:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..2
# tests 200
# suites 0
# pass 197
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2280.2335
```
</details>

Guard sweep, each change alone on the candidate's `tests/infra/card-family.ts`, run of `tests/surface/card-runner-family.test.ts`:
- G1 `BYTE_LIMIT = 53001`: `not ok 43` (row 1) and `not ok 45` (row 3).
- G2 `bytes >= BYTE_LIMIT`: `not ok 44` (row 2).
- G3 `files.get(file)!.length`: `not ok 45` (row 3).
- G4 the loop reads `[...files.keys()].filter(loopFile)`: `not ok 46` (row 4) and `not ok 1` (`acceptance 1`, on `src/loop/controller.ts`).

Impact tests (`aidlc cards impact`): the 12 tests that import `tests/infra/card-family.ts`, `check-tree`, `module-map` and `changelog-fragments`: 392 pass, 0 fail.

## PR summary
### What
The family test gains rule A9. A file of the card runner fails it above 53000 UTF-8 bytes.

### Why / Intent
The Read tool returns at most 25000 tokens a call. The rule keeps each card runner file readable in one call.

### How / Behaviour
`familyProblems` counts the UTF-8 bytes of each `src/loop/card-*.ts` file. It returns an A9 problem above 53000 bytes.

### System impact
Only test code and docs change. No file under `src/` changes.

### Security
Not applicable: the change reads source text in a test only.

### Tests and review
Four new table rows cover the limit, the boundary, a two-byte character and a file outside the family. The guard sweep G1 to G4 fails each loosened guard.

### Risk
Low. A family file that grows above 53000 bytes now fails the family test, by design.

### Ownership
The card runner split work owns this rule. The owner approved the guard test as decision D6.

### Docs
`docs/ARCHITECTURE.md` states the limit, rule A9 and its limits. The changelog fragment states the deliverable.
