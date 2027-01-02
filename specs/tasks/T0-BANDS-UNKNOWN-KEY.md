---
id: T0-BANDS-UNKNOWN-KEY
title: "monitor check refuses an unknown key of the bands file"
status: todo
branch: T0-BANDS-UNKNOWN-KEY
worktree: D:\wt\AIDLC\T0-BANDS-UNKNOWN-KEY
allow_paths:
  - src/maintain/bands.ts
  - tests/surface/bands.test.ts
  - tests/surface/incident.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-BANDS-UNKNOWN-KEY.md
  - specs/tasks/T0-BANDS-UNKNOWN-KEY.md
dod_command: npm run typecheck && node --test tests/surface/bands.test.ts tests/surface/incident.test.ts tests/surface/json-errors.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/templates.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the top level of a bands file or one of its tiers holds a key that its schema does not name, THEN `parseBandsYaml` shall throw a `ZodError` with an issue at that place that names each such key whole.
  - R2. WHEN `parseBandsYaml` names an unknown key, a key under `tiers` included, it shall write each control or format character of the key as a `\u` escape.
  - R3. WHEN `aidlc monitor check` meets a file that R1 refuses, it shall exit 1, print nothing on stdout and write no ledger, intent or journal line.
  - R4. A bands file with known keys only shall load as before, and every other issue shall keep its path and its message.
  - R5. docs/OPERATIONS.md, "Form of the input", shall state the refusal of R1.
acceptance:
  - 1. tests/surface/bands.test.ts :: a key that the bands file or one of its tiers does not know is refused at its place and named whole, with its control characters escaped - six keys, each at the top level and in each of the three tiers, among them `__proto__`, the merge key `<<` and one of 200 characters; two keys at once. [R1] [dod arm 2]
  - 2. The same test - ESC, U+009B and U+202E in a key at the top level, in a tier and under `tiers`. [R2] [dod arm 2]
  - 3. tests/surface/incident.test.ts :: aidlc monitor check refuses a bands file with a misspelled key, where the dropped key filed an incident for a drop - `directoin` and a tier with `route`, in text with and without `--file-intent`, and in JSON. [R3] [dod arm 2]
  - 4. tests/surface/bands.test.ts :: the test of item 1 loads a file with every known key. The earlier tests of the DoD pass with no assertion changed. [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff - the sentence of docs/OPERATIONS.md, and the changelog fragment states the change in one line. [R5]
depends_on: []
budget: 60
tdd: true
sweep: "git grep -n 'parseBandsYaml\\|BandsConfig\\|BandTier' -- src tests: `aidlc monitor check` is the only reader in src. bands.yaml, its template and every bands text in tests/ hold known keys only, apart from the data file that json-errors.test.ts passes as a bands file to get a refusal."
forbid: ["Weaker existing assertions", "A change of evaluateBands or of the ledger", "Exceeding 60 changed lines"]
non_goals:
  - "A spelling suggestion in the error."
  - "Other keys of the data file, which the guide says are ignored."
  - "`BandsConfig.parse` called by a library user: it refuses the key too, and its error holds the key as written."
  - "Control characters in the error of a file that is not YAML."
diagnosis:
  root_cause: "The two schemas are plain z.object, which drops an unknown key. A misspelled optional key then reads as not set and its default applies."
  same_class: "`tiers` has been strict since T0-MONITOR-DATA-CHECK. T0-OPS-UNKNOWN-KEY and T0-EVAL-UNKNOWN-KEY closed the same gap in aidlc.ops.json and in the eval cases."
doc_sync: "docs/OPERATIONS.md is part of the card. docs/ARCHITECTURE.md does not describe the keys."
---

# T0-BANDS-UNKNOWN-KEY

## Deliverable

A misspelled key in `bands.yaml` stops `aidlc monitor check` instead of being dropped.

## What a dropped key does today

| Misspelled key | Default that applies | Effect |
|---|---|---|
| `direction` | `both` | with `directoin: above`, a drop files an incident that the file excludes |
| `min_samples` | 8 | a file that asks for 30 samples is evaluated with 8 |
| `dedupe_window_ms` | 6 hours | the same breach is filed again earlier or later than the file says |

## Decisions

Under the owner's delegation of 2027-01-02T07:56Z, as for aidlc.ops.json and the eval cases.

- Refuse, do not warn. An unknown tier name is already refused.
- The thrown error stays a `ZodError` that is also an `Error`: in zod 4 that is `z.ZodRealError`. A plain `new z.ZodError` is no `Error`, and the CLI then prints no JSON error line.
- Cost: a file with a note in a key of its own, or with the merge key `<<`, stops after the upgrade. The YAML parser never applied `<<` here; it was dropped as an unknown key. The changelog line names both.
- The helper `check` of incident.test.ts sets a home without git settings, so that the new test does not read those of the machine.
