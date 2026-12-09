---
id: T1-AMBITION-ASSESSMENT-RULES
title: "validateAmbitionAssessment takes the goal context and refuses each breach of the relation rules V2, V5, V6, V9, V10 and V11"
status: merged
branch: T1-AMBITION-ASSESSMENT-RULES
worktree: D:\wt\AIDLC\T1-AMBITION-ASSESSMENT-RULES
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/artifacts/ambition.ts
  - tests/surface/ambition-assessment.test.ts
  - specs/tasks/T1-AMBITION-ASSESSMENT-RULES.md
dod_command: npm run typecheck && node --test tests/surface/ambition-assessment.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `validateAmbitionAssessment(value, context)` shall take a `context` with `goalId`, `generation`, `revision`, `requestText` and an optional `cards`, a record from a card id to the acceptance item numbers of that card.
  - R2. IF `binding` differs from the `goalId`, `generation` or `revision` of the context, or `requestHash` is not the lowercase hex SHA-256 of the UTF-8 bytes of `requestText`, THEN the function shall report V2.
  - R3. IF `types` is empty without a non-blank `noneReason` or with a target, or a target has a `type` outside `types`, or a value of `types` has no target, THEN the function shall report V5.
  - R4. IF `targets` holds more than three targets, or more than one target whose disposition is `deferred` or `owner-decision`, THEN the function shall report V6.
  - R5. IF a `within-scope` target with unavailable access names no `fallback`, or a `fallback` is not the id of another target of a lower `rung`, THEN the function shall report V9.
  - R6. IF a `deferred` or `owner-decision` target has an `acceptance` entry, THEN the function shall report V10.
  - R7. WHEN `context.cards` is given, the function shall report V10 for a `within-scope` target with an empty `acceptance` and for an entry that is not `<card id>#<n>` with a card of `context.cards` and an item number of that card.
  - R8. IF `preserved` is empty, or a `requirement` does not occur in `requestText` after each run of white space is folded to one space on both sides, THEN the function shall report V11.
  - R9. WHEN the value breaks a shape rule, the function shall report the shape problems and may leave the relation rules unchecked.
acceptance:
  - 1. `tests/surface/ambition-assessment.test.ts`, one `test` per row. The three valid values of T1-AMBITION-ASSESSMENT are bound to a context and return `ok` true; value (b) passes with `context.cards` that hold its acceptance entry. Fails on main, where the function takes one argument. [R1]
  - 2. Same file, V2 rows, each `ok` false with a problem that starts `V2`; another `goalId`, `generation` plus 1, `revision` plus 1, the hash of another text, the right hash in upper case. [R2]
  - 3. Same file, V5 rows; empty `types` without `noneReason`, empty `types` with one target, a target of type `range` with `types` `['depth']`, `types` `['depth', 'range']` with depth targets only. V6 rows; four `within-scope` targets, two `deferred`, one `deferred` with one `owner-decision`. Three `within-scope` targets with one `deferred` is V6 as well, and three targets in all with one `deferred` is valid. [R3] [R4]
  - 4. Same file, V9 rows; `within-scope` with unavailable access and no `fallback`, `fallback` its own id, `fallback` a target of the same rung, of a higher rung, an unknown id. A `deferred` target with unavailable access and no `fallback` is valid. [R5]
  - 5. Same file, V10 rows; a `deferred` target with one entry, an `owner-decision` target with one entry; with `context.cards`, a `within-scope` target with no entry, an entry for a card outside `context.cards`, an entry for item 9 of a card with items 1 and 2, the entries `T0-A`, `T0-A#`, `T0-A#x` and `T0-A#01`. Without `context.cards`, a `within-scope` target with no entry is valid. [R6] [R7]
  - 6. Same file, V11 rows; empty `preserved`, a `requirement` the request does not hold, a `requirement` that differs in letter case. A `requirement` that differs from the request only in runs of spaces, tabs and line feeds is valid. [R8]
  - 7. Same file. A value with a blank `outcome` and a wrong `goalId` returns a problem that starts `V3`. [R9]
depends_on: [T1-AMBITION-ASSESSMENT]
budget: 140
tdd: true
sweep: "Main c48dc4d7. The function has no caller before T1-AMBITION-PLAN-REPORT, so the new argument breaks no call site. `git grep -n createHash -- src` shows SHA-256 use through `node:crypto` in several modules; no shared request-hash helper exists. The test file is the one T1-AMBITION-ASSESSMENT adds; its rows stay and gain a context. The card adds no runtime export, so `tests/surface/public-surface.txt` stays as that card left it."
forbid: [network, credentials]
non_goals:
  - "a check that `preserved` lists every requirement of the request; V11 checks that each listed entry is a quote"
  - "a check that an acceptance item fits its target; V10 checks that the item exists"
  - "reading the card registry or the goal store; the caller gives `context`"
  - "an item number written with a sign, a leading zero or white space; each is refused as V10"
hygiene: "Estimate. Module 45 more lines (binding, the five relation checks, the white-space fold), test 80 more lines (33 rows, the context builder). Budget 140. The module imports `node:crypto` for the hash and stays free of file, clock and state reads. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T1-AMBITION-ASSESSMENT-RULES

## Deliverable
`validateAmbitionAssessment` checks an assessment against its goal, its own targets and the projected cards, and reports each breach of the relation rules with the rule id.

## Context
Plan `plans/ambition-step.md`, section 6. The shape rules exist after T1-AMBITION-ASSESSMENT. This card adds the rules that keep the limits of the method in code:
- V2 binds the assessment to one request, so a stale assessment cannot pass after a revision.
- V5 makes `none` a valid choice that needs a reason.
- V6 bounds the step to three targets and one proposal.
- V9 lowers a target that lacks access to a named lower target.
- V10 keeps a deferred proposal out of the projected cards and ties each in-scope target to an acceptance item.
- V11 ties each preserved requirement to the words of the request.

An acceptance entry has the form `<card id>#<n>`, where `<n>` is a positive integer in decimal digits without a leading zero.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ambition-assessment.test.ts
```
- Expected exit code: 0
- Assertion: every row of items 1 to 7 passes, and the rows of T1-AMBITION-ASSESSMENT pass with a context.

## PR summary
### What
The relation rules of the ambition assessment.

### Why / Intent
The limits of the method are checked in code: binding, a bounded number of targets, a lower target on missing access, no deferred work in the projection.

### How / Behaviour
The function gains a `context` argument. Nothing calls it yet.

### System impact
None until the report cards land.

### Security
The check reads only its arguments.

### Tests and review
`tests/surface/ambition-assessment.test.ts`, one test per row.

### Risk
Low. No caller.

### Ownership
Artifacts layer.

### Docs
None. The report cards document the form.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ambition-assessment.test.ts`, the four valid rows of T1-AMBITION-ASSESSMENT with `ctx()`, and `(b) with context.cards that hold its entry` | pass; on the base `npm run typecheck` fails with TS2554 (one argument expected) |
| 2 | same file, 5 V2 rows | pass; each fails at efca9e64 (`ok` true) |
| 3 | same file, 4 V5 rows, 4 V6 rows, the valid row with three targets and one `deferred` | pass; the V5 and V6 rows fail at efca9e64 |
| 4 | same file, 5 V9 rows, the valid `deferred` row without `fallback` | pass; the V9 rows fail at efca9e64 |
| 5 | same file, 2 V10 rows without cards, 7 V10 rows with `context.cards`, the valid row without cards | pass; the V10 rows fail at efca9e64, the 4 entry-form rows with `V1` |
| 6 | same file, 3 V11 rows, the valid white-space row | pass; the V11 rows fail at efca9e64 |
| 7 | same file, `a blank outcome and a wrong goalId give a V3 problem` | pass |

A relation row passes only when every problem starts with its rule. The existing shape rows keep their `V1` problem for an entry of a wrong form without `context.cards`. With `context.cards`, the module reports that entry as `V10` (R7).

Guard sweep: 31 loosened forms of `src/artifacts/ambition.ts`, each run against `ambition-assessment.test.ts`, then restored. No form survived.

| Guard | Loosened form | Failing test |
|---|---|---|
| V2 `goalId`, `generation`, `revision` compare | each key removed | `another goalId`, `generation plus 1`, `revision plus 1` |
| V2 hash compare | case-insensitive / removed | `the right hash in upper case` / `the hash of another text` |
| V5 empty `types` without `noneReason` | removed / `noneReason` ignored | `empty types without noneReason` / valid (a) |
| V5 a value of `types` without a target | removed | `types ['depth', 'range'] with depth targets only` |
| V5 a target type outside `types` | removed | `empty types with one target`, `range with types ['depth']` |
| V6 `> 3` targets | `> 4` | `four within-scope targets` |
| V6 `> 1` proposal | `> 2` / `owner-decision` only | `two deferred targets` |
| V9 no `fallback` needs `within-scope` | removed | `a deferred target with unavailable access and no fallback` is valid |
| V9 no `fallback` needs unavailable access | removed | valid (b) |
| V9 `o.rung < t.rung` | `<=` / removed | `fallback its own id`, `same rung` / `higher rung` |
| V9 `o.id === fallback` | removed | `fallback its own id`, `an unknown id` |
| V9 another target | not coded | equivalent: the target itself has the same rung, so `<` already excludes it |
| V10 entries of a proposal | allowed | `a deferred target with one entry`, `an owner-decision target with one entry` |
| V10 empty `within-scope` needs cards | always / never | `without context.cards ... is valid` / `with context.cards, a within-scope target with no entry` |
| V10 entry lookup | removed / card only | `a card outside it` / `item 9 of a card with items 1 and 2` |
| V10 entry form relabel on cards | always V10 / always V1 | the 4 V1 entry-form shape rows / `the entry T0-A` and the 3 others |
| V10 `Number(n)` | `parseInt` | equivalent: the shape regex admits only `[1-9]\d*` |
| V11 empty `preserved` | removed | `empty preserved` |
| V11 fold `\s+` | ` +` | valid (a): the request holds a tab |
| V11 fold of the request / of the requirement | removed | valid (a) / the white-space row |
| V11 case-sensitive | lower-cased | `a requirement that differs in letter case` |
| relation problems returned | ignored | all V2 to V11 rows |

R9: on a shape failure the module returns the shape problems only; the relation rules need a parsed value.
