---
id: T0-OUTCOME-COHORT-CREATED-AT
title: "`bench/outcome/run.ts --cohort` writes a goal createdAt that Date reads on another day as that instant, as it writes a cohort bound, so the cohort view reads it"
status: merged
branch: T0-OUTCOME-COHORT-CREATED-AT
worktree: D:\wt\AIDLC\T0-OUTCOME-COHORT-CREATED-AT
plan_ref: plans/ambition-step.md
allow_paths:
  - bench/outcome/run.ts
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - changelog.d/T0-OUTCOME-COHORT-CREATED-AT.md
  - specs/tasks/T0-OUTCOME-COHORT-CREATED-AT.md
dod_command: npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN JavaScript `Date` reads the `createdAt` of a goal file on another day, such as `2026-02-30T00:00:00Z` or a time at `24:00:00`, `run.ts --cohort` shall write it to `goals.jsonl` as that instant (`toISOString`).
  - R2. WHEN `Date` reads a goal's `createdAt` on its own day or cannot read it, `run.ts --cohort` shall write it to `goals.jsonl` as given, as on main.
  - R3. For a goal file that parses under `Goal`, the `--cohort` paragraph of `bench/outcome/README.md` shall state (a) that a `createdAt` Date reads on another day is written as that instant and (b) that one Date cannot read is written as given.
  - R4. `changelog.d/T0-OUTCOME-COHORT-CREATED-AT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-cohort.test.ts`, new test over `runOutcome`, skipped without a DuckDB binary as the other view tests are. A goal with `createdAt` `2026-02-30T00:00:00Z` or `2026-12-31T24:00:00Z` gives exit 0, `goals.jsonl` `createdAt` `2026-03-02T00:00:00.000Z` or `2027-01-01T00:00:00.000Z`, and `summary_cohort_guards` `goals` 1. RED on main, exit 1 with the DuckDB conversion error. [R1] [dod arm 2]
  - 2. Same test. `createdAt` `2026-02-32T00:00:00Z` gives exit 1, `goals.jsonl` `createdAt` `2026-02-32T00:00:00Z`, and stderr that names that value. [R2] [dod arm 2]
  - 3. Every earlier test of the file passes. The only earlier lines that change are the `runOutcome` signature and its goal line, which take a `createdAt` parameter with the default `2026-06-01T00:00:00Z`. Acceptance 6 of T1-AMBITION-LIVE-MEASURES still pins that time and both cohort bounds as written on main. [R2] [dod arm 2]
  - 4. The attempt evidence holds the TAP of the DoD run, with items 1 and 2 run and not skipped. [R1] [R2]
  - 5. Reviewer-verified against the diff. The README makes statements (a) and (b) of R3, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R3] [R4]
  - 6. The typecheck is clean. [R1] [dod arm 1]
depends_on: []
budget: 35
tdd: true
diagnosis:
  root_cause: "T1-AMBITION-LIVE-MEASURES normalizes only the two cohort bounds (`instant`, `run.ts:48`, inside the `--cohort` loop). The goal rows (`run.ts:76`) carry `createdAt` as the goal file holds it, and `views/50-cohort.sql` casts it with `::TIMESTAMPTZ`, which DuckDB refuses for a day its month does not have."
  same_class: "`git grep -n TIMESTAMPTZ -- bench/outcome/views` gives the cohort casts of `50-cohort.sql` (`createdAt`, `from`, `until`) and `requestedAt` of `review_decisions`. `requestedAt` comes from aidlc's review records through `ingest.ts`, not from `--cohort`, and is outside this card."
sweep: "Main 772b6b81 (PR 966). R3 finding F2 (decision 4) of T1-AMBITION-LIVE-MEASURES, deferred to issue 963 by the owner on 2026-12-09. Input-producing command: `aidlc goal new` (GoalController intake, `createdAt: now` from its clock, `src/loop/controller.ts:256`), whose `toISOString` text never holds such a date; the other input is a goal file written by hand or by a test, as the issue names. Main moved to 72ffe41c during drafting; the commits after 772b6b81 change only `intent/`, `plans/` and a card file. `Date` on Node 22.23.1 reads `2026-02-30`, `2026-02-31`, `2026-04-31` and `24:00:00` on the next day or days, and refuses `2026-02-32`, hour 25, month 13, minute 60 and second 60. Prototype at 772b6b81: one `instant` at module level with a `Number.isNaN(Date.parse(t))` guard, used for the bounds and for `createdAt`."
forbid: [network, credentials, a change under src/]
non_goals:
  - "a refusal of a goal file whose `createdAt` Date cannot read: written as given, and the cohort view fails loudly as on main (acceptance 2)"
  - "skipping such a goal, which would change a loud failure into a wrong count"
  - "a goal file that cannot be read, is not JSON or fails `Goal`, including a missing, non-string or non-ISO `createdAt`: skipped as on main"
  - "other time columns the views cast, such as `requestedAt` of `review_decisions`: unchanged; an invalid timestamp there still fails the report"
hygiene: "Prototype `git diff --numstat` at 772b6b81: run.ts 6, outcome-cohort.test.ts 16; with the README line (2) and the fragment (1) the estimate is 25; budget 35. Mutants: no `instant` on `createdAt` (acceptance 1); no NaN guard (`toISOString` throws inside the read's `catch`, the goal is skipped and acceptance 2 finds an empty `goals.jsonl`); always write the instant (acceptance 6 of T1-AMBITION-LIVE-MEASURES expects `2026-06-01T00:00:00Z`). Lessons checked (docs/LESSONS.md, 2026-12-09): the kept-as-main form has a row."
---

# T0-OUTCOME-COHORT-CREATED-AT

Issue: 963

## Deliverable
`bench/outcome/run.ts --cohort` writes a goal `createdAt` that `Date` reads on another day as that instant, so the cohort view reads it.

## Context
Follow-up of T1-AMBITION-LIVE-MEASURES (goal g-20261209053524-6fba08), R3 finding F2, deferred by the owner on 2026-12-09. A goal file with `createdAt` `2026-02-30T00:00:00Z` makes `run.ts --cohort` exit 1: DuckDB reports `Conversion Error: timestamp field value out of range` on the `createdAt` cast. The bounds get this rewrite already; the goal rows do not.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass with DuckDB present; no earlier test changes beyond item 3.

## Draft evidence
| Check | Result |
|---|---|
| Scratch run of base `run.ts` (772b6b81), goal `createdAt` `2026-02-30T00:00:00Z` | exit 1, `Conversion Error: timestamp field value out of range: "2026-02-30T00:00:00Z" when casting from source column createdAt` |
| Prototype, `2026-02-30`, `24:00:00`, `2026-02-32`, `2026-06-01` | exit 0 `2026-03-02T00:00:00.000Z`; exit 0 `2027-01-01T00:00:00.000Z`; exit 1 as given; exit 0 as given |
| Prototype test with the base `run.ts` | not ok (new test); with the fix pass 17 of 17 (DuckDB 1.5.6) |
| Codex agreement | round 1 OBJECT, behaviour and RED accepted; two changes (name `aidlc goal new` as the producer; R3 as listed statements, two more non_goals), both accepted; round 2 AGREE |
