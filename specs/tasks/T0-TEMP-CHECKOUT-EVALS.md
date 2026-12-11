---
id: T0-TEMP-CHECKOUT-EVALS
title: "A model-backed eval adds and removes its temporary checkout through `src/probes/git.ts`, and a `check:tree` test keeps `'worktree', 'add'` and `samePath` in that one file under `src/`"
status: merged
branch: T0-TEMP-CHECKOUT-EVALS
worktree: D:\wt\AIDLC\T0-TEMP-CHECKOUT-EVALS
allow_paths:
  - src/evals/runner.ts
  - tests/surface/temp-checkout-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - changelog.d/T0-TEMP-CHECKOUT-EVALS.md
  - specs/tasks/T0-TEMP-CHECKOUT-EVALS.md
dod_command: npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/surface/evals.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same provider, git answers and removal results, `runEval` shall return the result, its `detail` included, that it returns on the base.
  - R2. Under `src/`, the only `.ts` file whose text holds `'worktree', 'add'` shall be `src/probes/git.ts`.
  - R3. Under `src/`, the only `.ts` file whose text defines `samePath` shall be `src/probes/git.ts`.
  - R4. The `check:tree` script of `package.json` and the `FILES` list of `tests/surface/check-tree.test.ts` shall name `tests/surface/temp-checkout-once.test.ts`.
  - R5. `changelog.d/T0-TEMP-CHECKOUT-EVALS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/temp-checkout-once.test.ts`, new test `T0-TEMP-CHECKOUT-EVALS acceptance 1`. The `.ts` files under `src/` whose text holds `'worktree', 'add'` are `['src/probes/git.ts']`. [R2] [dod arm 1] [dod arm 2]
  - 2. Same file, new test `T0-TEMP-CHECKOUT-EVALS acceptance 2`. The `.ts` files under `src/` whose text matches `/\b(const|function) samePath\b/` are `['src/probes/git.ts']`. [R3] [dod arm 1] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, `tests/surface/evals.test.ts` "T0-EVAL-CHECKOUT-BUSY-2 acceptance 2" and "acceptance 3" among them. [R1] [dod arm 2]
  - 4. `npm run typecheck` exits 0, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R4] [dod arm 1]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of `tests/surface/temp-checkout-once.test.ts` on the base. Items 1 and 2 fail, each naming `src/evals/runner.ts`; the tests of the two earlier cards pass. [R2] [R3]
  - 7. Reviewer-verified against the diff. The `samePath` copy and the checkout removal of `closeWorkspace` leave `runner.ts`; the tool-call check imports `samePath`. `openWorkspace` adds through `addTemporaryCheckout` with the module's `git` step. `closeWorkspace` passes `removeDir` as `deleteDir`, and each message stays. Only `runner.ts` changes under `src/`. [R1]
depends_on: [T0-TEMP-CHECKOUT-BENCH, T0-TEMP-CHECKOUT-REPRO]
budget: 60
tdd: true
sweep: "Main 19042203. `src/evals/runner.ts`: `samePath` `:169-172` (also the tool-call check, `:272`), `openWorkspace` `:316-331` (add `:321`), `closeWorkspace` `:368-398` (equal lines `:385-387`). `removeDir` (`:350-365`) and its retry stay. After cards 1 and 2, `'worktree', 'add'` and a `samePath` definition remain in `runner.ts` and `src/probes/git.ts` only. Tests that name `runner.ts` as a path: `tests/surface/enum-once.test.ts:18-19` (in the DoD) and a fixture at `tests/surface/layers.test.ts:174`. Whole-tree readers, such as `tests/surface/gate-line-once.test.ts:13` and the layer scan at `tests/surface/layers.test.ts:194`, run in `check:tree`."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 555: whether repro and the bench retry a busy directory as evals does"
  - "the `node_modules` link source (the git common directory), the link removal and the state directory removal of evals: they stay as on the base"
  - "a guard over `'worktree', 'remove'`, `'worktree', 'prune'` or `'worktree', 'list'` under all of `src/`: issue 555 asks for `'worktree', 'add'` only"
  - "a doc change: the model-backed case paragraph of `docs/OPERATIONS.md` stays true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-PROTECT-GIT-SPELLINGS. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Regexes read back (T0-REVIEW-EVIDENCE-IDS). The test file reads `src/` whole from this card on, so it joins `check:tree`. No verify-card-run-writes file changes. No live todo card lists `runner.ts`, `package.json` or `check-tree.test.ts`. Base DoD tests: about 156 s on 2026-12-07, `review-bench.test.ts` 129 s of it. Issue 555; card 3 of 3. The issue can close when this card merges, unless the owner approves the retry."
---
# T0-TEMP-CHECKOUT-EVALS

From issue 555. Card 3 of 3, after T0-TEMP-CHECKOUT-BENCH and T0-TEMP-CHECKOUT-REPRO.

## Deliverable
A model-backed eval adds and removes its temporary checkout through the functions of `src/probes/git.ts`, and one test keeps that code in that file.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/surface/evals.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after.

## Budget
| Part | Lines |
|---|---|
| `src/evals/runner.ts` | 25 |
| `tests/surface/temp-checkout-once.test.ts` | 15 |
| `package.json`, `tests/surface/check-tree.test.ts` | 3 |
| Changelog fragment | 1 |
| Margin | 16 |
