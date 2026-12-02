---
id: T0-TYPES-ENUM-ONCE-2
title: "The CLI, the card runner and the GitHub ship path take the enumerations of core/types.ts"
status: merged
branch: T0-TYPES-ENUM-ONCE-2
worktree: D:\wt\AIDLC\T0-TYPES-ENUM-ONCE-2
allow_paths:
  - src/cli/main.ts
  - src/loop/card-runner.ts
  - src/delivery/github-ship.ts
  - tests/surface/enum-once.test.ts
  - specs/tasks/T0-TYPES-ENUM-ONCE-2.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/scenarios/t0-flow.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-no-run.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. These sites shall take the schema or its type from `src/core/types.ts` in place of a written member list. `src/cli/main.ts:825`, the `effort` option type of `card next`: `EffortLevel`. `src/loop/card-runner.ts:83`, the `mode` of the `ship` member of `CardDirective`: `ShipMode`. `src/loop/card-runner.ts:2908`, read at `:2923`, the outcome check of `completeEnvelope`: `PreReviewOutcome.options`, in the form of the `RunStatus` check at `:2924`. `src/delivery/github-ship.ts:621`, the `mode` parameter of `baseSync`: `ShipMode`. `src/core/types.ts` does not change.
  - R2. Behaviour shall stay as on main. The `--effort` value of `card next` reaches `CardRunner.next` as on main (`main.ts:824` declares no choices, so commander checks nothing). `completeEnvelope` recovers an R3 result envelope for exactly the outcomes `pass`, `block`, `no-verdict` and `quota-hold`. The ship directive JSON and the base sync of both modes do not change.
  - R3. The check of acceptance 1 shall be one new test appended to `tests/surface/enum-once.test.ts` that reuses its `SCAN`, `listOf` and `read`; no existing line of that file changes, and no other test file changes.
acceptance:
  - 1. Scan test, new in `enum-once.test.ts`: no member list of `SCAN` (`:17-25`) occurs in `src/cli/main.ts`, `src/loop/card-runner.ts` or `src/delivery/github-ship.ts`. RED on main (`src/cli/main.ts: low, medium, high, xhigh, max`). [R1] [R3] [dod arm 3]
  - 2. Mutants in the attempt evidence, each alone at the candidate, then restored: each R1 site back to main's written list fails item 1 with its file and list (`src/cli/main.ts: low, medium, high, xhigh, max`; `src/loop/card-runner.ts: local, remote`; `src/loop/card-runner.ts: pass, block, no-verdict, quota-hold`; `src/delivery/github-ship.ts: local, remote`). [R1] [dod arm 3]
  - 3. Kept, unchanged and passing: tests 1 to 4 of `enum-once.test.ts`; `t0-flow.test.ts`, whose R3 envelope recovery tests run the `:2923` check (main's list without `quota-hold` fails 3 of them); `github-ship.test.ts` (base sync in both modes); `review-no-run.test.ts` (`card next` through the CLI). `git diff origin/main...HEAD -- tests/` holds added lines only, all in `enum-once.test.ts`. [R2] [R3] [dod arm 3]
  - 4. Reviewer-verified against `git diff origin/main...HEAD`: only allow_paths change; `src/core/types.ts` is unchanged; each R1 site names `EffortLevel`, `ShipMode` or `PreReviewOutcome` imported from `src/core/types.ts`; `completeEnvelope` still refuses a non-string outcome and every string outside the four. [R1] [R2]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
  - 6. Issue 571's `npm run check`: before closure the candidate's CI `check` jobs are green (they run the typecheck and the full suite, `.github/workflows/ci.yml:39-40`); a local full run, where one is made, has each failing test failing at the base on the same machine as well (both summaries pasted). [R2] [R3]
depends_on: []
budget: 45
tdd: true
sweep: "Main 0c288616, the `listOf` regex of `enum-once.test.ts` for the six `SCAN` lists over every `.ts` file under src: outside `types.ts` only `cli/main.ts:825`, `loop/card-runner.ts:83` and `:2908`, `delivery/github-ship.ts:621` and the claude ladder `core/effort.ts:244`. At the prototype only `effort.ts:244` remains. The four lists are whole copies in the schema's order; none is a subset or a reorder, so none is left out."
forbid: [network, changing an accepted value or default, changing an existing test]
non_goals:
  - "the family ladders `src/core/effort.ts:242-244` and the `low, medium, high` fallbacks (`roles.ts:45`, `card-runner.ts:1619`, `:1702`, `controller.ts:456`): ladders and subsets, kept by T0-TYPES-ENUM-ONCE"
  - "`VerdictValue` (`types.ts:213`) written again at `review-policy.ts:76` and `pre-review.ts:342`, `:347`, `:348`, `:963`: issue 571 does not name it"
  - "the unions in test files (`tests/infra/github-ship.test.ts:1672`, `:1718`, `tests/scenarios/prepare-start-command.test.ts:20`)"
  - "a refusal of an unknown `card next --effort` level: a behaviour change for its own card"
hygiene: "Issue 571, follow-up of T0-TYPES-ENUM-ONCE (PR 733). Cited lines re-read at intake on main 008596bb, after T0-REVIEW-R3-AREAS, T0-CARDS-IMPACT-CLI and T0-DOCTOR-HOOK-ACTIVITY merged (main.ts :824-825). Opened ahead of the stopped T0-PATH-MATCH-CORE (PR 742, owner decision pending): its card-runner.ts edits (imports, effort calls) and this card's (types import, ship mode, envelope check) are separate, so the later lane keeps both at a merge-based sync; once it merges, its one added import moves `card-runner.ts:83`, `:2908`, `:2923` and `:2924` down one. No behaviour change, so no changelog fragment and no changelog.d path (precedent T0-TYPES-ENUM-ONCE). Budget: added plus deleted lines under src/ and tests/, the card file excluded. Prototype (`git archive 0c288616`, Windows, Node 22.23.1): src +7 -8, test +6, 21 in all; item 1 RED on main and green at the candidate; each mutant of item 2 fails item 1 with the text it names; DoD exit 0 in 69 s (last arm 197 pass). DoD on main 0c288616: exit 0 in 83 s (check:tree 102 pass, last arm 196 pass). Main b5bb494a changes none of the cited files."
doc_sync: none
---

# T0-TYPES-ENUM-ONCE-2

## Deliverable
Issue 571, its last four lists: the `card next` effort option, the card runner's ship directive and R3 envelope check, and the GitHub ship path's base sync take `EffortLevel`, `ShipMode` and `PreReviewOutcome` from `src/core/types.ts`. T0-TYPES-ENUM-ONCE left these lists because other lanes held the files.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/scenarios/t0-flow.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-no-run.test.ts
```
- Expected exit code: 0

## PR summary

### What
The last four written copies of `EffortLevel`, `ShipMode` and `PreReviewOutcome` outside `src/core/types.ts` now use the schema or its type.

### Why / Intent
Issue 571: a member added to one of these enumerations did not reach the copies. T0-TYPES-ENUM-ONCE removed the other copies.

### How / Behaviour
`card next` types its effort option as `EffortLevel`; the ship directive and `baseSync` type their mode as `ShipMode`; the R3 envelope recovery checks the outcome against `PreReviewOutcome.options`. Accepted values do not change.

### System impact
No change to stored records, the directive JSON or command output.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: no process, file or resource changes.
Concurrency and locking: Not applicable: no lock or run order changes.

### Security
No change. An envelope with an unknown outcome is still not recovered.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the outcome of an R3 envelope is still checked against the four members of `PreReviewOutcome`.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new test in `tests/surface/enum-once.test.ts` scans the three files for every list of its `SCAN` table. It also checks that the R3 envelope recovery refuses an outcome outside `PreReviewOutcome`. Mutants are in the attempt evidence.
Failure cases: each of the four sites, set back to its written list, fails the new test with its file and list. Envelopes with the outcomes `pending`, `unknown` and `7` are refused; `no-verdict` is recovered.
Evidence and verification limits: the card's DoD, exit 0, on Windows with Node v22.23.1. CI runs the full suite.

### Risk
Low. Three of the four changes are type-only.
Failure and detection: a wrong envelope check stops the R3 envelope recovery; the `t0-flow.test.ts` recovery tests show it.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
`src/core/types.ts` and its users. Card T0-TYPES-ENUM-ONCE-2, goal g-20261201224116-eb2dea, issue 571.

### Docs
Not applicable: no behaviour change, so no changelog fragment.

## Attempt evidence

Attempt 1. Windows, Node v22.23.1, base 61eed4d9 (`origin/main` 8aa01194 adds only `specs/tasks/T0-HARNESS-DEPS-3.md`).

RED: commit 8577bd3e adds the new test alone, on the source of the base. `node --test tests/surface/enum-once.test.ts`:

```
ok 1 - T0-TYPES-ENUM-ONCE: types.ts lists each enumeration once and the named files list none
ok 2 - T0-TYPES-ENUM-ONCE: the eval case, the run-card directive, the config and the records take the schema
ok 3 - T0-TYPES-ENUM-ONCE: run sends the effort of a run-card directive when it is a level, else medium
ok 4 - T0-TYPES-ENUM-ONCE: a new goal holds one role profile for each role, in the order of Role
not ok 5 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations
    src/cli/main.ts: low, medium, high, xhigh, max
# tests 5
# suites 0
# pass 4
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 551.6295
```

`git diff origin/main --stat -- src tests` (13 + 8 = 21 lines, budget 35):

```
 src/cli/main.ts                 | 4 ++--
 src/delivery/github-ship.ts     | 4 ++--
 src/loop/card-runner.ts         | 7 +++----
 tests/surface/enum-once.test.ts | 6 ++++++
 4 files changed, 13 insertions(+), 8 deletions(-)
```

DoD (the card's `dod_command`), exit 0, 71 s. Typecheck exit 0. `check:tree`:

```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3042.6041
```

Last arm (the four files):

```
# tests 197
# suites 10
# pass 197
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 48742.7149
```

| Item | Proof | Result |
|---|---|---|
| 1 | `enum-once.test.ts` test 5 | RED on base (`src/cli/main.ts: low, medium, high, xhigh, max`), pass at candidate |
| 2 | mutants below | each fails test 5 with its file and list |
| 3 | DoD last arm 197 pass; tests 1 to 4 of `enum-once.test.ts` pass; `git diff origin/main...HEAD -- tests/` adds 30 lines to `enum-once.test.ts` and deletes none (attempt 2) | pass |
| 4 | `git diff origin/main...HEAD` touches allow_paths only and not `src/core/types.ts`; guard sweep below | reviewer |
| 5 | DoD arms 1 and 2 | pass |
| 6 | CI `check` jobs of the candidate | pending CI |

### Item 2: mutants, each alone at the candidate, then restored

Each row: the site back to the base's written text, then `node --test tests/surface/enum-once.test.ts`.

```
## M1 main.ts:825: exit 1
not ok 5 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations
    src/cli/main.ts: low, medium, high, xhigh, max
# tests 5
# pass 4
# fail 1
## M2 card-runner.ts:83: exit 1
not ok 5 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations
    src/loop/card-runner.ts: local, remote
# tests 5
# pass 4
# fail 1
## M3-exact main form at :2908/:2922 (tests/surface/enum-once.test.ts): exit 1
not ok 5 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations
    src/loop/card-runner.ts: pass, block, no-verdict, quota-hold
# tests 5
# pass 4
# fail 1
## M4 github-ship.ts:621: exit 1
not ok 5 - T0-TYPES-ENUM-ONCE-2: the CLI, the card runner and the GitHub ship path list none of these enumerations
    src/delivery/github-ship.ts: local, remote
# tests 5
# pass 4
# fail 1
```

### Guard sweep

The change adds no new guard. It moves the source of one existing guard, the outcome check of `completeEnvelope` (`card-runner.ts:2922`), from a local list to `PreReviewOutcome.options`. Each form alone at the candidate, then restored, with `node --test tests/scenarios/t0-flow.test.ts`:

```
## G1 tightened: quota-hold dropped (tests/scenarios/t0-flow.test.ts): exit 1
not ok 54 - T1-REVIEW-FINDINGS-3 R2 cycle 1 round 2: a retained formal result is committed whatever the current candidate (history for a replaced one), and a retained quota hold is committed as a hold
not ok 57 - T1-REVIEW-FINDINGS-4 R3 decision 1: an envelope is recovered only when complete and bound to its reservation, its outcome is authoritative, its hold keeps the recorded deadline, and a reservation with no artefact at all expires into a charged no-verdict
not ok 64 - T1-REVIEW-FINDINGS-4 R3 decision 2 (findings 6, 12, 13, 14): a retained result settles the pool request under the envelope queue sequence or the reservation own key, is recovered before the stop guard as evidence only, and finishes an unfinished hold
# tests 111
# pass 108
# fail 3
## G2 loosened: pending accepted (tests/scenarios/t0-flow.test.ts): exit 0
# tests 111
# pass 111
# fail 0
## G3 loosened: any string accepted (tests/scenarios/t0-flow.test.ts): exit 0
# tests 111
# pass 111
# fail 0
```

G2 and G3 survive at attempt 1. R3 decision 1 blocked on this (`outcome-rejection-untested`, `card-runner.ts:2922`); attempt 2 repairs it.

### Attempt 2: repair of R3 decision 1

Owner amendment revision 1 (ruling 3, main f9110898): budget 45. Branch merged with `origin/main` f9110898 (merge commit 520112f2, merge-based). Windows, Node v22.23.1.

Repair: the test appended by attempt 1 (test 5) now also reserves an R3 invocation and writes an otherwise complete envelope (`runStatus: 'malformed'`) for each outcome. `pending`, `unknown` and `7` are refused (`formalReview` rejects with "in flight"); `no-verdict` is recovered as the control. Imports are appended after line 70; no line that exists on the base changes. Row 3 of the table above now reads: `git diff origin/main...HEAD -- tests/` adds 30 lines to `enum-once.test.ts` and deletes none.

`git diff origin/main --numstat -- src tests` (merge base f9110898; 37 + 8 = 45 lines, budget 45):

```
2	2	src/cli/main.ts
2	2	src/delivery/github-ship.ts
3	4	src/loop/card-runner.ts
30	0	tests/surface/enum-once.test.ts
 4 files changed, 37 insertions(+), 8 deletions(-)
```

DoD (the card's `dod_command`) on the merged tree, exit 0. Typecheck exit 0. `check:tree`:

```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3182.8955
```

Last arm (the four files):

```
# tests 197
# suites 10
# pass 197
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 56208.6113
```

Mutants of item 2, each alone, then restored, `node --test tests/surface/enum-once.test.ts`:

```
## M1 main.ts:825: exit 1
    src/cli/main.ts: low, medium, high, xhigh, max
# fail 1
## M2 card-runner.ts:83: exit 1
    src/loop/card-runner.ts: local, remote
# fail 1
## M3 card-runner.ts:2922: exit 1
    src/loop/card-runner.ts: pass, block, no-verdict, quota-hold
# fail 1
## M4 github-ship.ts:621: exit 1
    src/delivery/github-ship.ts: local, remote
# fail 1
## M3-exact main form at :2908/:2922 (tests/surface/enum-once.test.ts): exit 1
    src/loop/card-runner.ts: pass, block, no-verdict, quota-hold
# fail 1
```

Guard sweep of the envelope outcome check, each alone, then restored, `node --test tests/surface/enum-once.test.ts`:

```
## G1 tightened: quota-hold dropped (tests/surface/enum-once.test.ts): exit 0
# fail 0
## G2 loosened: pending accepted (tests/surface/enum-once.test.ts): exit 1
  error: 'Missing expected rejection: outcome pending is not recovered'
# fail 1
## G3 loosened: any string accepted (tests/surface/enum-once.test.ts): exit 1
  error: 'Missing expected rejection: outcome pending is not recovered'
# fail 1
```

G1 passes this file and fails three tests of `t0-flow.test.ts` (attempt 1 output above), which is in the DoD. Every form of the guard now fails a DoD test.
