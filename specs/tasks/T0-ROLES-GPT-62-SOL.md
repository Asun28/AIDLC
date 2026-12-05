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

## PR summary

### What
A project with `family: gpt` and no configured model now gets `gpt-6.2-sol` for every role. Before, `resolveRoleProfile({ role: 'planner', family: 'gpt' }).model` gave `gpt-5.6-sol`; now it gives `gpt-6.2-sol`.

### Why / Intent
The Codex model catalog hides `gpt-5.6-sol` and calls it legacy. The owner asked to replace it on 2026-12-06 (issue 672). The card keeps the sol tier and does not choose a different model.

### How / Behaviour
`DEFAULT_MODELS.gpt` in `src/core/roles.ts` names `gpt-6.2-sol` for the five roles. The comment above the Claude seats names `claude-fable-5-2` in place of `claude-fable-5-1`. No logic changes.

### System impact
New goals of a `gpt` project record `gpt-6.2-sol` in their role profiles, the audit manifest and `aidlc orch` items. This repository sets `family: claude`, so its own goals do not change.
CLI/API/state compatibility: No command, option, exit code or configuration key changes. A stored goal keeps the role profiles it already holds.
Performance and resource lifetime: Not applicable: the change replaces string constants only.
Concurrency and locking: Not applicable: no lock, file or process changes.

### Security
The change replaces model name constants and adds no input path.
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no secret or personal data reaches logs, records or this text.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/core/roles.test.ts` check the five `gpt` seats and the resolved model of each role. A configured reviewer model still replaces the default.
Failure cases: The RED receipt shows both new tests fail against the base seats. The guard sweep shows each seat mutation fails a test.
Evidence and verification limits: The DoD passed on Windows 11 with Node 22. The full suite and the build run in CI only. No role check of `gpt-6.2-sol` ran.

### Risk
Low. Only projects with `family: gpt` and no configured model change.
Failure and detection: If a host lacks `gpt-6.2-sol`, the provider command fails and the card attempt records the error.
Rollback and state recovery: Revert the commit, or configure the model per role. Stored goals keep their recorded profiles.

### Ownership
Card T0-ROLES-GPT-62-SOL, goal g-20261205221602-618f58, issue 672.

### Docs
Not applicable: no document names the `gpt` default model. The changelog fragment `changelog.d/T0-ROLES-GPT-62-SOL.md` records the change.

## Attempt evidence

| Acceptance | Proof | Result |
|---|---|---|
| 1, planner | new test "DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]" (`tests/core/roles.test.ts:149`) | pass |
| 1, implementer | same test, key `implementer` | pass |
| 1, investigator | same test, key `investigator` | pass |
| 1, reviewer | same test, key `reviewer` | pass |
| 1, release-specialist | same test, key `release-specialist` | pass |
| 1, provider `openai` | same test: each value is `openai/<model>` | pass |
| 2, planner | new test "resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, ..." (`:154`), element 0 | pass |
| 2, implementer | same test, element 1 | pass |
| 2, investigator | same test, element 2 | pass |
| 2, reviewer | same test, element 3 | pass |
| 2, release-specialist | same test, element 4 | pass |
| 2, configured reviewer model | same test, last assertion: configured `gpt-6-astra` replaces the default | pass |
| 3, RED receipt | TAP below, test commit b582d25190415fade401cd33c8646fd83b40fe82, base `src/core/roles.ts` | exit 1: 29 pass, exactly the 2 new tests fail on the model deep-equal |
| 4, comment and no legacy ids | `git grep -nE 'claude-fable-5-1\|gpt-5\.6-sol' -- src/core/roles.ts` gives no line; line 24 names `claude-fable-5-2` | pass, reviewer to confirm on the diff |
| 4, test at `:79` | "the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]", no line changed | pass |
| 4, changelog line and fragment test | `changelog.d/T0-ROLES-GPT-62-SOL.md`; `tests/surface/changelog-fragments.test.ts` | pass |
| 5, typecheck | `npm run typecheck` (runs `check:tree`) | exit 0 |

### Guard sweep

Each mutation was applied alone, then the DoD test arm ran. The file was restored by copy and checked with `cmp`.

| Mutation | Requirement | Test that failed |
|---|---|---|
| M1: `planner` seat left at `gpt-5.6-sol` | R1 | both new tests (33 pass, 2 fail) |
| M2: `release-specialist` seat left at `gpt-5.6-sol` | R1 | both new tests (33 pass, 2 fail) |
| M3: `reviewer` provider `azure` | R1 | new test 1, and the existing MA3 cross-family test |
| M4: `resolveRoleProfile` ignores the configured seat | R1 (acceptance 2, second half) | new test 2 (34 pass, 1 fail) |
| M5: comment back to `claude-fable-5-1` | R2 | no test fails (35 pass). Acceptance 4 assigns this check to the reviewer; the card names no test for it |
| M6: comment loses `Opus 5.5` | R2, other words kept | test at `:79` (34 pass, 1 fail) |
| M7: fragment loses the `- ` prefix and colon | R3 | `T1-CHANGELOG-FRAGMENTS acceptance 1` (34 pass, 1 fail) |

### RED receipt

Command, at commit b582d25190415fade401cd33c8646fd83b40fe82 (the two new tests alone, base `src/core/roles.ts`):

```
node --test --test-reporter=tap tests/core/roles.test.ts
```

Exit status: 1. Complete TAP output, 324 lines, sha256 `0b1287046bed75ed50f23ff6557e829649d1d278af8ee4a34374fe23c7e95eda`:

```
TAP version 13
# Subtest: role profiles (MA1 / MA3)
    # Subtest: defaults: Claude roles resolve to Opus 5.5 (investigator Sonnet 5.5); GPT roles to the configured seat [T1-OPUS55-MODELS R5] [T1-EFF-REVIEW-CONFIG R3]
    ok 1 - defaults: Claude roles resolve to Opus 5.5 (investigator Sonnet 5.5); GPT roles to the configured seat [T1-OPUS55-MODELS R5] [T1-EFF-REVIEW-CONFIG R3]
      ---
      duration_ms: 1.2602
      type: 'test'
      ...
    # Subtest: reviewer and investigator are read-only; implementer gets write tools
    ok 2 - reviewer and investigator are read-only; implementer gets write tools
      ---
      duration_ms: 0.2015
      type: 'test'
      ...
    # Subtest: configured seats override defaults and carry pool/tools
    ok 3 - configured seats override defaults and carry pool/tools
      ---
      duration_ms: 0.5375
      type: 'test'
      ...
    # Subtest: MA3: a cross-family reviewer requirement flips the reviewer family only
    ok 4 - MA3: a cross-family reviewer requirement flips the reviewer family only
      ---
      duration_ms: 0.1191
      type: 'test'
      ...
    # Subtest: MA3: reviewer independence: read-only, not the author seat, cross-family when required
    ok 5 - MA3: reviewer independence: read-only, not the author seat, cross-family when required
      ---
      duration_ms: 0.1501
      type: 'test'
      ...
    # Subtest: MA2: task effort is assessed from the task itself and never starts at the ladder top
    ok 6 - MA2: task effort is assessed from the task itself and never starts at the ladder top
      ---
      duration_ms: 0.4004
      type: 'test'
      ...
    1..6
ok 1 - role profiles (MA1 / MA3)
  ---
  duration_ms: 3.6519
  type: 'suite'
  ...
# Subtest: Claude defaults on Opus 5.5 (T1-OPUS55-MODELS acceptance 1 and 2)
    # Subtest: DEFAULT_MODELS.claude names claude-opus-5-5 for four roles and claude-sonnet-5-5 for the investigator [R5] [T1-EFF-REVIEW-CONFIG R3]
    ok 1 - DEFAULT_MODELS.claude names claude-opus-5-5 for four roles and claude-sonnet-5-5 for the investigator [R5] [T1-EFF-REVIEW-CONFIG R3]
      ---
      duration_ms: 0.2916
      type: 'test'
      ...
    # Subtest: the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]
    ok 2 - the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]
      ---
      duration_ms: 0.6911
      type: 'test'
      ...
    # Subtest: task effort over the Claude ladder reaches xhigh and never max [R5]
    ok 3 - task effort over the Claude ladder reaches xhigh and never max [R5]
      ---
      duration_ms: 0.402
      type: 'test'
      ...
    1..3
ok 2 - Claude defaults on Opus 5.5 (T1-OPUS55-MODELS acceptance 1 and 2)
  ---
  duration_ms: 1.7288
  type: 'suite'
  ...
# Subtest: Claude defaults documentation (T1-OPUS55-MODELS acceptance 5)
    # Subtest: docs/OPERATIONS.md names claude-opus-5-5 as the Claude role default [R5]
    ok 1 - docs/OPERATIONS.md names claude-opus-5-5 as the Claude role default [R5]
      ---
      duration_ms: 2.4639
      type: 'test'
      ...
    # Subtest: docs/ARCHITECTURE.md names claude-opus-5-5 for the roles and the API provider [R5]
    ok 2 - docs/ARCHITECTURE.md names claude-opus-5-5 for the roles and the API provider [R5]
      ---
      duration_ms: 0.7045
      type: 'test'
      ...
    # Subtest: CHANGELOG.md carries the entry under Unreleased [R5]
    ok 3 - CHANGELOG.md carries the entry under Unreleased [R5]
      ---
      duration_ms: 1.0731
      type: 'test'
      ...
    1..3
ok 3 - Claude defaults documentation (T1-OPUS55-MODELS acceptance 5)
  ---
  duration_ms: 4.3683
  type: 'suite'
  ...
# Subtest: baselineEffort: the controller baseline rule (T1-ORCH-EFFORT-RULE acceptance 1 and 2)
    # Subtest: row (a) no diag, 1 path, no tier, no tdd, Claude: low [R1] [R2]
    ok 1 - row (a) no diag, 1 path, no tier, no tdd, Claude: low [R1] [R2]
      ---
      duration_ms: 5.3524
      type: 'test'
      ...
    # Subtest: row (b) as (a) with tdd: medium [R1] [R2]
    ok 2 - row (b) as (a) with tdd: medium [R1] [R2]
      ---
      duration_ms: 0.4195
      type: 'test'
      ...
    # Subtest: row (c) no diag, 3 paths, tier S, tdd, Claude: medium [R1] [R2]
    ok 3 - row (c) no diag, 3 paths, tier S, tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.2193
      type: 'test'
      ...
    # Subtest: row (c) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 4 - row (c) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.7114
      type: 'test'
      ...
    # Subtest: row (d) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
    ok 5 - row (d) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 2.3643
      type: 'test'
      ...
    # Subtest: row (d) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
    ok 6 - row (d) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.1407
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier 1, no tdd, Claude: medium [R1] [R2]
    ok 7 - row (e) diag, 4 paths, tier 1, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.1007
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
    ok 8 - row (e) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.0917
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier 0, no tdd, Claude: medium [R1] [R2]
    ok 9 - row (e) diag, 4 paths, tier 0, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.5171
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, no tier, no tdd, Claude: medium [R1] [R2]
    ok 10 - row (e) diag, 4 paths, no tier, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.1938
      type: 'test'
      ...
    # Subtest: row (f) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
    ok 11 - row (f) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.1097
      type: 'test'
      ...
    # Subtest: row (f) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 12 - row (f) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.0995
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 13 - row (g) diag, 4 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.075
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, GPT: medium [R1] [R2]
    ok 14 - row (g) diag, 4 paths, tier S, tdd, GPT: medium [R1] [R2]
      ---
      duration_ms: 0.059
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, the ladder medium alone: medium [R1] [R2]
    ok 15 - row (g) diag, 4 paths, tier S, tdd, the ladder medium alone: medium [R1] [R2]
      ---
      duration_ms: 0.0588
      type: 'test'
      ...
    # Subtest: row (h) as (b), GPT: low [R1] [R2]
    ok 16 - row (h) as (b), GPT: low [R1] [R2]
      ---
      duration_ms: 0.1039
      type: 'test'
      ...
    # Subtest: row (i) diag, 3 paths, tier S, tdd, the ladder low, medium, high: medium [R1] [R2]
    ok 17 - row (i) diag, 3 paths, tier S, tdd, the ladder low, medium, high: medium [R1] [R2]
      ---
      duration_ms: 0.0567
      type: 'test'
      ...
    1..17
ok 4 - baselineEffort: the controller baseline rule (T1-ORCH-EFFORT-RULE acceptance 1 and 2)
  ---
  duration_ms: 10.9997
  type: 'suite'
  ...
# Subtest: GPT defaults on gpt-6.2-sol (T0-ROLES-GPT-62-SOL acceptance 1 and 2)
    # Subtest: DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]
    not ok 1 - DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]
      ---
      duration_ms: 1.5779
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-ROLES-GPT-62-SOL\\tests\\core\\roles.test.ts:149:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   'release-specialist': 'openai/gpt-5.6-sol',
        +   implementer: 'openai/gpt-5.6-sol',
        +   investigator: 'openai/gpt-5.6-sol',
        +   planner: 'openai/gpt-5.6-sol',
        +   reviewer: 'openai/gpt-5.6-sol'
        -   'release-specialist': 'openai/gpt-6.2-sol',
        -   implementer: 'openai/gpt-6.2-sol',
        -   investigator: 'openai/gpt-6.2-sol',
        -   planner: 'openai/gpt-6.2-sol',
        -   reviewer: 'openai/gpt-6.2-sol'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        planner: 'openai/gpt-6.2-sol'
        implementer: 'openai/gpt-6.2-sol'
        investigator: 'openai/gpt-6.2-sol'
        reviewer: 'openai/gpt-6.2-sol'
        release-specialist: 'openai/gpt-6.2-sol'
      actual:
        planner: 'openai/gpt-5.6-sol'
        implementer: 'openai/gpt-5.6-sol'
        investigator: 'openai/gpt-5.6-sol'
        reviewer: 'openai/gpt-5.6-sol'
        release-specialist: 'openai/gpt-5.6-sol'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ROLES-GPT-62-SOL/tests/core/roles.test.ts:151:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, and a configured reviewer model replaces it [R1]
    not ok 2 - resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, and a configured reviewer model replaces it [R1]
      ---
      duration_ms: 0.3262
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-ROLES-GPT-62-SOL\\tests\\core\\roles.test.ts:154:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'gpt-5.6-sol',
        +   'gpt-5.6-sol',
        +   'gpt-5.6-sol',
        +   'gpt-5.6-sol',
        +   'gpt-5.6-sol'
        -   'gpt-6.2-sol',
        -   'gpt-6.2-sol',
        -   'gpt-6.2-sol',
        -   'gpt-6.2-sol',
        -   'gpt-6.2-sol'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'gpt-6.2-sol'
        1: 'gpt-6.2-sol'
        2: 'gpt-6.2-sol'
        3: 'gpt-6.2-sol'
        4: 'gpt-6.2-sol'
      actual:
        0: 'gpt-5.6-sol'
        1: 'gpt-5.6-sol'
        2: 'gpt-5.6-sol'
        3: 'gpt-5.6-sol'
        4: 'gpt-5.6-sol'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ROLES-GPT-62-SOL/tests/core/roles.test.ts:156:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..2
not ok 5 - GPT defaults on gpt-6.2-sol (T0-ROLES-GPT-62-SOL acceptance 1 and 2)
  ---
  duration_ms: 2.0164
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-ROLES-GPT-62-SOL\\tests\\core\\roles.test.ts:148:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..5
# tests 31
# suites 5
# pass 29
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 284.726
```

### DoD receipt

At commit fcf4775324c5d342aa083acd611478b3a1280865: `npm run typecheck && node --test tests/core/roles.test.ts tests/surface/changelog-fragments.test.ts`. Exit 0.

```
# tests 193
# pass 193
# fail 0
# tests 35
# pass 35
# fail 0
```
