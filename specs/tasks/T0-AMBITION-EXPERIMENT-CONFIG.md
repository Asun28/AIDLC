---
id: T0-AMBITION-EXPERIMENT-CONFIG
title: "aidlc.config.json accepts an optional ambitionExperiment window, and ambitionEnrolled says whether a goal was created inside it"
status: merged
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
`aidlc.config.json` accepts an optional `ambitionExperiment` window with `from` and `until`. The new export `ambitionEnrolled(config, createdAt)` says whether a goal created at that time is in the window.

### Why / Intent
Plan `plans/ambition-step.md`, section 6: the live ambition assessment is a bounded experiment, enrolled by goal creation time. This card adds the key and the predicate only; T0-AMBITION-EXPERIMENT-ENABLE sets the window later.

### How / Behaviour
`ProjectConfig` validates both fields as `IsoTimestamp` and refuses a window whose `from` is not earlier than `until`. `ambitionEnrolled` returns true when `from <= createdAt < until`. Both compare with `Date.parse`, because text order differs from time order across fraction digits.

### System impact
Nothing reads the key yet. A configuration without it parses as before.
CLI/API/state compatibility: one new optional configuration key and one new library export; no command, exit code or stored record changes.
Performance and resource lifetime: Not applicable: two string parses per call, no process or file.
Concurrency and locking: Not applicable: a pure function and a schema rule.

### Security
No new permission or path.
Permissions and trust boundaries: Not applicable: no new path can be reached.
Untrusted input: the two fields come from `aidlc.config.json` and are checked by the schema.
Secrets and personal data: Not applicable: no secret or personal data is read or written.
Dependency changes: Not applicable: none.

### Tests and review
`tests/surface/ambition-config.test.ts` covers acceptance items 1 to 4 and two text-order rows from the guard sweep.
Failure cases: equal times, inverted window, absent field, date only, offset, number, null key, and `.5Z` against `.500Z`.
Evidence and verification limits: the DoD passed in the card worktree on Windows; CI runs the full suite and the build.

### Risk
Low. The key is optional and unread.
Failure and detection: an invalid window makes `aidlc doctor` print `config: ERROR` with the path `ambitionExperiment`.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-AMBITION-EXPERIMENT-CONFIG, plan `plans/ambition-step.md`, intent `intent/ambition-study.md`.

### Docs
`docs/OPERATIONS.md`: the configuration key list and the paragraph "Ambition experiment window".

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ambition-config.test.ts`, "keeps a valid window unchanged" | pass; fails at 7674bc86 (RED 8c1db10e: key dropped) |
| 2 | same file, nine refusal rows, plus "accepts a from that is earlier in time and later in text order" | pass; the nine rows fail at 7674bc86 (parse succeeds) |
| 3 | same file, five `ambitionEnrolled` rows (window and `parse({})`), plus "compares times, not text" | pass; fail at 7674bc86 (`ambitionEnrolled` is not a function) |
| 4 | same file, "no default, no key in the template, and the checkout config parses" | pass (passes on main too; it guards later cards) |
| 5 | `public-surface.txt` lists `ambitionEnrolled`; `public-surface.test.ts`, `config.test.ts` | pass |
| 6 | reviewer: `docs/OPERATIONS.md` key list and "Ambition experiment window"; changelog fragment | for R3 |

DoD: `npm run typecheck && node --test ...` exit 0; ambition-config, public-surface, config and changelog-fragments tests 83 pass, 0 fail.

Guard sweep (each mutant run against `ambition-config.test.ts`, restored from a copy outside the worktree):

| Guard | Loosened form | Failing test |
|---|---|---|
| refine `from < until` | `<=` | item 2 (equal; `.5Z` and `.500Z`) |
| refine compares times | text comparison | "accepts a from that is earlier in time and later in text order" |
| refine | removed | item 2 (equal, one ms after, `.5Z`/`.500Z`) |
| fields are `IsoTimestamp` | `z.string()` | item 2 (date only; offset) |
| key optional, no default | default window | item 4 (own key) |
| `from <= at` | `<` / `true` | item 3 (at from, both forms) / item 3 (one ms before from) |
| `at < until` | `<=` / `true` | item 3 (at until) |
| enrollment compares times | text comparison | "compares times, not text" |
| absent key returns false | check removed | item 3 (`parse({})` rows throw) |
