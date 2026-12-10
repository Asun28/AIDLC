---
id: T0-AMBITION-EXPERIMENT-ENABLE
title: "aidlc.config.json opens the 45-day ambition experiment window, and the keep rule record gains the activation record with the frozen guard values of the current cohort"
status: merged
branch: T0-AMBITION-EXPERIMENT-ENABLE
worktree: D:\wt\AIDLC\T0-AMBITION-EXPERIMENT-ENABLE
plan_ref: plans/ambition-step.md#keep-rule
allow_paths:
  - aidlc.config.json
  - docs/reliability/rule-retirement.md
  - changelog.d/T0-AMBITION-EXPERIMENT-ENABLE.md
  - specs/tasks/T0-AMBITION-EXPERIMENT-ENABLE.md
dod_command: npm run typecheck && node --test tests/surface/ambition-config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc.config.json` shall hold `ambitionExperiment` with `from` at 00:00:00.000Z of a day that starts 24 hours or more after the committer time of the first commit of the candidate, and `until` exactly 45 days after `from`. The candidate must merge before `from`. If it has not merged by `from`, revise the candidate to a future window and repeat its configuration checks and activation evidence before merging.
  - R2. Section 5 of `docs/reliability/rule-retirement.md` shall gain an activation record that states (a) `from` and `until`, (b) the main commit and the read time of the baseline run, (c) the command line of that run, (d) every column of its `summary_cohort_guards` row, (e) the unattributed and unpriced usage of that run from `summary_unattributed`, (f) that these values are frozen and that the read compares the experiment cohort with them by the margins of part (e) of the section.
  - R3. The baseline run shall be `node bench/outcome/run.ts --no-github --no-history --cohort current=2026-12-06T04:23:55Z..<read time>`, run on the main checkout's state at the main commit the record names.
  - R4. `templates/aidlc.config.json` shall stay without the key.
  - R5. `changelog.d/T0-AMBITION-EXPERIMENT-ENABLE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/ambition-config.test.ts` passes on the candidate; it parses `aidlc.config.json` of the checkout under `ProjectConfig` and reads `templates/aidlc.config.json` without the key. [R1] [R4] [dod arm 2]
  - 2. Attempt evidence. The committer time of the first commit of the candidate, `from` and `until`, with the two differences in hours and days; `from` is later than the time of the R3 decision. [R1]
  - 3. Attempt evidence. The whole stdout line of `summary_cohort_guards` and of `summary_unattributed` from the baseline run, with its command line, its main commit, its read time and the DuckDB version. [R2] [R3]
  - 4. Reviewer-verified against the diff. The activation record states R2 (a) to (f), and each value of (d) and (e) equals the evidence of item 3; parts (a) to (f) of section 5 that card T0-AMBITION-KEEP-RULE wrote are unchanged; the fragment states the deliverable in one line. [R2] [R5]
depends_on: [T0-AMBITION-KEEP-RULE, T0-AMBITION-PLANNING-TEXT, T1-AMBITION-LIVE-MEASURES]
budget: 30
tdd: false
sweep: "Main c48dc4d7. `aidlc.config.json` lists only what this repository sets (`CLAUDE.md`, Configuration and environment). `git grep -n 'aidlc.config.json' -- tests` shows tests that read keys by name (`reviewPolicyVersion`, `formalReview`, `github`); none compares the whole key set. `ambitionEnrolled` reads the creation time of a goal, so a goal created before `from` is never enrolled. Activation is the configured `from`, after the candidate has merged. A candidate whose `from` has arrived must not be merged unchanged. Other open cards on `aidlc.config.json` (`aidlc cards impact`, 2026-12-09), not ordered with this card: T0-REVIEW-DIM6-SPECIAL-CASE and T1-R3-PANEL-ON. Dependencies: the validator and both report checks merge before T0-AMBITION-PLANNING-TEXT, which this card depends on."
forbid: [network, credentials]
non_goals:
  - "a count or a result of the experiment cohort; the read of the keep rule comes after the thirtieth outcome completes its 30 days"
  - "a change of the keep rule, its margins or its threshold"
  - "the window in `templates/aidlc.config.json`; a downstream repository does not run the experiment"
  - "the GitHub and history tables of the outcome run; the four guards do not read them, and the run makes no network call"
  - "an extension of the window; that is a recorded owner decision"
hygiene: "Config and record only, no RED. `aidlc doctor` in a card worktree reads the configuration of the main checkout, so the DoD uses the test that parses the file of the candidate. Estimate. aidlc.config.json 4 lines, rule-retirement.md 12, changelog 1; budget 30. The baseline run needs a DuckDB binary and reads the session logs of this machine, so the implementer runs it on the machine that holds the state directory. Lessons checked (docs/LESSONS.md, 2026-12-09); 2026-11-29 T0-RECLAIM-LEFTOVER-DIR asks for the whole output of each named command in the attempt evidence."
---

# T0-AMBITION-EXPERIMENT-ENABLE

## Deliverable
The ambition experiment window is open in this repository for 45 days, and the keep rule record holds the frozen guard values of the current cohort that the read compares against.

## Context
Plan `plans/ambition-step.md`, section Keep rule. The owner's brief: "I authorize live use of the step as an experiment." and "Before it starts, record its keep rule in docs/reliability/rule-retirement.md: cohort, measures, threshold and the point of the read." Card T0-AMBITION-KEEP-RULE recorded the rule. This card opens the window and freezes the baseline.

The current cohort is the goals created from 2026-12-06T04:23:55Z, the merge of T0-PROMPT-QUALITY-BAR, to the read time of the baseline run. Goals created between that read time and `from` belong to neither cohort.

Activation is the configured `from`, after the candidate has merged. A candidate whose `from` has arrived must not be merged unchanged. No goal created before activation is enrolled retroactively.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ambition-config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the configuration of the candidate parses; items 2 and 3 are in the attempt evidence.

## PR summary
### What
The experiment window in `aidlc.config.json`, and the activation record with the frozen baseline.

### Why / Intent
The owner authorized live use of the step as an experiment under a keep rule recorded first.

### How / Behaviour
From `from`, a new goal in this repository needs an ambition assessment at its two planning reports. The window ends by itself at `until`.

### System impact
Every session that plans a goal in this repository inside the window.

### Security
None.

### Tests and review
Config tests. The reviewer compares the record with the evidence.

### Risk
Medium. A planning report without the assessment is refused inside the window; the directive says so first.

### Ownership
Configuration and reliability records.

### Docs
`docs/reliability/rule-retirement.md`, section 5.

## Attempt evidence
| Item | Evidence |
|---|---|
| 2. Window | First commit of the candidate: 2b7b630eab4242ddfc1a044785b6e026977f1b86, committer time 2026-12-10T02:46:54Z. `from` 2026-12-12T00:00:00.000Z: 45.22 hours (1.88 days) after it. `until` 2027-01-26T00:00:00.000Z: 1080 hours (45 days) after `from`. `from` is later than the R3 decision time (below). |
| 3. Baseline run | Main checkout D:\Projects\AIDLC at main commit 9dd3de83f48763f1ea8e816f252d82714b68378c. Read time 2026-12-10T02:43:09Z. DuckDB v1.5.6 (Variegata) 069cc9f9b5. Exit code 0. |
| 3. Command | `node bench/outcome/run.ts --no-github --no-history --cohort current=2026-12-06T04:23:55Z..2026-12-10T02:43:09Z` |
| 3. stderr | outcome: cards 812, card_runs 799, review_decisions 2418, findings 1617, state_spans 3171, attempts 1631, ingest_errors 0, usage 87818, usage_errors 7, cohorts 1, goals 625; written to D:\Projects\AIDLC\_local\outcome |
| Guard sweep | equivalent: no code change; the config key is parsed by the existing `ProjectConfig` schema. |

`summary_cohort_guards` line:
```text
{"view":"summary_cohort_guards","rows":[{"cohort":"current","from":"2026-12-06T04:23:55Z","until":"2026-12-10T02:43:09Z","goals":161,"cards":152,"decided_cards":150,"first_decision_pass_share":0.7733333333333333,"cost_usd":1479.0379141000008,"superseded_cost_usd":0,"superseded_share":0,"unpriced_requests":2,"families":152,"priced_families":152,"family_p50_usd":5.4949052,"family_p90_usd":17.342892250000002,"budget_cards":152,"median_budget":110}]}
```

`summary_unattributed` line:
```text
{"view":"summary_unattributed","rows":[{"measure":"review_log_same_as_codex","key":null,"requests":601,"tokens":29658527,"request_share":null,"token_share":null},{"measure":"unattributed","key":null,"requests":34205,"tokens":8966254117,"request_share":0.3894987360222278,"token_share":0.5108028506023096},{"measure":"unpriced","key":"<synthetic>","requests":24,"tokens":0,"request_share":null,"token_share":null},{"measure":"unpriced","key":"codex-auto-review","requests":1,"tokens":969651,"request_share":null,"token_share":null},{"measure":"unpriced","key":"gpt-6-astra","requests":1383,"tokens":81245870,"request_share":null,"token_share":null}]}
```

R3 decision time: the R3 record of this candidate (`aidlc review status`) holds it. The candidate merges before `from`, and each R3 decision comes before the merge, so `from` is later than it.
