---
id: T0-PROMPT-TRANSPORT-PANEL
title: "`runReviewPanel` passes each reviewer's `promptFor` whether its prompt embeds the diff, from that reviewer's command, and the reviewer bench builds its prompts from that value"
status: merged
branch: T0-PROMPT-TRANSPORT-PANEL
worktree: D:\wt\AIDLC\T0-PROMPT-TRANSPORT-PANEL
allow_paths:
  - src/review/pre-review.ts
  - src/review/bench.ts
  - tests/surface/prompt-transport.test.ts
  - tests/surface/review-bench.test.ts
  - changelog.d/T0-PROMPT-TRANSPORT-PANEL.md
  - specs/tasks/T0-PROMPT-TRANSPORT-PANEL.md
dod_command: npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/reviewer-env.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runReviewPanel` runs a reviewer, a primary angle or a fallback rerun, it shall pass its `promptFor` the perspective and `includeDiff`, false exactly when an element of that reviewer's command holds `{instructions}`.
  - R2. For the same cases, configuration and reviewer outputs, the reviewer bench shall send each reviewer the argv and stdin it sends on the base.
  - R3. `src/review/bench.ts` shall hold no text `{instructions}`.
  - R4. `changelog.d/T0-PROMPT-TRANSPORT-PANEL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/prompt-transport.test.ts`, new, test `T0-PROMPT-TRANSPORT-PANEL acceptance 1`. Each Panel row holds. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. Each Fallback row holds. [R1] [dod arm 2]
  - 3. `tests/surface/review-bench.test.ts`, new test `T0-PROMPT-TRANSPORT-PANEL acceptance 3`, one clean case. With `formalConfig()` the stdin holds the fixture diff in a fenced `diff` block. With command `['reviewer', '{head}', '{instructions}']` the stdin is empty and the last argv element holds no fenced `diff` block. Passes on the base. [R2] [dod arm 2]
  - 4. Item 1's file, test `acceptance 4`. The matches of `/\{instructions\}/g` in `src/review/bench.ts` are `[]`; `fragmentEntry(root, 'T0-PROMPT-TRANSPORT-PANEL')` starts with `- T0-PROMPT-TRANSPORT-PANEL: `, and its text is reviewer-verified against the diff. [R3] [R4] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, the transport row `pre-review.test.ts:197` and the prompt hashes `review-bench.test.ts:1144` among them. [R1] [R2] [dod arm 2]
  - 6. RED receipt. The complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R3]
  - 7. Reviewer-verified against the diff. One unexported predicate serves `expandCommand` and the panel. [R1]
depends_on: []
budget: 105
tdd: true
sweep: "Main 429b550a. `{instructions}` tests: `pre-review.ts:378` (`expandCommand`), `bench.ts:402` (into the prompts at `:423`, `:427`), `card-runner.ts:2708`, `:3324` (T0-PROMPT-TRANSPORT-LOOP). A one-parameter builder stays assignable, so other callers compile unchanged."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 561: what an R2 command holding `{schema}` receives. It stays as written"
  - "the card runner's builders; the `{effort}` tests (deferred by the issue)"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Read back the bytes of the regex test (T0-GATE-LINE-SHIP). Item 4 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep the predicate and the bench's use of it (T0-JOURNAL-PAYLOAD-AUDIT). No new export, no new src module. The DoD holds every text reader of the touched files: config.test.ts:142, review-bench.test.ts:421; temp-checkout-once.test.ts:9 runs in check:tree. No verify-card-run-writes file. Overlap: pre-review.ts, bench.ts with T0-REVIEW-REASONS-* and T0-REVIEW-DIFF-DELETED; bench.ts, review-bench.test.ts with T0-VERDICT-BINDING-*. Base DoD on main 429b550a without typecheck, new tests and config.test.ts: 409 s, 223 pass, on a host loaded by parallel Codex runs. Issue 561, card 1 of 2."
---

# T0-PROMPT-TRANSPORT-PANEL

## Deliverable
The review panel decides once per reviewer whether its prompt embeds the diff; the bench sends the same prompts as before.

## Panel rows
The runner answers a pass verdict and records args and stdin. `promptFor(p, d)` records `[p, d]` and returns `P-<p>-<d>`.

| Command | Perspectives | `promptFor` calls | Stdin | Last argv element |
|---|---|---|---|---|
| `['r', '{instructions}']` | none | `[[undefined, false]]` | `''` | `P-undefined-false` |
| `['r', '--prompt={instructions}']` | none | `[[undefined, false]]` | `''` | `--prompt=P-undefined-false` |
| `['r']` | none | `[[undefined, true]]` | `P-undefined-true` | none: args are `[]` |
| `['r', '{perspective}']` | `bugs`, `security` | `[['bugs', true], ['security', true]]` | each angle's prompt | the angle |

## Fallback rows
The primary answers `not json`; the fallback answers a pass. Each has its own recording `promptFor`.

| Primary | Fallback | Primary calls | Fallback calls |
|---|---|---|---|
| `['p', '{instructions}']` | `['fb']` | `[[undefined, false]]` | `[[undefined, true]]` |
| `['p']` | `['fb', '{instructions}']` | `[[undefined, true]]` | `[[undefined, false]]` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/reviewer-env.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; item 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/review/pre-review.ts`, `src/review/bench.ts` | 14 |
| Tests | 76 |
| Changelog | 1 |
| Margin | 14 |
