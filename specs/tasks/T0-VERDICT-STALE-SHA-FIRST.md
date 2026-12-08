---
id: T0-VERDICT-STALE-SHA-FIRST
title: "T0-VERDICT-STALE-SHA-FIRST: The loop and the bench report an R3 verdict stale on sha and branch as stale on its sha"
status: merged
branch: T0-VERDICT-STALE-SHA-FIRST
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - src/review/bench.ts
  - tests/core/verdict-binding.test.ts
  - tests/scenarios/r3-binding.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-VERDICT-STALE-SHA-FIRST.md
  - specs/tasks/T0-VERDICT-STALE-SHA-FIRST.md
dod_command: npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/core/review-policy.test.ts tests/scenarios/r3-binding.test.ts tests/surface/review-bench.test.ts tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `staleVerdict(verdict, candidateSha, cardId)`, which takes a verdict that `bindVerdict` bound and returns its stale no-verdict or `undefined`.
  - R2. When the verdict's sha differs from `candidateSha`, `staleVerdict` shall return the stale-sha result of `classifyVerdict(verdict, { candidateSha })`, whatever the branch.
  - R3. When the sha equals `candidateSha` and the branch is not `cardId`, `staleVerdict` shall return `staleBranchVerdict(verdict, cardId)`.
  - R4. When the sha equals `candidateSha` and the branch is `cardId`, `staleVerdict` shall return `undefined`.
  - R5. `classifyFormal` (`src/loop/card-runner.ts`) and `bindToCandidate` (`src/review/bench.ts`) shall take their stale no-verdict from `staleVerdict` and from no other binding check.
  - R6. When an R3 verdict is stale on both sha and branch, `formalReview` shall classify it as the stale-sha no-verdict, for a fresh and for a retained result.
  - R7. Every other binding shall classify as on the base, in the loop and in the bench.
  - R8. `bindVerdict`, `staleBranchVerdict` and `classifyVerdict` shall keep their signatures and results.
  - R9. `tests/surface/public-surface.txt` shall list `staleVerdict` in code-unit order.
  - R10. `docs/OPERATIONS.md` shall state the rule of section Rule as section Doc text lists it.
  - R11. `changelog.d/T0-VERDICT-STALE-SHA-FIRST.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/verdict-binding.test.ts`, new test `T0-VERDICT-STALE-SHA-FIRST acceptance 1`: for each row of section Rows, `staleVerdict(bindVerdict(v, 'sha-1', 'T0-A', 'success'), 'sha-1', 'T0-A')` deep-equals the row's result. RED on the base. [R1] [R2] [R3] [R4]
  - 2. `tests/scenarios/r3-binding.test.ts`, the acceptance 1 table: row `passes, sha-0 and T0-OTHER` expects the stale-sha result of section Rows. A new row `retained pass, sha-0 and T0-OTHER` expects the same. No other row changes. RED on the base: the table fails at row `passes, sha-0 and T0-OTHER`. [R6] [R7]
  - 3. Every other base test of the DoD files passes with no line changed. Among them are `verdict-binding.test.ts` acceptance 1 and 2 and the bench rows `review-bench.test.ts:1276-1278`. [R7] [R8]
  - 4. Reviewer-verified against the diff: `classifyFormal` and `bindToCandidate` call `staleVerdict`. Neither calls `staleBranchVerdict` or compares a sha itself. [R5]
  - 5. RED receipt: the complete raw TAP of items 1 and 2 on the base. Both tests fail. [R1] [R6]
  - 6. Guard sweep in the attempt evidence, the row alone in a scratch copy: `staleVerdict` checks the branch before the sha. Items 1 and 2 fail. [R2] [R6]
  - 7. `public-surface.test.ts`, `removed-surface.test.ts` and `changelog-fragments.test.ts` pass. The doc text and the changelog line state R10 and R11 (reviewer-verified against the diff). [R9] [R10] [R11]
depends_on: []
budget: 60
tdd: true
sweep: "Main 8613d202. `bindVerdict` `src/core/review-policy.ts:116-118`; `staleBranchVerdict` `:121-124`; the stale-sha result in `classifyVerdict` `:99-100`. Loop: `classifyFormal` `src/loop/card-runner.ts:2865-2872`, the branch override at `:2870`; its callers bind first at `:2757` (fresh) and `:2917` (retained); `:2831` binds for publication only. Bench: `bindToCandidate` `src/review/bench.ts:489-501`, sha first at `:497-498`. `git grep -n staleBranchVerdict -- src` finds only these three files. `src/index.ts:13` re-exports review-policy.ts, so the new export enters `tests/surface/public-surface.txt`. `tests/surface/review-bench.test.ts:1276-1278` pins the bench order. The `### Reviewer bench` section of OPERATIONS.md is pinned paragraph by paragraph (`review-bench.test.ts:441-500`), so the doc text goes into the formal review section. Estimate (added plus deleted): review-policy.ts 6; card-runner.ts 2; bench.ts 6; verdict-binding.test.ts 18; r3-binding.test.ts 3; public-surface.txt 1; OPERATIONS.md 2; changelog 1; total 39."
forbid: [network, credentials]
non_goals:
  - "a change to the binding defaults of `bindVerdict` or the reason texts"
  - "the R2 stage: it reads no binding"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 560 (audit index 532). Owner decision in session, 2026-12-08: one precedence, sha first, as the bench reports it since PR 897; PR 902 left the loop on branch first. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md
---

# T0-VERDICT-STALE-SHA-FIRST

## Deliverable
An R3 verdict stale on both its sha and its branch is reported as `stale verdict sha` by the loop and by the bench. One function in `src/core/review-policy.ts` holds that precedence.

## Context
Issue 560 (audit index 532). PR 902 moved the binding checks into `review-policy.ts`. Each caller still orders them itself. The loop applies the branch check last, so the branch reason wins. The bench checks the sha first, so the sha reason wins.

## Rule
A bound verdict whose sha is not the candidate's is stale on its sha. Its branch is then not read. A bound verdict on the candidate's sha whose branch is not the card's is stale on its branch.

## Rows
`v` passes with `run_status: 'malformed'`. The candidate is `sha-1`. The card is `T0-A`.

| Row | sha | branch | `staleVerdict` result |
|---|---|---|---|
| 1 | absent | absent | `undefined` |
| 2 | `sha-1` | `T0-A` | `undefined` |
| 3 | `sha-0` | absent | stale sha |
| 4 | absent | `T0-B` | `{ outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['stale verdict branch T0-B'], stale: true }` |
| 5 | `sha-0` | `T0-B` | stale sha |

Stale sha: `{ outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true }`. The run status is the bound verdict's. In `r3-binding.test.ts` it is the same object.

On the base the loop gives row 5 the branch result with run status `malformed`. After this card it gives the stale-sha result with run status `success`.

## Doc text
A new paragraph in `docs/OPERATIONS.md`, section `### Formal review (R3) as a command`, after the paragraph that begins `Placeholders in argv:`. It states:
- (a) a verdict bound to another sha is stale on its sha, and its branch is not read;
- (b) a verdict on the candidate's sha bound to another card is stale on its branch;
- (c) the loop and the reviewer bench take this order from `staleVerdict` in `src/core/review-policy.ts`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/core/review-policy.test.ts tests/scenarios/r3-binding.test.ts tests/surface/review-bench.test.ts tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every other base test passes on both.

## PR summary

### What
`src/core/review-policy.ts` exports `staleVerdict(verdict, candidateSha, cardId)`. The loop and the reviewer bench take their stale R3 no-verdict from it.

### Why / Intent
Issue 560. The loop read the branch last, so a verdict stale on sha and branch got the branch reason. The bench gave the sha reason. The owner chose one order, sha first.

### How / Behaviour
`staleVerdict` returns the stale-sha result of `classifyVerdict` when the sha differs. Else it returns `staleBranchVerdict`. `classifyFormal` and `bindToCandidate` call it and no other binding check.

### System impact
An R3 verdict stale on both sha and branch now records `stale verdict sha` with run status `success`, not the branch reason with `malformed`. Each other binding keeps its result.

### Security
No change to credentials, network or trust boundaries. A stale verdict is still never a pass.

### Tests and review
`tests/core/verdict-binding.test.ts` adds the five rows of `staleVerdict`. `tests/scenarios/r3-binding.test.ts` changes the sha-and-branch row and adds a retained row. R3 reviews the candidate.

### Risk
Low. The change is a precedence between two existing results. The bench rows `review-bench.test.ts:1276-1278` pass unchanged.

### Ownership
The aidlc loop maintainers own `src/core/review-policy.ts`, `src/loop/card-runner.ts` and `src/review/bench.ts`.

### Docs
`docs/OPERATIONS.md`, section `Formal review (R3) as a command`, states the order. `changelog.d/T0-VERDICT-STALE-SHA-FIRST.md` holds the changelog line.

## Attempt evidence

RED: commit 5ff9e483, raw TAP `C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\T0-VERDICT-STALE-SHA-FIRST\red.tap`. Item 1 fails with `policy.staleVerdict is not a function`. Item 2 fails at row `passes, sha-0 and T0-OTHER`: actual `stale verdict branch T0-OTHER` with `malformed`, expected `stale verdict sha` with `success`.

| Item | Proof | Result |
|---|---|---|
| 1 | `verdict-binding.test.ts` `T0-VERDICT-STALE-SHA-FIRST acceptance 1` | RED on base, pass on candidate |
| 2 | `r3-binding.test.ts` `T0-VERDICT-BINDING-LOOP acceptance 1`, rows `passes, sha-0 and T0-OTHER` and `retained pass, sha-0 and T0-OTHER` | RED on base, pass on candidate |
| 3 | DoD: the other tests of the DoD files, `review-bench.test.ts:1276-1278` among them, no line changed | pass |
| 4 | Diff: `classifyFormal` and `bindToCandidate` call `staleVerdict`; neither calls `staleBranchVerdict`; `classifyFormal` no longer passes `candidateSha` to `classifyVerdict` | reviewer-verified |
| 5 | RED TAP above: both tests fail | done |
| 6 | Guard sweep below | items 1 and 2 fail |
| 7 | DoD: `public-surface.test.ts`, `removed-surface.test.ts`, `changelog-fragments.test.ts`; doc paragraph after `Placeholders in argv:`; changelog line | pass |

Guard sweep (scratch copy of the worktree, `review-policy.ts` line `return sha.stale ? sha : staleBranchVerdict(verdict, cardId);` replaced, the two test files run):

| Loosened form | Failing tests (first row) |
|---|---|
| branch before sha: `return staleBranchVerdict(verdict, cardId) ?? (sha.stale ? sha : undefined);` | item 1 (`sha sha-0, branch T0-B`), item 2 (`passes, sha-0 and T0-OTHER`) |
| no stale filter: `return sha;` | item 1 (`sha absent, branch absent`), item 2 (`passes, T0-OTHER`) |
| no branch check: `return sha.stale ? sha : undefined;` | item 1 (`sha absent, branch T0-B`), item 2 (`passes, T0-OTHER`) |
