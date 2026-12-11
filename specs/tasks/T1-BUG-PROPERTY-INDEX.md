---
id: T1-BUG-PROPERTY-INDEX
title: "An index lists every fixed bug with its cause class and the test that covers it today: a property, a pinned example, or none"
status: merged
branch: T1-BUG-PROPERTY-INDEX
worktree: D:\wt\AIDLC\T1-BUG-PROPERTY-INDEX
allow_paths:
  - docs/reliability/bug-properties.json
  - tests/surface/bug-properties.test.ts
  - specs/tasks/T1-BUG-PROPERTY-INDEX.md
dod_command: npm run typecheck && node --test tests/surface/bug-properties.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/bug-properties.json` shall hold one row for each card of `specs/tasks` with `status: merged` and a `diagnosis:` field at the candidate's base, and one for each of the four cards the Context names.
  - R2. Each row shall name its card and, for each cause its `root_cause` states, one of the twenty classes of the Context and one coverage of `property`, `example` or `none`.
  - R3. A cause with coverage `property` or `example` shall name an existing test file and a test in it.
  - R4. A cause with coverage `property` shall give the pinned regression input, and a cause with coverage `none` a reason.
  - R5. The file shall hold an `invariants` list whose row gives an id, a statement, each `file:line` that relies on it, the method, the domain and an existing test file.
  - R6. IF the file holds a duplicate or unknown card, an unknown class, coverage or key, an empty cause list, an incomplete cause, or a test file or test name that does not exist, THEN `tests/surface/bug-properties.test.ts` shall fail and name the row.
  - R7. WHEN merged cards with `diagnosis:` have no row, the test shall pass and print their ids.
acceptance:
  - 1. New `tests/surface/bug-properties.test.ts` reads the committed file through a strict schema defined in the test, and every check of R6 passes. Each row's card is in the registry with `status: merged`, and has `diagnosis:` or is one of the four named cards. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. Same file. Twelve fault kinds applied in memory are refused with the affected row named: duplicate card, unknown card, unknown class, unknown coverage, unknown key, empty cause list, cause missing its test, property missing its input, none missing its reason, nonexistent test file, nonexistent test name, and a purported test name appearing only in a comment or string. [R6] [dod arm 2]
  - 3. Same file. A registry with one more merged `diagnosis:` card than rows passes, and the test diagnostic names that card. [R7] [dod arm 2]
  - 4. The attempt evidence identifies the candidate's base SHA and compares its eligible card-ID set with the indexed card-ID set: both missing and extra sets are empty. It also gives the merged diagnosis-card count, total row count, and cause counts by class and coverage. [R1] [R2]
  - 5. Reviewer-verified on the diff. Every cause with coverage `property` names a test that asserts its rule over a generated or enumerated domain; a test of pinned inputs only is `example`. A card with two causes has two causes in its row. [R2] [R3] [R4]
  - 6. The `invariants` list is empty and the schema of acceptance 1 refuses a row that lacks one of the six fields. [R5] [dod arm 2]
  - 7. The typecheck and `npm run check:tree` pass; `git diff origin/main --stat` lists no file under `src/` and no existing test. [R1] [R6] [dod arm 1]
depends_on: []
budget: 500
tdd: true
sweep: "Main 8f66b534: 223 cards of `specs/tasks` have `status: merged` and `diagnosis:`; four more fix a bug issue with no `diagnosis:` field. `docs/reliability/` holds two JSON indexes read by a surface test (`test-audit.json`, `lesson-classes.json`); this card follows `tests/surface/test-audit.test.ts`."
forbid: [network, credentials, a change under src, a change or removal of an existing test]
non_goals:
  - "a new property test: this card records what exists; the classes with no property are the input of later cards"
  - "a gate that fails when a later bugfix card merges without a row: R7 prints the gap (see Context, Completeness)"
  - "a generator library or a test framework"
  - "the count 223 or 227 as a fixed number: the candidate's base decides"
  - "a Markdown rendering of the index"
hygiene: "Estimate: 227 rows of one line, 20 class rows, the file frame (about 255 lines of JSON), a test of about 110 lines; 365 lines, no `src/` change; budget 500 leaves room for cards merged before the candidate. A seed of one class per card exists outside the repository tree (see Context); the implementer reads each `root_cause` and corrects the seed."
doc_sync: none
---

# T1-BUG-PROPERTY-INDEX

## Deliverable
One file answers, for every bug this repository has fixed, which class of mistake caused it and whether a property test, a pinned example or no test covers it today.

## Context
The owner's target is a property test for every fixed bug. No list of fixed bugs exists; the registry holds them as merged cards with a `diagnosis:` field. This card writes the list and its checks. It writes no property test.

Four cards fixed a bug issue with no `diagnosis:` field and are rows too: `T0-HOOK-FAIL-CLOSED`, `T0-HOOK-LOAD-FAIL-CLOSED`, `T0-SHIP-MERGE-BLOCKED-WAIT`, `T0-ADOPT-MERGE-STOPPED-GOAL`.

### The file
```json
{
  "classes": [{ "id": "C01", "name": "timeout read as an answer" }],
  "bugs": [
    { "card": "T0-TIMEOUT-PROBES-GH", "causes": [{ "class": "C01", "coverage": "example", "file": "tests/...", "test": "<test name>" }] },
    { "card": "T0-...", "causes": [{ "class": "C06", "coverage": "property", "file": "tests/...", "test": "<test name>", "input": "<the input that failed before the fix>" }] },
    { "card": "T0-...", "causes": [{ "class": "N2", "coverage": "none", "reason": "<why no test can hold it>" }] }
  ],
  "invariants": []
}
```
An `invariants` row: `{ "id": "I1", "statement": "...", "reliesOn": ["src/core/arc.ts:140"], "method": "exhaustive", "domain": "...", "test": "tests/..." }`. Later cards add the rows.

### The twenty classes
| Id | Class |
|---|---|
| C01 | timeout read as an answer |
| C02 | wait with no bound, or a child that outlives its command |
| C03 | record and side effect written in two steps; a failure or a rerun loses, strands, duplicates or skips one |
| C04 | read-modify-write or a second read outside one lock section; stale lock |
| C05 | lease or review-pool slot not renewed, not released, or written by a session that does not own it |
| C06 | text parser reads a malformed or ambiguous input otherwise than its grammar |
| C07 | hook guard reads a command or tool call otherwise than the shell or tool does |
| C08 | outcome class decided from a word or exit code of a whole process output |
| C09 | failure read as absent, empty, default or allowed |
| C10 | path resolved against the wrong base, letter case or root, or a literal where a configured directory applies |
| C11 | child process environment, shell or argv built wrongly |
| C12 | transient refusal treated as final |
| C13 | one fact decided by two rules or two scopes that differ |
| C14 | reachable state with no transition out |
| C15 | attempt, decision or repair-cycle allowance counted wrongly |
| C16 | decision reads a value not bound to the record it decides |
| C17 | command writes for an input it should refuse |
| C18 | directive or error text built from a constant or the configuration, not from the fact it reports |
| N1 | defect in a test |
| N2 | doc, prompt, help text, CI or ignore configuration, release notes, unused code, process rule |

A card whose `root_cause` states two causes gets two causes. C09 is not one read-failure rule: classify each of its cards by what failed to be read.

### Seed
`D:\Projects\AIDLC\_local\four-goals-consensus\agents\bugs\card-class.tsv` gives one class for each of the 223 cards, from one reading of each `root_cause` on 2026-12-10. It is an aid outside the repository tree: the `root_cause` text of each card decides, and the implementer checks every row.

### Completeness
A card gets `status: merged` in a closure commit on main, after its PR merged. A test that fails on a merged card with no row would fail on main, in every worktree, after the merge it should have stopped. R7 prints the gap. A gate before merge (a card check or a review rule) is a separate card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/bug-properties.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass.

## Draft evidence
| Check | Result |
|---|---|
| Cohort on main 8f66b534 | 223 merged cards with `diagnosis:`, plus 4 named cards |
| Seed classification | 223 rows, 20 classes, one label a card (a Claude agent); Codex round 2 corrected C09 |
| Prototype | none: the card adds a data file and its test |
| Found by | Codex round 1 (ledger) and Claude round 1 (classes); combined in round 2 |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |
