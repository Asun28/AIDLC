---
id: T0-CLAUDE-API-DEADLINE
title: "The claude-api provider ends each call at one deadline, the request's timeoutMs or 30 minutes, over the retries and the streamed body"
status: merged
branch: T0-CLAUDE-API-DEADLINE
worktree: D:\wt\AIDLC\T0-CLAUDE-API-DEADLINE
allow_paths:
  - src/providers/claude-api.ts
  - tests/surface/claude-api-deadline.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-CLAUDE-API-DEADLINE.md
  - specs/tasks/T0-CLAUDE-API-DEADLINE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/claude-api-deadline.test.ts tests/surface/providers.test.ts tests/surface/removed-surface.test.ts tests/core/roles.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ClaudeApiProvider.complete` (`src/providers/claude-api.ts`) shall give each call one deadline, the request's `timeoutMs` when it is not `undefined` and 1800000 ms otherwise, and a call that has not ended at the deadline shall resolve, not reject, with an error result of the form main returns at `:117` (`invocationId`, `provider`, `model`, `text` empty, `outcome` `error`, `error`, `durationMs`, no other field) whose `error` is `timeout after <n> ms`, `<n>` the deadline, in each of these states: (a) the first attempt waits for its response headers; (b) the SDK waits between two attempts; (c) a second attempt, started after part of the deadline has passed, waits for its headers; (d) the response body is streamed.
  - R2. A `timeoutMs` that is not `undefined` and not an integer from 1 to 2147483647 shall be refused before any request: `complete` resolves with an error result of that form whose `error` is `timeoutMs is not an integer from 1 to 2147483647`, makes no call of `messages.stream`, and neither clamps the value nor uses the default. The refused kinds are a negative number, zero, a fraction, `NaN`, a larger number, `Infinity`, a string and `null`; 1 and 2147483647 are accepted.
  - R3. A call that ends before its deadline, by an answer or by an SDK error, shall return what it returns on main for the same request, with the same first argument of `messages.stream`, and the abort signal the provider gives as the second argument of `messages.stream` shall stay unaborted when the deadline's time passes afterwards; at the deadline that signal shall be aborted, which ends a `fetch` in flight.
  - R4. `docs/ARCHITECTURE.md`, the paragraph that starts with `src/providers/` abstracts model calls (`:28`), shall state in its `claude-api.ts` list that each call has one deadline, the request's `timeoutMs` or else 1800000 ms, over the SDK's attempts, the waits between them and the streamed body, and that a call still running then, like a `timeoutMs` outside 1 to 2147483647, ends as an `error` result; every other sentence of the paragraph stays.
  - R5. `docs/OPERATIONS.md`, Evals section, shall gain one paragraph of its own directly after the paragraph that starts `For a call that passes the pre-launch checks`, which states for the `claude-api` provider (card T0-CLAUDE-API-DEADLINE): (a) that each call has one deadline, the request's `timeoutMs` or else 1800000 ms (30 minutes); (b) that it covers each attempt of the SDK up to its response headers, the waits between attempts and the streamed body; (c) that a call still running at the deadline ends as an `error` result with the text `timeout after <n> ms` and the request in flight is aborted; (d) that a `timeoutMs` that is not an integer from 1 to 2147483647 is refused before any request, with the text of R2. This card shall change no other paragraph of the file.
  - R6. `changelog.d/T0-CLAUDE-API-DEADLINE.md` shall state that each `claude-api` call ends at one deadline, the request's `timeoutMs` or else 1800000 ms, as an `error` result, where a response that stalled after its headers never ended, and that a `timeoutMs` outside 1 to 2147483647 is refused.
acceptance:
  - 1. `tests/surface/claude-api-deadline.test.ts`, new file. No test calls the network or waits on a real timer: the provider gets, through its `client` option, an SDK client built with a `fetch` of the test, and the rows that reach the deadline run under `mock.timers.enable({ apis: ['setTimeout'] })`, as `tests/infra/git-prefetch-timeout.test.ts:100` does, so the deadline is a `setTimeout`. One test for each state of R1, with `timeoutMs` 5000: (a) a `fetch` that never answers; (b) a first answer of status 500 with `retry-after: 3600`; (c) a first answer of status 500 with `retry-after-ms: 2000` and a second `fetch` that never answers, seen at 2000 ms; (d) a 200 `text/event-stream` answer whose body never ends. In each the call is pending at 4999 ms and at 5000 ms has resolved with the result of R1 and `timeout after 5000 ms`, no `fetch` call follows, and in (a), (c) and (d) the `signal` of the pending `fetch` is aborted. RED on main for each of the four, where the call is still pending at 5000 ms. [R1] [R3] [dod arm 3]
  - 2. Same file, two tests of their own. With no `timeoutMs` and the body of (d), the call is pending at 1799999 ms and has resolved at 1800000 ms with `timeout after 1800000 ms`; with `timeoutMs` 1 it has resolved at 1 ms with `timeout after 1 ms`. RED on main for both. [R1] [dod arm 3]
  - 3. Same file, one test for each of `-1`, `0`, `1.5`, `NaN`, `2147483648`, `Infinity`, `'300'` and `null` as `timeoutMs`, with a messages client that counts its `stream` calls: `complete` resolves with the result form of R1 and the text of R2, and `stream` is called 0 times. RED on main for each of the eight, where `stream` is called once and the outcome is `ok`. [R2] [dod arm 3]
  - 4. Same file, kept behaviour, passing on main too, under the mock clock. With that client, `timeoutMs` 1, 2147483647 and an explicit `undefined` each give one `stream` call and the outcome `ok`, and for the request `{ role: 'planner', system: 'sys', prompt: 'plan it', effort: 'xhigh' }` the first argument of `stream` deep-equals `{ model: 'claude-opus-5-5', max_tokens: 64000, system: 'sys', thinking: { type: 'adaptive', display: 'omitted' }, output_config: { effort: 'xhigh' }, messages: [{ role: 'user', content: 'plan it' }] }`. [R2] [R3] [dod arm 3]
  - 5. Same file, three tests of their own: after a call that ended with an answer, after one whose `stream` call threw an SDK error and after one whose `finalMessage` rejected with one, the mock clock advanced by 1800000 ms leaves the `signal` of the second argument of `stream` unaborted. RED on main for each of the three, where `stream` gets no second argument. [R3] [dod arm 3]
  - 6. `tests/surface/providers.test.ts`, whose messages clients have `stream` and `finalMessage` alone and which holds the answer, refusal and quota rows of this provider, `tests/surface/removed-surface.test.ts` and `tests/core/roles.test.ts` pass with no line changed, and `git diff origin/main...HEAD --stat -- tests/` lists only the new file. [R3] [dod arm 3]
  - 7. Guard sweep in the attempt evidence, each change made alone, the new test file run, the failing test recorded, then restored: the result returned only when the SDK promise settles fails 1(b); the abort at the deadline removed fails the `signal` clause of 1(a); the default changed to another number fails item 2; each part of the `timeoutMs` check loosened in turn (the integer test, the lower bound, the upper bound, `undefined` as the one absent value) fails a row of item 3 or 4; the timer left running after the call fails item 5. [R1] [R2] [R3] [dod arm 3]
  - 8. `docs/ARCHITECTURE.md` states R4 and `docs/OPERATIONS.md` states the four statements of R5, with no other paragraph changed in either file, and `changelog.d/T0-CLAUDE-API-DEADLINE.md` holds one line in the form of `changelog.d/README.md` that states R6 (all reviewer-verified against the diff). [R4] [R5] [R6] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`complete` gives `messages.stream` no abort signal and reads no `request.timeoutMs` (`src/providers/claude-api.ts:76-84`). The one time bound is the SDK client timeout of `:50`, which the SDK clears when `fetch` resolves, at the response headers, so a response that stalls after its headers leaves `finalMessage()` pending for good."
  same_class: "`ClaudeCodeProvider` bounds its process with `request.timeoutMs ?? 30 * 60 * 1000` and answers `error: 'timeout'` (`src/providers/claude-code.ts:52`, `:57`); it stays as it is. `MockProvider` makes no call."
sweep: "Main at b3498907. `src/providers/claude-api.ts`: `:50` sets the SDK client timeout, which `@anthropic-ai/sdk` 0.124.0 clears when `fetch` resolves (`client.js:669-674`); `:76-84` calls `messages.stream` with no options and awaits `finalMessage()`, and no line reads `request.timeoutMs`. The catch (`:110-118`) turns every throw of `:76-109` into an `error` or `quota` result and rethrows nothing; `load()` (`:71`) stands before the `try`. The SDK does not end its wait between two attempts when the caller's signal aborts (`client.js:771` calls `sleep` without it) and takes that wait from `retry-after-ms` or `retry-after` (`client.js:747-763`), so in state (b) a signal alone ends the call only when that wait is over. `mock.timers` of Node 22.23.1 refuses `AbortSignal.timeout`, so the clock rows need a `setTimeout`. Callers: `providerFor` builds the provider with no options (`src/cli/main.ts:234`) for `aidlc evals run`, whose runner passes no `timeoutMs` (`src/evals/runner.ts:161`); `aidlc run` builds a `ClaudeCodeProvider` (`src/cli/main.ts:238`); `src/loop/run-driver.ts:84` is the one request `timeoutMs` set in `src/`. Docs: `git grep -n -i 'claude-api' -- docs/OPERATIONS.md docs/ARCHITECTURE.md` finds `docs/ARCHITECTURE.md:28` and `docs/OPERATIONS.md:69`, `:101`, `:479` and `:728`; none states a time bound of this provider, so no sentence becomes false. Tests on those texts: `tests/core/roles.test.ts:106` asks `:28` for the words `default model` with the model name, `tests/surface/removed-surface.test.ts:96` asks the provider source for its `thinking` line as written, and no test pins a paragraph position inside the Evals section. No card in flight lists a file of `src/providers/` or `tests/surface/providers.test.ts`."
forbid: [network, credentials, a call of a model]
non_goals:
  - "a failure of `load()` (`src/providers/claude-api.ts:71`, the SDK import and the client constructor): it stands before the `try`, so `complete` rejects as on main"
  - "the `timeoutMs` and `maxRetries` options of `ClaudeApiOptions` (`:49-50`): they keep configuring the SDK client alone, so an attempt the SDK gives up on its own timeout ends as on main"
  - "ending a wait the SDK has begun between two attempts: the result is returned at the deadline and the SDK's own timer runs out later (`client.js:771`)"
  - "the text received before the deadline: `text` is empty, as in the provider's other error results"
  - "a deadline in the `claude-code` provider, which has its own (`src/providers/claude-code.ts:52`), and a `timeoutMs` in the requests of the eval runner"
hygiene: "Issue 631 (audit of 2026-11-29, index issue 600). Owner's decisions of 2026-11-29, which Codex also recommended in a read-only consultation: (1) at the deadline `complete` resolves with the outcome `error` and a text that names the deadline in ms, and does not reject; (2) the default deadline is 1800000 ms, a request `timeoutMs` wins over it, and it covers the retries and the whole streamed body; (3) a `timeoutMs` that is not an integer from 1 to 2147483647 is refused before any request as an error result of the same form, neither clamped nor replaced by the default. This card adds: the two texts of R1 and R2, `undefined` as the one value that means not given, and the refusal of `Infinity`, a string and `null`. Drafted against a scratch prototype outside the repository that met the rows of acceptance 1 to 5 on Node 22.23.1 with SDK 0.124.0, while main failed each row marked RED and a variant that only passed the signal failed row 1(b). Before the first R3, run `node --test tests/surface/claude-api-deadline.test.ts` ten times on the candidate and write the number of green runs, the commit, `node --version` and the installed `@anthropic-ai/sdk` version into the Attempt evidence."
doc_sync: none
---

# T0-CLAUDE-API-DEADLINE

## Deliverable
Issue 631. Each `claude-api` call has one deadline, the request's `timeoutMs` or 1800000 ms, that holds through the SDK's attempts, the waits between them and the streamed body. A call still running then resolves as an `error` result that names the deadline, and a `timeoutMs` outside 1 to 2147483647 is refused before any request.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/claude-api-deadline.test.ts tests/surface/providers.test.ts tests/surface/removed-surface.test.ts tests/core/roles.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Each `claude-api` call now has one deadline. A call that is still running at the deadline ends as an `error` result.

### Why / Intent
Issue 631: a response that stopped after its headers kept `finalMessage()` pending for ever. The SDK timeout stops when the response headers arrive.

### How / Behaviour
`complete` gives `messages.stream` an abort signal and races `finalMessage()` against a `setTimeout` of the request `timeoutMs`, else 1800000 ms. At the deadline, the provider aborts the request and returns `timeout after <n> ms`. A `timeoutMs` that is not an integer from 1 to 2147483647 gives an `error` result before any request.

### System impact
`aidlc evals run --provider claude-api` sets no `timeoutMs`, so each of its calls stops after 30 minutes at most. The other providers do not change.

### Security
This change adds no input, secret or network path. The tests use a placeholder key and a test `fetch`, with no network.

### Tests and review
The new file `tests/surface/claude-api-deadline.test.ts` has 22 tests. They use no network and no real timer. The card evidence gives the guard sweep and ten green runs.

### Risk
Low. A call that ends before its deadline returns the same result as before. After a deadline result, the SDK wait between two attempts continues, but the SDK starts no further attempt.

### Ownership
Card T0-CLAUDE-API-DEADLINE, goal g-20261129101957-29cfbf. The change stays in `src/providers/claude-api.ts`.

### Docs
`docs/ARCHITECTURE.md` and the Evals section of `docs/OPERATIONS.md` state the deadline and the refusal. `changelog.d/T0-CLAUDE-API-DEADLINE.md` records the change.

## Attempt evidence

Commits: RED `500575f2` (test file alone), feat `d0762a30` (provider, docs, changelog), test `dbd84fbd` (one row added by the guard sweep, G11), docs `4a1b36f0` (changelog and OPERATIONS wording). All runs below: Node v22.23.1, `@anthropic-ai/sdk` 0.124.0, mock clock for `setTimeout`, no network.

Size: `git diff origin/main...HEAD --numstat` gives 277 changed lines (insertions plus deletions) outside the card file, against the budget of 150: 246 in `tests/surface/claude-api-deadline.test.ts`, the test file that acceptance 1 to 5 ask for, 26 in `src/providers/claude-api.ts` and 5 in the docs and the changelog.

RED on `500575f2` (main's provider): `node --test tests/surface/claude-api-deadline.test.ts` exit 1, 21 tests, 3 pass (the three rows of item 4), 18 fail, each with `ERR_ASSERTION`. Rows 1(a) to 1(d) and both rows of item 2 fail at `the call has resolved` (pending at 4999 ms passed; 1(c) saw its second `fetch` at 2000 ms). The eight rows of item 3 fail at `stream is called 0 times` (expected 0, actual 1). The three rows of item 5 fail at `the signal of the second argument of stream is not aborted` (actual `undefined`). The row added in `dbd84fbd` fails on main's provider at `pending at 4999 ms`.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `acceptance 1(a: ...)`, `1(b: ...)`, `1(c: ...)`, `1(d: ...)` and `acceptance 1: a messages client whose finalMessage rejects at once ...` in `tests/surface/claude-api-deadline.test.ts` | pass on `4a1b36f0`; RED on main |
| 2 | `acceptance 2: with no timeoutMs ...`, `acceptance 2: with timeoutMs 1 ...` | pass; RED on main |
| 3 | `acceptance 3: timeoutMs <v> is refused before any request` for -1, 0, 1.5, NaN, 2147483648, Infinity, '300', null | 8 pass; RED on main |
| 4 | `acceptance 4: timeoutMs 1 / 2147483647 / an explicit undefined gives one stream call ...` | 3 pass, also on main |
| 5 | `acceptance 5: after a call that ended with an answer / whose stream call threw / whose finalMessage rejected ...` | 3 pass; RED on main |
| 6 | DoD arm 3 runs `providers.test.ts`, `removed-surface.test.ts` and `roles.test.ts` unchanged; `git diff origin/main...HEAD --stat -- tests/` lists only `tests/surface/claude-api-deadline.test.ts` | pass |
| 7 | Guard sweep below, each change alone on `src/providers/claude-api.ts`, the file restored after each | each guard fails a named test |
| 8 | `docs/ARCHITECTURE.md:28` (one clause in the `claude-api.ts` list), `docs/OPERATIONS.md` (one new paragraph after `For a call that passes the pre-launch checks`), `changelog.d/T0-CLAUDE-API-DEADLINE.md`; `changelog-fragments.test.ts` in the DoD; the 87 test files that read either document: 2124 tests, 2111 pass, 0 fail, 13 skipped, on `4a1b36f0` | pass; text for reviewer check |
| 9 | DoD arms 1 and 2: `npm run typecheck` clean, `npm run check:tree` 102 tests, 102 pass | pass |

Kept-behaviour rows for the non_goals:
- Text before the deadline: row 1(d) streams `message_start` and one text delta before it stalls, and asserts that `text` is empty.
- An attempt the SDK gives up on its own timeout: `kept behaviour: an attempt the SDK gives up on its own timeout ...` (SDK `timeout` 1000, `maxRetries` 0, `timeoutMs` 5000) asserts main's result, `error` `api: Request timed out.` with `retryAfterMs` undefined (taken from a run of main's provider at 9085a64b), and that the signal given to `stream` stays unaborted at 6000 ms. On main the result clause passes and the signal clause fails, because main gives `stream` no second argument.
- The SDK wait that outlasts the deadline: rows 1(a) to 1(d) advance the clock to 3700000 ms after the result and assert no further `fetch` call. The fake `fetch` rejects any call beyond the calls the row expects.
- A failure of `load()`: not reachable through the `client` option, so not tested. The deadline code runs after `load()`, which stays before the `try`.

Guard sweep (the new test file run after each change):

| Guard | Loosened form | Tests that failed |
| --- | --- | --- |
| G1 race of `finalMessage()` against the deadline | `Promise.race([stream.finalMessage()])` (result only when the SDK settles) | 1(a) to 1(d), the added item 1 row, both item 2 rows; 1(b) at `the call has resolved` |
| G2 `controller.abort()` at the deadline | line removed | 1(a), 1(c), 1(d) at `the signal of the pending fetch is aborted`; 1(b) at `no fetch call follows after the SDK wait of 3600 s` |
| G3 default 1800000 ms | `30 * 60 * 1000 + 1` | item 2, no `timeoutMs` |
| G4 integer test | `!Number.isInteger(...)` removed | item 3: 1.5, NaN, '300' |
| G5 lower bound | `< 1` to `< 0`; then removed | item 3: 0; then -1 and 0 |
| G6 upper bound | `>` to `>=`; then removed | item 4: 2147483647; then item 3: 2147483648 |
| G7 `undefined` as the one absent value | `=== undefined` to `== null` | item 3: null |
| G8 `clearTimeout` after the call | line removed | the three item 5 rows and the kept-behaviour row, at the signal clause |
| G9 early return on `EXPIRED` | line removed | 1(a) to 1(d), the added item 1 row, both item 2 rows |
| G10 timer delay | `deadlineMs + 1` | 1(a) to 1(d), the added item 1 row, both item 2 rows |
| G11 resolve before abort in the timer callback | abort first, then resolve | before `dbd84fbd` no test failed, because the SDK settles `finalMessage()` only through later promise jobs. A client that rejects `finalMessage()` synchronously on abort can tell the two orders apart, so `dbd84fbd` adds that row, and it fails under this change |
| G12 signal given to `stream` | second argument removed | 1(a) to 1(d), the added item 1 row, the three item 5 rows, the kept-behaviour row |

After the sweep `git status --porcelain` was empty.

Ten runs: `node --test tests/surface/claude-api-deadline.test.ts` ten times on `4a1b36f0`: 10 of 10 green. Node v22.23.1, `@anthropic-ai/sdk` 0.124.0.

DoD on `4a1b36f0` (the card commits add only the card text): exit 0; `npm run typecheck` clean; `check:tree` tests 102, pass 102, fail 0; arm 3 tests 96, pass 96, fail 0, skipped 0.
