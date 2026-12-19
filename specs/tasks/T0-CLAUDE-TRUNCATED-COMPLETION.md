---
id: T0-CLAUDE-TRUNCATED-COMPLETION
title: "The `claude-api` provider returns `error` for the stop reasons `max_tokens` and `model_context_window_exceeded`, so a cut-off answer fails its eval (issue 1195)"
status: todo
branch: T0-CLAUDE-TRUNCATED-COMPLETION
worktree: D:\wt\AIDLC\T0-CLAUDE-TRUNCATED-COMPLETION
allow_paths:
  - src/providers/claude-api.ts
  - tests/surface/providers.test.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CLAUDE-TRUNCATED-COMPLETION.md
  - specs/tasks/T0-CLAUDE-TRUNCATED-COMPLETION.md
dod_command: npm run typecheck && node --test tests/surface/providers.test.ts tests/surface/evals.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/claude-api-retry-delay.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the final message has the stop reason `max_tokens` or `model_context_window_exceeded`, `ClaudeApiProvider.complete` shall return the outcome `error`, the error `stop_reason <reason>: the completion is incomplete` and no `json`.
  - R2. The R1 result shall keep the message's text, usage, model and stop reason, and the call's own invocation id and duration.
  - R3. WHEN `runEval` gets the R1 result, it shall fail the case with the one check `model`, detail `error: <R1 error>`.
  - R4. For any other stop reason, a timeout, a refused `timeoutMs` and an SDK error, `ClaudeApiProvider.complete` shall return what it returns on eb96133a.
  - R5. A `docs/OPERATIONS.md` paragraph after the T0-CLAUDE-API-DEADLINE one shall state (a) the `error` result of both limits and its text; (b) the kept fields and no `json`; (c) the eval failure at `model`; (d) no retry or continuation after either limit; (e) this card.
  - R6. `changelog.d/T0-CLAUDE-TRUNCATED-COMPLETION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/providers.test.ts`, test `T0-CLAUDE-TRUNCATED-COMPLETION acceptance 1`. A schema request gets `{"ok":true}` after 25 ms. `end_turn` gives `ok` with that JSON; each R1 reason meets R1 and R2, with three distinct ids and a duration of at least 20 ms. RED on eb96133a: outcome `ok`. [R1] [R2] [dod arm 2]
  - 2. `tests/surface/evals.test.ts`, test `T0-CLAUDE-TRUNCATED-COMPLETION acceptance 2`. A case with `output-matches` `^done` runs on an injected client that answers `done with part`. `end_turn` passes; each R1 reason meets R3. RED on eb96133a: `passed: true`. [R3] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed, the refusal, quota, deadline and `timeoutMs` tests among them. [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant alone fails item 1: either guard dropped, `json` kept, the `failed()` result, the request model, and each R2 field dropped, emptied or made constant. A dropped guard, a reason-free error and outcome `malformed` also fail item 2. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the paragraph meets R5 and the fragment meets R6. [R5] [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`complete` treats every stop reason except `refusal` as a finished answer (src/providers/claude-api.ts:115-128 on eb96133a), so `runEval` checks a partial text (src/evals/runner.ts:171)."
  same_class: "`git grep -n -E \"stop_reason|stopReason\" eb96133a -- src/providers/`: only claude-api.ts reads a stop reason. `providerFor` (src/cli/main.ts:278) gives it to `aidlc evals run` and to `aidlc doctor`, which calls only `available()`."
sweep: "`aidlc cards impact --worktree`: the four test files that import claude-api.ts are in the DoD; the files that mention a card path, and the doc tests, passed (246 tests). Open cards T1-R3-PANEL, -FOLD and -ON change other OPERATIONS.md sections."
forbid: [network, credentials]
non_goals:
  - "a retry, a continuation call or a larger `max_tokens`"
  - "the stop reasons `stop_sequence`, `tool_use` and `pause_turn`: they keep `ok`"
  - "claude-code.ts, mock.ts and the CLI: the issue limits the scope to the API adapter"
hygiene: "Prototype at eb96133a: 37 lines (claude-api.ts 4, providers.test.ts 18, evals.test.ts 12, OPERATIONS.md 2, fragment 1). Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n), T1-RUNNER-SPLIT-ATTEMPT (cards impact tests run)."
doc_sync: "docs/OPERATIONS.md, Evals: a paragraph after line 847. docs/ARCHITECTURE.md line 28 stays true."
---

# T0-CLAUDE-TRUNCATED-COMPLETION

Issue: 1195

## Deliverable
A Claude API answer cut at `max_tokens` or at the context window is an `error` result, so it cannot pass an eval.

## Design
One branch in `complete`, after the `refusal` branch and before JSON extraction. `runEval` already fails a case at `model` for any outcome other than `ok`.

## Shared hunks
The card of issue 1200 runs after this one. This card adds only:
- claude-api.ts: one header comment line, and a 3-line branch after the `refusal` branch.
- providers.test.ts: one test after the `refusal` test. It compares usage with the `end_turn` usage, not a literal.
- evals.test.ts: one import after `MockProvider`, and one test after `skipModel runs checks`.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 37 lines outside the card file. The card file is registered on main before the lane starts, so the PR changes it by its run records only, about 15 lines. The card PR, run records included, stays within the cap at about 52 lines. The run records and any R3 repair share the other 62 lines. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/providers.test.ts tests/surface/evals.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/claude-api-retry-delay.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED at 497d4f73 (base f8b15c57): the two new tests | `max_tokens` gives outcome `ok` and `passed: true` |
| 1 to 3, 6 | the DoD after the fix | exit 0; 613 tests, 613 pass |
| 4 | M1 to M18, each applied alone to `claude-api.ts`, then restored; M15 to M18 make text, model, usage or duration constant (R3 decision 1) | each fails item 1; M1, M2, M8 and M9 also fail item 2 |
| 5 | the diff of `docs/OPERATIONS.md` and the fragment | for R3 |

Guard sweep: M1 drops `max_tokens` and M2 drops `model_context_window_exceeded` from the new guard; both fail items 1 and 2.

## PR summary
### What
The `claude-api` provider returns an `error` result when the answer stops at `max_tokens` or at the context window.
### Why / Intent
Issue 1195. A cut-off answer was an `ok` result, so an eval checked a partial text and could pass. A retry or a continuation call is out of scope.
### How / Behaviour
`complete` has one new branch after the `refusal` branch and before JSON extraction. `runEval` already fails a case at `model` for any outcome other than `ok`.
### System impact
CLI/API/state compatibility: only these two stop reasons change, from `ok` to `error`. Other stop reasons keep their result.
Performance and resource lifetime: Not applicable: no new process, file or call.
Concurrency and locking: Not applicable: no lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the stop reason comes from the SDK message and is compared with two literals.
Secrets and personal data: Not applicable: the result keeps the same fields as before.
Dependency changes: Not applicable: none.
### Tests and review
One new test in `providers.test.ts` and one in `evals.test.ts`, both on a fixture client with no network.
Failure cases: each stop reason, with `end_turn` as the control; 18 mutants each fail a new test. Item 1 varies text, model and usage per call and mocks `Date` for an exact duration.
Evidence and verification limits: the DoD passed on Windows. Not verified: a real API answer, because a paid call is out of scope.
### Risk
Low: one branch with a fixed result.
Failure and detection: a missed stop reason keeps the old `ok` result.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-CLAUDE-TRUNCATED-COMPLETION, issue 1195.
### Docs
`docs/OPERATIONS.md` (Evals, after the T0-CLAUDE-API-DEADLINE paragraph) and `changelog.d/T0-CLAUDE-TRUNCATED-COMPLETION.md`.
