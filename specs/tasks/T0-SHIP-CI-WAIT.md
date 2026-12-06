---
id: T0-SHIP-CI-WAIT
title: "A card run can hold a `ciWait` checkpoint, and `card next` selects WAIT in place of SHIP for one bound to the current candidate; no code creates it yet"
status: merged
branch: T0-SHIP-CI-WAIT
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT
allow_paths:
  - src/core/types.ts
  - src/core/card-machine.ts
  - src/loop/card-runner.ts
  - src/loop/controller.ts
  - tests/core/types.test.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/ci-wait-select.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CI-WAIT.md
  - specs/tasks/T0-SHIP-CI-WAIT.md
dod_command: npm run typecheck && node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `CardRun` (`src/core/types.ts`) shall accept an optional `ciWait` with `pr` (positive integer), `candidateSha`, `candidateDigest` and `base` (non-empty strings) and `ownerGeneration` (non-negative integer), and refuse one that lacks a field or holds another value.
  - R2. When the evidence without `ciWait` selects SHIP, `selectCardState` (`src/core/card-machine.ts`) shall select WAIT for that evidence with `ciWait` set, with a reason that names the CI wait and the PR number.
  - R3. When the evidence without `ciWait` selects a state other than SHIP, `selectCardState` shall return for that evidence with `ciWait` set the decision it returns without it.
  - R4. The card runner (`src/loop/card-runner.ts`) shall give `selectCardState` the stored `ciWait.pr` as `ciWait` evidence exactly when the stored `candidateSha` and `candidateDigest` equal the sha and digest of the run's candidate.
  - R5. When `card next` selects the WAIT of R2, the card runner shall store state WAIT with `ciWait` kept and return a `wait` directive naming the PR, with no ship call, operation record, review request or pool admission.
  - R6. When a `card-result` report patch, bare or under `run`, holds `ciWait`, the controller (`src/loop/controller.ts`) shall refuse it as loop-owned evidence before any write.
  - R7. No code under `src/` shall create or replace a `ciWait` value; a save of a run keeps the stored one.
  - R8. `docs/ARCHITECTURE.md` shall state (a) the CI WAIT rung between BUILD and SHIP; (b) `ciWait` fields and candidate binding in the card-run row; (c) that a raw `card-result` patch cannot set `ciWait`; (d) that no code creates or replaces it.
  - R9. `changelog.d/T0-SHIP-CI-WAIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/types.test.ts`, a new test: a `cardRun()` with a valid `ciWait` parses with it kept, also after a JSON round trip. One row each throws: each of the five fields missing; `pr` 0, 1.5 or `"42"`; `ownerGeneration` -1 or 1.5; an empty `candidateSha`, `candidateDigest` or `base`; `ciWait` null. RED on main. [R1] [dod arm 2]
  - 2. `tests/core/card-machine.test.ts`, a new test: `ev({ candidateReady: true, ciWait: 42 })` selects WAIT with a reason matching `/CI wait/` and `/42/`. RED on main. [R2] [dod arm 2]
  - 3. Same file, a new test: for the evidence of each other outcome (unknown operation, expired grace, terminal, stale ownership, capability blocker, DONE, running operation, CLOSE, deadline reached, review exhausted, repair exhausted, PREPARE, REVIEW_FIX, BUILD, and the final BUILD with `candidateReady` and `buildIncomplete` both false), the decision with `ciWait: 42` deep-equals the decision without it. [R3] [dod arm 2]
  - 4. `tests/scenarios/ci-wait-select.test.ts`: a card built to a ready candidate, then a `ciWait` for PR 42 bound to it stored. `card next` returns `wait` naming PR 42; the `DryRunShipPath` holds no request; the operation ledger and the review queue gain no record; the journal gains one `CARD_STATE` to WAIT and nothing else; the stored run has state WAIT and the stored `ciWait`. A second `card next` returns the same directive and appends no event. RED on main. [R4] [R5] [R7] [dod arm 2]
  - 5. Same file, one row each: a `ciWait` with another `candidateSha` or another `candidateDigest`. `card next` ships as on main: one ship request and a `close` directive. [R4] [dod arm 2]
  - 6. Same file, one row each: a `card-result` report whose data is `{ ciWait }`, `{ run: { ciWait } }` or `{ ciWait: { pr: 0 } }` throws `/raw patch/`, and the card-run file and the journal file are byte-identical before and after. RED on main. [R6] [dod arm 2]
  - 7. `git grep -n ciWait -- src` shows no expression that builds or assigns a `ciWait` value (reviewer-verified against the diff). [R7]
  - 8. Every test of the DoD files that exists on main passes with no line changed, the `ci-timeout` row (STOP) of `tests/scenarios/card-state-stored.test.ts` included. [R3] [R7] [dod arm 2]
  - 9. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) to (d) of R8. [R8]
  - 10. The fragment of R9 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R9] [dod arm 2]
depends_on: []
budget: 145
tdd: true
diagnosis:
  root_cause: "`CardEvidence` (src/core/card-machine.ts:13-46) derives WAIT only from an unknown or running operation (:60-73, :93), and `CardRun` (src/core/types.ts:943) holds no record of a pending CI wait, so a stored WAIT selects SHIP (:126) and runs the whole ship again (owner comment of 2026-12-01 on issue 614)."
  same_class: "The `review-quota` and `record-changed` WAITs (src/loop/card-runner.ts:3675, :3707) are meant to select SHIP next; the `merge-verify` and `operation:` WAITs are held by an UNKNOWN operation."
sweep: "git grep at main ad93bb82. `selectCardState` has one caller, `CardRunner.assess` (card-runner.ts:1219), which also serves the dry assessments at :1117 and :1297; the `act` WAIT case (:1383-1386) saves the selection. Raw patch guard: controller.ts:740, pinned by t0-flow.test.ts:2135-2137. Card-run row of ARCHITECTURE.md:210: loop-evidence-docs.test.ts, templates.test.ts:704 and :771, and journal-owed.test.ts:511-521 (the text right after `the run revision (compare-and-set for snapshot writes), `) pin it. Precedence text: ARCHITECTURE.md:153-165 changes; CLAUDE.md:51-54 and both card-loop.md copies (6493 of 6500 bytes) wait for T0-SHIP-CI-WAIT-ON. The schema is inline: public-surface.txt gains no name."
non_goals:
  - "the resume: `card next` on the WAIT of R2 calls `resumeCi` under a new fenced operation, with the deadline checked before the merge (github-ship.ts:535 merges right after green checks): card T0-SHIP-CI-WAIT-RESUME"
  - "what a stored `ownerGeneration` or `base` other than the run's does: recorded here, not compared; the owner decides it for T0-SHIP-CI-WAIT-RESUME"
  - "the ci-timeout of class unknown that creates `ciWait`, docs/OPERATIONS.md, CLAUDE.md, both card-loop.md copies and the fault-point extension: card T0-SHIP-CI-WAIT-ON, after T0-SHIP-CI-WAIT-RESUME"
  - "a stored `ciWait` that does not parse: the run read fails, as for any malformed field"
  - "the PR view after the merge, the check-run read and the merge-state read of the normal `ship`, which accept a timed-out receipt (noted by the lane of T0-SHIP-CI-RESUME): a follow-up issue"
  - "`card continue`, `card ci-reconcile` and `github.ciTimeoutMs`: unchanged"
hygiene: "Issue 614, owner comment of 2026-12-01: card 2 (the runner side) is split in three to keep each budget at 150 or less; this is the first. The comment's authority binding is read as `ownerGeneration`. The rung comes after the deadline rung, so the selection checks the deadline. verify-card-run-writes: card-runner.ts is in its coverage record (`CardRunner.next`); no write is added, dropped or reordered, so fault-points.test.ts runs unchanged. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile, in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate: src 20, tests 115, docs 6, changelog 1."
doc_sync: docs/ARCHITECTURE.md
---

# T0-SHIP-CI-WAIT

From issue 614.

## Deliverable
A `ciWait` checkpoint bound to the current candidate makes `card next` select WAIT in place of SHIP. No code creates it yet, so the loop behaves as on main.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new schema, selection and `ci-wait-select` tests pass; every other DoD file passes unchanged.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1. Effort: medium, as the directive gave. Card base: origin/main 22244396; the branch merged origin/main ebb3326c (T0-SHIP-CI-MERGE-BY, which changes only `src/delivery/`, `docs/OPERATIONS.md` and `tests/infra/github-ship.test.ts`) before the DoD run.

Sites named by the card, checked on 22244396 (after PRs 818, 822 and 823): `CardEvidence` is at `card-machine.ts:13-46` and the SHIP rung at `:126`, as written. `CardRun` starts at `types.ts:943`, as written. `selectCardState` has one caller, `CardRunner.assess`, now at `card-runner.ts:1219` (as written); the `act` WAIT case is at `:1383-1386` (as written). The raw patch guard is at `controller.ts:740`, and its pin at `t0-flow.test.ts:2135-2137`, as written. The card-run row is `ARCHITECTURE.md:210`, and the precedence list `:153-165`, as written. No site moved.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/types.test.ts`, describe "types: the ciWait checkpoint of a card run (T0-SHIP-CI-WAIT acceptance 1)": "a valid ciWait is kept, also after a JSON round trip" and 14 refusal rows (each field missing, `pr` 0, 1.5, `"42"`, `ownerGeneration` -1, 1.5, empty `candidateSha`, `candidateDigest`, `base`, null); RED on main (15 of 15 fail, receipt below) | pass |
| 2 | `tests/core/card-machine.test.ts`, "acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR": state WAIT, reason `/CI wait/` and `/42/`, `admitMutations` false (added by the guard sweep, G4); RED on main | pass |
| 3 | Same file, 15 rows "acceptance 3: the <outcome> decision is the same with a CI wait": each row first asserts the state its evidence selects without `ciWait`, then deep-equals the decision with `ciWait: 42` to it; every row except the final BUILD also sets `candidateReady: true` | pass (also on main) |
| 4 | `tests/scenarios/ci-wait-select.test.ts`, "acceptance 4": `wait` whose `on` matches `/\bPR 42\b/`; no ship request, and the files under the operation ledger and the review queue directories equal their content before, after each of the two calls; journal slice `[['CARD_STATE', 'BUILD', 'WAIT']]`; stored state WAIT with the stored `ciWait`; the second `card next` returns a deep-equal directive and appends no event; RED on main | pass |
| 5 | Same file, "acceptance 5: a ciWait bound to another candidateSha" and "... another candidateDigest": one ship request and a `close` directive | pass (also on main) |
| 6 | Same file, three rows "acceptance 6: a card-result report of `{ ciWait }`, `{ run: { ciWait } }`, `{ ciWait: { pr: 0 } }`": throws `/raw patch/`; the card-run file and the journal file are byte-identical before and after; RED on main (3 of 3 fail) | pass |
| 7 | `git grep -n ciWait -- src` (output below): a schema field, an evidence field and its read, the selection rung, and the controller refusal list; no expression builds or assigns a `ciWait` value | reviewer |
| 8 | DoD run below: every DoD file passes; `git diff 22244396 -- tests/` adds the three new blocks and changes no existing line | pass |
| 9 | `docs/ARCHITECTURE.md`: (a) precedence item 11, the CI WAIT between BUILD (10) and SHIP (now 12); (b) and (c) and (d) the card-run row, after `journalOwed`: the fields, the candidate binding, the refused raw patch, and no code that creates or replaces it | reviewer |
| 10 | `changelog.d/T0-SHIP-CI-WAIT.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |

Budget (added plus deleted outside the card file, `git diff --numstat` against the merge base 22244396 before the merge of main): `card-machine.ts` 5, `types.ts` 2, `card-runner.ts` 2, `controller.ts` 2, `ARCHITECTURE.md` 5, changelog 1, `types.test.ts` 17, `card-machine.test.ts` 29, `ci-wait-select.test.ts` 80: 143 of 145.

verify-card-run-writes: `CardRunner.next` is covered. The change adds, drops and reorders no card-run write or journal append: the WAIT branch is the existing `act` WAIT case. `tests/scenarios/fault-points.test.ts` passes unchanged in the DoD run.

`git grep -n ciWait -- src`:
```
src/core/card-machine.ts:47:  ciWait?: number;
src/core/card-machine.ts:128:  if (ev.candidateReady && ev.ciWait !== undefined) return { state: 'WAIT', reason: `CI wait on PR ${ev.ciWait}: the checks of the current candidate are pending`, admitMutations: false };
src/core/types.ts:1009:  ciWait: z.object({ pr: z.number().int().positive(), candidateSha: z.string().min(1), candidateDigest: z.string().min(1), base: z.string().min(1), ownerGeneration: z.number().int().nonnegative() }).optional(),
src/loop/card-runner.ts:1219:      ciWait: run.ciWait && run.ciWait.candidateSha === run.candidate?.sha && run.ciWait.candidateDigest === run.candidate?.digest ? run.ciWait.pr : undefined,
src/loop/controller.ts:740:        for (const owned of ['closure', 'mergeVerified', 'ownerGeneration', 'followupIssue', 'followupNote', 'followupPending', 'ciWait']) {
```

### Guard sweep

Each mutant is one pattern edit whose anchor occurs exactly once (checked before the edit). The named row ran alone (`--test-name-pattern`) against the mutant, and the file was restored from the bytes read before the edit. Script: a scratch file outside the worktree. All 26 mutants were caught. G4 survived the first sweep, aimed at a row that never reaches the rung; acceptance 2 then gained the `admitMutations` assertion, and the second sweep below caught it.

The guards and their sweep rows: the schema constraints (S1 to S15), the rung condition `ev.candidateReady && ev.ciWait !== undefined` (G1, G2), the rung position after the deadline and allowance rungs (G3), the rung's `admitMutations: false` (G4), the candidate binding in `assess` (G5, G6), the `run.ciWait &&` presence check (G7), the evidence value (G8), and the controller refusal entry (G9 to G11). No guard is recorded as equivalent.

```
S1 pr positive dropped | src/core/types.ts | row "a ciWait pr 0 is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait pr 0 is refused [R1]
S2 pr int dropped | src/core/types.ts | row "a ciWait pr 1.5 is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait pr 1.5 is refused [R1]
S3 pr coerced | src/core/types.ts | row "a ciWait pr "42" is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait pr "42" is refused [R1]
S4 ownerGeneration nonnegative dropped | src/core/types.ts | row "a ciWait ownerGeneration -1 is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait ownerGeneration -1 is refused [R1]
S5 ownerGeneration int dropped | src/core/types.ts | row "a ciWait ownerGeneration 1.5 is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait ownerGeneration 1.5 is refused [R1]
S6 candidateSha min dropped | src/core/types.ts | row "a ciWait an empty candidateSha is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait an empty candidateSha is refused [R1]
S7 candidateDigest min dropped | src/core/types.ts | row "a ciWait an empty candidateDigest is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait an empty candidateDigest is refused [R1]
S8 base min dropped | src/core/types.ts | row "a ciWait an empty base is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait an empty base is refused [R1]
S9 nullable | src/core/types.ts | row "a ciWait null is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait null is refused [R1]
S10 pr optional | src/core/types.ts | row "a ciWait without pr is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait without pr is refused [R1]
S11 candidateSha optional | src/core/types.ts | row "a ciWait without candidateSha is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait without candidateSha is refused [R1]
S12 candidateDigest optional | src/core/types.ts | row "a ciWait without candidateDigest is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait without candidateDigest is refused [R1]
S13 base optional | src/core/types.ts | row "a ciWait without base is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait without base is refused [R1]
S14 ownerGeneration optional | src/core/types.ts | row "a ciWait without ownerGeneration is refused" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a ciWait without ownerGeneration is refused [R1]
S15 ciWait not kept (passthrough lost) | src/core/types.ts | row "a valid ciWait is kept" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - a valid ciWait is kept, also after a JSON round trip [R1]
G1 candidateReady dropped from the rung | src/core/card-machine.ts | row "acceptance 3: the final BUILD decision" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 3: the final BUILD decision is the same with a CI wait [R3]
G2 ciWait test dropped from the rung | src/core/card-machine.ts | row "ordering: PREPARE before REVIEW-FIX" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - ordering: PREPARE before REVIEW-FIX before BUILD before SHIP ; not ok 1 - card state precedence (Q8 / Q18)
G3 rung moved above rung 1 | src/core/card-machine.ts | row "acceptance 3: the expired grace decision" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 3: the expired grace decision is the same with a CI wait [R3]
G4 rung admits mutations | src/core/card-machine.ts | row "acceptance 2: a ready candidate with a CI wait" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
G5 sha binding dropped | src/loop/card-runner.ts | row "acceptance 5: a ciWait bound to another candidateSha" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
G6 digest binding dropped | src/loop/card-runner.ts | row "acceptance 5: a ciWait bound to another candidateDigest" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
G7 ciWait presence check dropped | src/loop/card-runner.ts | row "acceptance 5: a ciWait bound to another candidateSha" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
G8 evidence not passed | src/loop/card-runner.ts | row "acceptance 4" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 4: card next on a ciWait bound to the candidate returns wait naming the PR and ships nothing [R4] [R5] [R7]
G9 controller refusal dropped | src/loop/controller.ts | row "acceptance 6: a card-result report of { ciWait } is" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
G10 controller refusal dropped (run form) | src/loop/controller.ts | row "acceptance 6: a card-result report of { run: { ciWait } }" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
G11 controller refusal dropped (pr 0 form) | src/loop/controller.ts | row "acceptance 6: a card-result report of { ciWait: { pr: 0 } }" | exit 1 tests 1 pass 0 fail 1 | not ok 1 - acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
```

### RED receipt

RED commit 2e3d1e32 (the final test text; src as on 22244396). Command, with TEMP and TMP in a scratch directory outside the user profile: `node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts`. Exit 1: 73 tests, 53 pass, 20 fail. The 20 failures are the 15 rows of item 1, item 2, item 4 and the three rows of item 6. The failure reasons: item 1 rows find no `ciWait` kept or no exception; item 2 gets SHIP; item 4 gets `close` (the run shipped); item 6 rows find no exception. An earlier RED run on commit 9ed8a662, before the tests were compacted to the budget, had the same 20 failures. Complete TAP output:

```
TAP version 13
# Subtest: card state precedence (Q8 / Q18)
    # Subtest: Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
    ok 1 - Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
      ---
      duration_ms: 1.136
      type: 'test'
      ...
    # Subtest: Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
    ok 2 - Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
      ---
      duration_ms: 0.7405
      type: 'test'
      ...
    # Subtest: a recorded terminal reason is returned as STOP before any other evidence
    ok 3 - a recorded terminal reason is returned as STOP before any other evidence
      ---
      duration_ms: 0.1459
      type: 'test'
      ...
    # Subtest: Q23: a stale ownership generation stops with STOP/ownership
    ok 4 - Q23: a stale ownership generation stops with STOP/ownership
      ---
      duration_ms: 0.1755
      type: 'test'
      ...
    # Subtest: a capability blocker stops the branch (not globally)
    ok 5 - a capability blocker stops the branch (not globally)
      ---
      duration_ms: 0.1339
      type: 'test'
      ...
    # Subtest: Q8: merge verified plus complete closure is DONE with no new work
    ok 6 - Q8: merge verified plus complete closure is DONE with no new work
      ---
      duration_ms: 0.1056
      type: 'test'
      ...
    # Subtest: a known running operation is WAIT (attach), not a duplicate dispatch
    ok 7 - a known running operation is WAIT (attach), not a duplicate dispatch
      ---
      duration_ms: 0.1765
      type: 'test'
      ...
    # Subtest: Q8: merged but closure incomplete selects CLOSE regardless of card status text
    ok 8 - Q8: merged but closure incomplete selects CLOSE regardless of card status text
      ---
      duration_ms: 0.1913
      type: 'test'
      ...
    # Subtest: Q8: the admission deadline stops new planned work (grace does not admit)
    ok 9 - Q8: the admission deadline stops new planned work (grace does not admit)
      ---
      duration_ms: 0.2904
      type: 'test'
      ...
    # Subtest: Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
    ok 10 - Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
      ---
      duration_ms: 0.4655
      type: 'test'
      ...
    # Subtest: ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
    ok 11 - ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
      ---
      duration_ms: 0.2348
      type: 'test'
      ...
    1..11
ok 1 - card state precedence (Q8 / Q18)
  ---
  duration_ms: 4.9504
  type: 'suite'
  ...
# Subtest: the CI wait checkpoint (T0-SHIP-CI-WAIT)
    # Subtest: acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
    not ok 1 - acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
      ---
      duration_ms: 1.0504
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\card-machine.test.ts:107:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        
        'SHIP' !== 'WAIT'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'WAIT'
      actual: 'SHIP'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/card-machine.test.ts:109:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 3: the unknown operation decision is the same with a CI wait [R3]
    ok 2 - acceptance 3: the unknown operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.114
      type: 'test'
      ...
    # Subtest: acceptance 3: the expired grace decision is the same with a CI wait [R3]
    ok 3 - acceptance 3: the expired grace decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0991
      type: 'test'
      ...
    # Subtest: acceptance 3: the terminal decision is the same with a CI wait [R3]
    ok 4 - acceptance 3: the terminal decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1739
      type: 'test'
      ...
    # Subtest: acceptance 3: the stale ownership decision is the same with a CI wait [R3]
    ok 5 - acceptance 3: the stale ownership decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1573
      type: 'test'
      ...
    # Subtest: acceptance 3: the capability blocker decision is the same with a CI wait [R3]
    ok 6 - acceptance 3: the capability blocker decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.132
      type: 'test'
      ...
    # Subtest: acceptance 3: the DONE decision is the same with a CI wait [R3]
    ok 7 - acceptance 3: the DONE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.089
      type: 'test'
      ...
    # Subtest: acceptance 3: the running operation decision is the same with a CI wait [R3]
    ok 8 - acceptance 3: the running operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1028
      type: 'test'
      ...
    # Subtest: acceptance 3: the CLOSE decision is the same with a CI wait [R3]
    ok 9 - acceptance 3: the CLOSE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1291
      type: 'test'
      ...
    # Subtest: acceptance 3: the deadline reached decision is the same with a CI wait [R3]
    ok 10 - acceptance 3: the deadline reached decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0829
      type: 'test'
      ...
    # Subtest: acceptance 3: the review exhausted decision is the same with a CI wait [R3]
    ok 11 - acceptance 3: the review exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0705
      type: 'test'
      ...
    # Subtest: acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
    ok 12 - acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.076
      type: 'test'
      ...
    # Subtest: acceptance 3: the PREPARE decision is the same with a CI wait [R3]
    ok 13 - acceptance 3: the PREPARE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0538
      type: 'test'
      ...
    # Subtest: acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
    ok 14 - acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0585
      type: 'test'
      ...
    # Subtest: acceptance 3: the BUILD decision is the same with a CI wait [R3]
    ok 15 - acceptance 3: the BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0561
      type: 'test'
      ...
    # Subtest: acceptance 3: the final BUILD decision is the same with a CI wait [R3]
    ok 16 - acceptance 3: the final BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0584
      type: 'test'
      ...
    1..16
not ok 2 - the CI wait checkpoint (T0-SHIP-CI-WAIT)
  ---
  duration_ms: 2.9398
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\card-machine.test.ts:106:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: types: primitives
    # Subtest: IsoTimestamp accepts toISOString output and rejects offsets / prose
    ok 1 - IsoTimestamp accepts toISOString output and rejects offsets / prose
      ---
      duration_ms: 1.4997
      type: 'test'
      ...
    # Subtest: CardId enforces the scaffold regex (case-sensitive)
    ok 2 - CardId enforces the scaffold regex (case-sensitive)
      ---
      duration_ms: 0.5896
      type: 'test'
      ...
    # Subtest: addMs / minIso are pure on ISO strings
    ok 3 - addMs / minIso are pure on ISO strings
      ---
      duration_ms: 0.2697
      type: 'test'
      ...
    # Subtest: limits are the plan v5 values
    ok 4 - limits are the plan v5 values
      ---
      duration_ms: 2.2387
      type: 'test'
      ...
    1..4
ok 3 - types: primitives
  ---
  duration_ms: 6.0345
  type: 'suite'
  ...
# Subtest: types: schema round-trips
    # Subtest: Card applies defaults and round-trips
    ok 1 - Card applies defaults and round-trips
      ---
      duration_ms: 5.2624
      type: 'test'
      ...
    # Subtest: Card refuses empty allow_paths and bad status
    ok 2 - Card refuses empty allow_paths and bad status
      ---
      duration_ms: 0.6512
      type: 'test'
      ...
    # Subtest: R1/R2: RoutingResult defaults skills and Goal carries an optional intentRef
    ok 3 - R1/R2: RoutingResult defaults skills and Goal carries an optional intentRef
      ---
      duration_ms: 11.2215
      type: 'test'
      ...
    # Subtest: CardRun prefaults review / ci / closure sub-records
    ok 4 - CardRun prefaults review / ci / closure sub-records
      ---
      duration_ms: 6.2675
      type: 'test'
      ...
    # Subtest: T1-REVIEW-COVERAGE acceptance 3: Verdict carries an optional bounded coverage list and parses documents written without one
    ok 5 - T1-REVIEW-COVERAGE acceptance 3: Verdict carries an optional bounded coverage list and parses documents written without one
      ---
      duration_ms: 2.1282
      type: 'test'
      ...
    # Subtest: T1-REVIEW-COVERAGE acceptance 5: a pre-review round carries the optional round coverage and rounds written before it parse unchanged
    ok 6 - T1-REVIEW-COVERAGE acceptance 5: a pre-review round carries the optional round coverage and rounds written before it parse unchanged
      ---
      duration_ms: 2.0407
      type: 'test'
      ...
    # Subtest: ReviewLedger / CiLedger parse from empty objects
    ok 7 - ReviewLedger / CiLedger parse from empty objects
      ---
      duration_ms: 0.2631
      type: 'test'
      ...
    # Subtest: Goal prefaults counters and defaults the runtime fields
    ok 8 - Goal prefaults counters and defaults the runtime fields
      ---
      duration_ms: 1.0133
      type: 'test'
      ...
    # Subtest: T1-SWEEP2-FLAGS acceptance 2: a goal record with the dropped counters parses, and its counters keep only planningInvocations and integrationRepairCycles [R2]
    ok 9 - T1-SWEEP2-FLAGS acceptance 2: a goal record with the dropped counters parses, and its counters keep only planningInvocations and integrationRepairCycles [R2]
      ---
      duration_ms: 0.7747
      type: 'test'
      ...
    # Subtest: Goal refuses a maxWorkers above the cap of two and an empty revision list
    ok 10 - Goal refuses a maxWorkers above the cap of two and an empty revision list
      ---
      duration_ms: 1.8334
      type: 'test'
      ...
    # Subtest: Goal stages must name every delivery target (not_requested is explicit)
    ok 11 - Goal stages must name every delivery target (not_requested is explicit)
      ---
      duration_ms: 0.3442
      type: 'test'
      ...
    # Subtest: ReleaseAttempt defaults disposition pending and empty steps
    ok 12 - ReleaseAttempt defaults disposition pending and empty steps
      ---
      duration_ms: 1.941
      type: 'test'
      ...
    # Subtest: StopRecord defaults unresolvedOperations
    ok 13 - StopRecord defaults unresolvedOperations
      ---
      duration_ms: 0.6303
      type: 'test'
      ...
    1..13
ok 4 - types: schema round-trips
  ---
  duration_ms: 35.2474
  type: 'suite'
  ...
# Subtest: types: ReviewInvocation effort (T1-OPUS55-R3 acceptance 4)
    # Subtest: a record with effort parses and keeps the level [R3]
    ok 1 - a record with effort parses and keeps the level [R3]
      ---
      duration_ms: 1.312
      type: 'test'
      ...
    # Subtest: a record written before the field parses unchanged, with no effort [R3]
    ok 2 - a record written before the field parses unchanged, with no effort [R3]
      ---
      duration_ms: 0.1287
      type: 'test'
      ...
    1..2
ok 5 - types: ReviewInvocation effort (T1-OPUS55-R3 acceptance 4)
  ---
  duration_ms: 1.5643
  type: 'suite'
  ...
# Subtest: types: ReviewFinding class (T1-REVIEW-CLASS-SWEEP acceptance 3)
    # Subtest: a finding written before the class field parses with no class; a well-formed class is kept and a malformed one fails the parse [R10]
    ok 1 - a finding written before the class field parses with no class; a well-formed class is kept and a malformed one fails the parse [R10]
      ---
      duration_ms: 1.2421
      type: 'test'
      ...
    1..1
ok 6 - types: ReviewFinding class (T1-REVIEW-CLASS-SWEEP acceptance 3)
  ---
  duration_ms: 1.3111
  type: 'suite'
  ...
# Subtest: types: ReviewEffortLevel (T1-OPUS55-R3-2 acceptance 10)
    # Subtest: the R3 levels are the effort levels without low [R1]
    ok 1 - the R3 levels are the effort levels without low [R1]
      ---
      duration_ms: 0.1366
      type: 'test'
      ...
    1..1
ok 7 - types: ReviewEffortLevel (T1-OPUS55-R3-2 acceptance 10)
  ---
  duration_ms: 0.1907
  type: 'suite'
  ...
# Subtest: types: fields kept for compatibility (T0-AUDIT-DOC-TRUTH)
    # Subtest: a release attempt, a goal role profile and a stop record keep the reserved values through parse, JSON and parse [R4] [R6]
    ok 1 - a release attempt, a goal role profile and a stop record keep the reserved values through parse, JSON and parse [R4] [R6]
      ---
      duration_ms: 1.6144
      type: 'test'
      ...
    # Subtest: a card run without cardRevision or goalGeneration, or with one that is not a non-negative integer, is refused [R5]
    ok 2 - a card run without cardRevision or goalGeneration, or with one that is not a non-negative integer, is refused [R5]
      ---
      duration_ms: 0.9855
      type: 'test'
      ...
    1..2
ok 8 - types: fields kept for compatibility (T0-AUDIT-DOC-TRUTH)
  ---
  duration_ms: 2.6818
  type: 'suite'
  ...
# Subtest: types: the followups closure step (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 4)
    # Subtest: a run without a closure record has the step open, a stored closure without the key has it done, and a stored value is kept [R1]
    ok 1 - a run without a closure record has the step open, a stored closure without the key has it done, and a stored value is kept [R1]
      ---
      duration_ms: 0.8631
      type: 'test'
      ...
    # Subtest: followupIssue, followupNote and followupPending are optional, and a value of another form fails the parse [R2]
    ok 2 - followupIssue, followupNote and followupPending are optional, and a value of another form fails the parse [R2]
      ---
      duration_ms: 2.2641
      type: 'test'
      ...
    1..2
ok 9 - types: the followups closure step (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 4)
  ---
  duration_ms: 3.2211
  type: 'suite'
  ...
# Subtest: types: the ciWait checkpoint of a card run (T0-SHIP-CI-WAIT acceptance 1)
    # Subtest: a valid ciWait is kept, also after a JSON round trip [R1]
    not ok 1 - a valid ciWait is kept, also after a JSON round trip [R1]
      ---
      duration_ms: 1.5175
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:278:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + undefined
        - {
        -   base: 'main',
        -   candidateDigest: 'sha256:d42',
        -   candidateSha: 'c0ffee42',
        -   ownerGeneration: 3,
        -   pr: 42
        - }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        pr: 42
        candidateSha: 'c0ffee42'
        candidateDigest: 'sha256:d42'
        base: 'main'
        ownerGeneration: 3
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:280:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: a ciWait without pr is refused [R1]
    not ok 2 - a ciWait without pr is refused [R1]
      ---
      duration_ms: 0.3695
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait without candidateSha is refused [R1]
    not ok 3 - a ciWait without candidateSha is refused [R1]
      ---
      duration_ms: 0.1699
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait without candidateDigest is refused [R1]
    not ok 4 - a ciWait without candidateDigest is refused [R1]
      ---
      duration_ms: 0.142
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait without base is refused [R1]
    not ok 5 - a ciWait without base is refused [R1]
      ---
      duration_ms: 0.1393
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait without ownerGeneration is refused [R1]
    not ok 6 - a ciWait without ownerGeneration is refused [R1]
      ---
      duration_ms: 0.1245
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait pr 0 is refused [R1]
    not ok 7 - a ciWait pr 0 is refused [R1]
      ---
      duration_ms: 0.1286
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait pr 1.5 is refused [R1]
    not ok 8 - a ciWait pr 1.5 is refused [R1]
      ---
      duration_ms: 0.1114
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait pr "42" is refused [R1]
    not ok 9 - a ciWait pr "42" is refused [R1]
      ---
      duration_ms: 0.354
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait ownerGeneration -1 is refused [R1]
    not ok 10 - a ciWait ownerGeneration -1 is refused [R1]
      ---
      duration_ms: 0.224
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait ownerGeneration 1.5 is refused [R1]
    not ok 11 - a ciWait ownerGeneration 1.5 is refused [R1]
      ---
      duration_ms: 0.1414
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait an empty candidateSha is refused [R1]
    not ok 12 - a ciWait an empty candidateSha is refused [R1]
      ---
      duration_ms: 0.1205
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait an empty candidateDigest is refused [R1]
    not ok 13 - a ciWait an empty candidateDigest is refused [R1]
      ---
      duration_ms: 0.1277
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait an empty base is refused [R1]
    not ok 14 - a ciWait an empty base is refused [R1]
      ---
      duration_ms: 0.1172
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a ciWait null is refused [R1]
    not ok 15 - a ciWait null is refused [R1]
      ---
      duration_ms: 0.1124
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:290:40'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/core/types.test.ts:290:94)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..15
not ok 10 - types: the ciWait checkpoint of a card run (T0-SHIP-CI-WAIT acceptance 1)
  ---
  duration_ms: 4.3109
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\core\\types.test.ts:276:1'
  failureType: 'subtestsFailed'
  error: '15 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: acceptance 4: card next on a ciWait bound to the candidate returns wait naming the PR and ships nothing [R4] [R5] [R7]
not ok 11 - acceptance 4: card next on a ciWait bound to the candidate returns wait naming the PR and ships nothing [R4] [R5] [R7]
  ---
  duration_ms: 6341.3387
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\scenarios\\ci-wait-select.test.ts:41:1'
  failureType: 'testCodeFailure'
  error: |-
    no ship request, and no record in the operation ledger or the review queue
    + actual - expected
    
      [
    +   [
    +     {
    +       base: 'main',
    +       candidateSha: 'sha-t1-a',
    +       cardId: 'T1-A',
    +       mode: 'remote',
    +       skipRed: false,
    +       timeoutMs: 3600000
    +     }
    +   ],
    +   {
    +     'op-20260911000000-f649e4db.json': '{\n' +
    +       '  "candidateDigest": "sha-t1-a",\n' +
    +       '  "cardId": "T1-A",\n' +
    +       '  "effects": [\n' +
    +       '    "push",\n' +
    +       '    "pr",\n' +
    +       '    "review",\n' +
    +       '    "ci",\n' +
    +       '    "merge"\n' +
    +       '  ],\n' +
    +       '  "evidenceRef": "ship-op-20260911000000-f649e4db",\n' +
    +       '  "externallyVisible": true,\n' +
    +       '  "finishedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "goalId": "g-20260911000000-6b7041",\n' +
    +       '  "id": "op-20260911000000-f649e4db",\n' +
    +       '  "intentRecordedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "issuedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "kind": "merge",\n' +
    +       '  "ownerGeneration": 0,\n' +
    +       '  "status": "succeeded",\n' +
    +       '  "target": "main",\n' +
    +       '  "timeoutMs": 3600000\n' +
    +       '}\n'
    +   },
    +   {
    +     '215575baee4f64c1.json': '{\n' +
    +       '  "attempts": 1,\n' +
    +       '  "base": "main",\n' +
    +       '  "candidateDigest": "sha-t1-a",\n' +
    +       '  "deadline": "2026-09-11T03:00:00.000Z",\n' +
    +       '  "enqueuedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "finishedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "key": "d:\\\\tmp\\\\aidlc-ciwait\\\\aidlc-scn-pjeivt|sha-t1-a|main|review-v1|codex-review",\n' +
    +       '  "policyVersion": "review-v1",\n' +
    +       '  "pool": "default",\n' +
    +       '  "repository": "D:\\\\tmp\\\\aidlc-ciwait\\\\aidlc-scn-PjEIVt",\n' +
    +       '  "requesters": [\n' +
    +       '    "g-20260911000000-6b7041:T1-A"\n' +
    +       '  ],\n' +
    +       '  "reviewer": "codex-review",\n' +
    +       '  "seq": 0,\n' +
    +       '  "slotOwner": {\n' +
    +       '    "host": "h",\n' +
    +       '    "pid": 1,\n' +
    +       '    "processStart": "2026-09-11T00:00:00.000Z",\n' +
    +       '    "session": "win-A"\n' +
    +       '  },\n' +
    +       '  "startedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "state": "completed",\n' +
    +       '  "verdictRef": "no-verdict"\n' +
    +       '}\n',
    +     '_pool-37a8eec1ce19687d.json': '{\n' +
    +       '  "active": [],\n' +
    +       '  "maxConcurrent": 1,\n' +
    +       '  "nextSeq": 1,\n' +
    +       '  "pool": "default",\n' +
    +       '  "updatedAt": "2026-09-11T00:00:00.000Z",\n' +
    +       '  "usageKnown": false\n' +
    +       '}\n'
    +   }
    -   [],
    -   {},
    -   {}
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
    1:
    2:
  actual:
    0:
      0:
        cardId: 'T1-A'
        base: 'main'
        mode: 'remote'
        skipRed: false
        timeoutMs: 3600000
        candidateSha: 'sha-t1-a'
    1:
      op-20260911000000-f649e4db.json: |-
        {
          "candidateDigest": "sha-t1-a",
          "cardId": "T1-A",
          "effects": [
            "push",
            "pr",
            "review",
            "ci",
            "merge"
          ],
          "evidenceRef": "ship-op-20260911000000-f649e4db",
          "externallyVisible": true,
          "finishedAt": "2026-09-11T00:00:00.000Z",
          "goalId": "g-20260911000000-6b7041",
          "id": "op-20260911000000-f649e4db",
          "intentRecordedAt": "2026-09-11T00:00:00.000Z",
          "issuedAt": "2026-09-11T00:00:00.000Z",
          "kind": "merge",
          "ownerGeneration": 0,
          "status": "succeeded",
          "target": "main",
          "timeoutMs": 3600000
        }
        
    2:
      215575baee4f64c1.json: |-
        {
          "attempts": 1,
          "base": "main",
          "candidateDigest": "sha-t1-a",
          "deadline": "2026-09-11T03:00:00.000Z",
          "enqueuedAt": "2026-09-11T00:00:00.000Z",
          "finishedAt": "2026-09-11T00:00:00.000Z",
          "key": "d:\\tmp\\aidlc-ciwait\\aidlc-scn-pjeivt|sha-t1-a|main|review-v1|codex-review",
          "policyVersion": "review-v1",
          "pool": "default",
          "repository": "D:\\tmp\\aidlc-ciwait\\aidlc-scn-PjEIVt",
          "requesters": [
            "g-20260911000000-6b7041:T1-A"
          ],
          "reviewer": "codex-review",
          "seq": 0,
          "slotOwner": {
            "host": "h",
            "pid": 1,
            "processStart": "2026-09-11T00:00:00.000Z",
            "session": "win-A"
          },
          "startedAt": "2026-09-11T00:00:00.000Z",
          "state": "completed",
          "verdictRef": "no-verdict"
        }
        
      _pool-37a8eec1ce19687d.json: |-
        {
          "active": [],
          "maxConcurrent": 1,
          "nextSeq": 1,
          "pool": "default",
          "updatedAt": "2026-09-11T00:00:00.000Z",
          "usageKnown": false
        }
        
  operator: 'deepStrictEqual'
  stack: |-
    quiet (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:45:32)
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:47:5
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:32:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:42:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
ok 12 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
  ---
  duration_ms: 6092.7433
  type: 'test'
  ...
# Subtest: acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
ok 13 - acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
  ---
  duration_ms: 4700.8941
  type: 'test'
  ...
# Subtest: acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
not ok 14 - acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 2163.8979
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\scenarios\\ci-wait-select.test.ts:72:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  operator: 'throws'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:76:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:32:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:73:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
not ok 15 - acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 1938.6662
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\scenarios\\ci-wait-select.test.ts:72:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  operator: 'throws'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:76:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:32:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:73:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
not ok 16 - acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 1944.0091
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT\\tests\\scenarios\\ci-wait-select.test.ts:72:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  operator: 'throws'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:76:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:32:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT/tests/scenarios/ci-wait-select.test.ts:73:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..16
# tests 73
# suites 10
# pass 53
# fail 20
# cancelled 0
# skipped 0
# todo 0
# duration_ms 23677.2704
```

### DoD run

Commit ae9b5805 (the implementation commit 364d0ade with origin/main ebb3326c merged; the card file differs from the candidate only by these evidence sections). TEMP and TMP in a scratch directory outside the user profile. The run took 1488 s on a loaded Windows host (the other lane ran at the same time), above the 540 s DoD check of `card attempt`. Command:

```
npm run typecheck && node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```

Raw output lines: the npm and tsc lines, the summary of `check:tree` (run by `typecheck`), every top-level test line of the DoD files, the summary, and the exit line the wrapper printed:

```

> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit && npm run check:tree


> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/goal-update.test.ts tests/infra/update-json.test.ts tests/surface/check-tree.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-size.test.ts tests/surface/continue-act-checks.test.ts tests/surface/convention-checks.test.ts tests/surface/fix-task-path.test.ts tests/surface/harness-deps.test.ts tests/surface/layers.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/ledger-open-sets.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/path-match-core.test.ts tests/surface/prose.test.ts tests/surface/public-surface.test.ts tests/surface/read-error-code-once.test.ts tests/surface/readme.test.ts tests/surface/review-allowance-literals.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/test-audit.test.ts tests/surface/test-git-helper.test.ts tests/surface/test-temp.test.ts

# tests 209
# suites 34
# pass 209
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13829.6295
ok 1 - card state precedence (Q8 / Q18)
ok 2 - the CI wait checkpoint (T0-SHIP-CI-WAIT)
ok 3 - types: primitives
ok 4 - types: schema round-trips
ok 5 - types: ReviewInvocation effort (T1-OPUS55-R3 acceptance 4)
ok 6 - types: ReviewFinding class (T1-REVIEW-CLASS-SWEEP acceptance 3)
ok 7 - types: ReviewEffortLevel (T1-OPUS55-R3-2 acceptance 10)
ok 8 - types: fields kept for compatibility (T0-AUDIT-DOC-TRUTH)
ok 9 - types: the followups closure step (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 4)
ok 10 - types: the ciWait checkpoint of a card run (T0-SHIP-CI-WAIT acceptance 1)
ok 11 - 1 [R1] [R2] [R4] [R6] BUILD with an attempt running: next and recordAttempt of every outcome refuse with one message, write nothing and renew no lease; two changed fields in contract order
ok 12 - 2 [R4] REVIEW_FIX after an R3 block: next refuses, the attempts are as they were and nothing is written
ok 13 - 3 [R3] [R4] SHIP: next, formalReview and preReview refuse before any reservation, request, reviewer or ship, and write nothing
ok 14 - 4 [R1] [R2] [R3] [R4] [R7] where amendCard refuses, the gate refuses all the same and the restored card text is the way on
ok 15 - 5 [R1] no contract, mergeVerified or DONE: next and recordAttempt do what they do for the unchanged card, and with no contract an attempt is recorded
ok 16 - 6 [R2] [R3] [R4] PREPARE, WAIT and STOP return as for the unchanged card; the reviews keep their own refusal of a stopped run and of no reviewer
ok 17 - 6 [R4] R3 decision 1 F1: an operation or a worktree that changes during next leaves the selection the gate judged, which next executes
ok 18 - 7 [R7] after the amendment or with the card text restored the refused calls proceed
ok 19 - 8 [R6] aidlc card next exits 1 with the message on standard error and writes nothing
ok 20 - 9 [R4] [R5] an amendment recorded during the call, which holds the card it read before, refuses the selection, the reservation or the ship
ok 21 - T0-CARD-STATE-OWED acceptance 1: an extension landing before the time stop is saved refuses the save as stale and leaves no SHIP to STOP CARD_STATE (issue 502 case 1) [R1] [R2]
ok 22 - T0-CARD-STATE-OWED acceptance 2: two card next calls on one read journal one SHIP to STOP CARD_STATE, from the save that lands (issue 502 case 2) [R1] [R2]
ok 23 - T0-CARD-STATE-OWED acceptance 3: a lost CARD_STATE append after the stop landed stays owed and the next card next appends it once, completed [R3]
ok 24 - T0-CARD-STATE-OWED acceptance 4: the ownership-stop reconciliation journals STOP to CLOSE only after the write that stores CLOSE, and none when that write is refused [R1] [R2]
ok 25 - T0-CARD-STATE-OWED R3 decision 1 F1, issue 511 (card T0-CARD-STATE-STORED R5): a ship whose result is written outside the dispatch save (merged) journals no BUILD to SHIP and one CARD_STATE per stored change, after the ship's intent [R5]
ok 26 - T0-CARD-STATE-OWED R3 decision 1 F1, issue 511 (card T0-CARD-STATE-STORED R5): a ship whose result is written outside the dispatch save (auth-failed) journals no BUILD to SHIP and one CARD_STATE per stored change, after the ship's intent [R5]
ok 27 - T0-CARD-STATE-OWED R3 decision 1 F3: an owed CARD_STATE is not recovered by a card next under another session live lease [R4]
ok 28 - T0-CARD-STATE-STORED acceptance 1: a ship (merged) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
ok 29 - T0-CARD-STATE-STORED acceptance 1: a ship (auth-failed) journals the state each of its writes stored, after that write, and no SHIP the record never held [R1] [R2] [R5]
ok 30 - T0-CARD-STATE-STORED acceptance 2: a refused first ship write (the WAIT of an unreconciled CI rerun) leaves no CARD_STATE; the next card next journals one for its landed write [R2] [R3]
ok 31 - T0-CARD-STATE-STORED acceptance 3, expired lease: PREPARE stores STOP and journals one CARD_STATE to STOP with the stop detail, none to PREPARE [R2] [R5]
ok 32 - T0-CARD-STATE-STORED acceptance 3, attach: a PREPARE that attaches an existing worktree stores BUILD and journals one CARD_STATE to BUILD, none to PREPARE [R2] [R5]
ok 33 - T0-CARD-STATE-STORED acceptance 3, start: a PREPARE that starts a worktree from a run stored in BUILD journals one CARD_STATE to PREPARE [R2] [R5]
ok 34 - T0-CARD-STATE-STORED acceptance 4: a one-shot CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
ok 35 - T0-CARD-STATE-STORED acceptance 4: a persistent CARD_STATE append fault after the merged ship result landed: card next returns CLOSE, settles the ship, leaves the event owed and undelivered, and the next card next appends it once, completed [R4]
ok 36 - T0-CARD-STATE-STORED R3 decision 4: a transient CI failure with structured evidence, shipped from a record stored in BUILD, persists one rerun and journals one BUILD to SHIP with the selection reason [R2] [R5]
ok 37 - T0-CARD-STATE-STORED R3 decisions 2 and 3: from a record stored in BUILD or SHIP, every ship outcome journals each stored change with the selection reason for the selected SHIP and the reason of the directive it leads to for any other state, and no second CLOSE to DONE [R2] [R5]
ok 38 - T0-CARD-STATE-STORED R3 decision 2: a merged ship whose closure is already complete journals one CLOSE to DONE, from close, not a second one from the DONE write [R5]
ok 39 - acceptance 4: card next on a ciWait bound to the candidate returns wait naming the PR and ships nothing [R4] [R5] [R7]
ok 40 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
ok 41 - acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
ok 42 - acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
ok 43 - acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
ok 44 - acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
ok 45 - fault-point check: each card-run write and journal append of six commands fails in turn (T1-VERIFY-FAULT-POINTS)
ok 46 - fault-point check: the pending record of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 11)
ok 47 - T0-JOURNAL-FAULT-EVENTS: covered decision events follow their record write and reach the journal once
ok 48 - acceptance 12: a recovered attempt counts at startedAt in the terminal accounting
ok 49 - T0-JOURNAL-FAULT-EVENTS doc text [acceptance 8]
ok 50 - Q1/Q8/Q10/Q15: a T0 card flows PREPARE -> BUILD -> SHIP -> CLOSE -> DONE and the goal finishes development-only
ok 51 - Q1: driveCardToDone helper reproduces the flow for reuse by other scenarios
ok 52 - owner heartbeat: a BUILD longer than the lease TTL still ships, and a same-owner ownership stop is revalidated; a foreign lease still stops
ok 53 - WAIT resumes: a goal polled while its only card was running parks in WAIT and still reaches verify-arc once the card closes
ok 54 - pre-review gate: a block returns to BUILD as a counted repair, a pass opens the ship, an R3 block restarts the cycle, and exhaustion is STOP/review unless onExhausted is ship
ok 55 - formal review (R3) command: R2 pass first, then a review directive; a block is REVIEW_FIX and restarts the pre-review cycle; retry and quota hold never decide; a pass opens the ship
ok 56 - formal review guards: an advisory block proceeds, a hold blocks the command, a stale sha never passes, and a third decision is refused
ok 57 - review panel: perspectives run concurrently in R2 and R3, any block blocks the round, a pass needs every angle, a stale binding from one angle voids the panel, and one R3 panel is one decision
ok 58 - R4: a merge conflict at ship returns the card to BUILD naming merge-conflicts, clears the DoD receipt and reopens the episode; the repaired candidate ships
ok 59 - R4: a merge failure without a conflict is still a tool stop, and a red-missing return also reopens the episode
ok 60 - R3: a bugfix goal names diagnose on the build directive even without a card diagnosis
ok 61 - R3: the build directive names tdd, and diagnose as well on a card that carries a diagnosis
ok 62 - R3: an incident goal names diagnose on the build directive
ok 63 - R3: every repair path returns a build directive that names the skills: scope-blocked and budget-over (episode reopened with a counted failure), CI code defect, and a pending pre-review block
ok 64 - R4: conflict detection needs an affirmative diagnostic: a card whose id contains the word conflict and a policy refusal still stop
ok 65 - R4: the pending conflict repair is persisted: a second next() before the repair still names merge-conflicts, and a recorded attempt clears it
ok 66 - R4: a conflict after the escalated success is repaired at the escalated effort; the review budget paid for the block
ok 67 - R4: a resume line quoting the git message is not a conflict; a real diagnostic on its own line is
ok 68 - R4: a conflict after two failures with progress and a success is admitted as the escalated attempt, not refused
ok 69 - R4: a conflict reported after the card deadline stops with reason time instead of reopening BUILD
ok 70 - R4: a RED receipt the ship path rejected is never reloaded from the scaffold worktree; a fresh receipt is
ok 71 - R3/acceptance 7: BUILD skills follow the finalized size: an explicit T0-bugfix card route names diagnose without a bugfix kind or a card diagnosis
ok 72 - R11: an R3 command block on the escalated success reopens the episode and the repair runs at the escalated effort
ok 73 - T1-REVIEW-FINDINGS: an R2 block records findings, the unchanged candidate is refused until every finding is disputed, the next prompt carries the notes, a re-raise reopens the finding, and a deadlock is named in the residual and in the stop
ok 74 - T1-REVIEW-FINDINGS: an R3 block on the same candidate is re-decided only when every finding is disputed, the pre-review pass stays valid across cycles, the R3 prompt carries the findings, and the second block names the contested finding
ok 75 - T1-REVIEW-FINDINGS: accept withdraws a dispute, the finding stays open and undisputable until a re-raise, and the repaired candidate resolves it
ok 76 - T1-REVIEW-FINDINGS: a routed skip is not a decision on the findings: an open formal finding stays open while the ship proceeds
ok 77 - T1-REVIEW-FINDINGS acceptance 5: a finding that reached two non-acceptance rounds in R2 is named as a deadlock in the STOP detail of the R3 second block
ok 78 - T1-REVIEW-FINDINGS-2: review r3 on exhausted R2 rounds journals the residual hand-off once, the gate does not add a second, and a cited advisory block guards the unchanged candidate like a blocking one
ok 79 - T1-REVIEW-FINDINGS-2: findRun resolves an existing card run without creating one, and asks for the goal when the card runs in several goals
ok 80 - T1-REVIEW-FINDINGS-2 acceptance 4: the DoD receipt restored for a disputed block is dropped by a later check failure, so the next directive is the repair, never a review
ok 81 - T1-REVIEW-FINDINGS-2 acceptance 7: a write computed from a stale read never drops a round, a decision or a hand-off another window recorded: it is refused
ok 82 - T1-REVIEW-FINDINGS-2 R3 decision 1: a single-angle panel names its angle on axis-only findings too
ok 83 - T1-REVIEW-FINDINGS-2 R3 decision 1: the review checkout is probed for uncommitted changes right before dispatch, whatever the recorded candidate says
ok 84 - T1-REVIEW-FINDINGS-2 R3 decision 1: R2 and R3 re-check the same-candidate rule on the record locked at reservation; a refused R3 reservation frees its pool slot
ok 85 - T1-REVIEW-FINDINGS-2 R3 decision 1: a failed attempt drops the retained receipt, a foreign session cannot reserve a round, and a run stopped meanwhile records no finding and keeps no reservation
ok 86 - T1-REVIEW-FINDINGS-2 R3 decision 1: a result for a superseded candidate is history only, an abandoned reservation cannot complete, and a long review renews the lease before the fence
ok 87 - T1-REVIEW-FINDINGS-2 R3 decision 1: the gate abandons a round only when it is still pending under the lock; a decided round is kept and drives the directive
ok 88 - T1-REVIEW-FINDINGS-2 R3 decision 1: the R3 counters and the action are computed from the ledger locked at completion, never from a ledger read before it
ok 89 - T1-EFF-R3-PROGRESS, R3 decision 1 F1: a decision that re-raises a held finding stops the card even when a newer candidate supersedes its commit
ok 90 - T1-EFF-R3-PROGRESS-2 (R3 decision 2 of T1-EFF-R3-PROGRESS, F3): the findings a re-raise repeats are fixed at dispatch, so a change to the live finding history while the decision runs does not change the outcome
ok 91 - T0-R3-STOP-DISPUTED acceptance 4: an undisputed finding R3 raised reaches the next decision even after an R2 pass resolved it, and its re-raise returns the card to REVIEW_FIX
ok 92 - T1-EFF-R3-PROGRESS-2 R3 decision 1 (F2): without gateRequired a re-raised standards-only finding never stops the card; a new spec finding gets its repair round
ok 93 - T1-EFF-R3-PROGRESS, R3 decision 1 F2: repeat detection uses the decision number the reviewer was dispatched with, so a concurrent completion cannot turn a held re-raise into a repair round
ok 94 - R5: PREPARE carries the count and the most recent lessons from docs/LESSONS.md
ok 95 - R6: closure.lessons is never set by a raw card patch, a stale goal snapshot cannot record a disposition, and overlapping closers are serialised by the lessons lock
ok 96 - R6: a replacement session reclaims the card lease in CLOSE once the old lease expired and no delivery operation is unresolved, then records the disposition
ok 97 - T1-REVIEW-FINDINGS-2 R2 cycle 1 round 2: a candidate recorded between the first read and the reservation refuses the round and the decision; nothing is reserved for the replaced candidate
ok 98 - T1-REVIEW-FINDINGS-3 acceptance 11: one pre-review round and one formal review in flight per card, whatever the candidate; pending decisions count toward the allowance
ok 99 - T1-REVIEW-FINDINGS-3 acceptance 12: a failed attempt clears the active receipt, the checkout is re-probed at dispatch, and a pass after a block on the same candidate is not a pending block
ok 100 - T1-REVIEW-FINDINGS-3 R3 decision 1: a stop persisted before the gate reloads the run is honoured before any further write or external dispatch
ok 101 - T1-REVIEW-FINDINGS-3 R3 decision 1: a formal result whose commit lost the card-run lock is committed later from its retained verdict under the same invocation, without a second dispatch
ok 102 - T1-REVIEW-FINDINGS-3 R2 cycle 1 round 1: a formal dispatch that fails never leaves its reservation in flight, even when the release itself is refused; the next review r3 continues without a stuck reservation
ok 103 - T1-REVIEW-FINDINGS-3 R2 cycle 1 round 2: a retained formal result is committed whatever the current candidate (history for a replaced one), and a retained quota hold is committed as a hold
ok 104 - T1-REVIEW-FINDINGS-4 acceptance 15: a formal result is recovered only from its complete envelope, the recovery settles the pool request, a retention failure after the reviewer ran is charged as a no-verdict, and a pre-dispatch failure is released
ok 105 - T1-REVIEW-FINDINGS-4 acceptance 15: a second completion of an already-decided invocation removes nothing; the gate recomputes the candidate after its reload
ok 106 - T1-REVIEW-FINDINGS-4 R3 decision 1: an envelope is recovered only when complete and bound to its reservation, its outcome is authoritative, its hold keeps the recorded deadline, and a reservation with no artefact at all expires into a charged no-verdict
ok 107 - T1-REVIEW-FINDINGS-4 R3 decision 1: the gate re-validates after the hand-off reload, and the canonical verdict file is repaired from the envelope before the ship
ok 108 - T1-REVIEW-FINDINGS-4 R2 cycle 1 round 1: the envelope carries the verdict it decided on, so the recovery never reads the sidecar; a decided envelope without its verdict is incomplete
ok 109 - T1-REVIEW-FINDINGS-4 R2 cycle 1 round 2: a failed dispatch always releases what it can and rethrows its own error; a round or decision it could not release is dropped by the next command, never charged
ok 110 - T1-REVIEW-FINDINGS-4 R3 decision 2 (finding 4): the locked re-read before the ship dispatch recomputes the review cycle and the pre-review eligibility; a cycle advanced meanwhile refuses the dispatch
ok 111 - T1-REVIEW-FINDINGS-4 R3 decision 2 (finding 5): a release computed from a failed dispatch removes only a reservation still pending on the locked record; a decision another window committed under that invocation stays, and only a released reservation is journaled
ok 112 - T1-REVIEW-FINDINGS-4 R3 decision 2 (finding 11): an advisory block is a publishable decision too; its canonical document is repaired before the ship like a pass
ok 113 - T1-REVIEW-FINDINGS-4 R3 decision 2 (findings 6, 12, 13, 14): a retained result settles the pool request under the envelope queue sequence or the reservation own key, is recovered before the stop guard as evidence only, and finishes an unfinished hold
ok 114 - T1-REVIEW-FINDINGS-4 R3 decision 2 (finding 15): a dispatch that fails before any receipt cancels its pool request before it releases the reservation; a refused cancellation keeps the reservation and its marker as the recoverable state, and the next command cancels the request from the marker before it dispatches
ok 115 - T1-REVIEW-INPUTS acceptance 1: a committed diff above the stage cap is refused by review pre and review r3 before any dispatch: no round, decision, receipt, pool request or journal event
ok 116 - T1-REVIEW-INPUTS acceptance 2-4: every round and decision records the policy hash and names it in the prompt with the rule files the candidate changes; a later round receives the delta and marks a finding outside it as a first-round miss; the unchanged candidate gets the no-change note; tagged reasons are advisory and the pre-review notes reach R3
ok 117 - T1-REVIEW-INPUTS R3 decision 1 (F5, F6): review r3 checks the diff cap before the exhausted hand-off, so a refused review leaves no hand-off and no event; the hand-off recorded later carries the hash of the round it hands on
ok 118 - T1-REVIEW-INPUTS R3 decision 1 (F6, F7): a ship-path decision records the policy_hash its verdict document names, and a ship-path block carried only by tagged reasons is a pass with the notes: no block consumed, the notes handed back with the ship refusal
ok 119 - T1-REVIEW-INPUTS R3 decision 1 (F9): a result envelope whose policy hash contradicts the reservation is not that reservation's; an envelope naming none recovers under the reserved hash
ok 120 - T1-REVIEW-INPUTS R3 decision 2 (F5 re-raised): the hand-off is recorded only after the last cap check; a decision landing during the hand-off write refuses in the reservation lock, and the delta the refused review then recollects is capped before any hand-off
ok 121 - T1-REVIEW-INPUTS R3 decision 2 (F6 re-raised, F10): a ship-path decision whose document names no policy_hash is bound to the policy in force at dispatch, and its findings are marked against the delta since the formal stage last reviewed candidate: on the identical sha every new finding is a first-round miss
ok 122 - T1-REVIEW-INVARIANTS acceptance 3: the lessons of the main checkout reach every R2 angle and the R3 prompt, read with the other prompt inputs before the dispatch writes anything
ok 123 - T1-REVIEW-COVERAGE acceptance 5: in shadow the decided round, its journal event, its round document and the R2 summary carry the coverage join, and the round decides exactly as the same round with coverage off
ok 124 - T0-WORKTREE-ROOT-DEFAULT: an empty worktreeRoot places a dry-run PREPARE under <platform root>/<checkout name>/<card>, and creates nothing there
ok 125 - T1-REVIEW-LOOP-GUARDS acceptance 1: a success attempt on a tdd card without a RED receipt is refused and records nothing; with the receipt, on a tdd: false card, or on a run that holds one it is accepted
ok 126 - T0-QUOTA-FALSE-HOLD acceptance 3: a ship receipt that exits 0 with no verdict and a quota word on stdout is a no-verdict that takes the retry; on stderr, or on stdout of a non-zero exit, it is a quota hold
ok 127 - T0-SHIP-QUOTA-WAIT-3 acceptance 1: a review-no-verdict ship result that exits 0 with 429 Too Many Requests on stderr waits on review-quota, is not STOP, spends no retry or decision and journals REVIEW_HOLD
ok 128 - T0-SHIP-QUOTA-RESET (issue 54): a ship-path quota wait names the later reset the review pool already keeps, not now + 15 minutes, with pollSeconds rounded up
ok 129 - T0-SHIP-QUOTA-RESET: docs/OPERATIONS.md and the CHANGELOG Unreleased section state that a quota wait names the pool reset
ok 130 - T0-SHIP-QUOTA-WAIT-3 acceptance 2: once the hold has passed, card next issues the ship again for the same candidate and a merge closes the card; before that it ships nothing
ok 131 - T0-SHIP-QUOTA-WAIT-3 acceptance 3: a review-no-verdict ship result that exits 0 without a quota message on stderr still takes the single retry, then STOP/review
ok 132 - T0-SHIP-QUOTA-WAIT-3 acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state that a ship-path quota hold is WAIT on review-quota
ok 133 - T0-R2-ANSWER-MARKER acceptance 4: a pre-review round with the answer marker configured reads every angle after the marker and passes; without it the same output is a no-verdict round, and R3 ignores the setting
ok 134 - T0-SHIP-HOLD-OUTCOME acceptance 1: a merged ship whose receipt exits 0 with 429 Too Many Requests on stderr closes the card, completes its pool request, sets no pool resetAt and journals no REVIEW_HOLD; a second card in the pool then ships, also after 15 minutes
ok 135 - T0-SHIP-HOLD-OUTCOME acceptance 2: a ci-red ship whose CI log names API rate limit exceeded completes its pool request, sets no pool resetAt and journals no REVIEW_HOLD
ok 136 - T0-SHIP-HOLD-OUTCOME R1: a ship that timed out with a quota message on its receipt marks its pool request lost, not held
ok 137 - T0-SHIP-HOLD-OUTCOME acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state that only a review-no-verdict ship outcome holds the review pool
ok 138 - T0-BASE-SYNC-CHANGELOG acceptance 3: a CHANGELOG base-sync merge is a new candidate: BUILD with the merge-conflict repair and no receipt, then a fresh R2 and R3; with both R3 decisions used the gate stops for review instead of shipping
ok 139 - T0-SHIP-REPAIR-ATTEMPT acceptance 2: dod-failed, verify-failed, scope-blocked and budget-over count the attempt that bound the candidate as failed and reopen the episode; the repair is recorded and ships
ok 140 - T0-SHIP-REPAIR-ATTEMPT acceptance 2: a repair already running when the ship fails is the attempt the build directive names, and its success is recorded
ok 141 - T0-SHIP-REPAIR-ATTEMPT acceptance 3: repeated ship failures follow the ladder: three without progress stop, with progress the escalation is the fourth and last, and card next returns the stop, never a fifth build
ok 142 - T0-SHIP-REPAIR-ATTEMPT acceptance 3: a ship failure that returns after the card deadline admits no escalation: the third failure with progress stops the card
ok 143 - T0-SHIP-REPAIR-ATTEMPT acceptance 5: docs/OPERATIONS.md and the CHANGELOG Unreleased section state which ship failures count and that they reopen the episode
ok 144 - T0-SHIP-REPAIR-ATTEMPT acceptance 4: every build directive a ship outcome returns admits the success recorded right after it; a base-sync conflict and a rejected RED receipt count no failure, and a review block spends no attempt
ok 145 - T0-RUNNING-REPAIR-STOP acceptance 2: a repair running when a ship failure stops the ladder cannot be recorded over the stop; the card stays in STOP
ok 146 - T0-RUNNING-REPAIR-STOP acceptance 3: a running repair the ladder promotes to the escalation is journaled as escalated, after the refuted attempt
ok 147 - T0-RUNNING-REPAIR-STOP acceptance 3: a ship failure whose step keeps the running repair at its effort journals no start
ok 148 - T0-RUNNING-REPAIR-STOP acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the running repair rules
ok 149 - T0-SHIP-NOTHING-REFUTED acceptance 1: a ship failure that refutes no recorded success says it counts no attempt and names the attempt the next build names; a refuted success keeps the counted sentence
ok 150 - T0-SHIP-NOTHING-REFUTED acceptance 2: with a not-counted attempt before the refuted success, the ship failure names the ladder attempt 2, the one the next build names, not the record count plus one
ok 151 - T0-SHIP-NOTHING-REFUTED acceptance 3: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the no-refutation narration and the ladder attempt number
ok 152 - T1-AUDIT-FACTS-2 acceptance 1: a merge verified on the GitHub ship path journals the PR head, the merge commit, its tree and the PR number from gh and git, never from the ship output [R1]
ok 153 - T1-AUDIT-FACTS-2 acceptance 1: a verified merge whose facts cannot all be read journals its one result without them and enters CLOSE, with no wait, second result or pending record [R1]
ok 154 - T0-SHIP-CALL-RETRY acceptance 5: a GitHub ship whose first fetch, listing, push and view after the merge each fail once closes the card with one merge result [R1]
ok 155 - T0-TOOL-STOP-TEXT (issue 85 item 2): an unclassified ship outcome stops with the replacement path as its next action and the resume marker as a labelled diagnostic, and card next returns the same stop [R1] [R2] [R3]
ok 156 - T0-TOOL-STOP-TEXT: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the tool stop text [R4]
ok 157 - T0-PROBE-STOP-TEXT (issue 111): a worktree probe that fails at PREPARE is a tool stop that names the git error and the replacement path, never card next, and card next returns the same stop [R1] [R2]
ok 158 - T0-PROBE-STOP-TEXT (issue 111): a run that already records a candidate (a takeover without a worktree, say) names the replacement that carries it [R2]
ok 159 - T0-PROBE-STOP-TEXT (issue 111): an ownership stop from the same worktree check keeps its own next action [R2]
ok 160 - T0-PROBE-STOP-TEXT: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the probe stop [R3]
ok 161 - T1-CHANGELOG-FRAGMENTS acceptance 1 - every file in changelog.d is the README or a well-formed fragment of a registered card
ok 162 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses each malformed name and text and passes the two entry forms
ok 163 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses a nested or empty qualifier and blank text, and reports a text problem after the registry problem
ok 164 - T1-CHANGELOG-FRAGMENTS acceptance 3 - the fragment of this card holds its entry
ok 165 - CHANGELOG.md carries the entry under Unreleased, above the 0.2.0 section
ok 166 - OPERATIONS.md carries the loop-run DoD paragraph after the DoD receipt paragraph
ok 167 - ARCHITECTURE.md names the DoD run record in the card-run row
ok 168 - both implementer agents run a successful attempt with the 10-minute shell timeout
ok 169 - templates (Q14 packaging)
ok 170 - T1-EFF-AGENTS-DOD: agent model and effort, the implementer effort rule, targeted DoD
ok 171 - T1-VERIFY-SKILL: the verify-card-run-writes skill, the card-loop rule for project verify skills and their docs
ok 172 - defect classes in the policy, the reviewer agent and the docs (T1-REVIEW-CLASS-SWEEP)
ok 173 - dispute kinds and responses in the docs (T1-REVIEW-RESPONSES)
ok 174 - the [pre-existing] tag in the policy and the docs (T1-REVIEW-PRE-EXISTING)
ok 175 - the impact bar and the axes text of REVIEW.md (T0-REVIEW-IMPACT-BAR)
ok 176 - the policy version the test titles name (T0-REVIEW-VERSION-TITLES)
ok 177 - the report scripts section and the authoring line (T0-REVIEW-REPORT-SCRIPTS)
ok 178 - the web-guidance skill and the implementer pointer (T1-WEB-SKILL-GUIDANCE)
ok 179 - the web-devtools skill and the verifier and ui-verify pointers (T1-WEB-SKILL-DEVTOOLS)
ok 180 - the review areas and dimensions 18 and 19 of REVIEW.md (T0-REVIEW-AREAS)
ok 181 - the orch skill (T1-ORCH-SKILL)
# tests 393
# suites 28
# pass 393
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1488276.5366
DOD EXIT 0
```

## PR summary

### What
A card run can hold a `ciWait` checkpoint. While it is bound to the current candidate, `card next` returns a `wait` on that PR instead of a ship. No code writes the checkpoint yet, so the loop behaves as before.

### Why / Intent
Issue 614: after a CI wait timed out, a stored WAIT selected SHIP again and ran the whole ship again. This card adds the record and its selection only. Card T0-SHIP-CI-WAIT-RESUME adds the resume, and card T0-SHIP-CI-WAIT-ON creates the record.

### How / Behaviour
Read in this order: `src/core/types.ts`, `src/core/card-machine.ts`, `src/loop/card-runner.ts`, `src/loop/controller.ts`. `CardRun.ciWait` holds `pr`, `candidateSha`, `candidateDigest`, `base` and `ownerGeneration`. `CardRunner.assess` passes `ciWait.pr` to `selectCardState` only when the stored sha and digest equal the run's candidate. `selectCardState` then selects WAIT in place of SHIP, after every earlier rung, the deadline included.

### System impact
The card-run record gets one optional field. A run without it selects exactly as before.
CLI/API/state compatibility: No command, option or exit code changes. A raw `card-result` patch that holds `ciWait` is now refused. A record that an older version reads loses the field on its next save.
Performance and resource lifetime: No new process, file or wait.
Concurrency and locking: Not applicable: the WAIT is saved through the existing WAIT case and its card-run lock.

### Security
Permissions and trust boundaries: Not applicable: no new path reaches a command, a file or the network.
Untrusted input: The stored record is parsed with its zod schema. A malformed `ciWait` fails the run read, as any malformed field does.
Secrets and personal data: Not applicable: the record holds a PR number, a sha, a digest, a branch name and a number.
Dependency changes: Not applicable: no package changes.

### Tests and review
`types.test.ts` proves the schema accepts and refuses each field form. `card-machine.test.ts` proves the WAIT selection and that every other outcome is unchanged with `ciWait` set. `ci-wait-select.test.ts` proves `card next` waits with no ship, operation or review record, ships for a different candidate, and refuses the raw patch.
Failure cases: A sha or digest that does not match ships as before. Each malformed field and three raw patch forms are refused.
Evidence and verification limits: The card DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build; they were not run locally.

### Risk
Low. No code creates `ciWait`, so no run reaches the new rung in use.
Failure and detection: A wrong WAIT shows as a `wait` directive whose `on` reads `CI wait on PR <n>`.
Rollback and state recovery: Revert the commit. The change leaves no stored state, because nothing writes the field.

### Ownership
Card T0-SHIP-CI-WAIT, goal g-20261206115552-0e54b2, issue 614.

### Docs
`docs/ARCHITECTURE.md`: the precedence list gains the CI WAIT rung, and the card-run row describes `ciWait`. `changelog.d/T0-SHIP-CI-WAIT.md` holds the changelog line.
