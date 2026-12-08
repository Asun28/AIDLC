---
slug: ambition-study
title: Assess the ambition proposal against repository evidence
author: asun28 (owner); drafted by the coordinator session
status: review
created: 2026-12-08T19:45:00Z
source: human
---

# Intent: Assess the ambition proposal against repository evidence
Author: asun28 (owner); drafted by the coordinator session. Status: review.

The planners, Claude Fable 5.2 and Codex gpt-6-astra, reject adoption of the prompt set and recommend a study of prompt optimization. Each gave both answers before it saw the other's (rounds 1 and 4). The owner reopened the question of a study on 2026-12-09, after a first result that registered no card (section Decisions). One card starts the study: T0-PROMPT-STUDY-RECORD.

## Problem
On 2026-12-09 the owner pasted a prompt set and asked: "aidlc loop review and plan below with codex, log cards after both of you agree." Another assistant wrote the set without access to this repository. The owner named its two sources: the article "How to be more ambitious: a tutorial for humans with models" (Felix Rieseberg, 2026-10-13) and the skill `github.com/robonuggets/be-ambitious`, fetched on 2026-12-09 at commit dc116a3e (MIT).

The article names four types of ambition: Speed, Altitude, Depth and Range. The skill develops the last three. Altitude aims at the outcome behind the task. Depth works as the best people in the field work, from raw data, judged by an outside check. Range brings in the methods of other fields. The skill sets limits. The work gets better, not bigger. Nobody grades their own work. No access is invented. An aim that no outside judge can check is lowered one step. "Ambition raises the standard, not the permissions."

The set has four parts. Part 1 is a loop prompt (clauses L1 to L14). Part 2 is a `CLAUDE.md` rule that checks six elements before every prompt (C1 to C5). Part 3 is a prefix for every subagent and Codex prompt (D1 to D6). Part 4 is a Python script that fails a prompt file that lacks one of seven phrases (K1). The set, the sources, the briefs, the answers and the scripts are in `_local/ambition-consensus/`, which is not tracked.

## The proposal checked against this repository
| Clauses | What the set asks for | What this repository holds | Result |
| --- | --- | --- | --- |
| L1, L3, L14 | A one-sentence goal; better, not bigger; no success claim without a check; nothing invented | Goals (the card Deliverable, plan section 1); scope controls (the `allow_paths` scope gate, the declared budget, `REVIEW.md` dimensions 8 and 14); the DoD receipt a successful attempt needs (`src/loop/card-runner.ts`, card T0-DOD-RECEIPT-REQUIRED); the Hard limit against invented results | Already here. The budget is advisory on the GitHub ship path |
| L7, C3, D3 | An outside check; no grading of one's own work | `REVIEW.md` says the agent that wrote the code cannot approve it, and SHIP needs a pass of the configured R3. Of 903 formal decisions in November, the Codex commands gave 901 and the fallback reviewer 2 | Already here for a candidate. The same rule for every subagent output is additional. "A separate review pass" outside the configured gates would break the Hard limit on reviews |
| L8, D5 | Real access; stop when it is missing | The Hard limit against invented results; `aidlc doctor`; the capability stop of PREPARE; a stopped card blocks only its dependents (`arc.md`) | Already here. A stop of all work would conflict with `arc.md` |
| L9, L11 | A plan before editing; a check after each step | `aidlc plan check`; `plans/README.md`; the DoD output of implementer step 3 | Planning and DoD evidence are here. Ambition labels and a check after every step are additional. A new plan on each card run would conflict with `card-loop.md`, and a plan update is not a contract amendment |
| L10, L12, C4 | A log entry for each change and each prompt change | The registered card with its contract hash in the run record; the journal; the closure commit; one `changelog.d/` fragment per behaviour change; the Attempt evidence table where the card file is in `allow_paths` | Existing records cover the contract and the verification. The proposed logs would overlap them |
| L13 items 1 to 3, D6 items 1 to 3 | A report with the result, the check output and what was not verified | `.claude/agents/implementer.md`, Report (card T0-PROMPT-QUALITY-BAR): the result, the checks not run, the assumptions, and one sentence for a better approach outside the card | Already here |
| L2, D1, L13 item 4, D6 item 4, C5 | The outcome beyond the task; a more ambitious next step after each job | The intent section Proposed outcome; the report sentence above; a point outside the card becomes a follow-up issue (`CLAUDE.md`, Hard limits) | Partly here. The rest is additional |
| L13 item 5 | The next prompt, rewritten to be more ambitious, after each run | Nothing asks for it. A suggested prompt does not change scope; acting on a changed scope needs the owner (`CLAUDE.md`, Hard limits) | Additional. No demonstrated benefit |
| L4, L5, D2, L6, D4, L9 item 2 | Name the urgent decision and argue both sides; name the expert methods; treat a target as reachable; name the ambition types applied | Methods are stated per kind of work (the skills `tdd`, `diagnose`, `secure-api-review`, `web-guidance`). No general rule states the others | Additional. The inspected records do not establish that they would prevent failures |
| C1, C2 | Six elements checked before every prompt, as a `CLAUDE.md` section | `CLAUDE.md` holds 198 lines and `tests/surface/claude-md-dupes.test.ts` requires fewer than 199. Inside the section that mirrors `templates/CLAUDE.aidlc.md`, the text would also reach every repository that runs `aidlc init` | Exceeds the line allowance |
| Part 3 on review prompts | The prefix before every Codex prompt | The reviewer judges one diff against one card (`.claude/agents/reviewer.md`). Code builds the review prompt (`buildReviewPrompt`), and `tests/surface/pre-review.test.ts` pins six of its forms by hash, apart from sentences added later | The prefix adds requirements beyond that judgment. A prompt change needs deliberate compatibility checks |
| K1 | A Python script that checks for seven phrases | No Python file is tracked, and CI sets up Node only (`.github/workflows/ci.yml`). The script checks that the phrases are present, not that a prompt meets them | Not adopted |

## Where each type can act in this loop
- Altitude acts at intake and plan, where the owner sets scope: the request, the intent and the T1 or T2 question round. Inside a card run it can inform choices within the contract. A change of the accepted outcome needs the owner's amendment. After a run, the routes are the report sentence, a follow-up issue, and a monitoring finding that returns as intent.
- Depth acts at plan and card writing (Proof, `dod_command`, `sweep`, `diagnosis`) and in BUILD (behavioural RED where TDD applies, the guard sweep, the verify skills). The outside checks are the DoD run by the loop, R3 by the configured reviewer, CI and integrated acceptance. Depth cannot weaken a target or exceed a review allowance.
- Range acts at plan and in review, where `REVIEW.md` covers seven areas. The skill skips Range for a narrow fix with one right answer.

## What the records show
Read on 2026-12-09 with main at 1ffba93d, by read-only scripts kept beside the briefs. Lanes were running, so a later count differs.
- Formal review decisions since 2026-11-20: 858 at the first read and 860 at Codex's recount. 199 carry block reasons, 430 reasons in all. Dimension 14 has 179 of them (41.6%), dimension 6 has 84, dimension 9 has 64, dimension 13 has 44 and dimension 2 has 27.
- A seeded sample of 30 of the 179 dimension 14 reasons, read by both planners. 17 allege code that fails a stated requirement on some input or state. 10 or 11 allege required text left out of a document, a skill, the card's evidence or a test comment. 1 or 2 allege another departure from the card. 1 alleges work beyond a non-goal. Most sampled findings allege unmet requirements. The sample does not measure whether intake aims too low.
- `aidlc bounds`, card runs left in STOP by reason since September: review 28, time 5, card 2, ci 2, risk 1 and tool 1. No recorded reason is `capability` or `auth`. This does not measure every access problem.
- `docs/reliability/rule-retirement.md` evaluates four rules that carried a later check. It recommends keeping R2 off, removing the repair-check sentence and turning the second pass off, and it leaves the lesson-delivery rule pending. The record changes no rule.
- 122 commits since 2026-11-01 touch agent text (`.claude/agents`, `.claude/skills`, `CLAUDE.md`, `REVIEW.md` and their template copies). `evals/agent/` holds 3 cases and 2 commits.
- The loop skill files `SKILL.md`, `card-loop.md` and `arc.md` have 4, 7 and 62 bytes remaining under their caps (`tests/surface/templates.test.ts`).

### The first formal decision by card cohort
Read on 2026-12-08 at 20:56 UTC with main at c7b7276d, after the owner's answer: 752 run records, of which 542 runs of 541 cards have a first formal decision since 2026-11-02. The first formal decision is defined as in `docs/reliability/rule-retirement.md`, Method. Cohorts use the time a card file was added on main. The squash commits of four text changes cut them, and the periods before the first and after the last are cohorts too. A prose finding cites a `.md` file outside `specs/tasks/`. An interval of a difference is nominal: unadjusted, for runs taken as independent. The count is exploratory (section Limits of the measurements).

| Card file added | Runs | Passes at the first decision | 95% interval | T0 | T1 | Runs with a prose finding |
| --- | --- | --- | --- | --- | --- | --- |
| before T1-CARD-WRITER-LESSONS (2026-11-23) | 247 | 130 (53%) | 46% to 59% | 91 of 145 | 39 of 102 | 19 |
| then before T0-CARD-CAP-150 (2026-11-28) | 50 | 25 (50%) | 37% to 63% | 23 of 45 | 2 of 5 | 10 |
| then before T0-CARD-WRITING-RULES (2026-12-01) | 88 | 54 (61%) | 51% to 71% | 49 of 72 | 5 of 16 | 1 |
| then before T0-PROMPT-QUALITY-BAR (2026-12-06) | 62 | 44 (71%) | 59% to 81% | 38 of 48 | 6 of 14 | 0 |
| since T0-PROMPT-QUALITY-BAR | 95 | 83 (87%) | 79% to 93% | 80 of 91 | 3 of 4 | 2 |

- The pass share of the last cohort is 35 points above that of the first. Between adjacent cohorts, one step has an interval that excludes zero: 16 points at T0-PROMPT-QUALITY-BAR, interval 4 to 30. The review effort at the first decision was `medium` in all but one run.
- The share of runs with a prose finding rose by 12 points at the first boundary (interval 3 to 26). It fell by 19 points at the second (interval 9 to 32). The rule that a documentation requirement lists its statements merged at the third boundary, after that fall.
- The review side changed in the same weeks. The review policy hash changed on 2026-12-01 (T0-REVIEW-AREAS). First decisions passed in 67 of 115 runs under the hash before it and in 134 of 171 under the hash after it. The review prompt builder has 10 commits since 2026-11-23.
- The card mix changed. T0 cards are 145 of 247 runs in the first cohort and 91 of 95 in the last. The median card budget is 250 lines in the first cohort and 110 in the last.
- In the last cohort 12 first decisions are blocks, with 24 findings: dimension 14 has 9, dimension 13 has 6, dimension 9 has 4, dimension 6 has 3, and dimensions 10 and 2 have 1 each.
- These counts describe associations. They do not show which change caused a difference, and a pass share cannot tell a better candidate from an easier pass.

## Proposed outcome
1. No clause of the prompt set is adopted. Outcome 6 lists each part with what would reopen it.
2. The agent-text audit compares subsets of the retained text after pruning and rewriting (`plans/agent-text-audit.md`, issues 912 to 914). It does not isolate a comparison of card wording. The first result named the audit as the only route, which was incomplete.
3. Card T0-PROMPT-STUDY-RECORD is registered. It delivers `docs/reliability/prompt-study.md`: the pass share at the first R3 decision by card cohort around four text changes, the nominal interval of each difference, the confounders and the findings that still block. The card fixes the definitions, and its count stays exploratory. It makes no experimental model call and changes no prompt.
4. A controlled comparison follows the record. Its preparation needs no cost decision: the protocol, the tasks and the checks. Its experimental model calls wait for the owner's cost decision. The planners agree on its form. It asks one question at a time. It pairs runs of `aidlc evals run --variant <ref> --trials 3` on about 30 historical tasks. Its checks are deterministic and are shown to reject a known omission before any run. It reports omissions, other regressions, tokens and time, and it does not use the review pass share as correctness. Thirty independent tasks require 180 worker sessions. The approximate sensitivity is 0.53 standard deviations of the task-level difference, at two-sided 5% significance and 80% power. The actual variance is unknown. Both refs, the model and its settings, the checks and a counterbalanced order are frozen before execution. Task fixtures, the checks and protection against a leaked solution do not exist yet. It builds no new harness: owner decision 2 chooses between two existing routes.
5. Leads for that comparison. Documentation omissions remain a candidate question: required documentation on a historical task, with a check that detects an omission. The planners choose the variant after they inspect the eligible tasks. Preparation may proceed without evidence of a winning variant. Each lead below comes from the sources and is not a rule:
   - The card states its judge and each documentation statement. The planner text already requires explicit statements (T0-CARD-WRITING-RULES) and a proof for each acceptance item. The record describes associations with these rules, not their effects.
   - The card names the raw material: for each requirement, the inputs and states the writer found in the code.
   - The implementer compares the changed files with each required statement before it reports. The implementer text already asks for a table of acceptance items, so the gain may be zero.
6. Not adopted, each with what would reopen it:
   - Part 1 as a loop prompt. Directives drive the loop, and most of its clauses restate a gate or a file. Reopened by a recorded failure that shows a clause is missing.
   - L13 item 5 and C5. Mandatory prompt rewriting has no demonstrated benefit. Reopened by an evaluation that shows one. Acting on a wider scope stays with the owner.
   - C1 and C2. The section exceeds the line allowance and is always loaded. Reconsidered with attributable failures of a hand-written delegation and a measured benefit.
   - Part 3 on review prompts. It adds requirements beyond judging the diff against its card. Reopened by a reviewer bench comparison that the owner asks for, since it calls models.
   - Part 3 on subagent prompts. The implementer report covers the result, the verification gaps and a better approach. The other items are additional. Reconsidered after a relevant evaluation shows a benefit.
   - L4, L5, L6, D4 and an Altitude question at intake. The inspected records do not establish that they would prevent failures. Reconsidered after a relevant evaluation shows a benefit: a variant run on an agent case that checks the behaviour, a keep rule on a named cohort recorded in `docs/reliability/rule-retirement.md`, or an experiment the owner authorizes.
   - K1. Phrase presence does not show that a prompt meets the phrases. Reopened by a structural rule with counterexamples that fail it, written as a `node:test`.
7. One option needs no change here. The owner may use the upstream skill to rewrite a request before intake. Given a prompt to improve, the skill stops after the rewritten prompt. Given a task, it also does the work, so the request asks for the rewrite only.

## Affected users and systems
None. No file of the loop, the templates or the tests changes. The card adds one record under `docs/reliability/`.

## Constraints
- A claim or a figure in the sources is a lead, never evidence about this repository.
- `CLAUDE.md`, `REVIEW.md`, the skills, the agents and the review prompts are not changed.
- The owner's task of 2026-12-08 and the rulings D1 to D3 of 2026-12-09 stand (`plans/agent-text-audit.md`).
- Earlier agreements of the two planners stand: no extra reviewer, no review outside the configured gates, no new blocking gate on a card run.
- No goal is opened by this intent. One card is registered: T0-PROMPT-STUDY-RECORD.
- This intent authorizes no experimental model call. Card runs and the configured review use models as before.
- A pass share is never the only measure of a prompt change.

## Limits of the measurements
Two readers classified the sample and differ on reason 11. The excerpts are capped at 520 characters, and findings can repeat a card or a defect class. A review finding is not an adjudicated defect. The dimension of a reason is read from its leading number. The reviewer counts read the `reviewer` field of each decision event. `aidlc bounds` shows recorded stops and acts, not who waited or why. The planners selected the cohort cuts after they inspected outcomes, so this count and the card's count stay exploratory. The addition time of a card file does not establish which prompt text its writer or its implementer received. Calendar cohorts cannot separate changes of the same period. The budget of a card is read from today's card file.

## Decisions left to the owner
1. The cost of the controlled comparison of outcome 4: the number of tasks, and the cap for one run and for all runs. No experimental model call starts before this decision.
2. Whether that comparison reuses the harness of the agent-text audit (issue 914) or adapts the existing eval runner with study fixtures.
3. Optional and unchanged: a personal installation of the skill, and an issue that records the not-adopted list.

## Decisions (owner, 2026-12-09, in the session)
- The owner read the first result and answered: "再思考下 至少prompt优化 可以研究下".
- The coordinator's rendering, which the owner has not checked: "Think again. At least prompt optimization could be studied."
- The coordinator's reading, which the owner has not checked: the answer reopens one part, a study of how the prompts of this loop can be optimized. It adopts no clause of the prompt set and authorizes no experimental model call.

## Open questions
- Which variant the comparison of outcome 4 tests, and which historical tasks are eligible. The planners settle both in its protocol.
- The harness route and the spending limits of that comparison. Both are decisions left to the owner.
