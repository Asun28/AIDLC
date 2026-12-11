---
id: T0-VERDICT-BINDING-BENCH
title: "`src/core/review-policy.ts` binds an R3 verdict to its candidate and card with `bindVerdict` and `staleBranchVerdict`, and the reviewer bench applies the rule through them"
status: merged
branch: T0-VERDICT-BINDING-BENCH
worktree: D:\wt\AIDLC\T0-VERDICT-BINDING-BENCH
allow_paths:
  - src/core/review-policy.ts
  - src/review/bench.ts
  - tests/core/verdict-binding.test.ts
  - tests/surface/review-bench.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-VERDICT-BINDING-BENCH.md
  - specs/tasks/T0-VERDICT-BINDING-BENCH.md
dod_command: npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/core/review-policy.test.ts tests/infra/github-ship.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench-export.test.ts tests/surface/bench.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `bindVerdict(verdict, candidateSha, cardId, runStatus)`, a copy of `verdict` with `sha` defaulted to `candidateSha`, `branch` defaulted to `cardId` and `run_status` set to `runStatus`.
  - R2. `src/core/review-policy.ts` shall export `staleBranchVerdict(verdict, cardId)`, `undefined` when `verdict.branch` equals `cardId`, else the stale no-verdict `S` of the Binding rows with the reason `stale verdict branch <verdict.branch>`.
  - R3. WHEN the reviewer bench scores a formal case, it shall give each Bench row the outcome and detail it gives on the base.
  - R4. `src/review/bench.ts` shall hold no text `stale verdict branch`.
  - R5. `changelog.d/T0-VERDICT-BINDING-BENCH.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/verdict-binding.test.ts`, new, test `T0-VERDICT-BINDING-BENCH acceptance 1`, namespace import. Each Binding row holds, compared with `deepStrictEqual`. [R1] [R2] [dod arm 2]
  - 2. `tests/surface/review-bench.test.ts`, new test `T0-VERDICT-BINDING-BENCH acceptance 2`, with `boundReviewer`, cases `a-hit` and `c-pass` and `formalConfig()`. Each Bench row holds. Passes on the base. [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The matches of `/stale verdict branch/g` in `src/review/bench.ts` are `[]`; `fragmentEntry(repoRoot, 'T0-VERDICT-BINDING-BENCH')` starts with `- T0-VERDICT-BINDING-BENCH: `, and its text is reviewer-verified against the diff. [R4] [R5] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed, the binding rows `review-bench.test.ts:330` and the import guard `:419` among them. [R3] [dod arm 2]
  - 5. `npm run typecheck` exits 0; `public-surface.txt` gains the two names. [R1] [R2] [dod arm 1]
  - 6. RED receipt. The complete raw TAP of items 1 to 3 on the base. Items 1 and 3 fail; item 2 passes. [R1] [R2] [R4] [R5]
  - 7. Reviewer-verified against the diff. `bindToCandidate` keeps its outcome filter and checks `classifyVerdict` before `staleBranchVerdict`. [R3]
depends_on: []
budget: 100
tdd: true
sweep: "Main 429b550a. Rule sites: `card-runner.ts:2759`, `:2832`, `:2871`, `:2918` (T0-VERDICT-BINDING-LOOP) and `bench.ts:497-504` (`bindToCandidate`). No test names `stale verdict branch`."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 560: one precedence for a verdict stale on both sha and branch. The bench keeps sha first"
  - "a change to `classifyVerdict`, a reason text or a run status"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Compare whole classifications (T0-SHIP-CI-WAIT-RESULTS). Item 3 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep the checks the bench keeps (T0-JOURNAL-PAYLOAD-AUDIT). Bind Verdict literals to a const if tsc refuses an excess property (T0-LEASE-RULES-CORE). No new src module. The DoD holds every text reader of the touched files (T0-GATE-LINE-CORE). No verify-card-run-writes file. Overlap: review-policy.ts, bench.ts, public-surface.txt with T0-REVIEW-REASONS-*; bench.ts, review-bench.test.ts with T0-PROMPT-TRANSPORT-PANEL; public-surface.txt with T0-EFFORT-LADDER-ONE. Base DoD on main 429b550a without typecheck and new tests: 329 s, 279 pass, on a host loaded by parallel Codex runs. Issue 560, card 1 of 2."
---

# T0-VERDICT-BINDING-BENCH

## Deliverable
Two pure functions state the R3 binding rule; the bench uses them and scores as before.

## Binding rows
Verdict `{ verdict: 'pass', reasons: [], run_status: 'malformed' }` with the sha and branch given; `b = bindVerdict(v, 'sha-1', 'T0-A', 'success')`. `S` is `{ outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['stale verdict branch T0-B'], stale: true }`.

| sha | branch | `b.sha`, `b.branch`, `b.run_status` | `classifyVerdict(b, { candidateSha: 'sha-1' }).stale` | `staleBranchVerdict(b, 'T0-A')` |
|---|---|---|---|---|
| absent | absent | `sha-1`, `T0-A`, `success` | false | `undefined` |
| `sha-1` | `T0-A` | `sha-1`, `T0-A`, `success` | false | `undefined` |
| `sha-0` | absent | `sha-0`, `T0-A`, `success` | true | `undefined` |
| absent | `T0-B` | `sha-1`, `T0-B`, `success` | false | `S` |
| `sha-0` | `T0-B` | `sha-0`, `T0-B`, `success` | true | `S` |

## Bench rows
Both cases score `no-verdict` with the `detail` given.

| `bindingFor` | `detail` |
|---|---|
| `{ sha: fx.base, branch: 'T1-OTHER' }` | `stale verdict sha` |
| `{ sha: fx.base }` | `stale verdict sha` |
| `{ branch: 'T1-OTHER' }` | `stale verdict branch T1-OTHER` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/core/review-policy.test.ts tests/infra/github-ship.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench-export.test.ts tests/surface/bench.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on the base and pass after; item 2 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/review-policy.ts`, `src/review/bench.ts` | 22 |
| Tests | 58 |
| `public-surface.txt`, changelog | 3 |
| Margin | 17 |
