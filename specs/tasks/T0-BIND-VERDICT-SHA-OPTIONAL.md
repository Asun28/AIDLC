---
id: T0-BIND-VERDICT-SHA-OPTIONAL
title: "T0-BIND-VERDICT-SHA-OPTIONAL: bindVerdict takes an optional candidate sha and leaves the sha out when neither the verdict nor the candidate has one"
status: merged
branch: T0-BIND-VERDICT-SHA-OPTIONAL
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - tests/core/verdict-binding.test.ts
  - changelog.d/T0-BIND-VERDICT-SHA-OPTIONAL.md
  - specs/tasks/T0-BIND-VERDICT-SHA-OPTIONAL.md
dod_command: npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "canonical" tests/scenarios/t0-flow.test.ts tests/scenarios/r3-fallback.test.ts && node --test tests/scenarios/fault-points.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bindVerdict` (`src/core/review-policy.ts`) shall take `candidateSha: string | undefined`.
  - R2. When `verdict.sha` and `candidateSha` are both undefined, `bindVerdict` shall return a verdict with no own `sha` key.
  - R3. When `verdict.sha` or `candidateSha` is defined, `bindVerdict` shall return a value deep-strict-equal to the value of main.
  - R4. `repairCanonical` (`src/loop/card-runner.ts`) shall pass its `sha` to `bindVerdict` with no type assertion and no comment about a cast.
  - R5. The canonical document that `repairCanonical` publishes shall hold the keys and values of main.
  - R6. The comment above that call shall state that the document has no sha when the verdict, the decision and the run's candidate give none.
  - R7. `changelog.d/T0-BIND-VERDICT-SHA-OPTIONAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/verdict-binding.test.ts`, new test `T0-BIND-VERDICT-SHA-OPTIONAL acceptance 1`, candidate sha undefined. A verdict `{ verdict: 'pass', reasons: [], run_status: 'malformed' }` binds to `{ verdict: 'pass', reasons: [], run_status: 'success', branch: 'T0-A' }` (`deepStrictEqual`). The same verdict with an own `sha: undefined` binds to that object too. With `sha: 'sha-0'` it binds to that object plus `sha: 'sha-0'`. The first two assertions fail on main. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new test `T0-BIND-VERDICT-SHA-OPTIONAL acceptance 2`. `publishCanonical` of a verdict bound with no sha writes `<dir>/T0-A.json` with no `sha` key, `branch` `T0-A` and the given `invocationId`. It passes on main and after. [R5] [dod arm 2]
  - 3. `T0-VERDICT-BINDING-BENCH acceptance 1` and `T0-VERDICT-BINDING-LOOP acceptance 2` of the same file pass with no line changed. So do the `canonical` tests of `t0-flow.test.ts` and `r3-fallback.test.ts`. [R3] [R5] [dod arm 2] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 alone (`--test-name-pattern`), with `src/core/review-policy.ts` of main written over the candidate, then restored. Item 1 fails on the own `sha: undefined` key. [R2]
  - 5. Reviewer-verified against the diff. `src/loop/card-runner.ts` holds no `sha as string`. The comment states R6. `npm run typecheck` passes. [R1] [R4] [R6] [dod arm 1]
  - 6. `tests/scenarios/fault-points.test.ts` passes whole, with no line changed. [R4] [R5] [dod arm 4]
  - 7. `tests/surface/changelog-fragments.test.ts` passes. The reviewer verifies the line against the diff. [R7] [dod arm 2]
depends_on: []
budget: 45
tdd: true
sweep: "Reviewed at main 6661af15. The cited files are unchanged at aba5f175. `bindVerdict` src/core/review-policy.ts:115-118 declares `candidateSha: string` and returns `sha: verdict.sha ?? candidateSha`. Callers: src/loop/card-runner.ts:2758, :2814 and :2887; src/review/bench.ts:497. Only :2814 passes a value that can be undefined in its type: `sha as string`. Its `sha` comes from :2784, `decided.candidateSha ?? run.candidate?.sha`; the comment is :2813. Reach: `formalReviewGate` calls `repairCanonical` (:2295, :2303) only for the invocation `lastFormalInvocation` finds (:2441-2444). That lookup matches `candidateDigest` with `run.candidate?.digest` (:2284). `candidateDigest` is required in a stored invocation (src/core/types.ts:316). So a found decision implies a run candidate, whose `sha` is required (types.ts:841). The undefined case is thus a type-level case only, and no scenario through the runner reaches it. Tests: tests/core/verdict-binding.test.ts:10-28 binds with candidate `sha-1` only; the file runs in `check:tree` of `npm run typecheck`. `publishCanonical` src/review/formal-artifacts.ts:47-52 writes through `atomicWriteJson`. Its `sortKeys` drops an undefined value (src/state/store.ts:47), so the document has no sha on main too. `bindVerdict` is a public name (tests/surface/public-surface.txt:228); that list holds names, not signatures. Canonical tests: t0-flow.test.ts:2785 and :3131, r3-fallback.test.ts:401 and :897. Probe on 2026-12-09, a scratch copy of 6661af15 with the change, Windows, Node 22.23.1. Item 1 failed with review-policy.ts of main. Items 1 and 2, the base tests, the four canonical tests and fault-points.test.ts (45 tests, 32 s) passed after. Estimate (added plus deleted): review-policy.ts 8, card-runner.ts 4, verdict-binding.test.ts 19, changelog 1; total 32."
forbid: [network, credentials, a type assertion or non-null assertion in place of the optional parameter]
non_goals:
  - "a scenario test that drives `repairCanonical` with no sha: the runner cannot reach that case (sweep, Reach), so item 2 checks the document at `publishCanonical`"
  - "the other `bindVerdict` callers: they pass a defined sha and keep the result of main"
  - "the rest of the binding rule: an absent branch takes the card id, and the run status is the reviewer run's"
hygiene: "From issue 903. Card T0-VERDICT-BINDING-LOOP (PR 902) left the cast: review-policy.ts was outside its allow_paths. Lessons of 2026-12-08: a new behaviour asserted through the module namespace fails per test on the base (T0-EFFORT-ASSESS-KIND). This file already calls `policy.bindVerdict`. Record the complete raw TAP of the RED item alone, base src written over the candidate, then restored with git checkout (T0-INTAKE-ROUTE-FACTS). Every added and deleted line counts (T0-FOLLOWUP-SECRET-CHECK). verify-card-run-writes: card-runner.ts is a covered file. The change removes a cast and edits a comment in `repairCanonical`. It adds, removes or reorders no write. The outcome is in sync when item 6 passes. TEMP and TMP in a lane directory outside the user profile. No new file under src/ (issue 889). Overlap: todo card T0-VERDICT-STALE-SHA-FIRST names review-policy.ts, card-runner.ts and verdict-binding.test.ts. It adds a function next to `bindVerdict`, so run the two in sequence."
---

# T0-BIND-VERDICT-SHA-OPTIONAL

## Deliverable
`bindVerdict` takes an optional candidate sha. With no sha in the verdict and none given, the bound verdict has no `sha` key. `repairCanonical` passes its sha without the `as string` cast.

From issue 903.

## Context
`repairCanonical` takes its sha from the decision, else from the run's candidate. The cast hides from the type checker that both can be absent. The runner reaches `repairCanonical` only with a run candidate (sweep), so the case is a type-level one. The canonical document is the same before and after: the JSON writer drops an undefined value.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "canonical" tests/scenarios/t0-flow.test.ts tests/scenarios/r3-fallback.test.ts && node --test tests/scenarios/fault-points.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after. Item 2, every base test and the fault-point test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/review-policy.ts` | 8 |
| `src/loop/card-runner.ts` | 4 |
| `tests/core/verdict-binding.test.ts` | 19 |
| Changelog fragment | 1 |
| Margin | 13 |

## PR summary

### What
`bindVerdict` in `src/core/review-policy.ts` takes `candidateSha: string | undefined`. `repairCanonical` passes its sha without the `as string` cast.

### Why / Intent
Issue 903. The cast hid from the type checker that the decision and the run candidate can both lack a sha. Card T0-VERDICT-BINDING-LOOP left the cast.

### How / Behaviour
`bindVerdict` builds the bound copy as before. When the copy has no sha, it deletes the `sha` key. The comment above the call in `repairCanonical` states when the document has no sha.

### System impact
No runtime change in the loop. The runner reaches `repairCanonical` only with a run candidate. The JSON writer already dropped an undefined sha, so the canonical document is the same.

### Security
No change to credentials, network or trust boundaries. A verdict with no sha still never matches a candidate sha.

### Tests and review
`tests/core/verdict-binding.test.ts` adds two tests: the binding with no candidate sha, and the canonical document with no sha. R3 reviews the candidate.

### Risk
Low. Every caller that passes a defined sha gets the result of main. The fault-point scenarios pass unchanged.

### Ownership
The aidlc loop maintainers own `src/core/review-policy.ts` and `src/loop/card-runner.ts`.

### Docs
No doc names the parameter type. `changelog.d/T0-BIND-VERDICT-SHA-OPTIONAL.md` holds the changelog line.

## Attempt evidence

RED: commit 67324b70, raw TAP `C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\T0-BIND-VERDICT-SHA-OPTIONAL\red.tap`, `review-policy.ts` of main written over the candidate, then restored from HEAD with `git show`. Item 1 fails at its first assertion: the actual verdict has the own key `sha: undefined`.

| Item | Proof | Result |
|---|---|---|
| 1 | `verdict-binding.test.ts` `T0-BIND-VERDICT-SHA-OPTIONAL acceptance 1` | RED on base, pass on candidate |
| 2 | `verdict-binding.test.ts` `T0-BIND-VERDICT-SHA-OPTIONAL acceptance 2` | pass on base and candidate |
| 3 | DoD: `T0-VERDICT-BINDING-BENCH acceptance 1`, `T0-VERDICT-BINDING-LOOP acceptance 2` and the `canonical` tests of `t0-flow.test.ts` and `r3-fallback.test.ts`, no line changed | pass |
| 4 | RED TAP above | done |
| 5 | Diff: no `sha as string` in `card-runner.ts`; the comment states R6; `npm run typecheck` | pass, reviewer-verified |
| 6 | DoD: `tests/scenarios/fault-points.test.ts`, no line changed | pass |
| 7 | DoD: `changelog-fragments.test.ts`; the changelog line | pass, reviewer-verified |

Guard sweep (worktree, line `if (bound.sha === undefined) delete bound.sha;` replaced, `verdict-binding.test.ts` run, the line restored from HEAD):

| Loosened form | Failing tests |
|---|---|
| always delete: `if (true)` | `T0-VERDICT-BINDING-BENCH acceptance 1`, `T0-VERDICT-STALE-SHA-FIRST acceptance 1`, item 1 |
| never delete: `if (false)` | item 1 |
| falsy test: `if (!bound.sha)` | item 1, at the empty-sha assertion added for this sweep |
