---
id: T0-TEMP-CHECKOUT-REPRO
title: "`aidlc review repro` adds and removes its temporary checkouts through `addTemporaryCheckout` and `removeTemporaryCheckout` of `src/probes/git.ts`"
status: merged
branch: T0-TEMP-CHECKOUT-REPRO
worktree: D:\wt\AIDLC\T0-TEMP-CHECKOUT-REPRO
allow_paths:
  - src/review/repro.ts
  - tests/surface/temp-checkout-once.test.ts
  - changelog.d/T0-TEMP-CHECKOUT-REPRO.md
  - specs/tasks/T0-TEMP-CHECKOUT-REPRO.md
dod_command: npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-block.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same git answers, argv and file system, `runRepro` shall resolve to the runs and `leftOver` list, or reject with the message, that it gives on the base.
  - R2. `src/review/repro.ts` shall hold none of the texts `'worktree', 'add'`, `'worktree', 'remove'`, `'worktree', 'prune'` and `'worktree', 'list'`, and no definition of `samePath`.
  - R3. `changelog.d/T0-TEMP-CHECKOUT-REPRO.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/temp-checkout-once.test.ts`, new test `T0-TEMP-CHECKOUT-REPRO acceptance 1`. The text of `src/review/repro.ts` matches neither `/'worktree', '(add|remove|prune|list)'/` nor `/\b(const|function) samePath\b/`. [R2] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, among them the `tests/scenarios/finding-repro.test.ts` rows that find the checkout and state directory removed and no temporary checkout listed. [R1] [dod arm 2]
  - 3. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R3] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of `tests/surface/temp-checkout-once.test.ts` on the base. Item 1 fails; the test of T0-TEMP-CHECKOUT-BENCH passes. [R2]
  - 5. Reviewer-verified against the diff. The `samePath` copy and the checkout removal of `closeWorkspace` leave `repro.ts`. `runAt` adds through `addTemporaryCheckout` with the module's `git` step and awaits the removal. The `deleteDir` of repro calls `rmSync` once. Each message keeps its text and its `q()`. Only `repro.ts` changes under `src/`. [R1]
depends_on: [T0-TEMP-CHECKOUT-BENCH]
budget: 50
tdd: true
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 555: whether repro retries a busy directory as evals does. Repro keeps one `rmSync` call"
  - "the link removal, the state directory removal, the `--files` overlay and the `root/node_modules` link source: they stay as on the base"
  - "a doc change: the repro paragraphs of `docs/OPERATIONS.md` stay true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-PROTECT-GIT-SPELLINGS. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Regexes read back (T0-REVIEW-EVIDENCE-IDS). Main 19042203: `samePath` `src/review/repro.ts:125-128`, `closeWorkspace` `:134-171` (equal lines `:154-156`), add `:181`, `runAt` `:174-198`. No test names `repro.ts` as a text path; whole-tree readers run in `check:tree` (T0-GATE-LINE-CORE). The finding write goes through `GoalStore.updateCardRun`, which does not change: no verify-card-run-writes file changes. No live todo card lists `repro.ts`. Base DoD tests: 23 s. Issue 555; card 2 of 3."
---
# T0-TEMP-CHECKOUT-REPRO

From issue 555. Card 2 of 3, after T0-TEMP-CHECKOUT-BENCH.

## Deliverable
`aidlc review repro` adds and removes each temporary checkout through the functions of `src/probes/git.ts`, with the same results and messages.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-block.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after.

## Budget
| Part | Lines |
|---|---|
| `src/review/repro.ts` | 25 |
| `tests/surface/temp-checkout-once.test.ts` | 6 |
| Changelog fragment | 1 |
| Margin | 18 |
