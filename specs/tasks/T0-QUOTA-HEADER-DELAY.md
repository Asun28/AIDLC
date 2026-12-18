---
id: T0-QUOTA-HEADER-DELAY
title: "A claude-api quota hold takes its delay from retry-after-ms, else retry-after, and a streamed error event the word rule holds keeps that header delay (issue 1104)"
status: merged
branch: T0-QUOTA-HEADER-DELAY
worktree: D:\wt\AIDLC\T0-QUOTA-HEADER-DELAY
allow_paths:
  - src/providers/claude-api.ts
  - src/core/parse-guard.ts
  - tests/surface/claude-api-retry-delay.test.ts
  - changelog.d/T0-QUOTA-HEADER-DELAY.md
  - specs/tasks/T0-QUOTA-HEADER-DELAY.md
dod_command: npm run typecheck && node --test tests/surface/claude-api-retry-delay.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/providers.test.ts tests/core/parse-guard.test.ts tests/core/quota-delay-bound.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the claude-api provider catches an SDK error, it shall read the delay from the `retry-after-ms` header in milliseconds, else from the `retry-after` header in seconds.
  - R2. IF a header value is not a finite number above 0, such as text, `0`, a negative number or `Infinity`, THEN the claude-api provider shall skip that header.
  - R3. WHEN `detectQuotaHold` gets no status and its word rule holds, it shall return the delay its caller passed, else the delay it reads from the text as on main.
  - R4. An SDK error with a status other than 429 or 529, and one with no status whose message the word rule does not hold, shall give the outcome `error` with no delay.
  - R5. Every result of an SDK error shall have empty text, also when the stream sent a text delta before its error event.
  - R6. `changelog.d/T0-QUOTA-HEADER-DELAY.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/claude-api-retry-delay.test.ts`, new, T0-QUOTA-HEADER-DELAY acceptance 1. An SDK client with `maxRetries` 0 gets a test fetch that answers one terminal JSON error. Each of 13 rows makes one fetch and gives this outcome and delay. 429 `retry-after-ms: 2500`: quota 2500. 429 `retry-after-ms: 2500` and `retry-after: 3`: quota 2500. 529 `retry-after-ms: 1500` and `retry-after: 3`: quota 1500. 429 and 529 `retry-after: 3`: quota 3000. 429 with `retry-after: 3` and a `retry-after-ms` of `soon`, `0`, `-5` or `Infinity`: quota 3000. 429 `retry-after: Infinity`, 429 `retry-after-ms: soon` and `retry-after: later`, and 429 with no header: quota, no delay. 500 with both headers: error, no delay. Text is empty in each row. RED on bcd3a65b: the first row gives no delay where 2500 is expected. The second gives 3000. The `retry-after: Infinity` row gives `Infinity`. [R1] [R2] [R4] [R5] [dod arm 2]
  - 2. Same file, acceptance 2. The test fetch answers 200 with an event stream: `message_start`, a text block, a `partial` text delta, then an error event. Five rows of error type and headers. `overloaded_error` with `retry-after: 3`: quota 3000. `overloaded_error` with both headers: quota 2500. `rate_limit_error` with `retry-after-ms: 2500`: quota 2500. `overloaded_error` with no header: quota, no delay. `api_error` with both headers: error, no delay. Text is empty in each row. RED on bcd3a65b: the first three rows give no delay. The last two pass on the base and guard R4 and R5. [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. Same file, acceptance 3. `detectQuotaHold('{"type":"overloaded_error"}', undefined, 3000)` gives `{ hold: true, via: 'text', evidence: 'overloaded', retryAfterMs: 3000 }`. `detectQuotaHold('rate limit, retry after 5', undefined, 3000)` gives the delay 3000, and without the third argument 5000. `detectQuotaHold('{"type":"api_error"}', undefined, 3000)` gives `{ hold: false, via: 'text' }`. A status of 500 with 3000 gives no delay. RED on bcd3a65b: the first call has no `retryAfterMs`. [R3] [R4] [dod arm 2]
  - 4. Existing tests. T1-PARSE-GUARD acceptance 5 of `tests/surface/providers.test.ts` keeps `retry-after: 30` at 30000 ms and a 500 with no delay. T0-CLAUDE-API-DEADLINE kept behaviour keeps the result keys of an SDK timeout. `tests/core/quota-delay-bound.test.ts` keeps the one-day bound on text delays. `tests/core/parse-guard.test.ts` keeps parse-guard.ts at 30 lines or fewer and finds no quota matcher outside it. No existing line of a test file changes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [R3] [R4] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 no `retry-after-ms` read: items 1 and 2. M2 seconds before milliseconds: items 1 and 2. M3 no finite check: item 1, the two `Infinity` rows. M4 no check for a value above 0: items 1 and 2. M5 the word rule drops the caller's delay: items 2 and 3. M6 a caller delay without a hold: items 2 and 3. M7 the text delay before the caller's: item 3. [R1] [R2] [R3] [R4]
  - 6. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 113
tdd: true
diagnosis:
  root_cause: "`ClaudeApiProvider.complete` reads only the `retry-after` header (src/providers/claude-api.ts:133) and passes it times 1000 when it is above 0 (:134). So a 429 with only `retry-after-ms: 2500` has no delay, a `retry-after: 3` beside it wins, and `retry-after: Infinity` gives `Infinity`. The installed SDK 0.124.0 reads `retry-after-ms` first (node_modules/@anthropic-ai/sdk/client.js:747-764). An error event of a 200 stream throws an `APIError` with no status and the response headers (node_modules/@anthropic-ai/sdk/core/streaming.js:114-117). `detectQuotaHold` holds it by the word rule and drops the caller's delay on that path (src/core/parse-guard.ts:29)."
  same_class: "Every caller of `detectQuotaHold`. Only src/providers/claude-api.ts:134 passes a delay. src/core/review-policy.ts:93, src/review/pre-review.ts:966 and src/providers/claude-code.ts:78 pass none, so the parse-guard change leaves their results as on main. `ClaudeCodeProvider` reads `.hold` only (src/providers/claude-code.ts:78) and sets no `retryAfterMs`: the claude CLI prints no response header. The status path already keeps the caller's delay for 429 and 529 (src/core/parse-guard.ts:25). `runSuite` copies `retryAfterMs` into its `quotaHold` as given (src/evals/runner.ts:417), so the eval suite names the new delay with no change there."
sweep: "Base: origin/main bcd3a65b; line numbers read with git grep -n on it. On the prototype the DoD passes, exit 0: check:tree 470 pass, the DoD files 125 pass. `aidlc cards impact` lists tests/surface/claude-api-deadline and providers for src/providers/claude-api.ts, and tests/core/parse-guard and quota-delay-bound for src/core/parse-guard.ts; all four are in the DoD. It also lists tests/surface/removed-surface, tests/core/review-policy, tests/scenarios/t0-flow and tests/surface/pre-review: on the prototype they give 269 pass, 0 fail. src/core/parse-guard.ts has 30 lines, the cap of tests/core/parse-guard.test.ts, so the fix changes lines 22 and 29 in place. No open card holds a path of this card: T0-USAGE-MODEL-STAGE, T0-PATH-OVERLAP-RULE, T0-REGISTRY-ID-INDEX, T0-PREPARE-MODULES-LINK, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY and T0-SHIP-MERGE-QUEUE were read, and T0-CI-RERUN-ATTEMPT is merged. T0-EVAL-CASE-REPLAY, drafted with this card, shares no path. The doc_sync file docs/OPERATIONS.md is in the allow_paths of T0-PREPARE-MODULES-LINK, which changes another section."
forbid:
  - network
  - "a paid model call: every test uses a fetch of the test"
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a 31st line in src/core/parse-guard.ts"
non_goals:
  - "an HTTP-date `retry-after`: the SDK reads one, and this card skips it as a value that is not a number"
  - "a bound on a header delay: the status path passes the caller's delay as on main (tests/core/quota-delay-bound.test.ts acceptance 4)"
  - "a retry or a wait: the result names the delay, and the caller decides"
  - "the claude-code provider, which has no response header to read"
  - "a change to how the SDK retries before the provider sees the error"
hygiene: "Issue 1104, both proposed changes. The issue reproduced the gap on an offline SDK client; the new test does the same with a fetch of the test and `maxRetries` 0, so it makes no network or model call. Prototype on bcd3a65b: 90 changed lines outside the card file (src/providers/claude-api.ts 7, src/core/parse-guard.ts 4, the new test file 78, the fragment 1). Budget 113 is 125% of 90, rounded up. RED, Windows, Node 22.23.1: `node --test tests/surface/claude-api-retry-delay.test.ts` exits 1, and 8 of 19 tests fail. The `retry-after-ms: 2500` row gives `retryAfterMs` undefined where 2500 is expected. The `retry-after: Infinity` row gives `Infinity`, a gap the issue did not name; R2 covers it. The streamed `overloaded_error` row with `retry-after: 3` gives undefined where 3000 is expected. Item 3 has no `retryAfterMs` where 3000 is expected. Each mutant of item 5 failed its named tests on the prototype. R3 puts the caller delay before a text delay, as a status comes before the word rule. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for the two src files before R3); T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new test spawns no git process)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, the T1-PARSE-GUARD paragraph (line 584), after the pinned sentence `The claude-api provider reads the status of the SDK error, with its retry-after header as the delay, ...` (pinned by tests/surface/pre-review.test.ts:1305, so it stays): a new sentence. The provider reads `retry-after-ms` first and `retry-after` in seconds second, skips a value that is not a finite number above 0, and keeps the header delay on an error event of a 200 stream that the word rule holds. changelog.d/T0-QUOTA-HEADER-DELAY.md. docs/ARCHITECTURE.md (line 28 names `quota/refusal outcomes` only), evals/README.md and templates/evals/README.md state no header rule and stay."
---

# T0-QUOTA-HEADER-DELAY

Issue: 1104

## Deliverable
A claude-api quota hold takes its delay from `retry-after-ms`, else from `retry-after` in seconds, and skips a value that is not a finite number above 0. An error event of a 200 stream that the word rule holds keeps that header delay.

## Context
The provider reads only `retry-after`. A 429 with `retry-after-ms: 2500` is a hold with no delay, and the SDK itself would wait 2500 ms. An `overloaded_error` event in a 200 event stream reaches the provider as an SDK error with no status. The word rule holds it, and `detectQuotaHold` drops the header delay on that path. A caller may then retry at the wrong time. A 500 and a streamed `api_error` stay errors with no delay.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/claude-api-retry-delay.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/providers.test.ts tests/core/parse-guard.test.ts tests/core/quota-delay-bound.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on bcd3a65b each fails as it states. Item 4 holds every existing test of the DoD files.
