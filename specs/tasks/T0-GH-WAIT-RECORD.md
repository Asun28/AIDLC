---
id: T0-GH-WAIT-RECORD
title: "A card run can hold the wait for a GitHub request limit (issue 1695)"
status: todo
branch: T0-GH-WAIT-RECORD
worktree: D:\wt\AIDLC\T0-GH-WAIT-RECORD
allow_paths:
  - src/core/types.ts
  - src/cli/main.ts
  - src/loop/controller.ts
  - docs/ARCHITECTURE.md
  - tests/core/github-wait.test.ts
  - changelog.d/T0-GH-WAIT-RECORD.md
  - specs/tasks/T0-GH-WAIT-RECORD.md
dod_command: npm run typecheck && node --test tests/core/github-wait.test.ts tests/core/types.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/second-pass-history.test.ts tests/surface/text-inventory.test.ts tests/surface/text-pilot.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `CardRun` in src/core/types.ts shall accept an optional `githubWait` with the fields of table 1 below. A run without the field shall parse as before. `ciWait` shall keep its schema and its value.
  - R2. `until` shall accept each instant that `githubRetry` of src/core/limit-reset.ts returns, also one after the year 9999, and only in the form that `toISOString` writes. It shall be later than `observedAt`.
  - R3. IF the stored `githubWait` is broken or null, THEN each read and each save of that run shall be refused with an error that names the field, and the file shall stay as it is.
  - R4. IF the data of a `card-result` report hold `githubWait`, directly or below `run`, with any value, THEN the report shall be refused before any write. Each other patch shall keep the stored wait.
  - R5. The card-run row of docs/ARCHITECTURE.md shall name the field, its contents, the two refusals, and that no code writes or reads it yet.
  - R6. IF a card has no run and the data of `aidlc card report` hold a loop-owned key or are not JSON, THEN the command shall refuse them before it creates the run or writes a journal event.
acceptance:
  - 1. tests/core/github-wait.test.ts :: another store reads back 36 waits, each with the `until` of `githubRetry` for three limits, three retries and four resets, the last one in the year 275760. [R1] [R2] [dod arm 2]
  - 2. tests/core/github-wait.test.ts :: a run is refused for each missing field and for each wrong value of the table `BROKEN`, among them null, a list, a date that does not exist, an offset, an `until` not after `observedAt` and a count of 0, 4, 1.5 or text. [R1] [R2] [R3] [dod arm 2]
  - 3. tests/core/github-wait.test.ts :: with a broken wait in the run file, a read, a save and a `card-result` report are refused by name, and the run file and the journal keep their bytes. [R3] [dod arm 2]
  - 4. tests/core/github-wait.test.ts :: a report with a wait, null, undefined or an empty object, in both forms, is refused as loop-owned with and without a stored wait, and the two files keep their bytes. A later report of `blocker` keeps `githubWait` and `ciWait`. [R4] [dod arm 2]
  - 5. tests/core/github-wait.test.ts :: a run with only `ciWait` keeps it and has no `githubWait`. A second session that read the run before the wait was stored cannot save over it. [R1] [dod arm 2]
  - 6. The card-run row of docs/ARCHITECTURE.md holds the facts of R5, and the tests of that row pass (reviewer-verified against the diff). [R5] [dod arm 2]
  - 7. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
  - 8. tests/core/github-wait.test.ts :: `aidlc card report` on a card that has not started refuses `githubWait` directly and beside `run`, `ciWait` below `run`, and broken JSON. No run exists after it, and the journal keeps its bytes. [R4] [R6] [dod arm 2]
depends_on: [T0-GH-WAIT-CLOCK, T0-DEPLOY-ACTIVE-GOAL]
budget: 120
tdd: true
sweep: "git grep -n -E 'ciWait|deadlineMove' -- src: no code copies a card run field by field, so a new optional field needs its schema and the list of loop-owned keys in src/loop/controller.ts only. git grep -n 'ensureCardRun(' -- src: of the commands that create a run, only `card report` in src/cli/main.ts takes raw data. git grep -n -i 'raw patch' -- docs/OPERATIONS.md: no hit."
forbid: ["Paid calls", "Live writes in tests", "Weaker existing assertions", "Exceeding 120 changed lines"]
non_goals:
  - "Code that writes, selects, settles or clears the wait, and a call of `githubRetry` (issues 1696 to 1706)."
  - "How `bindingDigest` is computed (issue 1696)."
  - "A shorter `until` than `githubRetry` would give. The record does not hold the headers, so it cannot show this."
  - "The other refusals of `aidlc card report` (a `state` of DONE or CLOSE, a value that the schema refuses). On a card without a run they still come after the run is created, as before."
  - "Reviving past terminal stops, and extending the card deadline."
diagnosis:
  root_cause: "The run holds a wait for CI only. Its fields name a pull request, which an account lookup before the push does not have."
doc_sync: "docs/ARCHITECTURE.md, the card-run row, and changelog.d/T0-GH-WAIT-RECORD.md. docs/OPERATIONS.md needs no sentence: no command shows, writes or reads the field yet, and the guide does not describe the refusal of raw patches."
---

# T0-GH-WAIT-RECORD

## Deliverable

A card run can hold `githubWait`. Related to #1695 (part 5 of #1690).

## Table 1: the fields of `githubWait`

| Field | Value |
|---|---|
| `operationId`, `candidateSha`, `candidateDigest`, `repo`, `base`, `bindingDigest` | text, not empty, kept as it is |
| `observedAt` | `IsoTimestamp` |
| `until` | see R2 |
| `count` | 1, 2 or 3 |
| `limit` | `primary`, `secondary` or `unspecified`, as `GhProbe.account` names it |
| `httpStatus` | a whole number from 100 to 599 |
| `mode` | `ShipMode` |
| `ownerGeneration` | a whole number from 0 |
| `pr` | optional, a whole number from 1 |

## Decisions

Decision D53 of 2027-01-02, under the owner's delegation of 2027-01-01T19:25Z. Option A of issue 1695.

- `until` is no `IsoTimestamp`, because `githubRetry` returns `+275760-09-13T00:00:00.000Z` for the last reset that a date can hold, and `IsoTimestamp` has four digits for the year. A later reader compares instants with `Date.parse`, not as text.
- `until` is absolute. IF the clock goes back after `observedAt`, THEN the wait gets longer and never shorter. The card that reads the wait decides about a clock that went back.
- The schema is written inside `CardRun`, as for `ciWait`. An exported name without an importer needs a row in tests/surface/export-importers.test.ts.
- The row of `githubRetry` in `TEST_ONLY` of that test stays. The card with the first caller removes it.
- An aidlc version without the field keeps it when it saves the run, because `updateJson` keeps unknown top-level keys.
- A save writes the whole run file at once, so a stop in the middle leaves the run with the old or with the new wait. This card adds no write.
