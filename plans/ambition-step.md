---
slug: ambition-step
title: An ambition assessment at plan acceptance, run as a live experiment under a recorded keep rule
size: T1
status: draft
created: 2026-12-09T04:10:00Z
---

# Plan: An ambition assessment at plan acceptance, run as a live experiment under a recorded keep rule (from intent/ambition-study.md, the owner's brief of 2026-12-09)

Agreed by the two planners, Claude Fable 5.2 and Codex gpt-6-astra, on 2026-12-09 in rounds 7 to 14 (`_local/ambition-consensus/`, not tracked).
The owner's brief is the appendix of `intent/ambition-study.md`. The pilot that this plan rests on is
that intent's section "The pilot of 2026-12-09".

## 1. Goal and boundaries
Goal: a goal created inside an experiment window cannot leave PLAN without a valid ambition assessment, and a keep rule recorded before activation decides whether the step stays.

In scope:
- A pure validator for the assessment, with counterexamples that fail it.
- An experiment window in the configuration. Absent means off.
- The check at the two planning reports, `plan-produced` and `cards-projected`.
- One generated instruction in the planning directives of an enrolled goal.
- A model-free cohort view of the four guard measures.
- The keep rule in `docs/reliability/rule-retirement.md`, recorded before activation.
- The protocol of the controlled comparison of outcome 4.

Cut:
- No text in `CLAUDE.md`, a skill file, an agent file, a template or `REVIEW.md`. No cap changes.
- No change to the review prompt builder.
- No brief template and no plan-template line. Both planners hold "no gain shown" for them.
- No Goal schema change and no new directive kind.

Deferred, named in section 7 for later registration: the frame, the tasks, the checks and the binding of the controlled comparison.

The step never raises a card budget, a planning or review allowance or a deadline. It never adds a deliverable or changes a permission. It never turns a deferred proposal into a card. Scope stays the owner's decision.

Success criteria: the keep rule of section "Keep rule" at its read. The step is a hypothesis. The pilot did not show that it works.

## 2. Minimal acceptable loop
A T0 goal is created inside the window. Its `plan` directive carries the instruction. `aidlc report --result cards-projected --assessment <file>` with a valid assessment moves it to CARDS, and the `CARDS_PROJECTED` event holds the assessment. The same report without the file, or with a stale binding, is refused and writes nothing. A goal created outside the window behaves as on main.

## 3. Tech stack
none this version

## 4. Directory structure
- `src/artifacts/ambition.ts`: the assessment schema and `validateAmbitionAssessment`.
- `bench/outcome/views/50-cohort.sql`: the cohort guard view.
- `eval/ambition-comparison/`: the protocol of the controlled comparison.

## 4.5 Module design
- `src/artifacts/ambition.ts` is pure: no file, clock or state access. The controller gives it the binding and, at projection, the acceptance item numbers of each projected card. `src/index.ts` re-exports it as it does the other artifact modules, since `tests/surface/export-importers.test.ts` wants an importer or that re-export for each exported value.
- `src/config.ts` holds the window and `ambitionEnrolled(config, createdAt)`.
- `src/loop/controller.ts` calls the validator in `decideReport`, in both of its passes, before any mutation.
- `src/cli/main.ts` reads the `--assessment` file into the report data.

## 5. Data model and state machine
No state machine change. No persisted record gains a field. The payload of the journal events `PLAN_INVOKED` and `CARDS_PROJECTED` gains the key `assessment` for an enrolled goal.

## 6. Contracts and core interfaces
The assessment is one JSON object. It is the frozen contract of this plan.

```text
assessment: { binding, outcome, types, noneReason?, targets, preserved }
binding:    { goalId, generation, revision, requestHash }
types:      array of "altitude" | "depth" | "range"
target:     { id, type, rung, aim, gap, rawInput, method, judge, access, disposition, acceptance }
judge:      { kind: "test" | "measurement" | "external-check" | "owner-check", inputs, procedure, pass }
access:     { available: true } | { available: false, missing, fallback? }
disposition: "within-scope" | "deferred" | "owner-decision"
acceptance: array of "<card id>#<acceptance item number>"
preserved:  array of { requirement, kept }
```

Rules. Each has a counterexample that fails it.
- V1. The value has the form of the contract: each part has the type and the values the contract gives, and no object holds a key that the contract does not name.
- V2. `binding` equals the goal's id, generation and revision. `requestHash` is the lowercase hex SHA-256 of the UTF-8 bytes of the current request text.
- V3. `outcome`, `noneReason` when present, and the `id`, `aim`, `gap`, `rawInput`, `method`, the three texts of `judge`, `missing`, `requirement` and `kept` each hold a non-blank character.
- V4. `types` and the `type` of a target hold no unknown value, and `types` holds no value twice.
- V5. `noneReason` is given exactly when `types` is empty, and then `targets` is empty. Every target's `type` is in `types`, and every value of `types` has a target.
- V6. `targets` holds at most three targets. At most one target has the disposition `deferred` or `owner-decision`.
- V7. Target ids differ. `rung` is an integer of 1 or more.
- V8. `judge.kind` is one of the four values. A self-assessment is not one of them.
- V9. A `within-scope` target with `access.available` false names a `fallback`. A `fallback` is the id of another target of the assessment with a lower `rung`.
- V10. A `deferred` or `owner-decision` target has an empty `acceptance`. When the caller gives the projected cards, a `within-scope` target has a non-empty `acceptance`, and each entry names a projected card and an acceptance item number that card holds.
- V11. `preserved` has one or more entries. Each `requirement` occurs in the current request text after runs of white space are folded to one space on both sides.

The check proves structure, binding and declared relations. It does not prove that an outcome is faithful or that a judge is adequate. The keep rule measures that.

Enrollment: a goal is enrolled when `ambitionExperiment.from <= goal.createdAt < ambitionExperiment.until`. A goal created outside the window is never enrolled, through any later revision or resume.

Generated instruction, one constant. For an enrolled goal the controller appends it to the narration of four directives: the `plan` directive and the two `project-cards` directives of `nextInPlan`, and the `project-cards` directive of `nextInCards`. An enrolled T1 goal reports `cards-projected` from CARDS, so the fourth directive needs it too.

```text
Ambition assessment (experiment): before you report this plan or projection, write the assessment as JSON and pass it with --assessment <file> (form: docs/OPERATIONS.md, Ambition assessment). State the outcome behind the request. Select altitude, depth or range only where a cited gap warrants it; none with a reason is valid. For each target name the raw input, the method, the outside check and its pass criterion. Lower a target that no outside check can decide, or defer it. Quote each requirement of the request and say where it is kept. More scope stays an owner decision; budgets and permissions do not change.
```

## Pilot facts this plan rests on
- The later-ask lists contain correction, standard or extension items for 22 of 26 sampled requests (84.6%); this descriptive count includes unresolved candidate links. Across all 487 listed items, 33 links are unresolved. The narrower evidenced-loss count is 9 of 26 requests (34.6%): a later ask was knowable at intake and has a recorded shortfall. Threshold T-a (25%) is met.
- The skill as written, given each request and the repository of its time, covers 6 of 181 later asks. The original requests cover 5. Threshold T-b (30%) is not met.
- The 26 rewritten prompts add 1,082 obligations. Of these, 135 contain an unrequested component and require more cards, across 24 requests. They drop 202 obligations of the original requests in 13 requests.
- Three substantiated hand-brief failures come from briefs that asked for more than the card.
- Consequences for the design: no compulsory rewrite, type or ladder; `none` is valid; at most three targets and one proposal; the request's own requirements are quoted and traced; nothing is added on a card run or in a brief.

## Keep rule
Card T0-AMBITION-KEEP-RULE records this as section 5 of `docs/reliability/rule-retirement.md` before the window opens.
- Rule: during the window, a new goal gives the ambition assessment at plan acceptance. The assessment is kept only if the owner's measure meets its threshold and every guard is no worse.
- Cohort: the first 30 outcome families enrolled after activation, across every routed size. Revisions, successor goals, replacement cards and follow-up issues join the family of their outcome and are not further observations. Each outcome is observed for 30 days from intake.
- Exclusions: status questions, approvals, execution-only instructions and asks on a different outcome. No goal is excluded for failing, for supersession, for cost or for a missing record. A missing record is reported as unknown.
- Owner's measure: the number of cohort families with one or more later owner asks on the same outcome whose origin is `stated` or `knowable`. Builders list the later asks by the method of the pilot. Codex audits the labels and audits every list for omissions. An unresolved link or origin that could enter the count counts against the target and is reported as a bound.
- Diagnostics: every later ask by origin, discarded requirements of the request, unauthorized expansion, the cost of the assessment.
- Guards: the first R3 decision pass share, superseded spend, cost per card family at p50 and p90, and the median card budget from the card files at the respective measurement reads. Each is computed by `summary_cohort_guards` (card T1-AMBITION-LIVE-MEASURES) for two cohorts of goals by creation time. The current cohort runs from 2026-12-06T04:23:55Z, the merge of T0-PROMPT-QUALITY-BAR, to the read time of the baseline run that the activation card records. The experiment guard cohort includes every goal created from activation through the creation time of the first goal that introduces the thirtieth eligible outcome family. Record that goal id and creation time; pass an exclusive `until` one millisecond after that time to `summary_cohort_guards`. Include all goals tied at that timestamp. This temporal guard cohort is distinct from the 30-family cohort used for the owner's measure; later-created successor goals are outside its membership. Unknown usage is not zero cost.
- Margins: a guard is worse when the pass share is more than 10 points lower, when superseded spend as a share of the cohort's attributed cost is more than 25% higher, when the cost per card family is more than 25% higher at p50 or at p90, or when the median card budget is more than 10% higher. These margins are decision tolerances fixed before the cohort read, not estimates of sampling error or guarantees against a false retirement. Without a margin, sampling variation can make an unchanged guard appear worse. The probability depends on the distributions, ties and dependence between guards; it has not been measured here. The alternative is to compare every guard without a margin.
- Threshold: keep when the owner's measure is zero among 30 fully observed outcomes and every guard satisfies its margin against the frozen baseline. A missing guard value, or missing-data bounds that could reverse a guard comparison, leaves the result `pending`; unknown usage is not zero cost. Insufficient observation is `pending` too. Any other complete result is not kept unchanged, and the owner decides to revise or retire. A pass share alone decides nothing.
- Window: 45 days from activation. Activation is the configured `from`, after the activation card has merged. Enrollment is by the creation time of the goal, and no goal created before activation is enrolled.
- Point of the read: after the thirtieth enrolled outcome completes its 30 days. No later goal replaces a failed or unfinished one. If the window ends first, the result is `pending` and the window is not extended without a recorded decision.
- Cost of the read: about 7 builder sessions and 15 Codex audit sessions, plus reconciliation. The dollar cost is not measured.
- Sensitivity: 30 outcomes can show a large change. They cannot separate a moderate one: a fall from 34.6% to 17.3% needs about 100 outcomes per group. In the pilot, 19 of the 26 requests have a scored later ask of origin `stated` or `knowable`, so zero of 30 is a strict target.
- Alternative readings for the owner, changeable before activation: count any later ask on the same outcome; compare each guard without a margin.

## Controlled comparison (outcome 4 of the intent)
- Design, unchanged: held-out outcome families, two arms, the same planner settings. Control is the current planning process. Treatment is the assessment with its check. The primary endpoint is coverage of frozen needs that were identifiable at intake, with an adequate outside check. Lost requirements, unsupported additions, invalid proof, card count, budgets, tokens and time are separate guards.
- Codex's smallest design: 30 families, 2 arms, 3 trials, 183 sessions with setup. Sensitivity about 0.53 standard deviations of the task-level paired difference. Calls about US$113 at the measured mean of US$0.62 a rewrite run, US$179 at the measured maximum of US$0.98. Proposed caps: US$2 a run, US$375 in all. Scoring labour 15 to 30 hours. Harness: the agent-text audit harness of issue 914, once it exists.
- The coordinator's smallest design: 20 families, 2 arms, 1 trial, 40 sessions and about 8 scoring sessions. Sensitivity about 0.66 standard deviations. Planning calls about US$25 at the same mean and US$39 at the maximum. The Codex scoring sessions are not priced. Harness: the pilot's runner, promoted from `_local`.
- The pilot found 26 eligible requests among 175 candidates. The frame card reports whether 30 held-out independent families exist. A shortage is reported and is not repaired by weaker exclusions.
- Expected shortage, found on 2026-12-09 after the owner's decision. The pilot judged all 175 candidates of its period and sampled every request that was eligible under its rules. That period therefore gives the frame almost nothing. One request excluded only by the pilot's session restriction, and six excluded for input outside the snapshot, need adjudication under the protocol. After the pilot's cutoff, 35 candidates were typed in three days, about 5 of them eligible at the pilot's share. The working estimate is 10 to 15 held-out requests at a `from` of 2026-12-12 to 2026-12-14, before family consolidation, pilot-related exclusions and endpoint eligibility. It is an extrapolation, not a verified count.
- The frame card reports three counts apart: eligible requests, independent held-out families and, after the needs-list freeze, families with an endpoint.
- A smaller sample is a revised design. Before the first experimental call the owner accepts the real count, the recomputed sensitivity, the priced scope with scoring, setup and replacements, and the caps. Sensitivity at 15, 12 and 10 families is about 0.78, 0.89 and 1.00 standard deviations. A result that is not significant on a small sample is no claim of no benefit.
- Routes on a shortage, for the owner. Both planners recommend the first. (a) Run the chosen design on the families that exist. (b) Postpone activation before `from` is committed, so that untreated requests accumulate under the same rules; it delays the live experiment and guarantees no count. (c) Draw a later frame from requests typed after `until`, by a protocol amendment. (d) Randomize enrollment by outcome family inside the live experiment; it tests the owner's measure and not outcome 4, and it needs a redesign of the keep rule, the cohort and the guards before activation. Reuse of pilot requests stays excluded.
- Reuse of the harness of issue 914 is conditional: the harness must show the protocol's isolation, paired planning arms, validation, scoring and spending controls. Issue 914 waits for phase 2 of the agent-text audit (issue 913). If its delivery takes too long, the planners put a costed adaptation of the pilot runner to the owner. No route changes without the owner.
- Section 11 of the protocol still says that neither route is chosen. A later card records the owner's decision there as an owner decision. It changes no method of the protocol.
- Owner's decision of 2026-12-09: Codex's design, with 30 families, 2 arms, 3 trials and the harness of issue 914. The owner saw the estimate of about US$113 to US$179. The owner did not see the proposed caps, so they wait for the owner's confirmation.
- No card of this plan makes an experimental model call. Those calls wait for the frame, the tasks, the checks, the binding, the harness of issue 914 and the owner's confirmation of the caps.

## Files that change
- src/artifacts/ambition.ts (new)
- src/index.ts
- src/config.ts
- src/loop/controller.ts
- src/cli/main.ts
- bench/outcome/run.ts
- bench/outcome/views/50-cohort.sql (new)
- bench/outcome/README.md
- aidlc.config.json
- docs/OPERATIONS.md
- docs/ARCHITECTURE.md
- docs/reliability/rule-retirement.md
- eval/ambition-comparison/PROTOCOL.md (new)
- tests/surface/public-surface.txt
- tests/surface/ambition-assessment.test.ts (new)
- tests/surface/ambition-config.test.ts (new)
- tests/scenarios/ambition-plan-report.test.ts (new)
- tests/scenarios/ambition-projection-report.test.ts (new)
- tests/scenarios/ambition-planning-text.test.ts (new)
- tests/surface/outcome-cohort.test.ts (new)

## Order of work
1. Record the keep rule (T0-AMBITION-KEEP-RULE). It changes one record and gates activation.
2. Build the validator in two cards (T1-AMBITION-ASSESSMENT for the shape rules, then T1-AMBITION-ASSESSMENT-RULES for the relation rules), the window (T0-AMBITION-EXPERIMENT-CONFIG) and the cohort guard view (T1-AMBITION-LIVE-MEASURES). The validator and configuration cards both update `tests/surface/public-surface.txt`; their export-list additions must be preserved when merging. The measures card shares no implementation file with those cards.
3. Check `plan-produced` (T1-AMBITION-PLAN-REPORT), then `cards-projected` (T1-AMBITION-PROJECTION-REPORT).
4. Add the generated instruction (T0-AMBITION-PLANNING-TEXT).
5. Open the window (T0-AMBITION-EXPERIMENT-ENABLE) after steps 1 to 4, with the frozen guard values of the current cohort. The card merges before its `from`; a candidate whose `from` has arrived is revised to a later window.
6. Write the comparison protocol (T1-AMBITION-COMPARE-PROTOCOL). It depends on no other card.
7. Register the comparison frame after the protocol and the activation card have merged and `from` has passed: the frame period ends at `from`. Register the tasks after the frame reports its counts, the checks after the tasks and the binding after the checks. Preparation that draws or freezes nothing may start earlier.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T0-AMBITION-KEEP-RULE | MUST | Section 5 of `docs/reliability/rule-retirement.md` | - | W1 | - |
| T1-AMBITION-ASSESSMENT | MUST | `validateAmbitionAssessment` with the shape rules V1, V3, V4, V7, V8 and their counterexamples | - | W1 | yes |
| T1-AMBITION-ASSESSMENT-RULES | MUST | The relation rules V2, V5, V6, V9, V10, V11 and their counterexamples | T1-AMBITION-ASSESSMENT | - | yes |
| T0-AMBITION-EXPERIMENT-CONFIG | MUST | `ambitionExperiment` window, default off | - | - | - |
| T1-AMBITION-PLAN-REPORT | MUST | `plan-produced` refuses an enrolled goal without a valid assessment | T1-AMBITION-ASSESSMENT-RULES, T0-AMBITION-EXPERIMENT-CONFIG | - | - |
| T1-AMBITION-PROJECTION-REPORT | MUST | `cards-projected` does the same, with the acceptance references resolved | T1-AMBITION-PLAN-REPORT | - | - |
| T0-AMBITION-PLANNING-TEXT | MUST | The generated instruction on the four planning directives | T1-AMBITION-PROJECTION-REPORT | - | - |
| T1-AMBITION-LIVE-MEASURES | MUST | `summary_cohort_guards` for named cohorts of goals by creation time | - | W1 | - |
| T0-AMBITION-EXPERIMENT-ENABLE | MUST | The window in `aidlc.config.json`, activation recorded with the frozen guard values | T0-AMBITION-KEEP-RULE, T0-AMBITION-PLANNING-TEXT, T1-AMBITION-LIVE-MEASURES | - | - |
| T1-AMBITION-COMPARE-PROTOCOL | SHOULD | `eval/ambition-comparison/PROTOCOL.md` | - | W1 | - |
| T1-AMBITION-COMPARE-FRAME | SHOULD | Seeded held-out frame for the protocol period ending exclusively at the configured `from`; report eligible requests, independent held-out families and any shortage, with the drawn list and hash. Register after both dependencies merge and `from` has passed. | T1-AMBITION-COMPARE-PROTOCOL, T0-AMBITION-EXPERIMENT-ENABLE | - | - |
| T1-AMBITION-COMPARE-TASKS-01 | COULD | Up to ten task packets. Registered after the frame | T1-AMBITION-COMPARE-FRAME | - | - |
| T1-AMBITION-COMPARE-TASKS-02 | COULD | Up to ten task packets. Registered after the frame | T1-AMBITION-COMPARE-FRAME | - | - |
| T1-AMBITION-COMPARE-TASKS-03 | COULD | Up to ten task packets. Registered after the frame | T1-AMBITION-COMPARE-FRAME | - | - |
| T1-AMBITION-COMPARE-CHECKS | COULD | Model-free validators and analysis, proved on fixtures. Registered after the tasks | T1-AMBITION-COMPARE-TASKS-01, T1-AMBITION-COMPARE-TASKS-02, T1-AMBITION-COMPARE-TASKS-03 | - | - |
| T0-AMBITION-COMPARE-BIND | COULD | Arm references bound to the chosen harness. Registered after the owner's harness decision | T1-AMBITION-COMPARE-CHECKS, T0-AMBITION-PLANNING-TEXT | - | - |

Ten cards are registered with this plan: the first ten rows. The other six rows are registered later, as their rows say. The validator is two cards because one card would exceed the budget of 150 lines: about 90 lines of module and 160 lines of tests.

## Decisions for the owner
1. The caps of the controlled comparison: US$2 a run and US$375 in all are proposed. The owner chose the design and the harness route on 2026-12-09. No experimental model call starts before the owner confirms the caps.
2. The reading of "I do not ask twice for the same outcome". The keep rule counts later asks of origin `stated` or `knowable`. The alternative counts any later ask.
3. Optional: a fresh baseline of 30 past outcome families for the owner's measure. It is a model read of about the pilot's size and lies outside the authority of step 1.
4. Optional: a brief template for hand-written briefs, as a follow-up issue to rank. No registered card depends on it.
5. The route when the frame is short of 30 families (section Controlled comparison). Both planners recommend running the chosen design on the families that exist.

## Risks
- The step may add cost with no fewer repeat asks. The guards and the zero threshold retire it in that case.
- A valid form can hold a weak outcome or judge. The check is structural. The cohort read measures the effect.
- A goal created inside the window that reports through an older client is refused at its planning report. The window opens only in this repository, by card T0-AMBITION-EXPERIMENT-ENABLE.
- `decideReport` runs twice for one report. A check in one pass only would accept an assessment bound to a request that a concurrent revision replaced.
- Thirty outcomes give low power for a moderate change. The record says so, and the threshold does not move after the read.
- The cohort view depends on usage attribution. Unpriced and unattributed usage is reported beside each cost value.

## Proof
- `node --test tests/surface/ambition-assessment.test.ts`: every counterexample of V1 to V11 fails the validator, one test per counterexample, and the three positive fixtures pass.
- `node --test tests/scenarios/ambition-plan-report.test.ts tests/scenarios/ambition-projection-report.test.ts`: an enrolled goal is refused without mutation, an unenrolled goal behaves as on main, and the journal holds the accepted assessment.
- `node --test tests/scenarios/ambition-planning-text.test.ts`: the instruction is on the four planning directives of an enrolled goal and on none of an unenrolled goal.
- `node --test tests/surface/outcome-cohort.test.ts`: the cohort view gives the four guards for two fixture cohorts.
- The keep-rule read, at its point, by the measures of section "Keep rule".

## 10. After merge
The window opens with card T0-AMBITION-EXPERIMENT-ENABLE and closes at its recorded expiry. The read of the keep rule is a recorded decision: keep, revise or retire. A retire removes the window from `aidlc.config.json`; the code stays off without it.

## Appendix: the pilot sample
The 26 requests of the pilot, with their UTC timestamps truncated to whole seconds and their routed sizes. For exclusion matching, truncate each candidate timestamp to whole seconds before comparing it with this table. The controlled comparison excludes each matched request and every related outcome family under its frozen family rule.

| Typed at | Size |
|---|---|
| 2026-11-09T10:21:06Z | T0 |
| 2026-11-09T19:18:48Z | T0 |
| 2026-11-10T04:14:06Z | T0 |
| 2026-11-10T08:12:49Z | T1 |
| 2026-11-10T22:50:43Z | T0 |
| 2026-11-13T02:25:21Z | T0 |
| 2026-11-13T19:08:35Z | T0 |
| 2026-11-15T10:43:41Z | T1 |
| 2026-11-16T01:55:52Z | T1 |
| 2026-11-19T03:05:48Z | T0 |
| 2026-11-20T22:44:26Z | T1 |
| 2026-11-22T20:21:08Z | T0 |
| 2026-11-23T19:23:50Z | T0 |
| 2026-11-23T19:30:31Z | T0 |
| 2026-11-24T10:30:53Z | T0 |
| 2026-11-26T22:05:58Z | T0 |
| 2026-11-26T22:09:03Z | T0 |
| 2026-11-28T04:21:13Z | T2 |
| 2026-11-28T04:49:15Z | T0 |
| 2026-11-29T02:05:41Z | T0 |
| 2026-12-01T04:14:10Z | T1 |
| 2026-12-01T12:25:04Z | T0 |
| 2026-12-01T23:56:22Z | T2 |
| 2026-12-05T01:23:49Z | T1 |
| 2026-12-05T05:28:20Z | T0 |
| 2026-12-05T10:13:04Z | T1 |
