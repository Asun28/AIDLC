---
id: T0-PILOT-LAUNCH-ONCE
title: "The text pilot's launch takes each run directory once, so a second launch can no longer replace the first transcript or reset its baseline (issue 1364)"
status: todo
branch: T0-PILOT-LAUNCH-ONCE
worktree: D:\wt\AIDLC\T0-PILOT-LAUNCH-ONCE
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/scripts/pilot.ts
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-LAUNCH-ONCE.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After its link, tools and boundary checks pass, `launch` shall create `<run>/launch.reserved` exclusively before it reads the baseline or starts the worker, and never remove it.
  - R2. When the run directory holds `launch.reserved`, `transcript.jsonl` or `launch.json`, `launch` shall refuse before any process starts, with an error that names the run directory and that file.
  - R3. A refused launch shall leave every file beside `work/` in the run directory unchanged, byte for byte, and shall create no reservation.
  - R4. `launch` shall create `transcript.jsonl` and `launch.json` exclusively, also when the worker fails, times out or does not start.
  - R5. After its freeze sentence, `prereg.md` shall record (a) this card and issue, (b) the replaced transcript, `launch.json` and baseline, (c) the one-launch rule, and (d) that the card grants no retry, resume or spend.
  - R6. The Launch recipe prose of `prereg.md` shall state (a) the reservation file, created exclusively before the baseline and the worker and never removed, (b) the refusal and what it names, and (c) a new run directory for each new launch, a replacement included.
  - R7. The candidate shall leave `snapshot`, `score`, `exposure`, `decide`, the boundary, the fenced launch recipe arguments, the caps, `src/` and every card but this one unchanged.
acceptance:
  - 1. `T1-TEXT-PILOT-HARNESS acceptance 2` (arguments) passes with a fresh run directory for each of its three launches, unchanged argument, budget and timeout assertions, and its listing assertion, marked `T0-PILOT-LAUNCH-ONCE acceptance 1`, holding `launch.reserved`. RED on the base at that listing assertion. [R1] [dod arm 2]
  - 2. `T1-TEXT-PILOT-HARNESS acceptance 2` (failed worker) passes with its listing assertion, marked `T0-PILOT-LAUNCH-ONCE acceptance 2`, holding `launch.reserved` beside the failure pair. RED on the base at that assertion. [R1] [R4] [dod arm 2]
  - 3. The new test `T0-PILOT-LAUNCH-ONCE acceptance 3` passes: after a success, a timeout, a startup failure, a reservation alone or one output alone, a new launch is refused, naming the run directory and the file, with zero runner calls and unchanged host files. RED on the base at the success case's refusal. [R1] [R2] [R3] [dod arm 2]
  - 4. The new test `T0-PILOT-LAUNCH-ONCE acceptance 4` passes: while a pending scripted runner holds the first launch, a second launch is refused with one runner call in all, and the first then writes its pair. RED on the base at the call count. [R1] [R2] [dod arm 2]
  - 5. Reviewer-verified against the diff: `pilot.ts` changes only `launch` and its doc comment: the reservation, the refusal and the two output writes. [R4] [R7]
  - 6. Reviewer-verified against the diff: R5 and R6 hold, and `prereg.md` changes only by the correction line and one Launch recipe prose line. [R5] [R6]
  - 7. Reviewer-verified against the diff: R7 holds, and the test file changes only the run directories of the arguments test, the two listing assertions, two helpers and the two new tests. [R7]
  - 8. Attempt evidence holds RED as the `not ok` line and the first error line of each failing test, verbatim, and the Mutants table result. [R1] [R2] [R3] [R4]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PILOT-DOD-PROBE]
budget: 58
tdd: true
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/ or any card other than this one"
non_goals:
  - "a retry, resume, continuation or replacement path in `launch`, an override of the refusal, or any spend authority"
  - "removing or expiring a reservation: an interrupted launch keeps its run directory taken"
  - "the host evidence, exposure and short-card fixes of issues 1365 to 1367"
hygiene: "Prototype on 5549e820 with the T0-PILOT-VALID-TASK and T0-PILOT-DOD-PROBE prototypes applied: 53 changed lines outside the card file (prereg.md 2, pilot.ts 10, test 41). Budget 58 is 110% of 53. No changelog fragment: only the eval harness changes, and `eval/` is outside the package `files`."
---

# T0-PILOT-LAUNCH-ONCE

Issue: 1364

## Deliverable
A second `launch` in one run directory is now refused, and the first launch's files stay byte for byte. Today `launch` reads HEAD on every call. It then replaces `transcript.jsonl` and `launch.json`, also after a worker failure. A reused directory loses the evidence of the earlier spend, and a worker's commit becomes the next baseline.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1364) is the decision under the owner's delegation: READY, no owner question. This card takes its reservation, refusal, exclusive writes and tests. The issue text is unchanged since it was filed at 04:33Z.

## Design
- `launch` checks the two outputs, then creates `launch.reserved` with the `wx` flag. Both steps follow the link, tools and `boundaryCommand` checks and precede `rev-parse HEAD`.
- A refusal by the earlier checks leaves no reservation, as the existing link test asserts. A directory with an output gets no reservation and keeps its bytes.
- The reservation precedes the first `await`, so a second launch in the same process sees it. The `wx` flag makes it atomic between processes. It holds an ISO time that nothing reads.
- One helper `once` writes the reservation and both outputs with `wx`. M1 loosens that one flag. No test makes an output appear while the worker runs.
- The failure receipts stay: a startup failure still writes the `not started` receipt and an empty transcript.
- A launch that fails after its reservation, at `rev-parse` included, keeps the directory taken. A new launch then needs a new run directory and snapshot.
- On Linux `runDir` changes the working directory and returns the relative `D:/run`. The arguments test therefore creates each run directory just before its launch.

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | `once` writes with `w`, not `wx` | acceptance 3, acceptance 4 |
| M2 | no check for an existing output | acceptance 3 |
| M3 | the output check reads `transcript.jsonl` only | acceptance 3 |
| M4 | the output check reads `launch.json` only | acceptance 3 |
| M5 | `launch` removes the reservation after it writes the pair | harness acceptance 2 (two tests), acceptance 4 |
| M6 | the reservation is taken after the worker returns | acceptance 3, acceptance 4 |
| M7 | the refusal does not name the run directory | acceptance 3, acceptance 4 |
| M8 | an existing reservation surfaces as the raw `EEXIST` error | acceptance 3, acceptance 4 |
| M9 | the refusal for an output does not name the file | acceptance 3 |

## Order with other cards
This card is the third of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It runs after T0-PILOT-DOD-PROBE, which runs after T0-PILOT-VALID-TASK. Its change is independent of both; only the shared files order it.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 53 lines outside this file, which leaves 46 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts
```
- Expected exit code: 0
- Assertion: 16 tests pass. On the base, 4 fail, each at an assertion, not at load.

## Draft evidence
In `_local/orch-2026-12-19/issue-1364/`, on 5549e820 with the T0-PILOT-VALID-TASK and T0-PILOT-DOD-PROBE prototypes: `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt` and `dod.txt` (all by `evidence.sh`), `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
A second text pilot `launch` in one run directory is now refused. The first launch's transcript, `launch.json` and baseline stay unchanged.
### Why / Intent
Issue 1364: a reused run directory lost the evidence of the earlier spend, and a worker's commit became the next baseline. No retry or override path is added.
### How / Behaviour
`launch` refuses a directory that holds `transcript.jsonl` or `launch.json`. It then creates `launch.reserved` with the `wx` flag before `rev-parse HEAD` and the worker. It writes both outputs with `wx` and never removes the reservation.
### System impact
CLI/API/state compatibility: a run directory with an earlier output or reservation now makes `launch` exit 1; nothing else changes.
Performance and resource lifetime: one more small file per run directory; no new process.
Concurrency and locking: the `wx` reservation lets one launch take a directory; an interrupted launch keeps it taken.
### Security
Permissions and trust boundaries: Not applicable: the boundary, recipe and caps are unchanged.
Untrusted input: Not applicable: no new input.
Secrets and personal data: the refusal names only the run directory and a file name.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/text-pilot.test.ts` gives each arguments launch a fresh directory, lists `launch.reserved` and adds acceptance 3 and 4.
Failure cases: refusal after a success, a timeout, a startup failure, a reservation alone, one output alone, a dangling output link and a concurrent launch.
Evidence and verification limits: the DoD below passes on Windows; no pilot launch or model call ran (issue 914 hold).
### Risk
Low: only the eval harness changes, and `eval/` is not in the package.
Failure and detection: a refused launch exits 1 with `run directory <run> is taken: it holds <file>`.
Rollback and state recovery: revert the commit; a reservation file can stay in a run directory and is harmless.
### Ownership
Card T0-PILOT-LAUNCH-ONCE, goal g-20261221214222-d28e22, issue 1364.
### Docs
`eval/text-ablation/pilot/prereg.md` holds the correction line and the Launch recipe rule. No changelog: `eval/` is outside the package.

## Attempt evidence
RED on f5ec8185 (test only, pass 12, fail 4): each row quotes the `not ok` line and the first error line verbatim.

| Item | Proof | Result |
|---|---|---|
| 1 | harness arguments test listing | pass; RED `not ok 4 - T1-TEXT-PILOT-HARNESS acceptance 2: launch hands the shared runner the boundaryCommand result with the prereg.md parameters, the caps and the wall clock, and keeps the host artifacts outside work/ [R5] [R13]` / `T0-PILOT-LAUNCH-ONCE acceptance 1` |
| 2 | harness failed-worker test listing | pass; RED `not ok 6 - T1-TEXT-PILOT-HARNESS acceptance 2: a failed, a timed-out and a missing worker make launch fail after it writes the transcript and launch.json [R15]` / `T0-PILOT-LAUNCH-ONCE acceptance 2` |
| 3 | `T0-PILOT-LAUNCH-ONCE acceptance 3`, a dangling `launch.json` link included | pass; RED `not ok 7 - T0-PILOT-LAUNCH-ONCE acceptance 3: after a success, a timeout, a startup failure or an interruption, or beside one output, launch refuses the run directory before any process and keeps its files byte for byte [R1] [R2] [R3]` / `error: 'Missing expected rejection.'` |
| 4 | `T0-PILOT-LAUNCH-ONCE acceptance 4` | pass; RED `not ok 8 - T0-PILOT-LAUNCH-ONCE acceptance 4: while a launch waits on its worker, a second launch of the run directory is refused before any process, and the first then writes its own pair [R1] [R2]` / `Expected values to be strictly deep-equal:` |
| 5-7 | diff: `launch` only, prereg 2 lines, test parts named | R3 |
| 8 | Mutants M1-M9 each fail the tests the Mutants table names; `existsSync` in place of `lstatSync` fails acceptance 3 | killed 10/10 |
| 9 | `npm run typecheck` (with `check:tree`) | exit 0 |
