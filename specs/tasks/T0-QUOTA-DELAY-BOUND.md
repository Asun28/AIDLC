---
id: T0-QUOTA-DELAY-BOUND
title: "A retry delay read from process text is taken only from zero to one day; a longer one is left out and the quota hold stays"
status: merged
branch: T0-QUOTA-DELAY-BOUND
worktree: D:\wt\AIDLC\T0-QUOTA-DELAY-BOUND
allow_paths:
  - src/core/parse-guard.ts
  - tests/core/quota-delay-bound.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-QUOTA-DELAY-BOUND.md
  - specs/tasks/T0-QUOTA-DELAY-BOUND.md
dod_command: npm run typecheck && node --test tests/core/quota-delay-bound.test.ts tests/core/parse-guard.test.ts tests/core/review-policy.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/providers.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `detectQuotaHold` reads a retry delay from text, it shall return `retryAfterMs` only for a delay from 0 to 86,400,000 ms inclusive.
  - R2. WHEN the delay read from text is above 86,400,000 ms, `detectQuotaHold` shall return `hold` true with the same `via` and `evidence` and no `retryAfterMs`.
  - R3. WHEN a numeric status is given, `detectQuotaHold` shall return the result main returns, with the delay of its caller unchanged.
  - R4. `src/core/parse-guard.ts` shall stay within the 30 lines that `tests/core/parse-guard.test.ts` asserts.
  - R5. `docs/OPERATIONS.md` (quota holds) shall state (a) the one-day bound and (b) that a hold with a longer delay waits as a hold that names no delay.
  - R6. `changelog.d/T0-QUOTA-DELAY-BOUND.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/core/quota-delay-bound.test.ts`. Six texts with a delay above one day (`retry-after: 100000000000`, `retry-after: 10000000000000`, 400 digits, `86401`, `1441 minutes`, `86400001 ms`) each return exactly `{ hold: true, via: 'text', evidence: 'rate limit' }`. [R1] [R2] [dod arm 2]
  - 2. Same file. `retry after 86400`, `1440 minutes` and `86400000 ms` each return 86,400,000; `retry after 30` returns 30,000; `retry after 0` returns 0; a hold with no delay returns none. [R1] [dod arm 2]
  - 3. Same file. 20,000 seeded texts (1 to 24 digits, ten unit spellings, four separators): each holds; each returned delay is a safe integer from 0 to 86,400,000 and `addMs` of it does not throw. More than 1,000 are taken and more than 1,000 left out. [R1] [R2] [dod arm 2]
  - 4. Same file. Status 429 with a caller delay of 30,000 and status 529 with a caller delay of two days return the caller's delay. [R3] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed, including the 30-line assertion of `tests/core/parse-guard.test.ts`. [R4] [dod arm 2]
  - 6. Reviewer-verified against the diff. `docs/OPERATIONS.md` makes statements (a) and (b) of R5 and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6]
  - 7. The typecheck and `npm run check:tree` pass. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: []
budget: 70
tdd: true
diagnosis:
  root_cause: "`detectQuotaHold` (`src/core/parse-guard.ts:28-29`) multiplies the digits after `retry after` by the unit and returns the product with no upper bound. A reviewer or provider process prints that text. `rate limit, retry-after: 100000000000` gives a hold until the year 5195; `retry-after: 10000000000000` gives a delay that `addMs` cannot add (`RangeError: Invalid time value`)."
  same_class: "`limitResetMs` (`src/core/limit-reset.ts:28`), called at `src/review/pre-review.ts:1077`, returns the next wall-clock occurrence, which can exceed 24 hours across a daylight-saving rollback. The structured path passes the `retry-after` header of the SDK error (`src/providers/claude-api.ts:134`) and the review envelope carries `retryAfterMs` and `holdUntil` (`src/review/formal-artifacts.ts:129`); both stay as they are and are named in non_goals."
sweep: "Main 8f66b534. `git grep -n -E 'detectQuotaHold\\(' -- src` gives parse-guard.ts:23 and four callers: review-policy.ts:93, pre-review.ts:966, claude-api.ts:134, claude-code.ts:78. `git grep -n -i -E 'retry[- ]after[:= ]+[0-9]{6,}' -- tests src docs` gives no line, so no existing test pins a delay above one day."
forbid: [network, credentials]
non_goals:
  - "the structured path: a status with the delay of its caller is returned unchanged (the `retry-after` header of an SDK error)"
  - "`retryAfterMs` and `holdUntil` read from a review envelope (`src/review/formal-artifacts.ts`): unchanged"
  - "the hold rule, the units and the reset-time phrase: unchanged"
  - "`src/loop/card-runner.ts` and the 15-minute default (`DEFAULT_QUOTA_HOLD_MS`): unchanged"
  - "a configurable bound: the bound is a literal in the module"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/core/parse-guard.ts 3 added, 3 deleted (the file stays 30 lines); new test 48 lines; with two doc sentences (4) and the fragment (1) the estimate is 59; budget 70 adds 19%. Mutants the prototype tests catch: no bound (acceptance 1 and 3), a bound that excludes one day (acceptance 2), a bound on the structured path (acceptance 4), `hold` false for a long delay (acceptance 1)."
---

# T0-QUOTA-DELAY-BOUND

## Deliverable
A retry delay parsed from process text is accepted only from zero through 86,400,000 milliseconds; a larger delay is omitted while the quota hold remains.

## Context
The word rule reads `retry after <n>` from the output of a reviewer or provider process. Two calls on main 8f66b534:

```
detectQuotaHold('rate limit, retry-after: 100000000000').retryAfterMs   -> 100000000000000 (3,170 years; hold until the year 5195)
addMs(at, detectQuotaHold('rate limit, retry-after: 10000000000000').retryAfterMs)   -> RangeError: Invalid time value
```

A hold with no delay waits until the reset time its message names (`resets <time> (<zone>)`), else 15 minutes. With this card a delay above one day takes the same path. Codex chose the one-day bound for numeric text delays in round 2. Reset-time parsing is unchanged and can exceed 24 hours across a daylight-saving rollback.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/quota-delay-bound.test.ts tests/core/parse-guard.test.ts tests/core/review-policy.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/providers.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | 2 of 4 tests fail (acceptance 1 and 3) |
| Prototype test with the prototype change | pass 4 of 4; `tests/core/parse-guard.test.ts` pass 29 of 29, file 30 lines |
| Found by | a Claude agent's enumeration of the delay parser; Claude reproduced both calls |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |
