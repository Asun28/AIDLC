---
id: T0-BENCH-START-CEILING
title: "bench/baseline.json sets each journey's startFsCalls ceiling to the count on main, so a card that adds a file under src/ passes the bench job"
status: todo
allow_paths:
  - bench/baseline.json
  - specs/tasks/T0-BENCH-START-CEILING.md
dod_command: npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `bench/baseline.json`, the `startFsCalls` ceiling of each journey shall equal the `startFsCalls` count that `npm run bench -- --json` reports for that journey on the base after `npm run build`.
  - R2. The change shall leave every other key and value of `bench/baseline.json` unchanged, including the `slack` and `allowance` entries of `startFsCalls`.
  - R3. The PR body shall give the reason for the higher ceiling, as `docs/OPERATIONS.md` (Loop benchmark, "A change that needs a higher ceiling") requires, and shall name issue 889.
acceptance:
  - 1. `npm run build && npm run bench -- --check` exits 0 on the candidate. [R1] [dod]
  - 2. Reviewer-verified against the diff. Only the `startFsCalls` values inside `journeys` change, and each new value equals the base count recorded in Attempt evidence. [R1] [R2]
  - 3. Reviewer-verified against the PR body. It states that `bin/resolve-entry.js` checks every file under `src/` before it loads `dist/`, that main sits at the limit (count 143, ceiling 118 plus allowance 25), and that the lasting fix stays open in issue 889. [R3]
depends_on: []
budget: 20
tdd: false
sweep: "Main 4fcf63cd. `npm run build` then `npm run bench -- --json` gives startFsCalls count 143 against ceiling 118 on journey hook.pre-bash; the limit is 143 (ceiling plus allowance 25). `git grep -n startFsCalls -- bench/baseline.json` gives 8 lines: slack, allowance and 6 journeys."
forbid: [network, credentials]
non_goals:
  - "the realpath cut or a cheaper freshness check in bin/resolve-entry.js; issue 889 stays open for the lasting fix"
  - "a change to any other metric, journey, slack or allowance"
  - "a change to bench/ratchet.ts or the rule that a ratchet never raises a ceiling"
hygiene: "Data only, no RED. Six values change, 12 counted lines; budget 20. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-BENCH-START-CEILING

## Deliverable
Each journey's `startFsCalls` ceiling in `bench/baseline.json` equals today's count on main.
A card that adds one file under `src/` then passes the required `bench` job.

## Context
The `bench` job fails PR 960 (T1-AMBITION-ASSESSMENT) on every journey with startFsCalls 144.
The limit is 143: ceiling 118 plus the allowance of 25.
Main already measures 143, because `bin/resolve-entry.js` checks every file under `src/` before it loads `dist/`.
Each new file under `src/` adds to the count, so the next card that adds one fails CI whatever it changes.

The owner ruled on 2026-12-09, in session, to raise the ceiling in a separate card and then continue T1-AMBITION-ASSESSMENT.
Option A of issue 889 is this change; the owner had already authorized it as a stopgap.
The recommended lasting fix of issue 889 (the realpath cut) is a separate decision and stays open.

## Steps
1. On the base, run `npm run build`, then `npm run bench -- --json`, and record each journey's `startFsCalls` count in Attempt evidence.
2. Set each journey's `startFsCalls` ceiling to that count by hand; `--ratchet` never raises a ceiling.
3. Run the DoD.
4. Write the reason of R3 in the PR body.

## Size estimate
Six changed values give 12 counted lines (added plus deleted); budget 20.
The card file does not count (docs/OPERATIONS.md, Budget count).

## Attempt evidence
Base 1023adc5 (re-measured 2026-12-10 after merging main; first measured on 0f33f237). `npm run build` then `npm run bench -- --json` on the base gives these `startFsCalls` counts.

| journey | base count | old ceiling | new ceiling |
|---|---|---|---|
| hook.pre-bash | 143 | 118 | 143 |
| hook.pre-edit | 143 | 118 | 143 |
| hook.prompt | 143 | 118 | 143 |
| hook.stop | 143 | 118 | 143 |
| hook.stop.200-goals | 143 | 118 | 143 |
| cli.start | 143 | 118 | 143 |

Guard sweep: none; the card adds no guard (`tdd: false`, data change only).
DoD `npm run build && npm run bench -- --check`: exit 0, "bench: every count within its ceiling (6 journeys)".

## PR summary
### What
This change sets the `startFsCalls` ceiling of each of the 6 journeys in `bench/baseline.json` from 118 to 143. No other key changes.

### Why / Intent
`bin/resolve-entry.js` checks every file under `src/` before it loads `dist/`. Each new file under `src/` adds file system calls at start. Main sits at the limit: count 143, ceiling 118 plus allowance 25. A card that adds a file under `src/` fails the bench job. The lasting fix stays open in issue 889. The owner chose this option on 2026-12-09.

### How / Behaviour
Each ceiling equals the count that `npm run bench -- --json` reports on the base after `npm run build`. `--ratchet` never raises a ceiling, so the values are set by hand.

### System impact
Bench gate only. No runtime code changes.

### Security
None.

### Tests and review
`npm run build && npm run bench -- --check` exits 0. Attempt evidence in the card lists each count.

### Risk
Low. The allowance of 25 now applies above 143.

### Ownership
aidlc loop maintainers.

### Docs
None. `docs/OPERATIONS.md`, Loop benchmark, already says that a higher ceiling is set by hand with a reason in the PR body.
