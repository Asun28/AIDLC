---
id: T0-MODEL-TRIAL-PROTOCOL
title: "docs/reliability/implementer-model-trial.md proposes the 30-card trial of Sonnet 5.5 against Opus 5.5 as the first implementer model of low-risk cards, pending while main cannot supply its routing or model evidence, and Part B of intent/run-attribution.md links it; documentation only (issue 1142)"
status: merged
branch: T0-MODEL-TRIAL-PROTOCOL
worktree: D:\wt\AIDLC\T0-MODEL-TRIAL-PROTOCOL
allow_paths:
  - docs/reliability/implementer-model-trial.md
  - intent/run-attribution.md
  - tests/surface/model-trial-doc.test.ts
  - changelog.d/T0-MODEL-TRIAL-PROTOCOL.md
  - specs/tasks/T0-MODEL-TRIAL-PROTOCOL.md
dod_command: npm run typecheck && node --test tests/surface/model-trial-doc.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/implementer-model-trial.md` shall hold the sections `## Execution path`, `## Eligibility`, `## Assignment`, `## Measures and decision` and `## Dry walkthrough`, in this order, and no other `##` section.
  - R2. The protocol shall hold the line `Status: pending.` while a row of its evidence table ends in `| missing |`, and the line `Status: proposed.` otherwise.
  - R3. Section `Execution path` shall name one execution path and give a table with a row each for the routing size before assignment, a model per item that the path applies and records, and the actual model of each implementer request.
  - R4. Each row of R3 shall give the source on main with file and line, and the state `supplied` or `missing`.
  - R5. Section `Eligibility` shall admit only a single-card item whose goal routing size, read before assignment, is T0 or T0-bugfix, and whose `allow_paths` entries are files or `dir/` entries with no `*`, `?` or `[`.
  - R6. Section `Eligibility` shall exclude a card with an `allow_paths` entry in or containing `src/core/`, `src/coordination/` or `src/state/`, and state that the id prefix, the card tier and `budget` decide nothing.
  - R7. Section `Eligibility` shall give worked examples of an eligible card, a protected path, a mixed group, an unresolved pattern and missing routing evidence.
  - R8. Section `Assignment` shall fix the enrollment order, the first arm, alternating assignment over 30 eligible cards, successor handling and the stop conditions, each as a rule or a number.
  - R9. Section `Assignment` shall state that only the initial implementer model differs, that effort policy, fallback rules, review policy, cache policy and repair model are the same in both arms, and that a crossover stays in its assigned arm.
  - R10. Section `Measures and decision` shall define per arm the family cost p50 and p90 as the view `summary_cost_per_card` computes them, the first R3 pass share, the DoD failures, the missing usage coverage and the observed regressions.
  - R11. Section `Measures and decision` shall give a decision rule with numbers, fixed before enrollment, report quota changes apart only where observable, and keep outcome 6 measured first on the paired review bench cases of `plans/review-recall.md`.
  - R12. Section `Dry walkthrough` shall hold synthetic rows only, with a retry, a failed family, a missing usage row and a crossover, and the per-arm figures of R10 computed from those rows.
  - R13. Part B of `intent/run-attribution.md` shall link the protocol with the relative link `../docs/reliability/implementer-model-trial.md`, and each relative link of both files shall name a file that exists.
  - R14. The protocol shall state that it starts no run and changes no model, configuration, policy or ambition experiment, and that the owner decides whether it runs.
  - R15. `changelog.d/T0-MODEL-TRIAL-PROTOCOL.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable and that no run, model or configuration changes.
acceptance:
  - 1. New test `T0-MODEL-TRIAL-PROTOCOL acceptance 1` of `tests/surface/model-trial-doc.test.ts`. The `##` headings of the protocol equal the five of R1 in order. The `Status:` line is `pending` when a line ends in `| missing |`, else `proposed`. RED on 594381da, exit 1: deepStrictEqual gets `null` where the five headings are expected. [R1] [R2] [dod arm 2]
  - 2. New test `T0-MODEL-TRIAL-PROTOCOL acceptance 2` of the same file. Part B of the draft, from `Part B,` to `## Affected users`, holds `](../docs/reliability/implementer-model-trial.md)`. Each relative Markdown link of the draft and of the protocol resolves to an existing path. RED on 594381da, exit 1: assert.ok fails with `Part B links the protocol`. [R13] [dod arm 2]
  - 3. Doc text, reviewer-verified against the diff and the cited lines on 594381da: the R3 table with R4 sources and states, the R5 and R6 rules, at least five R7 examples, and the R14 statement. [R3] [R4] [R5] [R6] [R7] [R14]
  - 4. Doc text, reviewer-verified against the diff: the R8 and R9 rules, and the R10 measures and R11 rule with their numbers. [R8] [R9] [R10] [R11]
  - 5. Hand check in the attempt evidence: each per-arm figure of the walkthrough recomputed from its rows, p50 and p90 by linear interpolation as `quantile_cont` in the view `summary_cost_per_card` (bench/outcome/views/20-cost.sql), with the decision the R11 rule gives on them; each link of both files opened by hand. [R12] [R13]
  - 6. Mutant sweep in the attempt evidence, each mutant alone, its named items failing. P1 a section renamed: item 1. P2 `Status: proposed.` while a row is missing: item 1. P3 `Status: pending.` with every row supplied: item 1. P4 the Part B link removed: item 2. P5 the link moved to Open questions: item 2. P6 a broken relative link in the protocol: item 2. P7 a broken relative link in the draft: item 2. [R1] [R2] [R13]
  - 7. Every existing test of the DoD files passes; `tests/surface/prose.test.ts` reads `intent/run-attribution.md`, so the new line holds no em dash. No existing test line changes. [dod arm 2]
  - 8. Budget: `git diff --numstat origin/main...HEAD` outside the card file sums to at most 79 lines, under the issue's hard cap of 80. Reviewer-verified. [R1] [R13]
  - 9. The changelog fragment meets R15, and `tests/surface/changelog-fragments.test.ts` passes. [R15] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 79
tdd: true
sweep: "Base: origin/main 594381da; line numbers read with git grep -n on it. Main 06d260d4 differs from it only in three card files. The orchestrator gives every item one model: `orchItem` sets `model: input.model` (src/core/orch.ts:39), and `orchInput` takes it from the implementer role profile (src/cli/main.ts:101, 104; src/core/roles.ts:27 `claude-opus-5-5`; .claude/agents/implementer.md:5 `model: opus`). The lane runs `aidlc goal new CARD --card CARD` after launch (.claude/skills/orch/SKILL.md:31), so no routing size exists when the model is chosen. A card goal routes as `card-execute` (src/core/router.ts:187), and `RoutingResult.size` (src/core/types.ts:67-68) differs from `ProjectTier` (:64). `aidlc run` starts `claude -p` with no model argument (src/cli/main.ts:286-289). A usage row holds `message.model` (bench/outcome/usage.ts:116), and an implementer subagent's rows take the card its description names (:102). Family cost p50 and p90: the view `summary_cost_per_card` (bench/outcome/views/20-cost.sql:41-47); first decision pass share: bench/outcome/views/10-cards.sql:83. Part B is intent/run-attribution.md:105-116; its open question on interactive lanes or driver workers is :197-198. tests/surface/prose.test.ts reads intent/ and the top level of docs/, not docs/reliability/. No open card holds a path of this card: T0-SECOND-PASS-FOLLOWUP, T0-REPAIR-FORMS-RETIRE, T0-BOUNDS-RULING-TIME (issue 1132), T0-REVERT-RATE-14D (issue 1133), and the drafts T0-SUBAGENT-CACHE-GAPS (issue 1144) and T0-GLOB-PREFIX-OVERLAP (issue 1174) were read; T0-BENCH-COMPARE-INPUTS is merged. T0-SUBAGENT-CACHE-GAPS changes bench/outcome/views/20-cost.sql, which the protocol cites and links but does not change: the protocol names the view `summary_cost_per_card`, so a moved line number leaves the reference true. T0-MUTANT-STATE-BENCH holds other files of docs/reliability/. T0-EVAL-TRANSCRIPT-FIXTURES (issue 1111), drafted with this card, shares no path."
forbid:
  - network
  - credentials
  - "a paid model call, an advisor call, a live dispatch or any enrollment of a card"
  - "a change to aidlc.config.json, src/, .claude/, templates/, bench/ or any model, effort, review or orchestrator setting"
  - "a change to the ambition experiment or its window"
  - "real usage, transcript or billing data: the walkthrough rows are synthetic"
non_goals:
  - "running the trial, choosing its start date, or answering the open question of intent/run-attribution.md:197-198: each is the owner's decision"
  - "the code that would supply a missing evidence row, such as a routing size before assignment or a model per orchestrator item: a later card"
  - "outcome 6, the review effort and second R3 pass by card risk, and the paired review bench run that measures it"
  - "a change to Part A of the draft or to its Decisions section"
hygiene: "Issue 1142 as written: one proposed protocol in docs/reliability/implementer-model-trial.md, linked from the draft, documentation only, kept pending while main cannot supply its evidence. The issue asks for no model, configuration or policy change, so the card writes no such change. Hard cap 80 changed lines by git diff --numstat, new files included. Prototype on 594381da: 63 changed lines outside the card file (the protocol 44, the test 17, the draft link 1, the fragment 1). Budget 79 is 125% of 63, rounded up, under the cap. The prototype protocol read `Status: pending.`: the routing size before assignment and the model per item were missing, and the actual model was supplied. RED, Windows, Node 22: `node --test tests/surface/model-trial-doc.test.ts` exits 1, tests 2, pass 0, fail 2: item 1 deepStrictEqual `null` against the five headings; item 2 `Part B links the protocol`. On the prototype both pass, and each mutant of item 6 failed its named item. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test file `cards impact` lists, not only the DoD files). The other eight concern code this card does not touch. Form to follow: docs/reliability/prompt-study.md and rule-retirement.md, which state each source with file and line. Older: T0-SHIP-SKIPRED-DECLARED (a RED receipt pasted into a card holds no temporary path under the user profile). Numbers the protocol proposes, such as the stop counts and the cost ratio, are proposals for the owner, not results."
doc_sync: "None beyond the card's own files: the protocol is new, and Part B of intent/run-attribution.md carries its link. changelog.d/T0-MODEL-TRIAL-PROTOCOL.md."
---

# T0-MODEL-TRIAL-PROTOCOL

Issue: 1142

## Deliverable
`docs/reliability/implementer-model-trial.md` proposes a 30-card trial of Sonnet 5.5 against Opus 5.5 as the first implementer model of low-risk cards. It names one execution path and shows, with file and line, which evidence main supplies. It stays `pending` while a row is missing. Part B of `intent/run-attribution.md` links it. Nothing runs, and no model or setting changes.

## Context
Outcome 7 of the run-attribution draft asks for an alternating assignment over 30 cards before a cheaper implementer model becomes a default. Its DoD prerequisite, T1-DOD-GATE, has merged. The orchestrator gives one model to a whole item, and the lane creates its goal after launch. So the routing size is unknown when the model is chosen. The card tier, the id prefix and the budget cannot stand in for it. The protocol fixes eligibility, assignment, measures and the decision rule before any enrollment. It records what main lacks, so the owner can decide what to build and whether to run the trial.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/model-trial-doc.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 594381da they fail as each states. Item 7 holds every existing test of the DoD files.

## PR summary
### What
A new document proposes a trial of Sonnet 5.5 against Opus 5.5 as the first implementer model. Part B of the run-attribution draft links it.

### Why / Intent
Issue 1142 asks for a fixed trial protocol before any cheaper implementer model becomes a default. Outcome 7 of the draft needs it.

### How / Behaviour
The protocol names the orch lane path and lists its evidence with file and line. Two evidence rows are missing, so the status is `pending`.

### System impact
No code, model, configuration or policy changes. The protocol starts no run.

### Security
No secrets, credentials or real usage data. The walkthrough rows are synthetic.

### Tests and review
A new test checks the section order, the status line and every relative link. R3 reviews the doc text.

### Risk
Low. Documentation and one test only.

### Ownership
The owner decides whether the trial runs. The stop counts and the decision ratio are proposals for the owner.

### Docs
The protocol is new. The draft gains one link line. A changelog fragment records the change.

## Attempt evidence
Base af41ce2c (origin/main at worktree start); the cited lines hold there as on 594381da. RED on af41ce2c: `node --test tests/surface/model-trial-doc.test.ts` exit 1, tests 2, fail 2 (item 1 `null` against the five headings; item 2 `Part B links the protocol`).

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `T0-MODEL-TRIAL-PROTOCOL acceptance 1` | pass |
| 2 | `T0-MODEL-TRIAL-PROTOCOL acceptance 2` | pass |
| 3 | Lines re-read with sed: orch.ts:39, main.ts:101-104 and 286-289, roles.ts:27, router.ts:187, usage.ts:102 and 116, orch SKILL.md:31, 20-cost.sql:41-47 | held; reviewer-verified |
| 4 | Doc text: 30 cards, alternation, stops 3 failed families and 2 regressions, ratio 70%, 10 points, 3 coverage misses | reviewer-verified |
| 5 | Hand check: Sonnet priced 3.00, 5.00: p50 4.00, p90 3+0.9*2=4.80. Opus 7, 9, 12: p50 9.00, p90 9+0.8*3=11.40. Rule: 4.00 <= 0.7*9.00=6.30, pass share 2/3 each, failed families 0 vs 1, observed regressions 0 vs 1 (C6), coverage misses 1 <= 3: Sonnet. R3 decision 1 (F1) asked for the regression column; it was added Links of both files resolve (test item 2 and opened by hand) | pass |
| 6 | Mutants each alone: P1-P3 fail item 1; P4-P7 fail item 2 | pass |
| 7 | DoD: prose and changelog-fragments tests pass; no existing test line changed; no em dash | pass |
| 8 | `git diff --numstat` outside the card file: 1+44+1+27 = 73 <= 79 | pass |
| 9 | Fragment one line; changelog-fragments test passes | pass |
| 10 | `npm run typecheck` exit 0 | pass |

Guard sweep of the test: the heading list match (P1), the `| missing |` end-of-line check (P2, P3), the Part B slice (P5), the link resolution (P6, P7); each loosened form fails as listed.
