---
id: T0-PUBLIC-SURFACE-LIST
title: "A test compares the runtime export names of `src/index.ts` with a committed list, so adding or removing a public name is a reviewed change of that list"
status: merged
branch: T0-PUBLIC-SURFACE-LIST
worktree: D:\wt\AIDLC\T0-PUBLIC-SURFACE-LIST
allow_paths:
  - tests/surface/public-surface.test.ts
  - tests/surface/public-surface.txt
  - tests/surface/check-tree.test.ts
  - package.json
  - specs/tasks/T0-PUBLIC-SURFACE-LIST.md
dod_command: npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the sorted runtime export names of `src/index.ts` differ from the names in `tests/surface/public-surface.txt`, `tests/surface/public-surface.test.ts` shall fail and name the list file, each name the list lacks and each listed name not exported.
  - R2. WHEN the names of `tests/surface/public-surface.txt` are not in ascending code-unit order, or one name occurs twice, `tests/surface/public-surface.test.ts` shall fail.
  - R3. WHEN the text of `tests/surface/public-surface.txt` holds a carriage return, does not end with a line feed, or has a line that is empty or holds a white-space character, `tests/surface/public-surface.test.ts` shall fail and name the case.
  - R4. `tests/surface/public-surface.txt` shall hold the runtime export names of `src/index.ts`, one per line, in ascending code-unit order, each line ended by a line feed.
  - R5. The `check:tree` script of `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/public-surface.test.ts` beside every file they name on the base.
  - R6. The candidate shall change no file under `src/` and no line of `tests/surface/removed-surface.test.ts`.
acceptance:
  - 1. `tests/surface/public-surface.test.ts`, new, test 1. `Object.keys` of the module namespace of `src/index.ts`, sorted, equals the names that the parse function of item 4 reads from the list. [R1] [R4] [dod arm 2]
  - 2. Same file, test 2. One function of the file takes the exported names and the listed names and returns the names the list lacks and the listed names not exported. Rows for equal sets, one extra export and one extra listed name. Test 1 builds its failure message from it. [R1] [dod arm 2]
  - 3. Same file, test 3. The names of the list are in ascending code-unit order, and none occurs twice. [R2] [dod arm 2]
  - 4. Same file, tests 4 to 8, one per row of section List text, each through one parse function of the file. Each refusal names its case. [R3] [dod arm 2]
  - 5. RED receipt: the new test file run on the base with no list file. Tests 1 and 3 fail on the missing file; tests 2 and 4 to 8 pass. [R1] [R2]
  - 6. Probe table in the attempt evidence, each row on its own, run alone, then restored by copy: the rows of section Probes. [R1] [R2]
  - 7. `npm run typecheck` runs the new test through `check:tree`, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R5] [dod arm 1]
  - 8. `tests/surface/removed-surface.test.ts` passes, and the diff changes no file under `src/` and no line of that test (reviewer-verified against the diff). [R6] [dod arm 2]
depends_on: [T0-LEDGER-OPEN-SETS, T0-LEDGER-OPEN-SETS-GUARD]
budget: 620
tdd: true
sweep: "Main c305fd67. `src/index.ts:7-59` holds 53 `export *` lines and no other export. `Object.keys` of its module namespace gives 454 names, the longest of 32 characters, none `default`. Tests that import it: `tests/surface/removed-surface.test.ts:8`, `tests/surface/incident.test.ts:11`, `tests/surface/lease-ttl-once.test.ts:8`; `layers` and `path-match-core` read its text. `removed-surface` asserts absent names at `:16-20`, `:59-66` and `:89-97`. `check:tree` is `package.json:35`; its list is `tests/surface/check-tree.test.ts:11-33`, titled `twenty-one` at `:47`. T0-LEDGER-OPEN-SETS adds `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES` to `src/coordination/reconcile.ts` (`src/index.ts:32`). T0-LEDGER-OPEN-SETS-GUARD adds a file to `check:tree`. After this merge, the coordinator adds `tests/surface/public-surface.txt` to the allow_paths of each todo card that adds or removes a re-exported value, at its pre-intake refresh. Prototype of 2026-12-02 on c305fd67: three tests in 31 lines passed in 0.7 s to 0.9 s, `tsc` was clean, and `npm run check:tree` passed 181 of 181 with the files present. An appended `export const` failed test 1 and named the name."
forbid: [network, credentials]
non_goals:
  - "exported types and interfaces: they do not exist at run time, and the list leaves them out"
  - "removing, renaming or narrowing an export, or replacing the `export *` lines of `src/index.ts`"
  - "the static members of an exported class, and the exports of modules that `src/index.ts` does not re-export"
  - "a `cards validate` finding for a card that adds an export without the list in its allow_paths"
  - "a changelog fragment: no behaviour or export of the package changes"
hygiene: "Generate the list from the namespace of `src/index.ts` at the build HEAD; do not type it. A base sync that brings new exports adds their names in place. Keep the `check:tree` entry of T0-LEDGER-OPEN-SETS-GUARD and set the test title to the new count. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: none
---

# T0-PUBLIC-SURFACE-LIST

## Deliverable
A test fails when the runtime export names of `src/index.ts` differ from a committed list, and names each difference.

## Why
Issue 546 (audit index 532). `src/index.ts:7-59` re-exports 53 modules with `export *`. A new `export` in any of them becomes public API with no decision. The only guard lists names that must stay absent (`tests/surface/removed-surface.test.ts`). Two sweeps, T1-SWEEP-DEAD-CODE and T1-SWEEP2-TEST-ONLY, removed names after the fact.

## Order
T0-LEDGER-OPEN-SETS, then T0-LEDGER-OPEN-SETS-GUARD, then this card, then T0-REVIEW-EVIDENCE-IDS. The first adds two exports; the second edits the same `check:tree` lines. The list is generated after both merge, so it holds 456 names.

## The list
`tests/surface/public-surface.txt` holds one name per line. The failure message of test 1 tells the reader to update the list and to list it in the card's allow_paths.

## List text
Acceptance 4. One parse function reads the list text.
- Accepted: one or more lines, each a name with no white-space character, each ended by a line feed. `a\nb\n` gives `a` and `b`.
- Refused: a carriage return anywhere, such as `a\r\nb\r\n`.
- Refused: text that does not end with a line feed, such as `a\nb` or the empty text.
- Refused: an empty line, such as `a\n\nb\n`.
- Refused: a line with a space or a tab, such as ` a\n`, `a \n` or `a\tb\n`.

## check:tree
The test runs in `check:tree` (R5). It loads every module that `src/index.ts` re-exports, and each card that adds or removes a value export changes the list. That is the rule of the template for `check:tree`: a test that pins a document any card can change. Outside `check:tree`, such a card passes its DoD and R3 and then fails CI. Inside, its `npm run typecheck` fails at BUILD. The test adds 0.7 s to 0.9 s.

## Probes
Acceptance 6. Each row is a scratch edit of the candidate.
- (a) `export const SURFACE_PROBE = 1;` appended to `src/core/router.ts`: test 1 fails and names `SURFACE_PROBE` as a name the list lacks.
- (b) `export type SurfaceProbe = number;` appended there: every test passes.
- (c) `SURFACE_PROBE` added to the list in order: test 1 fails and names it as a listed name not exported.
- (d) Two adjacent names of the list swapped: test 3 fails.
- (e) One name of the list repeated on the next line: test 3 fails.

## Budget
Added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `tests/surface/public-surface.txt`: 456 names after T0-LEDGER-OPEN-SETS | 456 |
| `tests/surface/public-surface.test.ts`: header, imports, two functions, eight tests (prototype of three tests: 31) | 60 |
| `package.json` `check:tree`; the list and the test title of `tests/surface/check-tree.test.ts` | 5 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: the RED run and both DoD arms as raw five-line TAP summaries, the probe and acceptance tables | 55 |
| Total | 618 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts
```
- Expected exit code: 0
- Assertion: the eight new tests pass, `check:tree` runs them, and `tests/surface/removed-surface.test.ts` passes unchanged.
