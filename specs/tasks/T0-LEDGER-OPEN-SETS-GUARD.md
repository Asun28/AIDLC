---
id: T0-LEDGER-OPEN-SETS-GUARD
title: "The three open-status sites of `src/loop/release-runner.ts` read the ledger constants, and a `check:tree` test refuses either set written inline under `src/`"
status: merged
branch: T0-LEDGER-OPEN-SETS-GUARD
worktree: D:\wt\AIDLC\T0-LEDGER-OPEN-SETS-GUARD
allow_paths:
  - src/loop/release-runner.ts
  - tests/surface/ledger-open-sets.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - specs/tasks/T0-LEDGER-OPEN-SETS-GUARD.md
dod_command: npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/fault-points.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each site of the Sites table shall test an operation status against the constant that the table names, in place of its array literal.
  - R2. WHEN a `.ts` file under `src/` holds a string-literal array with the members of either set, in any order, quotes, spacing or line breaks, other than the declarations in `reconcile.ts`, `tests/surface/ledger-open-sets.test.ts` shall fail and name the file and line.
  - R3. Each site of the Sites table shall give an operation of each status the outcome it gives on the base.
  - R4. The `check:tree` script of `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/ledger-open-sets.test.ts`, which reads `src/` whole.
acceptance:
  - 1. `tests/surface/ledger-open-sets.test.ts`, test 2. The scan of a fixture text with CRLF line ends finds the four-member set out of order, the three-member set over four lines with mixed quotes and a trailing comma, and the three-member set with no spaces, each at the line of its `[`. It does not find `['issued', 'running']`, `['intended', 'issued', 'running']` or a set with a fifth member. [R2] [dod arm 2]
  - 2. In test 3, the scan of every `.ts` file under `src/` finds only the declarations of `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES` in `src/coordination/reconcile.ts`, at their lines. On the base it also finds the three sites of the Sites table, and the RED receipt quotes them. [R1] [R2] [dod arm 2]
  - 3. Guard sweep in the attempt evidence. At `:273` and `:508`, the constant swapped for the other fails the test file that the Sites table names. The swap at `:308` changes no outcome, for the reason the table gives. [R1] [R3]
  - 4. Scan sweep in the attempt evidence. Each loosened scan of the Scan sweep list, run alone, fails test 2. [R2]
  - 5. The other DoD files pass with no line changed. The candidate changes no test file other than `tests/surface/ledger-open-sets.test.ts` and `tests/surface/check-tree.test.ts` (reviewer-verified against the diff). [R3] [dod arm 2]
  - 6. Each changed line under `src/` differs from its base line only by a constant in place of an array literal or an added import name (reviewer-verified against the diff). [R1] [R3]
  - 7. `npm run typecheck` runs the new tests through `check:tree`, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R4] [dod arm 1]
depends_on: [T0-LEDGER-OPEN-SETS, T0-LOOP-DEAD-PARAMS]
budget: 150
tdd: true
sweep: "Main 89c4d2bb. `git grep -n -E \"\\[('(intended|issued|running|UNKNOWN)',? ?)+\\]\" -- src`, then a prototype of the R2 scan over every `.ts` file under `src/`: ten sites on main. T0-LEDGER-OPEN-SETS takes seven (`src/coordination/reconcile.ts:105` and six in `src/loop/card-runner.ts`); on its candidate the scan finds the two declarations and the three sites of the Sites table. The grep also finds three other sets, which the scan does not match: `src/audit/verifier.ts:92` (`intended`, `issued`, `running`), `release-runner.ts:325` (`issued`, `running`) and `:328` (`intended`, `UNKNOWN`). Issue 536 cites fc3b8684; the release-runner lines are unchanged since. T0-LOOP-DEAD-PARAMS (PR 759, main 34eb9b52) changed `release-runner.ts` at `:644` only; every cited line holds at 34eb9b52. Probe of 2026-12-02 on the prototype of T0-LEDGER-OPEN-SETS: the swap at `:273` fails release-lease, at `:508` release-reissue. The swap at `:308` passed release, release-lease and release-reissue there, and also release-publication, release-report-step, health-op, op-clock, ops-cwd and unresolved-narration on 3124f0ff. The scan reads `src/` with the call form of `tests/surface/check-tree.test.ts` test 4, so R4 lists it; the list has 21 files on main, so test 1 says twenty-two. Tests write the four-status set inline at `tests/scenarios/release-lease.test.ts:26` and `tests/scenarios/release-reissue.test.ts:21`; the scan reads `src/` only."
forbid: [network, credentials]
non_goals:
  - "part 2 of issue 536: the strict enumeration of `ReleaseRunner.strictLedger` (`src/loop/release-runner.ts:200-223`) moved into `OperationLedger`"
  - "the sets of one site each (`release-runner.ts:325`, `:328`) and the set of `src/audit/verifier.ts:92`: the scan matches the members of a whole literal, so a subset or superset does not count"
  - "a scan of `tests/`, or of a set built other than as one array literal of string literals: a template literal, a spread, a variable or a comment inside the brackets is not matched"
  - "a changelog fragment: no export, status, refusal text, wait or stop changes"
hygiene: "The scan matches each literal over the whole file text, so a literal split over lines counts, and it gives the line of the `[`. Test 3 compares the complete list of hits with the two declarations at the lines where `reconcile.ts` declares them; there is no exempt list. Guard sweep, each row a pattern edit anchored on text that occurs once, the named file run alone, then restored. Scan sweep, each row alone in a scratch copy of the test, then `--test-name-pattern \"R2: the scan\"`."
doc_sync: none
---

# T0-LEDGER-OPEN-SETS-GUARD

## Deliverable
The three open-status sites of `src/loop/release-runner.ts` read `OPEN_OPERATION_STATUSES` or `OPEN_PAST_INTENT_STATUSES`, and a `check:tree` test fails on either set written inline under `src/`.

## Why
Issue 536, part 1 (audit index 532), second of two cards. T0-LEDGER-OPEN-SETS exports the two sets and changes seven sites. This card changes the last three, so the scan the issue asks for can pass.

## Sites
Line numbers at main 89c4d2bb. T0-LEDGER-OPEN-SETS leaves `release-runner.ts` as it is and moves the `reconcile.ts` lines below `:26` down 5 lines.

| Site | Method | Constant | Test that fails when the other constant is used |
|---|---|---|---|
| `src/loop/release-runner.ts:273` | `releaseLeases` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/release-lease.test.ts` |
| `src/loop/release-runner.ts:308` | `step`, reconcile first | `OPEN_PAST_INTENT_STATUSES` | none: `recordIntent` writes an `intended` record with no `providerOperationId` (`src/coordination/reconcile.ts:61-76`), only `markIssued` and `reconcile` set one, and they set another status; the loop skips a record without one (`release-runner.ts:311`) |
| `src/loop/release-runner.ts:508` | `settleStep` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/release-reissue.test.ts` |

## Scan sweep
Each row loosens the scan in one way, and test 2 fails on it:
- line breaks: `[ \t]*` in place of each `\s*`;
- quotes: single-quoted strings only;
- trailing comma: no optional `,` before `]`;
- order: members compared in order, not as a sorted set.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/loop/release-runner.ts`: three sites and the import | 8 |
| `tests/surface/ledger-open-sets.test.ts`: two imports, the root, the scan, tests 2 and 3 | 31 |
| `package.json` and `tests/surface/check-tree.test.ts` (entry, test 1 title) | 5 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: the attempt line, one text block with the three RED hits and the raw five-line TAP summaries of the RED run and both DoD arms, the acceptance table (10), the sweep table (11), blank lines | 48 |
| Total | 134 |

The rows above the PR summary are the line counts of a prototype on the prototype of T0-LEDGER-OPEN-SETS. It passed `tsc`, `check-tree.test.ts` and the DoD test files. On its base, test 3 failed on the three sites; each loosened scan of the Scan sweep failed test 2. The card sections follow T0-REVIEW-ALLOWANCE-CONST (41 and 63 lines) and T0-STORE-LOCK-SECTION (29 and 33 lines).

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/fault-points.test.ts
```
- Expected exit code: 0
- Assertion: the new tests pass, the typecheck runs them through `check:tree`, and the other files pass with no line changed.

## PR summary

### What
The three open-status checks of `src/loop/release-runner.ts` read `OPEN_OPERATION_STATUSES` or `OPEN_PAST_INTENT_STATUSES`. A `check:tree` test now fails when a `.ts` file under `src/` writes either set inline.

### Why / Intent
Issue 536, part 1, second of two cards. T0-LEDGER-OPEN-SETS (PR 761) exported the sets and changed seven sites. This card changes the last three and adds the scan the issue asks for.

### How / Behaviour
The scan matches each array literal of string literals over the whole file text. The TypeScript parser keeps a match only where an array literal expression starts, and gives its decoded values. The scan compares the sorted values with each set and reports the line of the `[`.
Read `src/loop/release-runner.ts`, then `tests/surface/ledger-open-sets.test.ts`, then `package.json` and `tests/surface/check-tree.test.ts`.

### System impact
No behaviour changes: each site keeps its members.
CLI/API/state compatibility: Not applicable: no command, option, export or stored record changes.
Performance and resource lifetime: `npm run typecheck` reads each `.ts` file under `src/` once more, and parses a file only when the text matches. No process stays open.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no boundary changes.
Untrusted input: Not applicable: the scan reads only repository source files.
Secrets and personal data: Not applicable: none is read or written.
Dependency changes: Not applicable: no package changes. The test imports `typescript`, a devDependency already.

### Tests and review
Test 2 checks the scan on a CRLF fixture: order, quotes, line breaks, spacing, a trailing comma, a subset, a superset and a comma inside a member. Test 2 also checks escaped members, `as const`, a nested array, and a set in a string, a comment or a tuple type. Test 3 scans `src/` and finds only the two declarations.
Failure cases: on the base, test 3 fails on the three sites. Each loosened scan fails test 2.
Evidence and verification limits: the DoD passed on Windows with Node 22.23.1. The full suite and the build run in CI. The diff is 160 added+deleted lines against budget 150 (src 8; test 44 vs 31 estimated; card sections 103 vs 90). After the R3 repairs it is 253.

### Risk
Low. Each changed `src/` line differs only by a constant name or an import name.
Failure and detection: a wrong set at `:273` or `:508` fails the test file that the Sites table names. A new inline set fails test 3 with its file and line.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-LEDGER-OPEN-SETS-GUARD, goal g-20261202104959-63f360, issue 536.

### Docs
Not applicable: the card sets `doc_sync: none`, and no changelog fragment is due (non-goal 4).

## Attempt evidence

Attempt 1. RED commit eea00136, GREEN commit a839514a, base af575e7b. RED, `node --test tests/surface/ledger-open-sets.test.ts` on the base `src/` (test 3 assertion):
```
    +   'src/loop/release-runner.ts:273',
    +   'src/loop/release-runner.ts:308',
    +   'src/loop/release-runner.ts:508'
# tests 3
# pass 2
# fail 1
# skipped 0
# duration_ms 366.3886
```
DoD on the tree of a839514a, exit 0. Arm 1, `npm run typecheck` (check:tree), then arm 2, the six files in one run:
```
# tests 193
# pass 193
# fail 0
# skipped 0
# duration_ms 7887.5963
# tests 111
# pass 108
# fail 0
# skipped 3
# duration_ms 38437.0672
```
Also passed: the 17 other test files that read `package.json` scripts or `release-runner.ts` (236 tests, 0 fail).

Budget: 160 added+deleted lines against budget 150 (src 8; test 44 vs 31 estimated; card sections 103 vs 90); the coordinator accepted it. `git diff --numstat af575e7b a839514a`:
```
1	1	package.json
4	4	src/loop/release-runner.ts
2	1	tests/surface/check-tree.test.ts
44	0	tests/surface/ledger-open-sets.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | test 2 in DoD arm 2 | pass |
| 2 | test 3 in DoD arm 2; fails on the base with the three sites (RED above) | pass |
| 3 | Guard sweep below | pass |
| 4 | Scan sweep below | pass |
| 5 | DoD arm 2; numstat names only the two test files under `tests` | pass |
| 6 | `git diff af575e7b a839514a -- src`: three constant swaps, one import line | reviewer to verify |
| 7 | DoD arm 1 runs tests 2 and 3 and check-tree acceptance 1 and 4 | pass |

Guard sweep: each site's constant swapped for the other, the named file run alone, then restored.

| Site | Swap | File: result |
|---|---|---|
| `:273` | OPERATION to PAST_INTENT | release-lease.test.ts: exit 1, # fail 3 |
| `:508` | OPERATION to PAST_INTENT | release-reissue.test.ts: exit 1, # fail 2 |
| `:308` | PAST_INTENT to OPERATION | equivalent: release, release-lease, release-reissue exit 0; an `intended` record has no `providerOperationId`, and `:311` skips it |

Scan sweep: each row alone in a scratch copy of the test, `--test-name-pattern "R2: the scan"`. The unedited copy passes (# pass 1).

| Loosened scan | Result |
|---|---|
| `[ \t]*` in place of each `\s*` | exit 1, # fail 1 |
| single-quoted strings only | exit 1, # fail 1 |
| no optional `,` before `]` | exit 1, # fail 1 |
| members and sets compared in order, not sorted | exit 1, # fail 1 |
| members joined by commas in place of `JSON.stringify` (attempt 2) | exit 1, # fail 1 |

Attempt 2, R3 F1 (set-member-serialization-collision). Repair commit a278a07a. Both sites of the class, `SETS` and `members`, now compare `JSON.stringify` of the sorted members. RED, the two collision fixtures `g` and `h` added to test 2 before the repair:
```
    +   'f.ts:10',
    +   'f.ts:11'
# tests 3
# pass 2
# fail 1
# skipped 0
# duration_ms 269.1305
```
DoD on the tree of a278a07a, exit 0, arm 1 then arm 2:
```
# tests 193
# pass 193
# fail 0
# skipped 0
# duration_ms 6629.316
# tests 111
# pass 108
# fail 0
# skipped 3
# duration_ms 23880.11
```
Input forms of the repair hunks: a member with a comma that joins to the three-status set (`g`) or the four-status set (`h`), test 2. Members hold no quote or backslash, because `MEMBER` excludes quotes and a backslash is escaped by JSON on both sides. The scan sweep reran on a278a07a with the same results.
Budget after attempt 2: 189 added+deleted lines (code 59: test 46, src 8, lists 5; card sections 130). `git diff --numstat af575e7b a278a07a -- tests` changes only `46	0	tests/surface/ledger-open-sets.test.ts` and `2	1	tests/surface/check-tree.test.ts`.

Attempt 3, R3 F2 (undecoded-status-literals) and F3 (non-array-source-matches). RED commit d4bea6c9, repair commit d225f151. The text scan and its Scan sweep stay. `arrayAt` keeps a match only where the TypeScript parser finds an array literal expression starting at its `[`, and returns the decoded `StringLiteral.text` values. RED, the seven cases of test 2 on the attempt 2 scan, each printed by a scratch copy:
```
# CASE "const i = ['\\\\x69ssued', 'running', 'UNKNOWN'];" expected ["f.ts:1"] actual []
# CASE "const u = ['\\\\u0069ssued', '\\\\u{72}unning', 'UNKNOWN'];" expected ["f.ts:1"] actual []
# CASE "const s = \\"['issued', 'running', 'UNKNOWN']\\";" expected [] actual ["f.ts:1"]
# CASE "// ['issued', 'running', 'UNKNOWN']" expected [] actual ["f.ts:1"]
# CASE "type T = ['issued', 'running', 'UNKNOWN'];" expected [] actual ["f.ts:1"]
# CASE "const k = ['issued', 'running', 'UNKNOWN'] as const;" expected ["f.ts:1"] actual ["f.ts:1"]
# CASE "const n = [\\n  ['intended', 'issued', 'running', 'UNKNOWN'],\\n];" expected ["f.ts:2"] actual ["f.ts:2"]
# tests 3
# pass 2
# fail 1
# skipped 0
# duration_ms 399.853
```
DoD on the tree of d225f151, exit 0, arm 1 then arm 2:
```
# tests 193
# pass 193
# fail 0
# skipped 0
# duration_ms 8082.3048
# tests 111
# pass 108
# fail 0
# skipped 3
# duration_ms 48382.7787
```
Other spellings: hex, `i` and `\u{72}` escapes are cases `i` and `u`. `as const` (`satisfies` and parentheses give the same node) is case `k`, and a nested array is case `n`. A template literal or a spread is outside R2 (not a string literal; non-goal 3), and `ARRAY` does not match it. A text match cannot hide a real set array that starts inside it: a member stops at the next quote, which is the first quote of that array, and a status letter then follows in place of `,` or `]`.
Scan sweep on d225f151, each row alone, control copy # pass 1. The five rows above: exit 1, # fail 1 each. Repair guards:

| Loosened form | Result |
|---|---|
| raw text in place of `StringLiteral.text` (no decoding) | exit 1, # fail 1 |
| no parser filter: members taken from the text match | exit 1, # fail 1 |
| any array literal around the `[`, not one that starts there | exit 1, # fail 1 |
| no `pos` range check in `arrayAt` | equivalent: exit 0; the check only skips subtrees, and `getStart === pos` still selects the same node |

Budget after attempt 3: 253 added+deleted lines (code 83: test 70, src 8, lists 5; card sections 170). Under `tests`, the diff changes only `ledger-open-sets.test.ts` (70 0) and `check-tree.test.ts` (2 1).
