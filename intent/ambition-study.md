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

On 2026-12-09 the owner accepted that result for the prompt set and asked for more: a pilot on the records, an ambition step that the planners design, and live use of the step as an experiment (appendix). The pilot is done (section The pilot of 2026-12-09). The planners agreed on a bounded step in rounds 10 and 11. `plans/ambition-step.md` holds the design, and ten cards are registered with it (outcomes 8 to 13).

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

## The pilot of 2026-12-09
The owner asked: "Test my belief on the records before you design anything." The planners wrote the protocol, the thresholds and the seeds before they read a result. The files are in `_local/ambition-consensus/step1/`, which is not tracked.

Method:
- A seeded draw (seed 20261209) took typed requests of 2026-11-04 to 2026-12-06 from the session transcripts of this repository.
- Six builder subagents listed, for each request, the later owner asks on the same outcome. Codex audited the labels of 98 items and audited every list for omissions.
- The lists were frozen at 2026-12-09T03:02:29Z, before any rewrite ran. The archive has SHA-256 `62dc0f9506a515e8ecdad2a3244fa343e199bedf1e527c9abff7c86f40e2f30a`.
- Claude Opus 5.5 rewrote each request with the skill as written. Each run saw a `git archive` snapshot of the repository at the time of its request and had read-only tools.
- Codex scored each rewrite and each original request against the frozen items of that request and against decoy items of unrelated requests.

Counts:
- Sample: 26 requests (T2 2, T1 7, T0 17) of 175 candidates. The target of 30 is not met. The T2 stratum holds 2 of the 3 planned.
- Later asks: 487 items after the audit, of which the audit added 194. The later-ask lists contain correction, standard or extension items for 22 of 26 sampled requests (84.6%); this descriptive count includes unresolved candidate links. Across all 487 listed items, 33 links are unresolved.
- Loss at intake: in 9 of 26 requests (34.6%, nominal interval 19% to 54%) a later ask was knowable at intake and has a recorded shortfall. The threshold of 25% is met. Seven of the nine requests predate 2026-12-02, when the card-writing rules and `aidlc cards impact` merged.
- Coverage by the rewrite: 6 of 181 scored items (3.3%). The original requests cover 5 of 181. The rewrite covers none of the nine losses and none of 83 decoys. The threshold of 30% is not met.
- Work added by the rewrite: the 26 rewritten prompts hold 1,298 obligations, and 1,082 are not in the original request. Of the added obligations, 993 are wholly absent from the observed later requests and 66 are mixed, containing an unrequested component. Across that combined group, 135 require more cards, in 24 of 26 requests. Of all added obligations, 484 name no judge.
- Work lost by the rewrite: 202 obligations of the original request are absent, in 13 requests.
- Types the rewrite selected: Altitude in 26 requests, Depth in 26, Range in 9, none in 0.
- Hand-written briefs: 8 of 24 cases are substantiated failures. Three of them trace to a brief that asked for more than its card.

Reading, agreed by both planners:
- The owner's belief holds in part. Requests lose work at intake that was knowable then.
- The skill as written does not recover that work. It adds work nobody asked for, and it drops stated requirements.
- The pilot supports a prospective experiment at intake. It does not show that any step works.

Limits:
- One reader listed the later asks of each request, and 75 of the 181 scored items come from the audit alone.
- The rewriter saw a snapshot without git history, and 22 of 26 rewrites name a missing access.
- The interval is nominal: it takes requests as independent.
- A later ask is not proof that intake could have prevented it. The origin labels separate `stated`, `knowable`, `changed` and `later-event`.

Records the pilot could not read:
- sessions before 2026-11-04, two transcripts lost to retention, and entries of fewer than 40 characters or after 2026-12-06;
- full assistant messages before a typed reply, so a short reply such as "do 1 to 3" stays unresolved;
- the owner's own words and times for decisions recorded only in intent files, card amendments and issues;
- PR conversations and review comments, and local consensus transcripts outside three named directories;
- the repository of the UI pilot, requests about a URL or another repository, the original wording of one damaged request, one deleted draft card, and session scratchpad files;
- 16 hand-brief cases without enough substantiation.

## Proposed outcome
1. No clause of the prompt set is adopted. Outcome 6 lists each part with what would reopen it.
2. The agent-text audit compares subsets of the retained text after pruning and rewriting (`plans/agent-text-audit.md`, issues 912 to 914). It does not isolate a comparison of card wording. The first result named the audit as the only route, which was incomplete.
3. Card T0-PROMPT-STUDY-RECORD is registered. It delivers `docs/reliability/prompt-study.md`: the pass share at the first R3 decision by card cohort around four text changes, the nominal interval of each difference, the confounders and the findings that still block. The card fixes the definitions, and its count stays exploratory. It makes no experimental model call and changes no prompt.
4. A controlled comparison follows the record. Its preparation needs no cost decision: the protocol, the tasks and the checks. Its experimental model calls wait for the owner's cost decision. The planners agree on its form. It asks one question at a time. It pairs runs of `aidlc evals run --variant <ref> --trials 3` on about 30 historical tasks. Its checks are deterministic and are shown to reject a known omission before any run. It reports omissions, other regressions, tokens and time, and it does not use the review pass share as correctness. Thirty independent tasks require 180 worker sessions. The approximate sensitivity is 0.53 standard deviations of the task-level difference, at two-sided 5% significance and 80% power. The actual variance is unknown. Both refs, the model and its settings, the checks and a counterbalanced order are frozen before execution. Task fixtures, the checks and protection against a leaked solution do not exist yet. `plans/ambition-step.md`, Controlled comparison, states the two proposed harness routes and designs; the owner chooses the route, size and spending limits before experimental execution.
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
8. The owner reopened one part of outcome 6 on 2026-12-09: a step that the planners design from the sources runs live as an experiment. Outcomes 1 and 6 stand for the prompt set itself, and no clause of the set is reused.
9. The step is an ambition assessment at plan acceptance (`plans/ambition-step.md`, section 6). A goal created inside the experiment window moves from PLAN to CARDS only with a valid assessment. The assessment states the outcome behind the request. It selects Altitude, Depth or Range, or none with a reason. It holds at most three targets, each with its raw input, its method and an outside judge. It quotes each requirement of the request and says where the requirement is kept. A code check in `decideReport` refuses an invalid assessment at the `plan-produced` and `cards-projected` reports. Eleven structural rules have counterexamples that fail them. The check takes the place of the `CLAUDE.md` rule of the rejected set.
10. The step raises the outcome, the standard and the proof. It does not raise a card budget, add a deliverable or widen a permission. A higher aim that needs more work is a `deferred` or `owner-decision` target, at most one in an assessment, and it becomes a follow-up issue or more cards only by the owner's decision.
11. Each point where a prompt is written has a result:

| Point | Result | Evidence |
| --- | --- | --- |
| Goal intake and plan acceptance | Change | 9 of 26 sampled requests lost work that was knowable at intake. The check runs at the two planning reports, on every routed size. One generated instruction in the planning directive carries the step |
| Intent template | Already here | `templates/intent/_TEMPLATE.md` asks for the Proposed outcome as observable, with Constraints and Open questions |
| Spec template | Already here | `templates/specs/_TEMPLATE.md` asks for observable EARS requirements, non-goals and linked acceptance. No gain is shown for an addition |
| Plan template | Already here | Goal and boundaries, Proof, and gate 4 of `aidlc plan check`. The assessment travels with the report, also on routes without a plan file |
| Card template | Already here | Closed acceptance with a proof for each item (T0-CARD-WRITING-RULES). The hand-brief cases argue against a second place that states aims |
| Agent files | No gain shown | `.claude/agents/planner.md` already asks for implied requirements, proof and scope. The pilot supports no prefix and no persona. The three loop skill files have 4, 7 and 62 bytes left |
| Hand-written briefs | No gain shown | Three of eight substantiated failures come from a brief that asked for more than its card. `docs/LESSONS.md` already holds the rule (2026-11-12 T0-AUDIT-BINDING, 2026-11-29 T1-WEB-VERSION). A brief template is an optional follow-up |
| Review prompts | No gain shown | No measure of the pilot concerns the reviewer. `REVIEW.md` and the review prompt builder do not change |

12. The keep rule is recorded as section 5 of `docs/reliability/rule-retirement.md` before the window opens (card T0-AMBITION-KEEP-RULE; text in `plans/ambition-step.md`, Keep rule). The cohort is the first 30 outcome families enrolled after activation, each observed for 30 days. The owner's measure counts the families with a later ask on the same outcome whose origin is `stated` or `knowable`. The step is kept when that count is zero and every guard satisfies its margin; a missing guard value leaves the result `pending`. In the pilot, 19 of the 26 requests have such a later ask, so zero of 30 is a strict target. The guards are the first R3 decision pass share, superseded spend, the cost per card family and the median card budget. Each guard has a margin stated before any read: 10 points for the pass share, 25% for the two cost guards and 10% for the budget.
13. Outcome 4 stays. Card T1-AMBITION-COMPARE-PROTOCOL writes its protocol. The frame, the tasks, the checks and the binding are named in the plan and are registered later. The two planners recommended different harness routes and sizes (`plans/ambition-step.md`, Controlled comparison). The owner chose Codex's design on 2026-12-09.

## Affected users and systems
- The owner and every session that plans a goal: inside the window, the two planning reports need an assessment file.
- The loop: `src/loop/controller.ts`, `src/cli/main.ts`, `src/config.ts`, the new `src/artifacts/ambition.ts`, and the outcome views under `bench/outcome/`.
- This repository only: the window is set in `aidlc.config.json`. `templates/aidlc.config.json` does not carry it, so a downstream repository sees no change.
- No file under `.claude/` or `templates/claude/`, no `CLAUDE.md` and no `REVIEW.md` changes.

## Constraints
- A claim or a figure in the sources is a lead, never evidence about this repository.
- `CLAUDE.md`, `REVIEW.md`, the skills, the agents and the review prompts are not changed.
- The owner's task of 2026-12-08 and the rulings D1 to D3 of 2026-12-09 stand (`plans/agent-text-audit.md`).
- Earlier agreements of the two planners stand: no extra reviewer, no review outside the configured gates, no new blocking gate on a card run.
- No goal is opened by this intent. Eleven cards are registered: T0-PROMPT-STUDY-RECORD, and the ten cards of `plans/ambition-step.md`.
- The owner authorized the pilot on at most 30 past requests and live use of the step as an experiment. An experimental model call for the comparison of outcome 4 still needs the owner's decision. Card runs and the configured review use models as before.
- A pass share is never the only measure of a prompt change.
- The step uses the methods of a field, not its vocabulary or a persona. An outside judge decides each target. An aim that no outside judge can check is lowered one step.
- Scope stays the owner's decision. The step adds no agent-facing text to a file. Its one instruction is generated in a directive.
- A change to `REVIEW.md`, the review prompt builder, a byte cap, a line cap or a Hard limit needs the owner first. This plan makes none.

## Limits of the measurements
Two readers classified the sample and differ on reason 11. The excerpts are capped at 520 characters, and findings can repeat a card or a defect class. A review finding is not an adjudicated defect. The dimension of a reason is read from its leading number. The reviewer counts read the `reviewer` field of each decision event. `aidlc bounds` shows recorded stops and acts, not who waited or why. The planners selected the cohort cuts after they inspected outcomes, so this count and the card's count stay exploratory. The addition time of a card file does not establish which prompt text its writer or its implementer received. Calendar cohorts cannot separate changes of the same period. The budget of a card is read from today's card file.

## Decisions left to the owner
1. The caps of the controlled comparison of outcome 4, for one run and for all runs. The owner chose the design on 2026-12-09 (Decisions below). The proposed caps are US$2 a run and US$375 in all. No experimental model call starts before the owner confirms them.
2. Decided on 2026-12-09 (Decisions below): the comparison reuses the agent-text audit harness of issue 914 once it exists.
3. Optional and unchanged: a personal installation of the skill, and an issue that records the not-adopted list.
4. Two readings in the keep rule, each changeable before the window opens. For "I do not ask twice for the same outcome", the planners count later asks of origin `stated` or `knowable`; the alternative counts any later ask on the same outcome. For "no worse", the planners compare each guard with a margin. These margins are decision tolerances fixed before the cohort read, not estimates of sampling error or guarantees against a false retirement. Without a margin, sampling variation can make an unchanged guard appear worse. The probability depends on the distributions, ties and dependence between guards; it has not been measured here. The alternative is to compare every guard without a margin.
5. Optional: a fresh baseline of 30 past outcome families for the owner's measure. It needs about 7 builder sessions and 15 Codex audit sessions, which the authority for the pilot does not cover.
6. Optional: a template for hand-written briefs, as a follow-up issue to rank. No registered card depends on it.
7. The route when the frame is short of 30 families. The plan lists four routes, and both planners recommend running the chosen design on the families that exist. A smaller sample is a revised design that the owner accepts before the first experimental call.

## Decisions (owner, 2026-12-09, in the session)
- The owner read the first result and answered: "再思考下 至少prompt优化 可以研究下".
- The coordinator's rendering, which the owner has not checked: "Think again. At least prompt optimization could be studied."
- The coordinator's reading, which the owner has not checked: the answer reopens one part, a study of how the prompts of this loop can be optimized. It adopts no clause of the prompt set and authorizes no experimental model call.
- At 00:23 UTC the owner answered the study plan: "不做测试 坚持做改动". The coordinator's rendering, which the owner has not checked: "No test. Keep to making the change."
- At 00:23 UTC the owner added: "be Ambition".
- At 00:26 UTC the owner gave the reason in two entries: "原因 LLMs don‘t know the own capility" and "上限 I mean". The coordinator's rendering, which the owner has not checked: "The reason: LLMs do not know the upper limit of their own capability."
- At 00:58 UTC the owner sent the message of the appendix. It is the governing decision. It asks for a measurement before any design, so it replaces "No test" where the two differ. It keeps the comparison of outcome 4 as planned.
- With that message the owner wrote: "lots of great feedbacks, some good results from raising promps i.e." A pasted list followed: "prompts should feel a little delusional", with four examples such as "make this 100x faster". The planners treat the list as a lead. The owner's message says: "A claim in a source is a lead, not evidence about this repository."
- At 09:30 UTC the owner answered the coordinator's question "Reply `A`, `B` or `wait` for the comparison design." with: "A". The question gave A as: "Codex: 30 families, 2 arms, 3 trials on the issue 914 harness. It needs 183 sessions, costs about US$113 to US$179, and detects 0.53 SD." The question did not show the proposed caps of US$2 a run and US$375 in all. The coordinator's reading, which the owner has not checked: the answer fixes the design, the target size and the harness route. The caps still wait for the owner. A sample smaller than 30 is a revised design that the owner accepts before any experimental call.
- The coordinator's reading of the authority, which the owner has not checked: the pilot, the planning artifacts, the card registration and the normal card loop for these cards need no further approval. An experimental model call for the comparison does. So does a change to `REVIEW.md`, the review prompt builder, a byte cap, a line cap or a Hard limit.

## Open questions
- How many held-out outcome families exist for the comparison of outcome 4. The pilot sampled every request of its period that was eligible under its rules. The planners' working estimate is 10 to 15 held-out requests at `from`, against the 30 of the chosen design (`plans/ambition-step.md`, Controlled comparison). The frame card reports the count after `from`.
- The caps of that comparison. They wait for the owner's confirmation. The design and the harness route are decided.
- Whether the keep rule counts every later ask on the same outcome. The owner may choose before the window opens.

## Appendix: the owner's message of 2026-12-09
Typed at 00:58 UTC, unchanged.

~~~~text
aidlc-loop: plan the work below with Codex as second planner. Register the cards when you both agree. Record this message as an owner decision on intent/ambition-study.md.

Read first: intent/ambition-study.md, plans/agent-text-audit.md, and prompt-study.md, replacement-study.md, rule-retirement.md and baseline.md under docs/reliability/.

## Outcome
How I word a request no longer limits the result. For any request, the loop works out the outcome I need. It plans that outcome to the standard of the best people in the field. An outside check proves the result. The first R3 decision pass share, the cost per card family and the card budget do not get worse.

## Why I ask again
The two planners rejected a prompt set on 2026-12-09. Another assistant wrote that set without access to this repository. I accept the result for that set. I still believe that you and Codex can do more than my requests ask for. I believe my wording and my experience set the limit. Your record says: "The sample does not measure whether intake aims too low." Measure that, then act on the result. This time you design the change.

The method is Altitude, Depth and Range:
- https://github.com/robonuggets/be-ambitious/blob/main/SKILL.md
- https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/
A claim in a source is a lead, not evidence about this repository.

## Work
1. Measure. Test my belief on the records before you design anything.
   - Draw past requests that I typed, across T0, T1 and T2, with a recorded seed. Take each request with its goal revisions.
   - For each request, list what I asked for later on the same outcome. Read goal revisions, amendments, replacement cards, follow-up issues, my rulings, and my session logs where you can. Freeze this list before the next step.
   - The planner then rewrites each request with the skill as written. It sees the request and the repository as they were then, and nothing later.
   - Codex scores each rewrite against the frozen list: the later work it covers, and the work it adds that I never asked for.
   - Also find failures that trace to a brief you wrote by hand for a subagent or for Codex.
   - State each threshold before you read a result. Use a stronger test if you find one, and say why.
2. Design. Design an ambition step from the sources. Do not reuse the rejected set.
   - Consider every point where a prompt is written: goal intake, the intent, spec, plan and card templates, the agent files, hand-written briefs and the review prompts. Each point gets a change, "already here" or "no gain shown", with the evidence.
   - The step picks the types that fit a request. It may pick none: a narrow fix with one right answer usually needs none.
   - Keep the limits of the method. The step uses the methods of a field, not its vocabulary or a persona. An outside judge decides each target. An aim that no outside judge can check is lowered one step.
   - The step raises the outcome, the standard and the proof. It does not raise the card budget, add deliverables or widen permissions.
   - A higher aim that needs more work becomes more cards or a follow-up issue. Scope stays my decision.
   - Where the step must run every time, a code check enforces it at intake or plan, not on a card run. The check is a structural rule with counterexamples that fail it. It takes the place of the CLAUDE.md rule of the rejected set.
   - Add the least agent-facing text the step needs. The agent-text audit covers that text.
3. Experiment. I authorize live use of the step as an experiment. Outcome 6 names this reopen route.
   - Before it starts, record its keep rule in docs/reliability/rule-retirement.md: cohort, measures, threshold and the point of the read.
   - My measure: on the goals of the cohort, I do not ask twice for the same outcome.
   - Guard measures, by the definitions of your reliability records: the first R3 decision pass share, superseded spend, the cost per card family and the median card budget are no worse than in the current cohort. A pass share alone decides nothing.
   - If step 1 shows no loss anywhere, report that and ask me before you build the step.
4. Comparison. The controlled comparison of outcome 4 stays as planned. Prepare its protocol, tasks and checks. Send me the cost estimate of the smallest design that can show an effect. Send me the harness route each planner recommends.

## Authority
You may do these without asking:
- Read every record.
- Write and commit the planning artifacts, and register the cards.
- Run step 1 with the planner and Codex on at most 30 past requests. It starts no card run.
- After registration, `aidlc orch` may take these cards through the normal card loop, including push, PR and merge.
Ask me before each of these:
- An experimental model call for the comparison of step 4.
- A change to REVIEW.md, the review prompt builder, a byte cap, a line cap or a Hard limit.

## Report
Stop when the cards are registered, at the plan checkpoint if the route is T2, or at a decision listed under "Ask me before". Report:
- the counts of step 1, and each record you could not read;
- the result for each point of step 2, with its evidence;
- the keep rule;
- each card you added or amended;
- each decision that waits for me, and each point where the two planners still disagree;
- what it would take for the loop to propose its next goals from its own records, for me to rank.
Report each target that was not met as not met.
~~~~
