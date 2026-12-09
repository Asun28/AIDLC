---
id: T0-AMBITION-EXPERIMENT-CONFIG
title: "aidlc.config.json accepts an optional ambitionExperiment window, and ambitionEnrolled says whether a goal was created inside it"
status: todo
branch: T0-AMBITION-EXPERIMENT-CONFIG
worktree: D:\wt\AIDLC\T0-AMBITION-EXPERIMENT-CONFIG
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/config.ts
  - tests/surface/ambition-config.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-AMBITION-EXPERIMENT-CONFIG.md
  - specs/tasks/T0-AMBITION-EXPERIMENT-CONFIG.md
dod_command: npm run typecheck && node --test tests/surface/ambition-config.test.ts tests/surface/public-surface.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ProjectConfig` shall accept an optional key `ambitionExperiment` with the fields `from` and `until`, each a value that `IsoTimestamp` accepts.
  - R2. IF `ambitionExperiment.from` is not earlier in time than `ambitionExperiment.until`, THEN `ProjectConfig` shall refuse the configuration with a message at the path `ambitionExperiment`.
  - R3. `src/config.ts` shall export `ambitionEnrolled(config, createdAt)`, which returns true exactly when the key is present and `from <= createdAt < until`, compared as times.
  - R4. WHEN a configuration has no `ambitionExperiment` key, `ProjectConfig` shall parse it as on main, and `ambitionEnrolled` shall return false.
  - R5. `docs/OPERATIONS.md` shall state (a) the key and its two fields in the list of configuration keys, (b) that an absent key enrolls no goal, (c) that enrollment reads the creation time of the goal, with `from` inclusive and `until` exclusive, (d) that `templates/aidlc.config.json` does not carry the key.
  - R6. `changelog.d/T0-AMBITION-EXPERIMENT-CONFIG.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/ambition-config.test.ts`. `ProjectConfig.parse` keeps `{ from: '2026-12-10T00:00:00.000Z', until: '2027-01-24T00:00:00.000Z' }` unchanged under `ambitionExperiment`. Fails on main, which drops the key. [R1]
  - 2. Same file, one test per row, each refused by `ProjectConfig.safeParse` with an issue whose path starts with `ambitionExperiment`; `from` equal to `until`, `from` one millisecond after `until`, `until` absent, `from` absent, `from` `2026-12-10`, `from` `2026-12-10T00:00:00+13:00`, `from` a number, the key `null`. The pair `from` `2026-12-10T00:00:00.5Z` and `until` `2026-12-10T00:00:00.500Z` is refused as equal times. Fails on main. [R1] [R2]
  - 3. Same file, one test per row, for the window of item 1. `ambitionEnrolled` is true at `from`, true at `from` written `2026-12-10T00:00:00Z`, true one millisecond before `until`, false at `until`, false one millisecond before `from`. It is false for every one of those times on `ProjectConfig.parse({})`. Fails on main. [R3] [R4]
  - 4. Same file. `ProjectConfig.parse({})` has no own key `ambitionExperiment`, and the JSON of `templates/aidlc.config.json` has none. `ProjectConfig.parse` accepts the JSON of `aidlc.config.json` of the checkout, so a later card that sets the window there is checked by this test. [R1] [R4] [R5]
  - 5. `tests/surface/public-surface.txt` lists `ambitionEnrolled`, and `tests/surface/public-surface.test.ts` and `tests/surface/config.test.ts` pass. [R3] [dod arm 2]
  - 6. Reviewer-verified against the diff. `docs/OPERATIONS.md` states R5 (a) to (d); the fragment states the deliverable in one line. [R5] [R6]
depends_on: []
budget: 90
tdd: true
sweep: "Main c48dc4d7. `src/index.ts:24` re-exports `src/config.ts`, so a new export needs a line in `tests/surface/public-surface.txt`. `docs/OPERATIONS.md:76` lists the configuration keys in prose; `git grep -n 'ProjectConfig.shape' -- tests` gives `enum-once.test.ts:43` only, which reads `mode`. `tests/surface/config.test.ts:286` and `:334` pin scalar keys and one sentence of OPERATIONS.md that this card leaves as it is. `aidlc.config.json` and `templates/aidlc.config.json` do not change here; card T0-AMBITION-EXPERIMENT-ENABLE sets the key in the first. Other open cards on these files (`aidlc cards impact`, 2026-12-09): T1-AMBITION-ASSESSMENT also adds lines to `tests/surface/public-surface.txt`, and all additions must survive the base sync; T1-R3-PANEL adds `formalReview.panel` to `src/config.ts`; T0-AGENT-GIT-READONLY, T0-AUTHORIZE-OWNER-ONLY, T0-RELEASE-DEADLINE-EXTEND, T0-REVIEW-DIM6-SPECIAL-CASE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON and T1-REVIEW-POLICY-PIN change `docs/OPERATIONS.md` and are not ordered with this card; the three later ambition cards change it after this one."
forbid: [network, credentials]
non_goals:
  - "a reader of the window; the report and directive cards call `ambitionEnrolled`"
  - "the key in `aidlc.config.json` or in `templates/aidlc.config.json`"
  - "an unknown field inside `ambitionExperiment`; `ProjectConfig` drops it as it drops other unknown keys"
  - "a `createdAt` that `IsoTimestamp` refuses; goal records hold only accepted values, and the function returns false for a time it cannot read"
hygiene: "Estimate. config.ts 12 lines, test 55, public-surface.txt 1, OPERATIONS.md 4, changelog 1; total 73. Budget 90. Times are compared with `Date.parse`, since `IsoTimestamp` allows zero to three fraction digits and text order differs from time order there. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-AMBITION-EXPERIMENT-CONFIG

## Deliverable
`aidlc.config.json` can hold an `ambitionExperiment` window, and `ambitionEnrolled(config, createdAt)` says whether a goal created at that time is in it. Absent means off.

## Context
Plan `plans/ambition-step.md`, section 6, Enrollment. The window bounds the live experiment of the ambition assessment. A goal is enrolled by its creation time, so a goal created outside the window is never enrolled by a later revision or resume. No file carries the key after this card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ambition-config.test.ts tests/surface/public-surface.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; the existing configuration tests pass unchanged.

## PR summary
### What
An optional experiment window in the project configuration, with one predicate.

### Why / Intent
The live use of the ambition assessment is a bounded experiment. A window in the configuration turns it on and ends it.

### How / Behaviour
`ProjectConfig` gains one optional key. Nothing reads it yet.

### System impact
None. A configuration without the key parses as before.

### Security
None.

### Tests and review
`tests/surface/ambition-config.test.ts`.

### Risk
Low.

### Ownership
Configuration.

### Docs
`docs/OPERATIONS.md`, configuration keys.
