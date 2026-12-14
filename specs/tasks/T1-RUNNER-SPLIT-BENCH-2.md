---
id: T1-RUNNER-SPLIT-BENCH-2
title: "bench/baseline.json sets the cli.start modules ceiling to the count on main after stage 2 of the card runner split, so a later card can add a module to the CLI start"
status: merged
branch: T1-RUNNER-SPLIT-BENCH-2
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-BENCH-2
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - bench/baseline.json
  - specs/tasks/T1-RUNNER-SPLIT-BENCH-2.md
dod_command: npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `bench/baseline.json`, the `modules` ceiling of journey `cli.start` shall equal the `modules` count that `npm run bench -- --json` reports for that journey on the base after `npm run build`.
  - R2. The change shall leave every other key and value of `bench/baseline.json` unchanged, including the `slack` and `allowance` entries of `modules`.
  - R3. The PR body shall give the reason for the higher ceiling, as `docs/OPERATIONS.md` (Loop benchmark, "A change that needs a higher ceiling") requires, and name `plans/card-runner-split-2.md`.
acceptance:
  - 1. `npm run build && npm run bench -- --check` exits 0 on the candidate. [R1] [dod]
  - 2. Reviewer-verified against the diff. Only the `modules` value of journey `cli.start` changes, and the new value equals the base count recorded in Attempt evidence. [R1] [R2]
  - 3. Reviewer-verified against the PR body. It states the count on the base, the limit before this card, the four modules that stage 2 adds to the CLI start, each other card that added a module since main a8389063, and the owner's approval of that count (decision D5 for 276, decision D7 for 277). [R3]
depends_on: [T1-RUNNER-SPLIT-ACT]
budget: 10
tdd: false
sweep: "Main a8389063. `npm run build` then `npm run bench -- --json` gives modules count 272 against ceiling 264 on journey cli.start. The limit is 277: a count fails above the larger of 264 times 1.05 and 264 plus 10 (`bench/ratchet.ts`, `compare`). Each of the four move cards of `plans/card-runner-split-2.md` adds one module, and the trial's end state counts 276. Card T0-CLOSE-RUN-RECORDS (todo, registered 2026-12-11) imports `src/artifacts/run-records.ts` into `src/loop/card-closure.ts` and adds one module more: where it merges before this card, the base counts 277. The five hook journeys do not load the card runner. Three other cards that are not merged list `bench/baseline.json`, and each is superseded: T0-CARD-LEASE-HEARTBEAT, T0-HOOK-GIT-PREFETCH and T0-HOOK-LAZY. No test and no doc names the value 264: `tests/surface/bench.test.ts` builds its own baselines, and `tests/surface/hook-lazy.test.ts` reads the `depBytes` ceilings of the hook journeys."
forbid: [network, credentials]
non_goals:
  - "a change to any other metric, journey, slack or allowance"
  - "a change to bench/ratchet.ts or the rule that a ratchet never raises a ceiling"
  - "a cut of the modules that the CLI start loads"
hygiene: "Data only, no RED. One value changes, 2 counted lines; budget 10. Lessons checked 2026-12-11: a ceiling raise is owner-approved (T0-PATH-MATCH-CORE); the Attempt evidence table and the PR summary are written before the final DoD run (T1-CONTEXT-PACK-POSIX). The owner (asun28) approved the raise in the session of 2026-12-11 (decision D5 of intent/card-runner-split-2.md): the first 'yes' of the answer 'yes, yes, yes' to three questions, of which the first was 'raise the cli.start modules ceiling after the ACT move (276 against a limit of 277)'. The owner also approved the count 277 in that session (decision D7): 'yes' to the question 'approve the ceiling raise at 277 if T0-CLOSE-RUN-RECORDS merges before the ACT move?'. The planners read D7 as each order in which that card merges before this one. A base that counts another value, or 277 without that card, needs the owner's approval of that value before the change."
---

# T1-RUNNER-SPLIT-BENCH-2

Plan `plans/card-runner-split-2.md`, step 7. Spec `specs/card-runner-split-2.md`, R16 and section Follow-up cards.

## Deliverable
The `modules` ceiling of journey `cli.start` in `bench/baseline.json` equals the count on main after the four move cards of stage 2.
A later card that adds a module to the CLI start then passes the required `bench` job.

## Context
The bench counts each module that a journey loads (`bench/counter.ts`).
Journey `cli.start` loads `src/loop/card-runner.ts` and each family file that holds code; the five hook journeys do not.
Main a8389063 counts 272 modules on `cli.start` against the ceiling 264, and the limit is 277.

Each of the four move cards adds one file that holds code, so the trial's end state counts 276.
One more module from another card then fits, and two do not.

Card T0-CLOSE-RUN-RECORDS, registered on 2026-12-11, imports `src/artifacts/run-records.ts` into `src/loop/card-closure.ts`.
That adds one module to the CLI start.
Where that card merges before this one, the base counts 277, the last count that passes.

With the ceiling at 276 the limit is 289, the larger of 276 times 1.05 and 276 plus 10.
That leaves a margin of 13 modules for other cards.
With the ceiling at 277 the limit is 290.
This card takes the count on main, the rule of T0-BENCH-START-CEILING and of T1-RUNNER-SPLIT-BENCH.

A ceiling raise needs the owner's approval (lesson T0-PATH-MATCH-CORE of 2026-12-02).
The owner (asun28) approved the raise in the session of 2026-12-11 (decision D5 of `intent/card-runner-split-2.md`); the question named the count 276.
The owner then approved the count 277 on a base that holds card T0-CLOSE-RUN-RECORDS (decision D7).
A base that counts another value needs the owner's approval of that value before the change.

## Steps
1. On the base, run `npm run build`, then `npm run bench -- --json`, and record the `modules` count of journey `cli.start` in Attempt evidence.
2. Where the count is 276, go to step 3. Where it is 277 and the base holds the merge of card T0-CLOSE-RUN-RECORDS, go to step 3. Otherwise stop: report the count and each card that added a module since main a8389063. The owner approves the value before step 3.
3. Set the `modules` ceiling of journey `cli.start` to that count by hand; `--ratchet` never raises a ceiling.
4. Write the Attempt evidence table and the reason of R3 in the PR summary, which becomes the PR body.
5. Run the final DoD.

## Size estimate
One changed value gives 2 counted lines (added plus deleted); budget 10.
The card file does not count (docs/OPERATIONS.md, Budget count).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the diff changes the one value of R1 and nothing else in `bench/baseline.json`, and the PR body carries the reason of R3.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `npm run build && npm run bench -- --check` on the candidate | exit 0 |
| 2 | Base origin/main c9ce29f6 (T1-RUNNER-SPLIT-ACT merged at 9efd4937); `npm run build`, then `npm run bench -- --json` | journey `cli.start` counts 276 modules against ceiling 264; the diff sets only that value to 276 |
| 3 | `git log --oneline a8389063..c9ce29f6` | T0-CLOSE-RUN-RECORDS is not merged; the count 276 is the count of decision D5, so step 2 goes to step 3 |

Other `cli.start` counts on the base, not changed by this card: depBytes 1269004 (ceiling 1267883), startFsCalls 157 (ceiling 143), both within their allowance.

Guard sweep: none. The card changes one data value, and `tdd: false`.

Repair after R3 decision 2 (F1, pr-summary-fallback): the PR summary now holds all nine headings in order, with each labelled line of `PR-TEMPLATE.md`. The repair changes card prose only and adds no input form or failure path.

## PR summary

### What
`bench/baseline.json` sets the `modules` ceiling of journey `cli.start` from 264 to 276.

### Why / Intent
Step 7 of `plans/card-runner-split-2.md`. Main a8389063 counted 272 modules on `cli.start` against the ceiling 264. The four move cards of stage 2 (T1-RUNNER-SPLIT-FINDINGS, T1-RUNNER-SPLIT-ASSESS, T1-RUNNER-SPLIT-ATTEMPT, T1-RUNNER-SPLIT-ACT) each add one family file, so base c9ce29f6 counts 276. The limit before this card is 277: the larger of 264 times 1.05 and 264 plus 10. No other card added a module to the CLI start since a8389063, and T0-CLOSE-RUN-RECORDS is not merged. The owner (asun28) approved the count 276 on 2026-12-11, decision D5 of `intent/card-runner-split-2.md`. With the ceiling at 276 the limit is 289, so a later card can add a module. The option not taken: a cut of the CLI start modules, which is a non-goal of this card.

### How / Behaviour
One value changes by hand, because `--ratchet` never raises a ceiling. Slack, allowance and every other ceiling stay unchanged.

### System impact
The required `bench` job allows up to 289 modules on `cli.start`.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: no process, file read or file write changes; only the benchmark limit rises.
Concurrency and locking: Not applicable: the change takes no lock and adds no run path.

### Security
The change sets one benchmark number.
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no log, error or record content changes.
Dependency changes: Not applicable: no package changes.

### Tests and review
No test changes, because the card is data only and `tdd: false`.
Failure cases: Not applicable: the card adds no failure path.
Evidence and verification limits: `npm run build && npm run bench -- --check` exits 0 on Windows 11 with Node 22, and `cli.start` counts 276 against 276. `tests/surface/bench.test.ts` and `tests/surface/hook-lazy.test.ts` pass, 15 tests. The full suite runs in CI only.

### Risk
Low. Only the benchmark limit rises, from 277 to 289 modules.
Failure and detection: A slower CLI start can pass the `bench` job until a later card lowers the ceiling; `npm run bench -- --check` prints each count.
Rollback and state recovery: Revert this commit to restore the ceiling 264. The change leaves no state behind.

### Ownership
Card T1-RUNNER-SPLIT-BENCH-2 of `plans/card-runner-split-2.md`, goal g-20261214032727-ba47b7. No issue.

### Docs
Not applicable: no doc names the value 264, and the loop behaviour does not change, so no changelog entry.
