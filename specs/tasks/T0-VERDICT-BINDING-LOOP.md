---
id: T0-VERDICT-BINDING-LOOP
title: "The card runner binds its R3 verdicts through `bindVerdict` and rejects another branch through `staleBranchVerdict`, so only `src/core/review-policy.ts` writes the stale-branch reason"
status: merged
branch: T0-VERDICT-BINDING-LOOP
worktree: D:\wt\AIDLC\T0-VERDICT-BINDING-LOOP
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/r3-binding.test.ts
  - tests/core/verdict-binding.test.ts
  - package.json
  - tests/surface/check-tree.test.ts
  - changelog.d/T0-VERDICT-BINDING-LOOP.md
  - specs/tasks/T0-VERDICT-BINDING-LOOP.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-binding.test.ts tests/surface/review-bench.test.ts tests/core/verdict-binding.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/r3-reserve-fence.test.ts tests/scenarios/t0-flow.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same configuration, candidate and reviewer output, `CardRunner.formalReview` shall return the classification of each Loop row that it returns on the base.
  - R2. For the same state, `CardRunner` shall publish and repair the canonical R3 verdict document as on the base.
  - R3. The `.ts` files under `src/` shall hold the text `stale verdict branch` exactly once, in `src/core/review-policy.ts`.
  - R4. `changelog.d/T0-VERDICT-BINDING-LOOP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r3-binding.test.ts`, new, test `T0-VERDICT-BINDING-LOOP acceptance 1`, one fixture per Loop row. `classified` equals the row with `deepStrictEqual`. Passes on the base. [R1] [dod arm 2]
  - 2. `tests/core/verdict-binding.test.ts`, new test `T0-VERDICT-BINDING-LOOP acceptance 2`. The files under `src/` that hold the R3 text, with counts, equal `[['src/core/review-policy.ts', 1]]`; `fragmentEntry` of `tests/infra/changelog.ts` for `T0-VERDICT-BINDING-LOOP` starts with `- T0-VERDICT-BINDING-LOOP: `. [R3] [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, `fault-points.test.ts`, the retained envelopes of `review-r3-areas.test.ts` and the canonical repair rows of `t0-flow.test.ts` among them. [R1] [R2] [dod arm 2]
  - 4. RED receipt. The complete raw TAP of items 1 and 2 on the base. Item 2 fails; item 1 passes. [R3]
  - 5. Reviewer-verified against the diff. `:2759` binds with `panel.runStatus`; `:2832` and `:2918` with the verdict's `run_status ?? 'success'`; `classifyFormal` applies `staleBranchVerdict` after `classifyVerdict`. [R1] [R2]
  - 6. `tests/core/verdict-binding.test.ts` is added to the `check:tree` script of `package.json` and to `FILES` of `tests/surface/check-tree.test.ts`, at its sorted place in both. `npm run typecheck` exits 0, with acceptance 1 and 4 of `check-tree.test.ts`. [R3] [dod arm 1]
depends_on: [T0-VERDICT-BINDING-BENCH]
budget: 88
tdd: true
sweep: "Main 429b550a, `src/loop/card-runner.ts`: defaults at `:2759` (fresh result), `:2832` (`repairCanonical`) and `:2918` (retained envelope, `persisted.cardId`); `classifyFormal` `:2871`. `bench.ts:502` is T0-VERDICT-BINDING-BENCH. At c2efecc5, `check:tree` of `package.json` lists neither `tests/core/verdict-binding.test.ts` nor `tests/surface/review-bench.test.ts`; acceptance 4 of `tests/surface/check-tree.test.ts` fails on a test file that reads `src/` whole and is not listed. `review-bench.test.ts` took 141 s alone, so item 2 is in the small file that `check:tree` runs on every typecheck."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 560: one precedence for a verdict stale on both sha and branch. The loop keeps the branch first"
  - "a change to a reason text, a run status, the stale-verdict retry or a card-run write"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Compare whole classifications (T0-SHIP-CI-WAIT-RESULTS). Item 2 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep each kept check: the outcome filter, the run-status sources and the check order (T0-JOURNAL-PAYLOAD-AUDIT). card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD and exceeds the 540 s loop-run limit; run it in the background and keep the loopDod duration (T0-SHIP-CI-WAIT-FAULTS). The DoD holds every text reader of card-runner.ts (T0-GATE-LINE-CORE). The Loop rows ran on main from a script outside the checkout and gave the table, about 3.5 s a fixture. Overlap: card-runner.ts with T0-LEASE-RULES-LOOP (running), the queued card-runner cards, T0-REVIEW-REASONS-TAGS and T0-PROMPT-TRANSPORT-LOOP; `package.json` and `check-tree.test.ts` with T0-GOAL-READMIT-FINISHED and T0-REVIEW-REASONS-CITATION (todo). Base DoD on main 429b550a without typecheck, new tests and fault-points: 941 s, 247 pass, on a host loaded by parallel Codex runs; the loop-run DoD will time out at 540 s. Issue 560, card 2 of 2. check:tree registration added (lesson from T0-PROMPT-TRANSPORT-LOOP stop, 2026-12-07)."
---

# T0-VERDICT-BINDING-LOOP

## Deliverable
The loop and the bench apply one written R3 binding rule, each with its own precedence.

## Loop rows
Fixture: `gateRequired` true, `formalReview.command` `['fake-r3']`, card `T0-RB` with allow_paths `src/rb.ts`, candidate `sha-1`. `S` is `{ outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['stale verdict branch T0-OTHER'], stale: true }`.

| R3 result | `classified` |
|---|---|
| `fake-r3` passes, no binding | `{ outcome: 'pass', mergeBlocking: false, runStatus: 'success', reasons: [], stale: false }` |
| `fake-r3` passes, `{ sha: 'sha-0' }` | `{ outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true }` |
| `fake-r3` passes, `{ branch: 'T0-OTHER' }` | `S` |
| `fake-r3` passes, `{ sha: 'sha-0', branch: 'T0-OTHER' }` | `S` |
| retained: pending `r3:T0-RB.r3.x` and its envelope, outcome `pass`, verdict bound to `sha-1`, `T0-OTHER`, written as `enum-once.test.ts:93-94` writes one | `S` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r3-binding.test.ts tests/surface/review-bench.test.ts tests/core/verdict-binding.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/r3-reserve-fence.test.ts tests/scenarios/t0-flow.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 2 fails on the base and passes after; item 1 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 8 |
| Tests | 62 |
| `package.json`, `tests/surface/check-tree.test.ts` (`check:tree`) | 3 |
| Changelog | 1 |
| Margin | 14 |

## PR summary

### What
The card runner now binds each R3 verdict with `bindVerdict` and rejects another branch with `staleBranchVerdict`. Both functions are in `src/core/review-policy.ts`. No classification, reason text or run status changes.

### Why / Intent
Issue 560 asks for one written R3 binding rule for the loop and the review bench. Card T0-VERDICT-BINDING-BENCH moved the rule into `review-policy.ts`, and this card makes the loop use it. The owner still has to decide one precedence for a verdict that is stale on both sha and branch, so the loop keeps its branch-first order.

### How / Behaviour
The fresh result binds with the panel run status. The canonical repair and the retained envelope bind with the verdict's `run_status`, else `success`. `classifyFormal` applies `staleBranchVerdict` after `classifyVerdict`, so a stale branch replaces a stale sha. A canonical repair of a decision with no recorded candidate passes its absent sha through a type cast, so the document still has no sha.

### System impact
Callers, operators and stored state see the same results as before.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the change starts no process and reads or writes no new file.
Concurrency and locking: Not applicable: the change takes no lock and adds no write.

### Security
The change adds no input, path or command.
Permissions and trust boundaries: Not applicable: no new path can be run or reached.
Untrusted input: Not applicable: the reviewer output is parsed as before.
Secrets and personal data: Not applicable: no new log, error or record.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/r3-binding.test.ts` runs `formalReview` once for each Loop row of the card and compares the whole classification. `tests/core/verdict-binding.test.ts` acceptance 2 finds the stale-branch reason text only once under `src/`, in `review-policy.ts`, and is now in `check:tree`.
Failure cases: a verdict bound to another sha, to another branch, to both, and a retained envelope bound to another branch.
Evidence and verification limits: see the Attempt evidence table of the card. CI runs the full suite and the build.

### Risk
Low: the change replaces three inline copies and one inline check with calls to functions that do the same thing.
Failure and detection: a changed classification fails acceptance 1 or the retained and canonical rows of `review-r3-areas.test.ts` and `t0-flow.test.ts`.
Rollback and state recovery: revert the merge commit. The change leaves no state behind.

### Ownership
Card T0-VERDICT-BINDING-LOOP, issue 560, card 2 of 2.

### Docs
Not applicable: the loop behaviour does not change, so `docs/ARCHITECTURE.md` and `docs/OPERATIONS.md` stay the same. `changelog.d/T0-VERDICT-BINDING-LOOP.md` records the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/r3-binding.test.ts`, `T0-VERDICT-BINDING-LOOP acceptance 1`: the five Loop rows and one guard-sweep row | pass on the base (RED commit f5f730fc) and after |
| 2 | `tests/core/verdict-binding.test.ts`, `T0-VERDICT-BINDING-LOOP acceptance 2` | fail on the base: `src/loop/card-runner.ts` also holds the text; pass after |
| 3 | the base tests of every DoD file, no line changed | pass, DoD exit 0 |
| 4 | RED TAP of items 1 and 2 on the base | item 2 fails, item 1 passes |
| 5 | the diff of `src/loop/card-runner.ts` | reviewer-verified at R3 |
| 6 | `npm run typecheck` runs `check:tree`, `check-tree.test.ts` acceptance 1 and 4 | pass |

Guard sweep, each form run against the DoD files that read `card-runner.ts`:

| Kept check | Loosened form | Failing test |
|---|---|---|
| check order | branch check only when `classifyVerdict` is not stale | acceptance 1, row `sha-0` and `T0-OTHER` |
| stale-branch check | removed | acceptance 1; the test `review panel: perspectives run concurrently in R2 and R3 ...` |
| fresh run status `panel.runStatus` | `'malformed'` | acceptance 1 and 63 other tests |
| retained run status `?? 'success'` | `?? 'malformed'` | acceptance 1, row `retained pass, no binding` |
| retained card `persisted.cardId` | `'T0-X'` | acceptance 1, row `retained pass, no binding` |
| repair run status `?? 'success'` | `?? 'malformed'` | equivalent: the sidecar (`pre-review.ts:1080`) and the envelope verdict (`bindVerdict`) always carry `run_status`; only a legacy document without it differs |
| outcome filter `decided &&` | removed | equivalent: `aggregate` of `pre-review.ts` attaches a verdict only to a pass or a block |
