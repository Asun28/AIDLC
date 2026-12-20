---
id: T0-SPEC-UNIQUE-IDS
title: "`aidlc spec validate` fails a spec that declares one requirement id twice (issue 1310)"
status: todo
branch: T0-SPEC-UNIQUE-IDS
worktree: D:\wt\AIDLC\T0-SPEC-UNIQUE-IDS
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-UNIQUE-IDS.md
  - specs/tasks/T0-SPEC-UNIQUE-IDS.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN two or more requirement declarations of a spec carry one id, the `parseSpec` function shall report `requirement <id> is declared more than once` once for that id, whether or not their texts are equal.
  - R2. The `parseSpec` function shall return every requirement declaration in `requirements`, in file order, a repeated id included.
  - R3. The `parseSpec` function shall report the EARS problems of every declaration, a repeated one included, as on the base.
  - R4. WHEN acceptance items cite one requirement that is declared once, the `parseSpec` function shall report no problem for it.
  - R5. `changelog.d/T0-SPEC-UNIQUE-IDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-UNIQUE-IDS acceptance 1`: rows `contradictory`, `identical` and `two ids` of the Test cases table get their results. RED on the base. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, test `T0-SPEC-UNIQUE-IDS acceptance 2`: rows `distinct` and `shared citation` get no problem; the base gives the same. [R4] [dod arm 2]
  - 3. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R1] [R2] [R3] [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: the fragment meets R5. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-PERCENT-EVIDENCE
budget: 35
tdd: true
diagnosis:
  root_cause: "`parseSpec` builds the id set with `new Set(requirements.map((r) => r.id))` (src/artifacts/spec.ts:70 on 11163cf9). The set drops a repeated id without a report, so `[R1]` resolves although two declarations carry R1."
  same_class: "The card validator builds its requirement id set the same way and reports no repeated id (src/artifacts/card.ts:175-179). Issue 1310 names only spec validation, so that site is a follow-up issue. Plan and intent files declare no requirement ids."
sweep: "The cited lines spec.ts:64-74 hold on 11163cf9; the file has not changed since c5a2d262. `parseSpec` has one caller, `spec validate` (src/cli/main.ts:1222). On main 11163cf9 no todo card lists spec.ts or spec.test.ts. Of the 34 specs under specs/, only orchestrator.md repeats an id (R41, lines 45 and 62); no test or CI job validates it."
forbid:
  - network
  - "a numbering or ordering rule for requirement ids"
  - "a change to an existing problem text"
non_goals:
  - "ids that differ only in leading zeros, such as `R01` and `R1`: they are two ids, as before"
  - "a requirement that no acceptance item cites: it passes, as before"
hygiene: "Prototype on 11163cf9 plus the T0-SPEC-PERCENT-EVIDENCE prototype: 28 changed lines (spec.ts 5, spec.test.ts 22, fragment 1). Budget 35 is 125% of 28. Evidence: _local/orch-2026-12-19/issue-1310/."
doc_sync: "No documentation change beyond the changelog fragment: no command, flag or template changes."
---

# T0-SPEC-UNIQUE-IDS

Issue: 1310

## Deliverable
`aidlc spec validate` fails a spec whose requirements declare one id twice. It names each repeated id once and keeps every declaration and its EARS problems.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1310 was filed at 09:30Z under the owner's account by another session, so it is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 75-90 lines, dispatch 4, after issue 1309. It reports each repeated id while building the id set and adds no numbering or ordering rule. Codex found no owner question.

## Design
In `parseSpec` the id set is built in a loop. An id seen before goes into a second set, `repeated`. Each id of `repeated` gives one problem, in the order of its first repeat. The `requirements` list and the per-requirement problems stay as they are.

## Test cases
`specOf(requirements, acceptance)` parses `renderSpec` of the `spec` fixture with those two lists. `store` is `R1. The service shall store each order.` "Lines" are the `line` values of `requirements`, in order.

| Row | Requirements | Acceptance | Result |
|---|---|---|---|
| `contradictory` | `store`, `R1. The service shall reject each order.` | `The order is stored. [R1]` | `ok` false; problems exactly the R1 repeat; lines as given |
| `identical` | `store` three times | as above | problems exactly the R1 repeat; lines `store` three times |
| `two ids` | `store`, R1 with `quickly`, R2 twice | `... [R1] [R2]` | the R1 repeat, the R2 repeat, `R1: vague wording: quickly`; only the second declaration has its own problem |
| `distinct` | `store`, `R2. The service shall list each order.` | `[R1]` and `[R2]` items | no problems |
| `shared citation` | `store` | two items citing `[R1]` | no problems |

The `contradictory` row is the reproduction of issue 1310.

## RED
The new tests call only `parseSpec` and `renderSpec`, which exist on the base. They import no new export, so they need no stand-in. On the base acceptance 1 fails at its first `ok` assertion (expected false, actual true), not at load. Acceptance 2 passes there.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | no repeat reported | acceptance 1 |
| M2 | a repeat with identical text not reported | acceptance 1 |
| M3 | one problem for each repeat, not for each id | acceptance 1 |
| M4 | the EARS problems of a later declaration dropped | acceptance 1 |
| M5 | a citation shared by two acceptance items reported | acceptance 2 |
| M6 | an identical declaration left out of the returned list | acceptance 1 (`identical`) |
| M7 | the returned list reversed | acceptance 1 (`contradictory`) and an existing test |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), this card, T0-SPEC-ACCEPTANCE-CITATIONS (1311), then the cards for 1312, 1313 and 1314. The base is main after T0-SPEC-PERCENT-EVIDENCE merges. This card replaces the id-set line and adds the module-level test helpers `store` and `specOf`, which T0-SPEC-ACCEPTANCE-CITATIONS reuses. The intent cards of 1304 and 1305 change `src/artifacts/intent.ts`, and the plan cards change `src/artifacts/plan.ts`. This card shares no changed file with them.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 28 lines, which leaves 71 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass; on the base acceptance 1 fails at its first `ok` assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1310/`, on 11163cf9 plus the T0-SPEC-PERCENT-EVIDENCE prototype: `repro.txt`, `red.txt` (by `issue-1309/red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt` and `proto.diff`.

## PR summary
### What
`aidlc spec validate` now fails a spec that declares one requirement id twice. It reports `requirement R1 is declared more than once` once for each repeated id.
### Why / Intent
Issue 1310: the id set dropped a repeated id without a report, so `[R1]` resolved against two different declarations. The card validator has the same gap; that stays a follow-up issue.
### How / Behaviour
`parseSpec` builds the id set in a loop. An id seen before goes into a `repeated` set, and each repeated id gives one problem.
### System impact
A spec with a repeated id now fails validation. Of the 34 specs in this repository, only `specs/orchestrator.md` repeats an id (R41); no test or CI job validates it.
### Security
Not applicable: no new input, permission or secret.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1 and 2, one assertion group per row of the Test cases table. A non-goals test keeps `R01` beside `R1`, and an uncited requirement, passing. Mutants M1-M7 each fail the test the card names.
### Risk
Low: only a spec with a repeated id changes result. Rollback is a revert.
### Ownership
Card T0-SPEC-UNIQUE-IDS, goal g-20261220201423-3447fc, issue 1310.
### Docs
`changelog.d/T0-SPEC-UNIQUE-IDS.md` only; no command, flag or template changes.

## Attempt evidence
RED on 2ac2699e (test only, base 87f92781): acceptance 1 fails at its first `ok` assertion (expected false, actual true), not at load. Acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 5, 6 | the DoD: typecheck clean, 14 tests, 14 pass, 0 fail | pass |
| 4 | M1-M7 of the Mutants table, each alone, fail the test named (M7 also `renderSpec re-parses cleanly`) | pass |

Guard sweep: the `ids.has(r.id)` split, loosened to no report (M1), to skip identical text (M2) and to a list per repeat (M3); each fails acceptance 1.
Second R3 pass, F1: the non-goals test asserts `R01` beside `R1`, and an uncited `R2`, give `ok` and no problem.
