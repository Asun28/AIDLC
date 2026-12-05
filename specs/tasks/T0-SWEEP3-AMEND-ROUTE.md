---
id: T0-SWEEP3-AMEND-ROUTE
title: "`routeAmendment` and its two types are removed: only its unit tests called it, and the Q5 row says that no command selects among all five amendment routes"
status: merged
branch: T0-SWEEP3-AMEND-ROUTE
worktree: D:\wt\AIDLC\T0-SWEEP3-AMEND-ROUTE
allow_paths:
  - src/core/amendments.ts
  - tests/core/amendments.test.ts
  - tests/surface/removed-surface.test.ts
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-SWEEP3-AMEND-ROUTE.md
  - specs/tasks/T0-SWEEP3-AMEND-ROUTE.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/core/amendments.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/amendments.ts` shall hold no `routeAmendment`, no `AmendmentRoute`, no `AmendmentRequest` and no amendment route name.
  - R2. `mapRevision` and `droppedCards` shall keep the behaviour of the base.
  - R3. The header comment of `src/core/amendments.ts` shall describe the goal revision mapping only.
  - R4. The Q5 row of `docs/REQUIREMENTS-TRACEABILITY.md` shall equal the row of `## Row text`.
  - R5. `changelog.d/T0-SWEEP3-AMEND-ROUTE.md` shall equal the line of `## Changelog line`.
  - R6. The test `T1-SWEEP2-TEST-ONLY acceptance 4` shall keep every assertion except its `Q5` entry.
  - R7. The status legend of `docs/REQUIREMENTS-TRACEABILITY.md` shall define `partial` with the words of `## Legend text`, which add a part that needs implementation.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, new test `T0-SWEEP3-AMEND-ROUTE acceptance 1`. `routeAmendment` is not in `lib`; `mapRevision` and `droppedCards` are. The text of `src/core/amendments.ts` holds none of `routeAmendment`, `AmendmentRoute`, `AmendmentRequest`, `amend-in-place`, `reconcile-then-amend`, `successor`, `text-only` and `revalidate`. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-SWEEP3-AMEND-ROUTE acceptance 2`. The line of the matrix that starts `| Q5 ` equals the row of `## Row text`. The matrix holds the definition of `## Legend text` and not the definition of the base. `fragmentEntry(root, 'T0-SWEEP3-AMEND-ROUTE')` equals the line of `## Changelog line`. Fails on the base. [R4] [R5] [R7] [dod arm 2]
  - 3. Same file, the test `T1-SWEEP2-TEST-ONLY acceptance 4`. Its `rows` array has no `Q5` entry. Its entries MA3, LC9 and LC4, its loop, and its assertions on row R25-R27, on `src/delivery/ship.ts` and on the CHANGELOG entry have no changed line. [R6] [dod arm 2]
  - 4. `tests/core/amendments.test.ts` keeps the test `Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence` with no changed line. The six tests that call `routeAmendment`, the constant `base` and the fixtures import leave. [R1] [R2] [dod arm 2]
  - 5. RED receipt, raw TAP lines. On the base, items 1 and 2 fail and every other test of the two changed test files passes. [R1] [R4] [R5]
  - 6. Reviewer-verified against the diff. `mapRevision`, `droppedCards` and `RevisionMapping` have no changed line. The type import of `src/core/amendments.ts` names `Goal` alone. The header comment states R3. [R2] [R3]
  - 7. Reviewer-verified against the diff. Each removed test called `routeAmendment` and nothing else of `src/`. No other test assertion changes except the `Q5` entry of item 3. [R1] [R6]
  - 8. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. `tests/surface/doc-claims.test.ts` and `tests/surface/changelog-fragments.test.ts` pass. [R1] [R5] [dod arm 1] [dod arm 2]
depends_on: [T0-SWEEP3-METHODS]
budget: 150
tdd: true
sweep: "Main ea5bc3a8. `routeAmendment` is `src/core/amendments.ts:29-49`; its types `AmendmentRoute` (`:11-16`) and `AmendmentRequest` (`:18-27`) have no other use. `git grep -n -w -E 'routeAmendment|AmendmentRoute|AmendmentRequest' -- src tests templates .claude bin scripts bench evals README.md docs` finds those lines, `tests/core/amendments.test.ts:3` and `:10-42`, `tests/surface/removed-surface.test.ts:104`, `:124`, `docs/REQUIREMENTS-TRACEABILITY.md:72` and `docs/LESSONS.md:23` only. The CHANGELOG assertion at `:124` and the lesson are records and stay unchanged. The five route discriminants are declared and returned at `src/core/amendments.ts:12-48`. Their words also occur elsewhere, for example `text-only` at `src/core/router.ts:28`, `successor` at `src/loop/controller.ts:187` and `revalidate` at `src/core/card-machine.ts:81`. A stale ownership generation is refused at `src/core/card-machine.ts:81` and `src/loop/controller.ts:666`, so that refusal does not depend on the function. The header comment (`:1-8`) describes the routes. The import at `:9` names `Card`, `CardRun` and `Goal`; `droppedCards` (`:61`) uses `Goal`, and only `AmendmentRequest` (`:19-20`) uses `Card` and `CardRun`. Callers of what stays: `src/loop/controller.ts:1061` calls `mapRevision`, and `src/hooks/index.ts:760` calls `droppedCards`. The keep this card reverses: `specs/dead-code-sweep-2.md` R6 and its non-goal on wiring the pure checks, decided by an agent on 2026-10-14 while the owner was away (`intent/dead-code-sweep-2.md`), carried out by card T1-SWEEP2-TEST-ONLY, whose `forbid` names the check and whose test `T1-SWEEP2-TEST-ONLY acceptance 4` (`tests/surface/removed-surface.test.ts:99-126`) pins the Q5 row. Plan text of Q5: `docs/plans/PLAN-aidlc-loop.md:480`. Production records an amendment through `aidlc goal amend` and `aidlc card amend` (`src/cli/main.ts:568`, `:917`); neither calls `routeAmendment`. The router tells a card amendment from a card execution at `src/core/router.ts:126`, and `amendmentRefusal` (`src/loop/card-runner.ts:797-809`) decides on its own whether a card run admits an amendment. The legend at `docs/REQUIREMENTS-TRACEABILITY.md:3` defines `partial` as code that covers part while the rest needs live qualification or a project binding; no test reads that sentence. Besides T1-SWEEP2-TEST-ONLY, two other cards name the function: T1-CARD-CONTRACT-2 (merged, a non-goal) and T1-CARD-CONTRACT (superseded). `routeAmendment` is a runtime export of `src/index.ts`: if card T0-PUBLIC-SURFACE-LIST merges first, `tests/surface/public-surface.txt` lists the name, and this card then needs that file through an owner amendment. Records that name it and stay: `CHANGELOG.md`, `intent/card-continuation.md:62`, `intent/dead-code-sweep-2.md:44`, `specs/dead-code-sweep-2.md:19`, `:80-81`. Tests that read the matrix: `tests/surface/removed-surface.test.ts` and `tests/surface/doc-claims.test.ts:30`. Overlap with active cards: `tests/surface/removed-surface.test.ts` is in T0-SMALL-ISSUES-542-564, T0-SWEEP3-METHODS and T0-SWEEP3-PURE-CHECKS, and `docs/REQUIREMENTS-TRACEABILITY.md` in T0-SWEEP3-PURE-CHECKS; this card integrates serially with each."
forbid: [network, credentials]
non_goals:
  - "wiring an amendment route into `aidlc goal amend`, `aidlc card amend` or the router"
  - "a change to `mapRevision`, `droppedCards`, `RevisionMapping`, the controller or a goal revision record"
  - "a rewrite of the Q5 row beyond the code column and the clause on `routeAmendment`, or of the legend beyond the definition of `partial`"
  - "rows MA3, LC4 and LC9 and their three checks: card T0-SWEEP3-PURE-CHECKS"
  - "`CHANGELOG.md`, the specs, intents and cards that name `routeAmendment`: records of their time"
hygiene: "Authority: the owner's instruction of 2026-12-06 in session (issue 778). The owner chose the scope that removes the four pure checks and was told that it reverses the keep of 2026-10-14 and changes the test that pins the rows. The six removed tests are tests of removed code (precedent: card T1-SWEEP2-TEST-ONLY), not weakened tests; the PR summary says so. Paste the raw TAP lines of the RED run into the Attempt evidence. Write the row and the changelog line with the Edit or Write tool, not through a shell heredoc. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "docs/REQUIREMENTS-TRACEABILITY.md row Q5 and the definition of `partial` in its legend"
---

# T0-SWEEP3-AMEND-ROUTE

## Deliverable
The library loses `routeAmendment` and the two types only it used. The Q5 row of the traceability matrix says that no command selects among all five amendment routes. `mapRevision` and `droppedCards` are unchanged.

## Why
Issue 778, owner instruction of 2026-12-06. `routeAmendment` names five routes for a requirement change. No command ever called it. The sweep of 2026-10-14 kept it and marked the Q5 row `partial`, on an agent's decision while the owner was away. On 2026-12-06 the owner chose to remove it with its tests. The row keeps the status `partial`: the controller still maps a revision with `mapRevision`.

## Row text
The Q5 row, one line:
```
| Q5 amendments | `src/core/amendments.ts` (`mapRevision`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; no command selects among all five amendment routes (card T0-SWEEP3-AMEND-ROUTE removed `routeAmendment`, which the loop never called) |
```

## Legend text
The definition of `partial` in the status legend (`docs/REQUIREMENTS-TRACEABILITY.md:3`) changes from
```
`partial` (code covers part; the rest needs live qualification or a project binding)
```
to
```
`partial` (code covers part; the rest needs implementation, live qualification or a project binding)
```
The base definition names no missing implementation. Rows Q5, MA3, LC4 and LC9 each have a part that no code implements.

## Changelog line
```
- T0-SWEEP3-AMEND-ROUTE: removed `routeAmendment` and its types `AmendmentRoute` and `AmendmentRequest` from the library with their tests; only those tests called the function. This reverses the keep of card T1-SWEEP2-TEST-ONLY, on the owner's instruction of 2026-12-06. The traceability row Q5 now says that no command selects among all five amendment routes, and the legend defines `partial` to include a part that needs implementation. `mapRevision` and `droppedCards` are unchanged, and no command changes.
```

## Header comment
The header of `src/core/amendments.ts` after the change, or text with the same content:
```
/**
 * Goal revisions (plan v5 §5 "Arc selection and live changes", Q5): the cards a revision supersedes or removes, and the
 * cards whose evidence it retains.
 */
```

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/core/amendments.ts`: the function, the two types, the header comment, the import | 54 |
| `tests/core/amendments.test.ts`: six tests, `base`, two import lines | 41 |
| `tests/surface/removed-surface.test.ts`: two tests, the `Q5` entry | 25 |
| `docs/REQUIREMENTS-TRACEABILITY.md`: row Q5 and the legend line | 4 |
| Changelog fragment | 1 |
| Total | 125 |

The budget of 150 leaves 25 lines.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/core/amendments.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every other test that exists on the base passes with no assertion changed except the `Q5` entry of item 3.

## PR summary

### What
`routeAmendment` and its types `AmendmentRoute` and `AmendmentRequest` are removed from the library. Only their unit tests called the function. The traceability row Q5 now says that no command selects among all five amendment routes.

### Why / Intent
Issue 778: on 2026-12-06 the owner asked to remove code that only tests call. This reverses the keep of card T1-SWEEP2-TEST-ONLY of 2026-10-14. The option not taken: wire the routes into `aidlc card amend`; that is a separate feature.

### How / Behaviour
The function, the two types and the route text leave `src/core/amendments.ts`. Its header comment now describes the goal revision mapping only. The type import names `Goal` alone. `mapRevision`, `droppedCards` and `RevisionMapping` keep every line.

### System impact
The library loses one function and two types. A caller outside this repository that used them fails at compile time.
CLI/API/state compatibility: No command, option, exit code, key or record changes. The library API loses `routeAmendment`, `AmendmentRoute` and `AmendmentRequest`.
Performance and resource lifetime: Not applicable: no process, file or loop changes.
Concurrency and locking: Not applicable: no lock changes. The controller and the card machine still refuse a stale ownership generation.

### Security
No trust boundary changes.
Permissions and trust boundaries: Not applicable: the change adds no path and removes a function no command called.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/surface/removed-surface.test.ts` check the exports, the source text, row Q5, the legend and the changelog fragment. The six removed tests in `tests/core/amendments.test.ts` are tests of removed code, not weakened tests. Test `T1-SWEEP2-TEST-ONLY acceptance 4` loses only its `Q5` entry, on the owner's instruction of 2026-12-06 (issue 778).
Failure cases: Acceptance 1 fails when the library exports `routeAmendment` or the source names a route. Acceptance 2 fails on the base row, the base legend or a missing fragment.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change removes code that no production path calls.
Failure and detection: A missed caller fails `npm run typecheck` with a missing-export error.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-SWEEP3-AMEND-ROUTE, goal g-20261205223815-6da824, issue 778.

### Docs
`docs/REQUIREMENTS-TRACEABILITY.md`: row Q5 and the definition of `partial` in the legend. `changelog.d/T0-SWEEP3-AMEND-ROUTE.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main f13c5c9f. Effort: medium, as the directive gave. RED commit 98e416ff holds the two new tests alone.

| Item | Proof | Result |
|---|---|---|
| 1 | test "T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]" | pass |
| 2 | test "T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]" | pass |
| 3 | test "T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]"; the diff removes only its `Q5` entry | pass |
| 4 | test "Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence" in suite "amendments (Q5)" | pass |
| 5 | the complete RED output below (`# tests 22`, `# pass 20`, `# fail 2`): tests 15 and 16 fail, every other test passes | fail as expected |
| 6 | Diff against f13c5c9f: `mapRevision`, `droppedCards` and `RevisionMapping` unchanged; the import names `Goal` alone | reviewer |
| 7 | Diff against f13c5c9f: each removed test called `routeAmendment` only | reviewer |
| 8 | `npm run typecheck` with `check:tree`: tests 193, pass 193, fail 0, skipped 0; DoD tests: tests 24, pass 24, fail 0, skipped 0; exit 0 | pass |

Budget: added plus deleted lines against f13c5c9f outside this file: `src/core/amendments.ts` 50, `amendments.test.ts` 41, `removed-surface.test.ts` 28, `REQUIREMENTS-TRACEABILITY.md` 4, fragment 1. Total 124 against the card's 125.

### RED

Commit 98e416ff. Command, with stdout and stderr redirected to `red-amend-route.tap`:

```powershell
node --test tests/surface/removed-surface.test.ts tests/core/amendments.test.ts
```

The complete content of `red-amend-route.tap`:

```text
TAP version 13
# Subtest: amendments (Q5)
    # Subtest: Q5: an unstarted card is amended in place as a new revision
    ok 1 - Q5: an unstarted card is amended in place as a new revision
      ---
      duration_ms: 4.5069
      type: 'test'
      ...
    # Subtest: Q5: running or reviewed work reconciles its effects first
    ok 2 - Q5: running or reviewed work reconciles its effects first
      ---
      duration_ms: 6.5662
      type: 'test'
      ...
    # Subtest: Q5: merged history is immutable; the new requirement becomes a successor
    ok 3 - Q5: merged history is immutable; the new requirement becomes a successor
      ---
      duration_ms: 0.7758
      type: 'test'
      ...
    # Subtest: Q5: a card-text-only request never authorises code execution
    ok 4 - Q5: a card-text-only request never authorises code execution
      ---
      duration_ms: 0.6328
      type: 'test'
      ...
    # Subtest: Q5: a stale generation or revision dispatch must revalidate before mutating
    ok 5 - Q5: a stale generation or revision dispatch must revalidate before mutating
      ---
      duration_ms: 0.8663
      type: 'test'
      ...
    # Subtest: a PREPARE run with no worktree or PR still counts as unstarted
    ok 6 - a PREPARE run with no worktree or PR still counts as unstarted
      ---
      duration_ms: 0.522
      type: 'test'
      ...
    # Subtest: Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence
    ok 7 - Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence
      ---
      duration_ms: 1.3423
      type: 'test'
      ...
    1..7
ok 1 - amendments (Q5)
  ---
  duration_ms: 16.4377
  type: 'suite'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
ok 2 - T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
  ---
  duration_ms: 0.8568
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
ok 3 - T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
  ---
  duration_ms: 0.7422
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
ok 4 - T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
  ---
  duration_ms: 5.0883
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
ok 5 - T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
  ---
  duration_ms: 2.0848
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
ok 6 - T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
  ---
  duration_ms: 0.3935
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
ok 7 - T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
  ---
  duration_ms: 1.8546
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
ok 8 - T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
  ---
  duration_ms: 0.1537
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
ok 9 - T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
  ---
  duration_ms: 1.0944
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
ok 10 - T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
  ---
  duration_ms: 0.4422
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
ok 11 - T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
  ---
  duration_ms: 1.4564
  type: 'test'
  ...
# Subtest: T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
ok 12 - T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
  ---
  duration_ms: 1.0086
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
ok 13 - T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
  ---
  duration_ms: 0.1591
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
ok 14 - T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
  ---
  duration_ms: 0.2316
  type: 'test'
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
not ok 15 - T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
  ---
  duration_ms: 0.7171
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-AMEND-ROUTE\\tests\\surface\\removed-surface.test.ts:158:1'
  failureType: 'testCodeFailure'
  error: |-
    routeAmendment is not exported
    
    true !== false
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: false
  actual: true
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-AMEND-ROUTE/tests/surface/removed-surface.test.ts:159:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
not ok 16 - T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
  ---
  duration_ms: 0.4912
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-AMEND-ROUTE\\tests\\surface\\removed-surface.test.ts:167:1'
  failureType: 'testCodeFailure'
  error: |-
    row Q5
    + actual - expected
    
    + '| Q5 amendments | `src/core/amendments.ts` (`mapRevision`, `routeAmendment`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; `routeAmendment` exists as a pure function the loop does not call |'
    - '| Q5 amendments | `src/core/amendments.ts` (`mapRevision`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; no command selects among all five amendment routes (card T0-SWEEP3-AMEND-ROUTE removed `routeAmendment`, which the loop never called) |'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: '| Q5 amendments | `src/core/amendments.ts` (`mapRevision`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; no command selects among all five amendment routes (card T0-SWEEP3-AMEND-ROUTE removed `routeAmendment`, which the loop never called) |'
  actual: '| Q5 amendments | `src/core/amendments.ts` (`mapRevision`, `routeAmendment`), `src/loop/controller.ts` (`revision`) | `tests/core/amendments.test.ts` | partial: the controller maps a revision with `mapRevision`; `routeAmendment` exists as a pure function the loop does not call |'
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-AMEND-ROUTE/tests/surface/removed-surface.test.ts:169:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..16
# tests 22
# suites 1
# pass 20
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 517.3172
```

### Guard sweep

This card adds no guard. It removes one function and two types and adds no bound, comparison, filter or early return.
