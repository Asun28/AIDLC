---
id: T0-MONITOR-DATA-CHECK
title: "`aidlc monitor check` refuses data that is not in the documented form and unknown tier names, and says when it evaluated no band (issue 1579)"
status: todo
branch: T0-MONITOR-DATA-CHECK
worktree: D:\wt\AIDLC\T0-MONITOR-DATA-CHECK
allow_paths:
  - src/cli/main.ts
  - src/maintain/bands.ts
  - tests/surface/incident.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MONITOR-DATA-CHECK.md
  - specs/tasks/T0-MONITOR-DATA-CHECK.md
dod_command: npm run typecheck && node --test tests/surface/incident.test.ts tests/surface/bands.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the JSON of `--data` is not an object with a list `baseline` of finite numbers and a list `recent` of objects with an ISO 8601 `at` and a finite number `value`, THEN `aidlc monitor check` shall refuse it and name the file and the field.
  - R2. `aidlc monitor check` shall accept as `at` the forms `YYYY-MM-DD` and `YYYY-MM-DDThh:mm`, the second with optional `:ss`, a fraction after the seconds, and an optional `Z` or `±hh:mm`. It shall ignore other keys of the data file.
  - R3. IF `tiers` in `bands.yaml` holds a key other than `1sigma`, `2sigma` and `3sigma`, THEN `parseBandsYaml` shall refuse the file with an issue at `tiers` that names the key. IF the parser gives `tiers` as anything but a plain object, as it does for `!!omap` and `!!set`, THEN `parseBandsYaml` shall refuse the file with an issue at `tiers` that asks for a plain mapping, whatever its keys are.
  - R4. WHEN `aidlc monitor check` refuses a file by R1 or R3, it shall exit 1, print nothing on stdout, and leave the ledger, the intents and the journal as they were, with and without `--file-intent`.
  - R5. WHEN `baseline` holds fewer samples than `min_samples`, or `recent` holds none, `aidlc monitor check` shall print `not evaluated: <reason>` in place of `no breach`, and in JSON add `notEvaluated` with the reason.
  - R6. WHERE no band is evaluated, `aidlc monitor check` shall exit 0, except that with `--file-intent` a ledger that it cannot read still gives exit 1.
  - R7. WHERE neither R1 nor R3 refuses a file and the bands are evaluated, `aidlc monitor check` shall give the output of a07eb669, also when a tier is left out.
  - R8. `docs/OPERATIONS.md`, Incident -> intent, shall state (a) the forms of `at` in R2 and that each number is finite, (b) the refusal of another form, of an unknown tier and of `tiers` that is not a plain mapping, with exit 1 and no write, (c) that a tier can be left out and its breaches are then not reported, (d) the two reasons for `not evaluated`, the JSON key, and exit 0 unless the ledger is refused, and (e) what `no breach` means.
  - R9. `changelog.d/T0-MONITOR-DATA-CHECK.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/incident.test.ts :: `T0-MONITOR-DATA-CHECK acceptance 1`, through the CLI. A breach is filed first, and its text output is checked. Then, with and without `--file-intent`, ten data files: a plain number; a list; no `recent`; the key `rate`; `value` as text, null and `1e999`; a `baseline` of objects; `at` as a number and with a space. Six bands files: one with the tier `3-sigma`, and five with `tiers` as an `!!omap` with the key `3-sigma`, `3sigma` and `[3sigma]`, a `!!set` with `3sigma`, and a `!!timestamp`. Each exits 1 with an empty stdout and the field on stderr, and each path keeps its bytes. [R1] [R3] [R4] [R7] [dod arm 2]"
  - "2. Same file :: `T0-MONITOR-DATA-CHECK acceptance 2`, through the CLI with `--file-intent`, each in text and JSON with exit 0: 7 of 8 baseline samples; no recent sample; five forms of `at` with other keys beside them, no breach; and a 3 sigma value with that tier left out. Then a ledger that does not parse, with data that evaluates no band. [R2] [R5] [R6] [R7] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. They hold the breaches in JSON and each ledger refusal. [R6] [R7] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: the data not checked; `value` or `baseline` of any type; `at` of any type or any text; a date alone, a time without an offset, an offset, or an offset without seconds refused; an unknown tier accepted; `tiers` that is not a plain object accepted; each reason left out; `min_samples` compared with `<=`; the reason missing from JSON or text; exit 1 without an evaluation; the ledger not read without an evaluation; a write before the check. [R1] [R2] [R3] [R4] [R5] [R6]"
  - "5. reviewer-verified against the diff: the texts of R8 and R9. [R8] [R9]"
depends_on: []
budget: 120
tdd: true
sweep: "On a07eb669 `git grep -n 'evaluateBands(\\|parseBandsYaml(' -- src` finds one caller of each outside src/maintain/bands.ts, `aidlc monitor check`. `git grep -n '3sigma' -- '*.yaml'` finds bands.yaml and templates/bands.yaml, both with the three known tiers."
forbid:
  - network
  - a new export of src/maintain/bands.ts
non_goals:
  - "an unknown key or a YAML tag elsewhere in `bands.yaml`: T0-BANDS-RULES-REFUSE R2 keeps the other keys"
  - "`evaluateBands`: a library caller that passes other data gets the present result"
  - "a message for the rules WE2 to WE4 when `recent` holds fewer than 3, 5 or 8 samples"
  - "the order and the age of the samples"
  - "a file that is not JSON or not YAML: the error of the parser stays"
diagnosis:
  root_cause: "The command casts the parsed data file to its type and checks nothing. It has one text for evaluated bands without a breach and for no evaluation. The schema of `tiers` drops unknown keys."
  repro: "With `bands.yaml` of `aidlc init`, 8 baseline values near 0.1 and `recent: [{at, rate: 0.9}]`, `aidlc monitor check` prints `no breach` and exits 0. With the key `value` it prints a 3sigma breach."
  same_class: "The sweep: the command is the only reader of both files."
doc_sync: "docs/OPERATIONS.md, Incident -> intent, is part of the card. docs/ARCHITECTURE.md and the skills do not describe the data file."
---

# T0-MONITOR-DATA-CHECK

Issue: 1579

## Deliverable
`aidlc monitor check` prints `no breach` only when it evaluated the bands on data in the documented form.

## Decisions
- The schema of the data file stays private to src/cli/main.ts, so the public surface does not change. The tier names are refused in `BandsConfig`, where T0-BANDS-RULES-REFUSE refuses `rules`.
- Too few samples is a valid state of a new metric, so it exits 0. A script that needs the difference reads `notEvaluated`.
- `at` is checked although no rule reads it, because the JSON output copies it into the breach.

## Contract change
- Data of another form was evaluated by coercion with exit 0, or ended with an error of JavaScript such as `Cannot read properties of undefined`. It now exits 1 with the field.
- `BandsConfig.parse` and `parseBandsYaml` accepted and dropped an unknown key under `tiers`, and every key of a `tiers` that is a Map or a Set. They now throw.
- `no breach` becomes `not evaluated: <reason>` when no band was evaluated. JSON gains the optional key `notEvaluated`; `breaches` and `filed` stay.

## RED
On the base both tests fail. Acceptance 1: exit 0 and `no breach` for the first data file after the filed breach. Acceptance 2: `no breach` in place of the reason.

## Order
- After T0-EVIDENCE-RETAIN-SOURCE and T0-AUDIT-LOST-RECORDS, which change other lines of src/cli/main.ts and docs/OPERATIONS.md.
- T0-REVIEWER-ENV-NAMES changes other lines of the same two files, and T0-HOOK-NESTED-COMMANDS other lines of docs/OPERATIONS.md. Both are stopped. T0-MOVE-CHECK-CREATE-REQUIRE shares no file. This card waits for none of them.

## Attempt evidence
RED: commit 55a76ed3 holds only the two tests; both fail on `no breach`, as section RED states. Commit 13fbb4de: acceptance 1 fails on a YAML `!!omap` with the tier `3-sigma`, exit 0 and `no breach`. Commit 5f7a2ca5, after the amendment of R3: acceptance 1 fails on an `!!omap`, which gets the message for an unknown tier in place of the message for a plain mapping.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-MONITOR-DATA-CHECK acceptance 1` in tests/surface/incident.test.ts; "a plain number" is tested as the whole file and as an entry of `recent` | pass |
| 2 | `T0-MONITOR-DATA-CHECK acceptance 2` in the same file | pass |
| 3 | the DoD; the other tests of its five files have no changed line | pass |
| 4 | the 24 mutants below, each alone on a copy, against the tests of 1 and 2; the unchanged copy passes both | each fails a test |
| 5 | the texts of docs/OPERATIONS.md, Incident -> intent, and changelog.d/T0-MONITOR-DATA-CHECK.md | for the reviewer |

Mutants that fail acceptance 1: the data not checked; `value` of any type; `value` coerced; `baseline` of any type; `at` of any type; `at` of any text; a date alone refused; an unknown tier accepted; the tier message lost; the plain-mapping check removed; a write before the check; one wrong field named; every wrong field named; a wrong top level not named.
Mutants that fail acceptance 2: a date alone refused; a time without an offset refused; an offset refused; an offset without seconds refused; no reason for a short baseline; no reason for an empty `recent`; `min_samples` compared with `<=`; the reason missing from JSON; the reason missing from text; exit 1 without an evaluation; the ledger not read without an evaluation; a write before the check.
