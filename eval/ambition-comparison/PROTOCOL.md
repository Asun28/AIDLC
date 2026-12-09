# Protocol: controlled comparison of planning with and without the ambition assessment

This protocol is fixed before any task is drawn and before any run.
Sources: `plans/ambition-step.md`, section Controlled comparison, and `intent/ambition-study.md`, section The pilot of 2026-12-09.
Later cards add the frame, the task packets, the checks and the arm binding.
They follow this protocol and do not change it.

## 1. Question
Does the ambition assessment, with its check, raise the share of identifiable needs that a plan covers with an adequate outside check?
The comparison asks this one question.

## 2. Unit
The unit is an outcome family with its first typed request.
A family holds the request, its goal revisions, successor goals, replacement cards and follow-up issues on the same outcome.
Each family gives one task: its first typed request.

## 3. Arms
- Control: the current planning directive of a goal outside the experiment window.
- Treatment: the same directive with the generated instruction, and the assessment checked by `validateAmbitionAssessment`.
- Both arms use the same model, the same model settings, the same tools and the same repository snapshot.
- The snapshot is a `git archive` of the repository at the time of the request.
- Tools are read-only. An arm produces plan points and card drafts. No arm writes code.

## 4. Frame
- Sources: the typed requests in the session transcripts of this repository, with goal revisions, amendments, replacement cards, follow-up issues and owner rulings.
- Period: from 2026-11-04T00:00:00Z, the start of the session records the pilot could read, up to and excluding the experiment window's `from`.
- Eligibility: a request typed by the owner that starts an outcome in this repository.
- Exclusions: status questions, approvals, execution-only instructions, asks on a different outcome, requests about a URL or another repository, and entries of fewer than 40 characters.
- Held-out rule. The frame excludes:
  - every pilot request in the appendix of `plans/ambition-step.md`, matched after truncating each candidate timestamp to whole seconds;
  - every request in an outcome family related to a pilot request under the family rule below;
  - every request typed at or after the experiment window's `from`.
- Family rule: two requests belong to one family when a later request, revision, amendment, replacement card or follow-up issue names or continues the outcome of the earlier one. A family related to a pilot request is excluded whole.
- Seed and draw: the seed is 20261209, the seed of the pilot. The frame card sorts eligible families by first request time and draws without replacement with that seed. It records the drawn list and its hash.
- Shortage: the pilot found 26 eligible requests among 175 candidates. Thirty, or twenty, held-out independent families may not exist. The frame card reports the count it finds. A shortage is reported and is never repaired by a weaker eligibility rule, exclusion or family rule.

## 5. Needs list of a task
- Builder subagents list, for each task, the later owner asks on the same outcome. These are the later needs.
- Codex audits the origin label of each item and audits every list for omissions.
- Origin labels: `stated`, `knowable`, `changed` and `later-event`.
- Only `stated` and `knowable` needs enter the primary endpoint. They are the identifiable needs.
- An unresolved link or origin is reported as a bound.
- Empty list: a drawn family with no `stated` or `knowable` need has no endpoint. The freeze step drops it before any arm runs and takes the next family of the seeded order. The report counts each dropped family. The shortage rule applies.
- The lists are frozen before any arm runs. The freeze record holds the archive and its SHA-256 hash.

## 6. Measures
- Primary endpoint: the share of frozen identifiable needs that an arm's plan covers with an outside check judged adequate.
- The endpoint is computed per task and per arm. The analysis uses the paired difference by task, treatment minus control.
- Guards, each reported apart and never combined with the endpoint:
  - lost requirements of the request;
  - unsupported additions;
  - targets without a judge;
  - card count;
  - declared budgets;
  - tokens;
  - time.
- A review pass share is no measure of correctness in this comparison. It is not reported as an outcome.

## 7. Scoring
- Scorers are blind to the arm. A run's output is stripped of arm markers before scoring.
- Each scorer receives the items in an order drawn with a recorded seed.
- Each set holds decoy items from unrelated families.
- Decoy threshold: zero. One decoy marked covered, among the decoys of a scorer's set, sends that set to a fresh scorer. The report gives both scorings.
- Every item, 100% of items, is scored twice by independent scorer sessions. The report gives Cohen's kappa over all items.
- Reconciliation: an item counts as covered only when both scorings mark it covered with an adequate outside check. A fresh scorer's set replaces the rejected set in the endpoint. Kappa uses the original independent scorings.

## 8. Checks proved before any run
- Each deterministic check rejects a fixture with a known omission. A check that accepts its fixture blocks every run.
- Each run is audited for writes, for reads of paths outside its snapshot and for network use.
- A run with any of these is invalid.
- An invalid run is replaced at most once. The report gives both runs.
- When the replacement is also invalid, that trial scores 0 coverage for its arm. The task stays in the analysis, and the report names it.

## 9. Analysis
- Test: a paired t-test on the task-level paired difference of the primary endpoint, two-sided, at the 5% level.
- With more than one trial an arm, the task value is the mean over its trials.
- The effect that counts as shown: a positive mean paired difference that the test rejects at the 5% level. This rule is fixed before any run.
- Sensitivity, from the plan:
  - 30 families with 3 trials an arm: about 0.53 standard deviations of the task-level paired difference.
  - 20 families with 1 trial an arm: about 0.66 standard deviations of the task-level paired difference.
- No interim look. No task, run or item is excluded after a result is read.

## 10. Frozen before execution
The binding card freezes these with a recorded hash before the first run:
- both arm references;
- the model and its settings;
- the tasks;
- the needs lists;
- the checks;
- a counterbalanced order of arms and tasks.

## 11. Harness routes and cost (owner's decision)
The two planners recommend different designs. This protocol states both and chooses neither.
- Codex's smallest design: 30 families, 2 arms, 3 trials, 183 sessions with setup.
  - Calls about US$113 at the measured mean of US$0.62 a rewrite run, US$179 at the measured maximum of US$0.98.
  - Proposed caps: US$2 a run, US$375 in all. Scoring labour 15 to 30 hours.
  - Harness: the agent-text audit harness of issue 914, once it exists.
- The coordinator's smallest design: 20 families, 2 arms, 1 trial, 40 sessions and about 8 scoring sessions.
  - Planning calls about US$25 at the same mean and US$39 at the maximum. The Codex scoring sessions are not priced.
  - Harness: the pilot's runner, promoted from `_local`.

The owner decides the harness route and the spending limits.
No experimental model call starts before that decision.
