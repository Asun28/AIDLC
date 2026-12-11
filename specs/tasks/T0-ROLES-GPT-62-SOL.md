---
id: T0-ROLES-GPT-62-SOL
title: "`DEFAULT_MODELS.gpt` names `gpt-6.2-sol` for the five roles in place of the legacy `gpt-5.6-sol`"
status: merged
branch: T0-ROLES-GPT-62-SOL
worktree: D:\wt\AIDLC\T0-ROLES-GPT-62-SOL
allow_paths:
  - src/core/roles.ts
  - tests/core/roles.test.ts
  - changelog.d/T0-ROLES-GPT-62-SOL.md
  - specs/tasks/T0-ROLES-GPT-62-SOL.md
dod_command: npm run typecheck && node --test tests/core/roles.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `DEFAULT_MODELS.gpt` shall name the provider `openai` and the model `gpt-6.2-sol` for each of the five roles.
  - R2. The comment above the seats of `DEFAULT_MODELS.claude` shall name `claude-fable-5-2` in place of `claude-fable-5-1` and keep its other words.
  - R3. `changelog.d/T0-ROLES-GPT-62-SOL.md` shall state in one line that the default model of the `gpt` family is `gpt-6.2-sol` for the five roles.
acceptance:
  - 1. `tests/core/roles.test.ts`, new test in the form of the test at `:74`. The models of `DEFAULT_MODELS.gpt` by role deep-equal `gpt-6.2-sol` for `planner`, `implementer`, `investigator`, `reviewer` and `release-specialist`, and every provider is `openai`. Fails against `src/core/roles.ts` of the base. [R1] [dod arm 2]
  - 2. Same file, new test. `resolveRoleProfile({ role, family: 'gpt' })` gives the model `gpt-6.2-sol` for each of the five roles, and a configured reviewer model still replaces the default. The first half fails against `src/core/roles.ts` of the base. [R1] [dod arm 2]
  - 3. RED receipt. Run the two new tests and the unchanged existing tests of the file against `src/core/roles.ts` of the base commit. Capture the command, the exit status and the raw TAP lines (`--test-reporter=tap`). Exactly the two new tests fail, on the expected model assertions, and every test of `tests/core/roles.test.ts` that exists on the base passes. [R1]
  - 4. Reviewer-verified against the diff. The comment line names `claude-fable-5-2`, no line of `src/core/roles.ts` names `claude-fable-5-1` or `gpt-5.6-sol`, and the test at `:79` passes with no line changed. The changelog line states R3, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [R3] [dod arm 2]
  - 5. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 30
tdd: true
sweep: "Main 7b50f896. `git grep -n 'gpt-5\\.6-sol' -- src tests bench docs`: `src/core/roles.ts:33-37` (the five seats this card changes); `tests/core/roles.test.ts:32` (a configured model of a test, stays); `tests/infra/review-queue.test.ts:17` (a fixture value, stays); `bench/outcome/labels.ts:49, 129`, `bench/outcome/prices.json:7`, `bench/outcome/summary.json:61`, `bench/outcome/README.md:98`, `tests/surface/outcome-labels.test.ts` and `tests/surface/outcome-usage.test.ts` (the second labeller of the outcome bench and its price, a measured instrument, stay). No test names the `gpt` default by its literal: `tests/core/roles.test.ts:20` compares with `DEFAULT_MODELS.gpt.planner.model`. `git grep -n 'claude-fable-5-1' -- src`: `src/core/roles.ts:24` only. Other card on these paths (`aidlc cards impact`, main 2443de2f): T0-SWEEP3-PURE-CHECKS (todo) names `src/core/roles.ts` and `tests/core/roles.test.ts`. It removes `reviewerIndependent` and the test of it. Neither card needs the other, and they run one after another. `tests/surface/removed-surface.test.ts:102` mentions `src/core/roles.ts` in a table row on `reviewerIndependent`; this card changes no text of that row."
forbid: [network, credentials]
non_goals:
  - "`formalReview.command` and `formalReview.baseSync.command`, which name `gpt-6-astra`: issue 672 decides the R3 model on the reviewer bench"
  - "`bench/outcome/labels.ts`, `bench/outcome/prices.json` and their tests: the labeller is a measured instrument, and a price for `gpt-6.2-sol` needs the vendor's pricing page (issue 672, step 3)"
  - "a role check or a measurement of `gpt-6.2-sol` in a role: `roleCheck` stays `not-run`, as for `gpt-5.6-sol`"
  - "another model for one of the five roles, `EFFORT_LADDERS.gpt`, and the role profiles a stored goal already holds"
hygiene: "Overlap, main 7b50f896: the active todo cards T0-R3-FALLBACK and T1-EFF-R2-ANGLE-FALLBACK name `src/core/roles.ts` or `tests/core/roles.test.ts`; run apart from each."
doc_sync: none
---

# T0-ROLES-GPT-62-SOL

## Deliverable
A project that sets `family: gpt` and configures no model gets `gpt-6.2-sol` for every role. The stale model id in the comment above the Claude seats is corrected.

## Why
`DEFAULT_MODELS.gpt` (`src/core/roles.ts:33-37`) names `gpt-5.6-sol` for all five roles. The Codex catalog now hides that model and calls it legacy. In the session on 2026-12-06, referring to issue 672, the owner wrote: "672  gpt has 6.2 sol now". Shown the two model names in `src/core/roles.ts`, the owner then wrote: "replace gpt-5.6-sol".

The model catalog that `codex-cli 0.174.0` fetched at 2026-12-05T13:19:23Z (`models_cache.json` under the Codex home), sol tier:

| Model | `visibility` | Catalog description | Context window |
|---|---|---|---|
| `gpt-6.2-sol` | list | "Fast, go-to model for coding and everyday work." | 500000 |
| `gpt-6.1-sol` | list | "Previous generation model for coding and everyday work." | 500000 |
| `gpt-6-sol` | list | "Legacy model for coding and everyday work." | 272000 |
| `gpt-5.6-sol` (the default today) | hide | "Legacy model for coding and everyday work." | 272000 |

Measured on 2026-12-06: `codex exec -m <model> -c model_reasoning_effort=low --sandbox read-only --ephemeral --skip-git-repo-check "<one-line prompt>"` exited 0 for `gpt-6.2-sol` and for `gpt-5.6-sol`, and each printed `model: <model>` and the expected answer. The legacy model still answers; nothing fails today.

Where the default reaches, for a project with `family: gpt`:

- `resolveRoleProfile` puts it in the role profiles of each new goal (`src/loop/controller.ts:196`).
- The audit manifest records it per role (`src/cli/main.ts:1913`).
- `aidlc orch` names it as the model of each plan item (`src/cli/main.ts:101-104`, `src/core/orch.ts:38`).

This repository sets `family: claude`, so its own goals do not read the `gpt` seats.

`EFFORT_LADDERS.gpt` is `low, medium, high, xhigh` (`src/core/effort.ts:242`). The catalog lists `low, medium, high, xhigh, max, ultra` for each of the four models, so every level of the ladder is supported. The ladder needs no change.

No record measures either model in a role. The header of `src/core/roles.ts` says a model name does not establish equivalence, and each profile carries `roleCheck: 'not-run'`. This card keeps the tier and changes the name. It claims no quality result.

Claude and Codex gpt-6-astra agreed this card on 2026-12-06, in round 4 (`_local/upstream-refresh-consensus/`, not tracked).

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `src/core/roles.ts`: five seat lines and one comment line, each replaced | 12 |
| `tests/core/roles.test.ts`: two tests | 12 |
| Changelog fragment | 1 |
| Total | 25 |

## Acceptance
```powershell
npm run typecheck && node --test tests/core/roles.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the two new tests fail against the base implementation and pass against the candidate; every test of `tests/core/roles.test.ts` that exists on the base stays unchanged and passes; both DoD arms exit 0.
