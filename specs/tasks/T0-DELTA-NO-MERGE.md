---
id: T0-DELTA-NO-MERGE
title: "A review delta is sent only when git counts no merge since the last reviewed candidate"
status: merged
branch: T0-DELTA-NO-MERGE
worktree: D:\wt\AIDLC\T0-DELTA-NO-MERGE
allow_paths:
  - src/loop/card-runner.ts
  - src/review/pre-review.ts
  - tests/scenarios/delta-no-merge.test.ts
  - tests/scenarios/base-sync-review.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DELTA-NO-MERGE.md
  - specs/tasks/T0-DELTA-NO-MERGE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/delta-no-merge.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/advisory-withdraw.test.ts tests/scenarios/amend-delta.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/r3-reserve-fence.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/surface/changelog-fragments.test.ts tests/surface/edge-scope.test.ts tests/surface/lesson-match.test.ts tests/surface/pre-review.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/r3-sandbox-note.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench.test.ts tests/surface/review-diff-delete.test.ts tests/surface/reviewer-env.test.ts tests/surface/test-temp-cleanup.test.ts tests/surface/review-git-bounds.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For two different shas in a git repository, `collectDelta` (`src/loop/card-runner.ts:586-591`) shall first run `git rev-list --min-parents=2 --count <since>..<candidate>` through `this.runner` in its `cwd`, with `timeoutMs: 60000` and `killTree: true` like the collector's reads (`src/review/pre-review.ts:1001`). Only exit 0, no timeout and a trimmed stdout of exactly `0` permit the delta, then collected as on main.
  - R2. Any other result shall return `{ sinceSha, omitted: <reason> }` with no delta read and no `changedPaths` (`ReviewDelta`, `pre-review.ts:78-83`), the reason chosen in this order: a timeout, `the merge probe timed out`; an exit other than 0, `the merge probe failed (exit <code>)`; a stdout matching `^[1-9]\d*$`, `the interval holds <n> merge commit(s), so it carries changes of other branches`; else `the merge probe printed no count`. The ship bindings (`:2033`), R3 (`:2585`, recollection `:2590`) and R2 (`:3232`) then bind undefined delta paths, so `src/core/review-policy.ts:519` marks no `outsideDelta`. No call site argument changes.
  - R3. `buildReviewPrompt` shall render an omitted delta as one line after the `## Candidate` lines (`pre-review.ts:497`), `- no delta since the last reviewed candidate <since>: <reason>; review the whole diff below.`, with no `## Delta since the last reviewed candidate` section and the full diff as on main. Every prompt without an omitted delta stays byte-identical to main; `SANDBOX_LINE` (`:256`, `:451`) is untouched.
  - R4. These shall stay as on main: the same sha gives `changedPaths: []` and the no-change note; a non-git checkout runs no probe and diffs to `HEAD`; a failure of the candidate diff or of a permitted delta read throws.
  - R5. `docs/OPERATIONS.md` shall state R1 to R3 in the line 481 paragraph, after the sentence that renders `## Delta since the last reviewed candidate`, and in the line 618 paragraph replace `The prompt carries the delta since the candidate the last decision reviewed and says that the base moved;` with `The prompt says that the base moved and, in a git repository, carries no delta, since the interval from the candidate the last decision reviewed holds the merge (card T0-DELTA-NO-MERGE);`. `docs/ARCHITECTURE.md:46` adds to `the delta since the last reviewed candidate on later rounds` that an omitted one is a line naming why. `changelog.d/T0-DELTA-NO-MERGE.md` states R1 and R2 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/delta-no-merge.test.ts`, new, real git in a temp repository, scripted reviewers on stdin. Decision 1 blocks on c1 (src/a.ts, src/c.ts); main's change to src/b.ts is merged in; decision 2 on the repair c2 (src/a.ts) blocks on src/c.ts. For R2 and for R3: no delta section, the R3 line with `the interval holds 1 merge commit(s), ...`, the full diff, no git read of `<c1>...<c2>`, decision 2's src/c.ts finding recorded without `outsideDelta`; for R3 `shipBindings(...).deltaPaths` undefined. RED on main. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, R3 without a merge, the probe answered by a scripted receipt: stdout `2`; exit 128; exit 128 with stdout `2` (a failure, not a count); `timedOut` with exit 0 and stdout `0`; empty stdout; `0 1`. Each gives item 1's results with its R2 reason. RED on main. [R1] [R2] [dod arm 3]
  - 3. Same file, R3 without a merge, real git: the delta section with `- since: <c1>` and `src/a.ts` as on main, `deltaPaths` `['src/a.ts']`, the src/c.ts finding `outsideDelta`, and two probes (ship binding, decision), each `rev-list --min-parents=2 --count <c1>..<c2>` with 60000 ms and `killTree`. RED on main only on the probes. [R1] [R4] [dod arm 3]
  - 4. Named contract change: `tests/scenarios/base-sync-review.test.ts:281` pins the R5 sentence, no other line of it changes. Every other DoD file passes unchanged: non-git fixtures (`t0-flow.test.ts:3373`, `base-sync-review.test.ts:161`, `amend-delta.test.ts`) probe nothing; no isGit fixture with a scripted runner reaches a probe; the real-git fixtures of `second-pass` (`:172` keeps its delta), `advisory-withdraw`, `candidate-pins` and `review-rule-ship` get `0`; `pre-review.test.ts` prompt hashes stay. [R3] [R4] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each alone failing a row: `Number(count) === 0`; `parseInt(count) === 0`; no `timedOut` check; the probe after the delta read; no `isGit` guard (fails `t0-flow.test.ts:3373`). [R1] [R2] [R4] [dod arm 3]
  - 6. The docs state R5 and the changelog line R1 and R2 (reviewer-verified); `git diff origin/main...HEAD -U0 -- docs/` shows OPERATIONS.md lines 481 and 618 and ARCHITECTURE.md line 46 only. [R5] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main 5791a49e. `collectDelta`: `card-runner.ts:587`, `:2033`, `:2585`, `:2590`, `:3232`. `ReviewDelta`: `card-runner.ts:40`, `pre-review.ts:56`, `:79`, `:498-509`. DoD: `git grep -lE '\\.preReview\\(|\\.formalReview\\(|shipBindings|buildReviewPrompt|buildPreReviewPrompt|review (r3|pre) ' -- tests` less `agent-text-audit` and `stats` (name only) and `prose` (in check:tree), plus `reviewer-env`, `changelog-fragments`, `review-git-bounds`. Doc pins of the edited sentences: only `base-sync-review.test.ts:281`."
forbid: [network, credentials]
non_goals:
  - "filtering the delta by the candidate's paths, or `git range-diff` (issue 611, alternatives A and B)"
  - "the full candidate diff, its cap and its errors"
  - "`src/core/review-policy.ts` (card T0-REVIEW-AREA-TABLE owns its next edit) and the constants of `card-runner.ts`"
hygiene: "No real sleep; the new file (9 real-git tests) took 22 s. The DoD without it and review-git-bounds took 409 s on main 5791a49e, 0 fail. Prototype: 142 changed lines. Run `npm run check` before the first R3 (84 test files read OPERATIONS.md)."
doc_sync: "docs/OPERATIONS.md lines 481 and 618, docs/ARCHITECTURE.md line 46"
---

# T0-DELTA-NO-MERGE

Issue 611: after a base merge, `<since>...<candidate>` holds every file the base changed, and `pre-review.ts:504` calls a finding in it a regression of the repair.

## PR summary
### What
A repair review sends a delta only when git counts no merge since the last reviewed candidate. Otherwise the prompt names why it sends no delta.

### Why / Intent
Issue 611. After a base merge, the delta held every file the base changed. The prompt then called a finding in those files a regression of the repair.

### How / Behaviour
`collectDelta` runs `git rev-list --min-parents=2 --count <since>..<candidate>` first, bounded at 60 s with tree cleanup. Only exit 0 and the output `0` permit the delta. Any other result omits it with a reason, and the prompt shows one line in place of the delta section.

### System impact
R2, R3 and the ship bindings bind no delta paths for an omitted delta. So no finding is marked outside a delta. Non-git checkouts run no probe.

### Security
No new input, secret or network call. The probe is an argv array with two commit ids.

### Tests and review
`tests/scenarios/delta-no-merge.test.ts` covers a real merge, scripted probe results and the no-merge path. One doc pin in `base-sync-review.test.ts` follows the changed sentence. R3 reviews the candidate.

### Risk
Low. A failed probe only removes the delta; the reviewer still reads the whole diff.

### Ownership
The aidlc review loop (`src/loop/card-runner.ts`, `src/review/pre-review.ts`).

### Docs
`docs/OPERATIONS.md` (review inputs, base-sync decision), `docs/ARCHITECTURE.md` and `changelog.d/T0-DELTA-NO-MERGE.md`.

## Attempt evidence
RED at 48a16fc6 (the new test file on main's code), Windows, Node 22.23.1: `node --test tests/scenarios/delta-no-merge.test.ts` exit 1, `# tests 9 # pass 0 # fail 9`. Rows 1-8 fail on the missing omitted-delta line after `## Candidate`; row 9 fails only on `the ship binding and the decision each probe once`. Raw RED summary (9 rows; the two sweep rows `2 1` and `01` were added after RED and pass only with the anchored regex):
```
# tests 9
# suites 0
# pass 0
# fail 9
# cancelled 0
# skipped 0
# todo 0
# duration_ms 25979.816
```
Green, each card test file alone at 4389c8af, raw summaries:
```
node --test tests/scenarios/delta-no-merge.test.ts   (exit 0)
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 103199.6955
node --test tests/scenarios/base-sync-review.test.ts (exit 0)
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 29217.2584
```
DoD at 4ba6ba89 (merged with origin/main e224a09c), Windows, exit 0, 242 s; `aidlc card attempt` reran it at 4389c8af, exit 0, 242334 ms. Raw summaries (check:tree, then arm 3):
```
> tsc -p tsconfig.test.json --noEmit
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3039.9847
# tests 964
# suites 34
# pass 961
# fail 0
# cancelled 0
# skipped 3
# todo 0
# duration_ms 234110.3722
```
`git diff --stat origin/main...HEAD` at 4389c8af:
```
 changelog.d/T0-DELTA-NO-MERGE.md         |   1 +
 docs/ARCHITECTURE.md                     |   2 +-
 docs/OPERATIONS.md                       |   4 +-
 specs/tasks/T0-DELTA-NO-MERGE.md         |  60 +++++++++++++++++
 src/loop/card-runner.ts                  |  13 +++-
 src/review/pre-review.ts                 |  12 ++--
 tests/scenarios/base-sync-review.test.ts |   2 +-
 tests/scenarios/delta-no-merge.test.ts   | 110 +++++++++++++++++++++++++++++++
 8 files changed, 192 insertions(+), 12 deletions(-)
```
Without the card file: 132 lines changed.
`npm run check` at 4389c8af (the hygiene run before R3), exit 0, 537 s, raw summary:
```
ℹ tests 6759
ℹ suites 366
ℹ pass 6717
ℹ fail 0
ℹ cancelled 0
ℹ skipped 42
ℹ todo 0
ℹ duration_ms 532894.101
```

| Item | Proof | Result |
|---|---|---|
| 1 | `delta-no-merge.test.ts` rows `R2, a merge ...` and `R3, a merge ...` (real git, merged main) | RED on main; pass |
| 2 | same file, scripted probe rows: count 2, exit 128, exit 128 with stdout 2, timeout with exit 0, empty stdout, `0 1`, plus `2 1` and `01` from the guard sweep | RED on main; pass |
| 3 | same file, `acceptance 2: with no merge the bounded probe permits the delta ...` | RED on main only on the probes; pass |
| 4 | `base-sync-review.test.ts` docs pin (line 281 only); the other DoD files unchanged | pass in the DoD |
| 5 | guard sweep below | each loosened form fails a row |
| 6 | `git diff origin/main...HEAD -U0 -- docs/` shows OPERATIONS.md 481 and 618, ARCHITECTURE.md 46 only; changelog fragment | checked |
| 7 | `npm run typecheck`, `npm run check:tree` in the DoD | pass |

Guard sweep (each mutation alone in `src/loop/card-runner.ts`, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| exact `0` count | `Number(count) === 0` | `delta-no-merge` row `no probe output` |
| exact `0` count | `parseInt(count) === 0` | `delta-no-merge` row `a probe non-count` |
| timeout check | no `timedOut` check | `delta-no-merge` row `a probe timeout with exit 0` |
| probe before the delta read | probe after `collectCandidateDiff` | `delta-no-merge` 8 rows (`R2, a merge ...` first) |
| count regex `^` | `/[1-9]\d*$/` | rows `a probe non-count`, `a probe count with trailing text`, `a probe count with a leading zero` |
| count regex `$` | `/^[1-9]\d*/` | row `a probe count with trailing text` |
| count regex `[1-9]` | `/^\d\d*$/` | row `a probe count with a leading zero` |
| `isGit` guard | `if (true)` | `t0-flow.test.ts` T1-REVIEW-INPUTS acceptance 2-4 and R3 decision 2 (F5 re-raised) |

Raw sweep output (`node --test` of the named file per mutation; the first five ran before the rows `2 1` and `01` were added, the regex rows after):
```
Number(count) === 0: exit 1 # pass 8 # fail 1
  not ok 7 - acceptance 1: no probe output omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
parseInt(count) === 0: exit 1 # pass 8 # fail 1
  not ok 8 - acceptance 1: a probe non-count omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
no timedOut check: exit 1 # pass 8 # fail 1
  not ok 6 - acceptance 1: a probe timeout with exit 0 omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
probe after the delta read: exit 1 # pass 1 # fail 8
  not ok 1 - acceptance 1: R2, a merge omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 2 - acceptance 1: R3, a merge omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 3 - acceptance 1: a probe count of 2 omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
no isGit guard: exit 1 # pass 109 # fail 2
  not ok 67 - T1-REVIEW-INPUTS acceptance 2-4: every round and decision records the policy hash and names it in the prompt with the rule files the candidate changes; a later round receives the delta and marks a finding outside it as a first-round miss; the unchanged candidate gets the no-change note; tagged reasons are advisory and the pre-review notes reach R3
  not ok 71 - T1-REVIEW-INPUTS R3 decision 2 (F5 re-raised): the hand-off is recorded only after the last cap check; a decision landing during the hand-off write refuses in the reservation lock, and the delta the refused review then recollects is capped before any hand-off
regex without anchors: exit 1 # pass 8 # fail 3
  not ok 8 - acceptance 1: a probe non-count omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 9 - acceptance 1: a probe count with trailing text omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 10 - acceptance 1: a probe count with a leading zero omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
regex without ^: exit 1 # pass 8 # fail 3
  not ok 8 - acceptance 1: a probe non-count omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 9 - acceptance 1: a probe count with trailing text omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
  not ok 10 - acceptance 1: a probe count with a leading zero omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
regex without $: exit 1 # pass 10 # fail 1
  not ok 9 - acceptance 1: a probe count with trailing text omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
regex [1-9] widened to \d: exit 1 # pass 10 # fail 1
  not ok 10 - acceptance 1: a probe count with a leading zero omits the delta with its reason, keeps the full diff and marks no finding outside a delta [R1] [R2]
```
