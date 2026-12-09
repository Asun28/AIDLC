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

## Attempt evidence
| Check | Result |
|---|---|
| Base | origin/main 576ffe1d, merged into the branch before R3 decision 2 (issue 979); first built on a9de99a5. Its closure commit set T0-CARD-RENDER-SCOPE (with `diagnosis:`) to merged, so that card has a row |
| DoD | `npm run typecheck && node --test tests/surface/bug-properties.test.ts`: exit 0; check:tree 269 pass, 0 fail; card test 4 pass, 0 fail |
| Eligible set at the base | 224 merged cards with `diagnosis:` plus the 4 named cards, all merged: 228 ids |
| Indexed set | 228 rows; eligible minus indexed: []; indexed minus eligible: [] (`loadCardRegistry` over specs/tasks against the file) |
| Causes | 320 causes; 51 rows have two or more (T0-AUDIT-FIXES has 14, one for each of its R1 to R14) |
| Coverage | property 3, example 306, none 11 |
| By class (property/example/none) | C01 0/8/0; C02 0/13/0; C03 0/15/0; C04 0/15/0; C05 0/14/0; C06 1/17/0; C07 0/18/0; C08 1/13/0; C09 1/19/0; C10 0/13/0; C11 0/8/0; C12 0/5/0; C13 0/25/0; C14 0/21/0; C15 0/7/0; C16 0/22/0; C17 0/20/0; C18 0/13/0; N1 0/13/8; N2 0/27/3 |
| Row check against the sources | Each `root_cause` was read and classed; the seed was corrected on 5 cards (T0-GOAL-CARD-COUNT C08 to C06+C13, T0-GOAL-CARD-REASON C08 to C13, T0-REPRO-SAME-SHA C17 to C16, T0-REVIEW-VERSION-TITLES N2 to N1, T0-SHIP-CI-WAIT-FAULTS C03 to N1) and split into causes where the text states several. Each cited test was taken from the tests that name the card or that its merge commit added, and read by name against the cause; T0-AUDIT-FIXES causes follow its acceptance items 1 to 14. Acceptance 1 checks that each file exists and holds the named call. The file cites no issue, PR or commit. |
| Property rows | T0-CARD-RENDER-SCOPE: `tests/surface/card-render-lists.test.ts` acceptance 3 generates 6000 seeded lists over 28 characters in every list field; each is refused or reads back equal. T0-EXIT-ZERO-NOT-MERGED-3: `tests/infra/ship.test.ts` enumerates every one-, two- and three-line combination of the sentinel parts plus the empty receipt (over 200) against main's frozen map. T0-HOOK-CONFIG-CLOSED-3: `tests/surface/hooks.test.ts` acceptance 2 enumerates 12 config texts by 17 calls by 2 environments against main's decision. Every other cited test checks pinned inputs and is `example`. |
| Test names | A call whose callee the TypeScript checker resolves to the `it`, `test` or `describe` import of node:test (the default import is `test`); a local function or a shadowing binding of that name is no test; a template with substitutions is named by its source text between the backticks (T0-EVALS-EXIT, T0-HOOK-EXIT-AFTER-LOOKUP, T0-REVIEW-NO-RUN-2, T0-STORE-RENAME-RETRY). |
| R3 decision 1 (block, 12 findings, on 187d3995) | F1: the checker resolves each callee, with fixtures for another module, a non-runner import under a runner name, a local function and a shadowing parameter. F2: acceptance 3 uses a registry of the indexed cards plus one, asserts its diagnostic and prints the real gaps without asserting none; R1 is checked on a synthetic card list. F3, F5, F6, F8 to F11: the causes each `root_cause` states are separate rows (T0-AUDIT-BINDING 2, T0-HOOK-CLASSIFIER-3 3, T0-INCIDENT-INTENT-LEDGER 4, T0-OPS-CWD 2, T0-PROTECT-GIT-SPELLINGS 5, T0-SECRET-PLACEHOLDER-READ 2, T0-SECRET-TOKEN-PATTERNS 2). F4: the reserved-field comments of T0-AUDIT-DOC-TRUTH are `none` (reviewer-verified there; the round-trip test passes without them). F7: the lock-order row cites the parent test. F12: the row cites the acceptance 1 rows that assert `resume.ciWait` is undefined; four pinned results, so `example` |
| R3 decision 2 (block, 6 findings, on 41828f78) | F1, F2, F3: T0-HOOK-CONFIG-CLOSED-3 (unknown hooks keys, a file gone at the read), T0-JOURNAL-READ-ENOENT (the lease listing) and T0-NOTEBOOK-EDIT-GUARDS (matcher, dispatcher, content field, path field) have a cause each. F4: T0-RECLAIM-LEFTOVER-DIR cites the exit-0 rows and is C08. F5: T0-STORE-READ-ENOENT-2 cites the store read test. F6: T0-TAKEOVER-DONE-RACE cites acceptance 1a |
| R3 decision 3 (block, 4 findings, on 4ea5684f) | F1: T0-INIT-CLI-PATH cites the init report and the skill text. F2: T0-SESSION-IDENTITY-3 has causes for the quoted lease file, the recovery text (`none`), card status and the generation precondition. F3: T0-SHIP-CI-WAIT-GUARDS has generation and base causes. F4: T0-TAKEOVER-DONE-RACE has the close order, the goal takeover read and the card takeover read. Same pass: the predecessor defects of T0-DOD-SCAFFOLD-SHELL-4 (N1, N2) and T0-REVIEW-NO-RUN-2 (N1 `none`) have causes |
| Second reading of every row | After decision 2 each of the 228 `root_cause` texts was read again against its causes and tests. Changed beyond the findings: T0-CLOSE-LEFTOVER-DIR (C14 and C08), T0-DOCTOR-PROBE-TIMEOUT (probe and git lookup), T0-DOD-RECEIPT-REQUIRED (blank receipt), T0-EXEC-CMD-ARGV (cites the cmd.exe refusal), T0-EXEC-TREE-KILL (the close wait), T0-HOOK-GIT-ONCE (the lookup directory, C10), T0-MANIFEST-LOCK (the seal count), T0-RELEASE-REPORT-STEP (status and package proof), T0-REVIEW-QUEUE-KEY-2 (the NOTE key), T0-STAGING-LEASE-RELEASE-2 (four causes) |
| RED | 3b6eb5e6 (the test alone): acceptance 1, 3 and 6 fail with ENOENT on docs/reliability/bug-properties.json; acceptance 2 passes, since its fixture is in memory |

### Guard sweep
Each guard of the test was loosened in a copy of the file and the copy was run (tests that failed in brackets).

| Guard | Loosened form | Failing |
|---|---|---|
| G1 a value is not empty | `z.string()` | acceptance 2 |
| G2 a cause list is not empty | no `.min(1)` | acceptance 2 |
| G3, G4, G5 strict row, top level, `none` cause | `z.object` | acceptance 2 each |
| G6 `reliesOn` is not empty | no `.min(1)` | acceptance 6 |
| G7 class enum | `z.string()` | acceptance 2 |
| G8 the twenty classes in order | check removed | acceptance 2 |
| G9 duplicate card, G10 card not eligible | check removed | acceptance 2 each |
| G11 eligible needs `status: merged` | removed | acceptance 3 (synthetic card list) |
| G12 eligible needs `diagnosis:` or a named card | `true` | acceptance 3 |
| G13 the four named cards | removed | acceptance 1, 3, 6 (3 on the synthetic list) |
| G14 the imported name is a runner | any node:test import | acceptance 2 |
| G29 the import is from node:test | any module | acceptance 2 |
| G31 the imported name, not the local alias | the local name | acceptance 2 |
| G28 the binding is an import | `equivalent:` only an import clause has a module specifier; without the check `ts.isStringLiteral` reads the kind of undefined and throws, so no input passes |
| G30 the module specifier is a string literal | `equivalent:` the grammar allows only a string literal there; the check narrows the type |
| G15 `describe`, G16 template names | dropped | acceptance 1, 3, 6 each |
| G17 a backslash in a path | allowed | acceptance 1 |
| G18 an absolute path | `equivalent:` removed from the test; every absolute path fails the `tests/` prefix check first |
| G19 normalised, G20 under `tests/`, G21 `.ts` | removed | acceptance 1 each |
| G22 a `none` cause names no test | lookup kept | acceptance 1, 2, 3, 6 |
| G23 row named by its card, G24 row prefix only under `bugs` | loosened | acceptance 2 each |
| G25 invariant test file, G26 test file, G27 test name | check removed | acceptance 6; 2; 2 |

## PR summary

### What
`docs/reliability/bug-properties.json` lists the 228 bugs this repository fixed, with the class of each cause and the test that covers it today. `tests/surface/bug-properties.test.ts` checks the file.

### Why / Intent
The owner's target is a property test for each fixed bug. No list of fixed bugs existed. This index is the input of the later cards that write property tests.

### How / Behaviour
Each row names a merged card with `diagnosis:`, or one of four named cards. Each cause has one of twenty classes and a coverage: `property`, `example` or `none`. A covered cause names a test file and an `it`, `test` or `describe` call in it. The test reads the file through a strict schema. The TypeScript checker resolves each call: only the node:test import of that name counts. A merged bugfix card with no row passes and is printed as a diagnostic.

### System impact
No source file changes. One data file and one surface test are added; the DoD and CI run the test.

### Security
None: the test reads repository files only.

### Tests and review
Acceptance 1 checks the committed file. Acceptance 2 applies twelve faults and ten guard faults in memory. Acceptance 3 checks the gap diagnostic on a registry of the indexed cards plus one, and the R1 rule on a synthetic card list. Acceptance 6 checks the empty invariants list and its schema.

### Risk
Low. A later rename of a cited test fails acceptance 1 and names the row.

### Ownership
Card T1-BUG-PROPERTY-INDEX.

### Docs
None (`doc_sync: none`).
