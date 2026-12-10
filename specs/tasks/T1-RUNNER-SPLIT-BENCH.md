---
id: T1-RUNNER-SPLIT-BENCH
title: "bench/baseline.json sets the cli.start modules ceiling to the count on main, so the seven modules that the card runner split adds pass the bench job"
status: merged
branch: T1-RUNNER-SPLIT-BENCH
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-BENCH
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - bench/baseline.json
  - specs/tasks/T1-RUNNER-SPLIT-BENCH.md
dod_command: npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `bench/baseline.json`, the `modules` ceiling of journey `cli.start` shall equal the `modules` count that `npm run bench -- --json` reports for that journey on the base after `npm run build`.
  - R2. The change shall leave every other key and value of `bench/baseline.json` unchanged, including the `slack` and `allowance` entries of `modules`.
  - R3. The PR body shall give the reason for the higher ceiling, as `docs/OPERATIONS.md` (Loop benchmark, "A change that needs a higher ceiling") requires, and name `plans/card-runner-split.md`.
acceptance:
  - 1. `npm run build && npm run bench -- --check` exits 0 on the candidate. [R1] [dod]
  - 2. Reviewer-verified against the diff. Only the `modules` value of journey `cli.start` changes, and the new value equals the base count recorded in Attempt evidence. [R1] [R2]
  - 3. Reviewer-verified against the PR body. It states the count on the base, the limit before this card, the seven modules that the split adds to the CLI start, and the owner's approval of the raise. [R3]
depends_on: [T0-BENCH-START-CEILING]
budget: 10
tdd: false
sweep: "Main c05c15a9. `npm run build` then `npm run bench -- --json` gives modules count 264 against ceiling 254 on journey cli.start. The limit is 266: a count fails above the larger of 254 times 1.05 and 254 plus 10 (`bench/ratchet.ts`, `compare`). The five hook journeys count 114 to 118 modules and do not load the card runner. The trial of the split counts 271 on cli.start. `bench/baseline.json` is also in the allow paths of T0-BENCH-START-CEILING, which changes the `startFsCalls` values only."
forbid: [network, credentials]
non_goals:
  - "a change to any other metric, journey, slack or allowance"
  - "a change to bench/ratchet.ts or the rule that a ratchet never raises a ceiling"
  - "a cut of the modules that the CLI start loads"
hygiene: "Data only, no RED. One value changes, 2 counted lines; budget 10. Lessons checked 2026-12-10: a card whose import the CLI start reaches lists bench/baseline.json when main uses the allowance of the cli.start modules ceiling (T1-CONTINUE-REVIEW-2); a ceiling raise is owner-approved (T0-PATH-MATCH-CORE). The owner (asun28) approved the ceiling 264 in the session of 2026-12-10, with the budgets of the move cards; main a67b0cd6 counts 264. A base that counts another value needs the owner's approval of that value before the change."
---

# T1-RUNNER-SPLIT-BENCH

## Deliverable
The `modules` ceiling of journey `cli.start` in `bench/baseline.json` equals the count on main.
The move cards of `plans/card-runner-split.md` then pass the required `bench` job.

## Context
The bench counts each module that a journey loads (`bench/counter.ts`).
Journey `cli.start` loads `src/loop/card-runner.ts`; the five hook journeys do not.
Main c05c15a9 counts 264 modules on `cli.start` against the ceiling 254, and the limit is 266.

The split adds eight files under `src/loop/`.
Seven of them hold code and load at the CLI start.
`src/loop/card-host.ts` holds types only and does not load.
The trial of the split counts 271 modules, so the third new module fails the `bench` job.

With the ceiling at 264 the limit is 277, the larger of 264 times 1.05 and 264 plus 10.
The split then leaves a margin of 6 modules for other cards.
The least ceiling that passes the split is 259, with a limit of 271 and no margin.
This card takes the count on main, the rule of T0-BENCH-START-CEILING.

A ceiling raise needs the owner's approval (lesson T0-PATH-MATCH-CORE of 2026-12-02).
The owner (asun28) approved the ceiling 264 in the session of 2026-12-10, with the budgets of the move cards.
Main a67b0cd6 counts 264 modules on `cli.start`, the count of main c05c15a9.
A base that counts another value needs the owner's approval of that value before the change.

## Steps
1. On the base, run `npm run build`, then `npm run bench -- --json`, and record the `modules` count of journey `cli.start` in Attempt evidence.
2. Set the `modules` ceiling of journey `cli.start` to that count by hand; `--ratchet` never raises a ceiling.
3. Run the DoD.
4. Write the reason of R3 in the PR body.

## Size estimate
One changed value gives 2 counted lines (added plus deleted); budget 10.
The card file does not count (docs/OPERATIONS.md, Budget count).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- `npm run build && npm run bench -- --check` exits 0 on the candidate.
- The diff changes the one value of R1 and nothing else in `bench/baseline.json`.
- The PR body carries the reason of R3.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| Base count | Base 7379ff2c, and again after merging 63746a4b: `npm run build`, then `npm run bench -- --json`. | Journey `cli.start` `modules` count 264, ceiling 254. |
| 1 | `npm run build && npm run bench -- --check` on the candidate. | Exit 0; 6 journeys within their ceilings; `cli.start` modules 264/264. |
| 2 | `git diff origin/main -- bench/baseline.json`. | One line changes: `cli.start` `modules` 254 -> 264, equal to the base count. |
| 3 | `## PR summary` of this card, which the GitHub ship path makes the PR body. | States base count 264, limit 266 before the card, the eight new files that add seven modules, the owner's approval and `plans/card-runner-split.md`. |
| Guard sweep | `equivalent:` the card adds no guard; it changes one data value. | Not applicable. |
| Repair of R3 block F1 | Added `## PR summary`; the only input form is the card file text, read by `prBody`. | Section present, nine headings in order, no at sign. |

## PR summary

### What
This change raises the `modules` ceiling of bench journey `cli.start` in `bench/baseline.json` from 254 to 264. No other key or value changes.

### Why / Intent
The card runner split (`plans/card-runner-split.md`) moves code from `src/loop/card-runner.ts` to eight new files under `src/loop/`. The trial of the split counts 271 modules on `cli.start`, seven more than main. The limit before this card is 266: the larger of 254 times 1.05 and 254 plus 10 (`bench/ratchet.ts`). So the first move cards would fail the bench job. With ceiling 264, the limit is 277 (264 times 1.05), and 271 passes. A cut of the modules that the CLI start loads is a non-goal of the card.
Base count: main 7379ff2c (and again after merging 63746a4b) counts 264 modules on `cli.start` after `npm run build`.
Limit before this card: ceiling 254, limit 266.
Modules added by the split: the trial adds seven modules to the CLI start, from the new files `card-review-common.ts`, `card-host.ts`, `card-pre-review.ts`, `card-formal-gate.ts`, `card-formal-review.ts`, `card-closure.ts`, `card-ship-result.ts` and `card-ship.ts`; one of the eight adds no runtime module in the trial count (spec `specs/card-runner-split.md`, Bench ceiling).
Owner approval: the owner (asun28) approved the ceiling 264 in the session of 2026-12-10. Commit 3706aedf records the approval in `plans/card-runner-split.md`.

### How / Behaviour
One value in `bench/baseline.json` is edited by hand. `npm run bench -- --ratchet` never raises a ceiling, so a hand edit is the only path (`docs/OPERATIONS.md`, Loop benchmark).

### System impact
CLI/API/state compatibility: Not applicable: no command, option, record or configuration key changes.
Performance and resource lifetime: the CLI start may load up to 13 modules more than the base count 264 before the bench job fails. No runtime code changes.
Concurrency and locking: Not applicable: data file only.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
No tests change. The card is data only (`tdd: false`).
Failure cases: Not applicable: no new code path.
Evidence and verification limits: `npm run build && npm run bench -- --check` exits 0 on the candidate, with `cli.start` modules 264/264 and all 6 journeys within their ceilings. The full suite runs in CI.

### Risk
Low: one ceiling value, raised by 10 modules with owner approval.
Failure and detection: a later change that adds 14 or more modules to the base count 264 of the CLI start fails the `bench` CI job.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-BENCH, goal g-20261209182246-f74784, plan `plans/card-runner-split.md`.

### Docs
Not applicable: `docs/OPERATIONS.md` already describes a ceiling raise by hand.
