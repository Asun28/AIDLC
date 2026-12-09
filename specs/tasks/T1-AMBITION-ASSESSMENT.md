---
id: T1-AMBITION-ASSESSMENT
title: "src/artifacts/ambition.ts parses an ambition assessment and refuses each breach of the shape rules V1, V3, V4, V7 and V8"
status: merged
branch: T1-AMBITION-ASSESSMENT
worktree: D:\wt\AIDLC\T1-AMBITION-ASSESSMENT
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/artifacts/ambition.ts
  - src/index.ts
  - tests/surface/ambition-assessment.test.ts
  - tests/surface/public-surface.txt
  - docs/ARCHITECTURE.md
  - specs/tasks/T1-AMBITION-ASSESSMENT.md
dod_command: npm run typecheck && node --test tests/surface/ambition-assessment.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/artifacts/ambition.ts` shall export `validateAmbitionAssessment(value)`, which returns `{ ok: true, assessment }` for a value that meets V1, V3, V4, V7 and V8 of the plan, and `{ ok: false, problems }` otherwise.
  - R2. Each entry of `problems` shall start with the id of the rule it reports, a space, and the path of the field, as in `V3 targets[0].aim`.
  - R3. IF an object holds a key that the contract does not name, or a part of `value` has a type or a value that the contract does not give and no other rule of this card names, THEN the function shall report V1.
  - R4. IF a text field of the contract is absent, not a string or holds no non-blank character, THEN the function shall report V3 for that field.
  - R5. IF `types` or the `type` of a target holds a value other than `altitude`, `depth` or `range`, or `types` holds one value twice, THEN the function shall report V4.
  - R6. IF two targets share an `id`, or a `rung` is not an integer of 1 or more, THEN the function shall report V7.
  - R7. IF `judge.kind` is not `test`, `measurement`, `external-check` or `owner-check`, THEN the function shall report V8.
  - R8. The module shall read no file, clock, environment variable or state.
  - R9. `src/index.ts` shall re-export the module, and the `src/artifacts/` paragraph of the module map in `docs/ARCHITECTURE.md` shall name `ambition.ts` with one sentence that says what it validates.
acceptance:
  - 1. New `tests/surface/ambition-assessment.test.ts`, one `test` per row. Three valid values return `ok` true with the parsed assessment; (a) empty `types`, a `noneReason`, no target; (b) one `depth` target, `within-scope`, access available; (c) one `within-scope` target of rung 1 and one `deferred` target of rung 2 whose access is unavailable. Fails on main, which has no module. [R1]
  - 2. Same file, V1 rows, each `ok` false with a problem that starts `V1`; `undefined`, `null`, an array, a string, a top-level key `budget`, a target key `permissions`, a `judge` key `score`, a `binding` key `owner`, `targets` as an object, `disposition` `later`, `access` `{ available: 'no' }`, `binding.generation` -1. [R2] [R3]
  - 3. Same file, V3 rows, one per field, each made blank (`' '`) in an otherwise valid value, each with a problem that starts `V3` and names the field; `outcome`, `noneReason`, `targets[0].id`, `aim`, `gap`, `rawInput`, `method`, `judge.inputs`, `judge.procedure`, `judge.pass`, `access.missing`, `preserved[0].requirement`, `preserved[0].kept`. Optional fields are present in the fixture being changed, and `access.missing` is tested with unavailable access. One more row removes `outcome`. [R2] [R4]
  - 4. Same file, V4 rows; `types` `['speed']`, `['depth', 'depth']`, and a target `type` `speed`. V7 rows; two targets with one `id`, `rung` 0, `rung` 1.5, `rung` `'1'`. V8 rows; `judge.kind` `self-assessment`, and `judge.kind` absent. Each has a problem that starts with its rule id. [R5] [R6] [R7]
  - 5. `tests/surface/public-surface.txt` lists `validateAmbitionAssessment` and each other runtime export of the module; `npm run typecheck` passes, which runs `public-surface.test.ts`, `export-importers.test.ts` and `module-map.test.ts`. [R9] [dod arm 1]
  - 6. Reviewer-verified against the diff. The module imports `zod` only and holds no call that reads a file, a clock, the environment or state. [R8]
depends_on: []
budget: 150
tdd: true
sweep: "Main c48dc4d7. No file under src or tests holds `ambition` (`git grep -il ambition -- src tests` is empty). Three tree checks of `npm run check:tree` read a new source file. `tests/surface/export-importers.test.ts` wants an importer in src or a re-export from `src/index.ts` for each exported value, and no importer exists before T1-AMBITION-PLAN-REPORT, so `src/index.ts` re-exports the module as it does the other artifact modules (`:40` to `:44`). `tests/surface/public-surface.test.ts` then wants each runtime export in `tests/surface/public-surface.txt`. `tests/surface/module-map.test.ts` wants the file named in the module map of `docs/ARCHITECTURE.md` (`:26`, the `src/artifacts/` paragraph). `tests/surface/layers.test.ts` leaves `artifacts` unranked. Other open cards on these files (`aidlc cards impact`, 2026-12-09): T0-AMBITION-EXPERIMENT-CONFIG also adds a line to `tests/surface/public-surface.txt`, and both additions must survive the base sync; T1-AMBITION-PLAN-REPORT changes `docs/ARCHITECTURE.md` after this card; T0-RELEASE-DEADLINE-EXTEND and T1-R3-PANEL change `docs/ARCHITECTURE.md` and are not ordered with this card."
forbid: [network, credentials]
non_goals:
  - "rules V2, V5, V6, V9, V10 and V11; card T1-AMBITION-ASSESSMENT-RULES adds them and the `context` argument"
  - "a caller; the report commands call the function in T1-AMBITION-PLAN-REPORT and T1-AMBITION-PROJECTION-REPORT"
  - "a judgment of whether an outcome is faithful or a judge adequate; the check is structural"
hygiene: "Estimate. Module 45 lines (schema with strict objects, issue-to-rule mapping, the unique-id check), test 80 lines (3 valid rows, 37 failing rows, one base value, one loop that declares a test per row), index.ts 1, public-surface.txt 2, ARCHITECTURE.md 1. Budget 135. Each row is its own test, so a failed row does not hide the next (lesson 2026-11-29 T0-HOOK-STDIN-EOF). Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T1-AMBITION-ASSESSMENT

## Deliverable
`validateAmbitionAssessment` accepts a well-formed ambition assessment and reports each breach of the shape rules with the rule id and the field.

## Context
Plan `plans/ambition-step.md`, section 6, holds the contract and rules V1 to V11. This card builds the shape rules. The relation rules follow in T1-AMBITION-ASSESSMENT-RULES. The owner's brief asks for "a structural rule with counterexamples that fail it"; each row of items 2 to 4 is one counterexample.

Text fields of the contract: `outcome`, `noneReason` when present, and in each target `id`, `aim`, `gap`, `rawInput`, `method`, `judge.inputs`, `judge.procedure`, `judge.pass`, `access.missing` when access is unavailable; in each `preserved` entry `requirement` and `kept`. `binding.goalId` and `binding.requestHash` are strings, and `binding.generation` and `binding.revision` are non-negative integers; a breach of those four is V1.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ambition-assessment.test.ts
```
- Expected exit code: 0
- Assertion: every row of items 1 to 4 passes.


## PR summary
### What
New export `validateAmbitionAssessment(value)` in `src/artifacts/ambition.ts`. It accepts a well-formed ambition assessment and returns problems such as `V3 targets[0].aim` otherwise.

### Why / Intent
Plan `plans/ambition-step.md`, section 6, asks for a code check with counterexamples in place of a prose rule. This card builds the shape rules V1, V3, V4, V7 and V8. Card T1-AMBITION-ASSESSMENT-RULES adds the relation rules.

### How / Behaviour
A strict zod schema holds the contract. Each check carries its rule id as its message; any other zod issue is V1. An unknown key gives one problem with the key in its path. Duplicate `types` values and duplicate target ids are V4 and V7. These two checks run on any array, so another breach in the same items does not hide them (R3 decision 1).
An acceptance entry must have the form `<card id>#<item number>`, else V1.

### System impact
Nothing calls the function yet.
CLI/API/state compatibility: one new library export; no command, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: one schema parse in memory, no process or file.
Concurrency and locking: Not applicable: a pure function.

### Security
An unknown key is refused, so an assessment cannot carry a budget or permission field.
Permissions and trust boundaries: Not applicable: no caller, no new path.
Untrusted input: the value is any JSON; the schema checks every part and refuses unknown keys.
Secrets and personal data: Not applicable: problems hold rule ids and field paths only.
Dependency changes: Not applicable: `zod` is already a dependency.

### Tests and review
`tests/surface/ambition-assessment.test.ts` declares one test per row: 4 valid values, 53 refused values, and one test that two null targets give no V7.
Failure cases: each counterexample of acceptance items 2 to 4, plus rows from the guard sweep (acceptance entry form, strict access and preserved objects, a key named `V9`, access field combinations).
Evidence and verification limits: the DoD passed in the card worktree on Windows; CI runs the full suite and the build.

### Risk
Low. No caller.
Failure and detection: a wrong rule id or path shows in the problems that the later report commands print.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T1-AMBITION-ASSESSMENT, plan `plans/ambition-step.md`, intent `intent/ambition-study.md`.

### Docs
`docs/ARCHITECTURE.md`: the `src/artifacts/` paragraph of the module map names `ambition.ts`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ambition-assessment.test.ts`, valid rows (a), (b), (c), plus one row with the other judge kinds, `altitude` and `owner-decision` | pass; fail at 1ec88fb2 on the base (module not found) |
| 2 | same file, the 12 V1 rows of the card, plus `binding.revision` 1.5, four acceptance-form rows, three strict-object rows, a key named `V9`, and R3 decision 2 rows: `{ available: 'no', permissions }`, available access with `fallback`, with a blank `missing`, with a numeric `missing`, `access` null | pass; the `permissions` row fails at 45888c1c (only `available` reported), the numeric `missing` row fails before the `when` guard |
| 3 | same file, 12 blank rows, `noneReason` blank, `outcome` absent; R3 decision 2: unavailable access without `missing`, and with a key `reason` and without `missing` | pass |
| 4 | same file, 3 V4 rows, 4 V7 rows, 2 V8 rows; R3 decision 1 added `types ['depth', 'depth', 'speed']`, one id with a numeric aim, and two null targets | pass; the two added rows fail at b6fb85c1 |
| 5 | `public-surface.txt` lists `validateAmbitionAssessment`; `npm run typecheck` (tsc, then `check:tree` with public-surface, export-importers, module-map) | pass |
| 6 | reviewer: the module imports `zod` only and has no file, clock, environment or state call | for R3 |

Guard sweep (each mutant run against `ambition-assessment.test.ts`, restored from a copy outside the worktree):

| Guard | Loosened form | Failing test |
|---|---|---|
| text `/\S/` | `/./` | the 13 blank rows |
| rung `.int()` | removed | `rung 1.5` |
| rung `.min(1)` | `.min(0)` | `rung 0` |
| binding count `.min(0)` | removed | `binding.generation -1` |
| binding count `.int()` | removed | `binding.revision 1.5` |
| `types` unique | removed | `types ['depth', 'depth']` |
| target id unique | removed | `two targets with one id` |
| unique runs on any array (`when`) | removed / always true | `types ['depth', 'depth', 'speed']`, one id with a numeric aim / `targets as an object` |
| unique counts string values only | check removed | two null targets give no V7 |
| unique reads `?.[key]` | `[key]` | two null targets (throws) |
| acceptance `^` | removed | text before the card id |
| acceptance `$` | removed | text after the item number |
| acceptance `[1-9]` | `\d` | item number 0 |
| acceptance `#<n>` | optional | without an item number |
| strict root, binding, target, judge, access, preserved | `z.object` | the unknown-key row of each object |
| access V1 for `missing`, `fallback` when available | removed | the 4 available-access key rows |
| access V3 when unavailable without `missing` | removed | both rows without `missing` |
| access check runs when `available` is a boolean (`when`) | removed / always true | numeric `missing` / `access null` (throws) |
| access `key in a` | `a[key] !== undefined` | equivalent: a JSON value has no key whose value is `undefined` |
| rule id `/^V\d+$/` | always V1 / unanchored | the V3 rows / a key named `V9` |
| unknown key in path | object path only | the 8 unknown-key rows |
| root path `value` | empty | the 4 root rows |

R3 decision 1 repair, input forms of the two duplicate checks (`unique` with `when`):
- `types` or `targets` not an array: the check does not run; `targets as an object` gives V1 only.
- An array whose items all parse: `types ['depth', 'depth']`, `two targets with one id`.
- An array with an item that fails: `types ['depth', 'depth', 'speed']` gives V4 types[1] and V4 types[2]; one id with a numeric aim gives V7 and V3.
- A target that is not an object, or has no string id: two null targets give V1 for each and no V7.

R3 decision 2 repair, input forms of `access`:
- Not an object (`null`): V1 access; the refinement does not run (`access null`).
- `available` not a boolean, with an unknown key: V1 available and V1 for the key (`{ available: 'no', permissions }`).
- Available, with `missing` or `fallback` of any value: V1 for that key; a blank or numeric `missing` also gives V3 (4 rows).
- Unavailable, without `missing`: V3 missing, also with an unknown key (2 rows).
- Unavailable, `missing` blank: V3 (blank row); unknown key: V1 (`reason` row).

CI repair after PR 960's bench failure (issue 889): main merged at e595ddb9 (T0-BENCH-START-CEILING, ceiling 143). `npm run build && npm run bench -- --check` exits 0: startFsCalls 144 against ceiling 143 in each of the 6 journeys, within the slack limit of 168. DoD: exit 0, 58 tests, 58 pass.
