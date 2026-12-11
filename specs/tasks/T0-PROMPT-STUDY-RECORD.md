---
id: T0-PROMPT-STUDY-RECORD
title: "docs/reliability/prompt-study.md records the first R3 decision of card runs by card cohort around four text changes, with intervals, confounders and what still blocks"
status: merged
branch: T0-PROMPT-STUDY-RECORD
worktree: D:\wt\AIDLC\T0-PROMPT-STUDY-RECORD
allow_paths:
  - docs/reliability/prompt-study.md
  - specs/tasks/T0-PROMPT-STUDY-RECORD.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/prompt-study.md` shall open with a section `Method` that states (a) the main commit, (b) the read interval, (c) the count of run records read and (d) each boundary with its commit and committer time.
  - R2. Section `Method` shall define (a) the first R3 decision, (b) the period, (c) the addition time of a card, (d) a cohort, (e) both intervals, (f) the label, (g) a finding of that decision and (h) a prose finding.
  - R3. Section `Method` shall state the count of (a) run records that could not be read, (b) runs whose card has no addition time and (c) cards with more than one run.
  - R4. The record shall hold one table with one row per cohort, each giving (a) the runs, (b) the passes, (c) the pass share and (d) its 95% interval.
  - R5. Each row of that table shall also give (a) the passes and runs of T0, (b) those of T1, (c) the runs with a prose finding and (d) the findings per blocked run.
  - R6. For each boundary and each of the pass share and the prose share, the record shall state (a) the difference, (b) its interval and (c) its label.
  - R7. The record shall hold a section `Confounders` that gives, for the period, (a) the runs and passes per review policy hash, (b) the commits to `src/review/pre-review.ts` and (c) the count of cards with no `budget`.
  - R8. Section `Confounders` shall also give (a) the T0 share of each cohort, (b) the median `budget` of each cohort and (c) the `model` and `effort` lines of the implementer agent at the period start and at each change.
  - R9. A section `What remains` shall give, for the last cohort, (a) the blocked runs, (b) their findings per dimension, (c) those with no dimension, (d) each `class` on two or more findings and (e) the findings with no `class`.
  - R10. The record shall end with a section `What the counts support` that states (a) each difference labelled `differs`, (b) that the intervals are nominal, (c) that the cuts are exploratory and (d) that no row shows a cause.
  - R11. That last section shall also state (a) that a pass share cannot tell a better candidate from an easier pass, (b) that independent artifact checks measure candidate correctness and (c) that fixed labelled cases measure reviewer false blocks and misses.
acceptance:
  - 1. Doc text (reviewer-verified against the diff): section `Method` states R1 (a) to (d), defines R2 (a) to (h) as section Rules gives them, and states R3 (a) to (c). [R1] [R2] [R3]
  - 2. Doc text (reviewer-verified against the diff): the cohort table has five rows with R4 (a) to (d) and R5 (a) to (d), and each of the four boundaries has R6 (a) to (c) for both shares. [R4] [R5] [R6]
  - 3. Attempt evidence: the computing source, its command and output, the main commit, the read interval, the count of run records read, the SHA-256 of the sorted run identifiers and the run identifiers of the blocked runs of each cohort; each count and interval of the record equals that output. [R1] [R3] [R4] [R5] [R6] [R7] [R8] [R9]
  - 4. Doc text (reviewer-verified against the diff): sections `Confounders`, `What remains` and `What the counts support` hold R7 (a) to (c), R8 (a) to (c), R9 (a) to (e), R10 (a) to (d) and R11 (a) to (c). [R7] [R8] [R9] [R10] [R11]
  - 5. The diff touches only the files of `allow_paths` (reviewer-verified against the diff). [allow_paths]
  - 6. The DoD command exits 0 with no test line changed. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: false
sweep: "Main c7b7276d. Boundaries, each the squash commit on main with its committer time in UTC: T1-CARD-WRITER-LESSONS (98001cab) 2026-11-23T06:40:32Z; T0-CARD-CAP-150 (6ff11395) 2026-11-28T23:18:54Z; T0-CARD-WRITING-RULES (2d77f851) 2026-12-01T12:43:00Z; T0-PROMPT-QUALITY-BAR (d4e7f771) 2026-12-06T04:23:55Z. Stored records: an invocation carries `decision`, `outcome`, `requestedAt`, `candidateSha`, `policyHash` and, when set, `secondPass`, `ruled` and `baseSync`; a finding carries `stage`, `round`, `candidateSha`, `reason`, `reraised` and, when set, `class` (`src/core/types.ts`, `ReviewFinding`). Exploratory count by the coordinator, read 2026-12-08T20:56:14Z, input only: 752 run records, 542 runs of 541 cards; passes 130 of 247, 25 of 50, 54 of 88, 44 of 62 and 83 of 95; runs with a prose finding 19, 10, 1, 0 and 2; 601 findings on 206 blocked first decisions, 2 of them re-raises; no finding on a passing first decision. Form to follow: `docs/reliability/rule-retirement.md`."
forbid: [network, credentials]
non_goals:
  - "acting on a result: each change of a prompt, a rule or a card template is its own card"
  - "a controlled comparison, an experimental model call or a new review to add evidence"
  - "a claim that a change caused a difference"
  - "a script or a data file under the repository: the computing source is in the attempt evidence"
  - "a link from docs/OPERATIONS.md: intent/ambition-study.md names the record"
hygiene: "From intent/ambition-study.md, Decisions (owner, 2026-12-09). Registered after the two planners agreed (Claude and Codex, rounds 4 to 6). Read the state records of the main checkout (`AIDLC_STATE_DIR` unset, from the worktree they are under the main checkout's .aidlc/), read-only. Write the computing script outside the worktree, run the file and paste its source into the attempt evidence. Take every time from the local git history, never from gh (lesson of 2026-12-08, T0-SUNSET-RULES-RECORD). A doc statement is met only by text in the section its requirement names (lesson of 2026-12-08, T0-EFFORT-BASELINE). No changelog fragment: the card changes no behaviour. tdd false: a document."
---

# T0-PROMPT-STUDY-RECORD

From `intent/ambition-study.md`, Decisions (owner, 2026-12-09).

## Deliverable
One descriptive record shows how the first R3 decision differs between five card cohorts cut at four text changes, with nominal intervals, the confounders and the findings that still block.

## Rules
A run is one card-run record, named by its goal id and its card id.

1. Freeze. Take one main commit and one read interval: the times at which the read of the state records starts and ends. Use only the git history reachable from that commit.
2. First R3 decision. Of a run's invocations with `decision` 1 and outcome pass or block that are not `secondPass`, `ruled` or `baseSync`, the earliest by `requestedAt`. The period holds the runs whose first R3 decision is at or after 2026-11-02T00:00:00Z. A blocked run is a run whose first R3 decision is a block. The pass share of a cohort is its runs whose first R3 decision is a pass, over its runs.
3. Cohorts. The addition time of a card is the committer time of the earliest commit that added `specs/tasks/<id>.md` (`git log <main commit> --diff-filter=A --format=%cI --name-only -- specs/tasks/`). The four boundaries are the committer times of the squash commits of T1-CARD-WRITER-LESSONS, T0-CARD-CAP-150, T0-CARD-WRITING-RULES and T0-PROMPT-QUALITY-BAR. A cohort holds the runs whose card's addition time is at or after its lower boundary and before its upper boundary. The first cohort has no lower boundary and the last has no upper boundary, which gives five. A run whose card has no addition time is in no cohort. The cuts are exploratory: the planners chose them after a first look at the shares.
4. Interval of a share. The Wilson score interval at 95%, from unrounded proportions.
5. Difference at a boundary. Compare only the two cohorts next to the boundary. With `p`, `l` and `u` the share and its Wilson bounds of the cohort after (a) and the cohort before (b), the difference is `pa - pb`. Its interval runs from `(pa - pb) - sqrt((pa - la)^2 + (ub - pb)^2)` to `(pa - pb) + sqrt((ua - pa)^2 + (pb - lb)^2)`. Both intervals are nominal: unadjusted, for runs taken as independent, with no correction for the choice of the cuts or for a card with more than one run.
6. Label. `differs` when the interval of the difference does not hold 0, otherwise `not resolved`. Neither label shows the effect of a change.
7. Findings of the first R3 decision. A finding belongs to that decision when the formal stage raised or re-raised it with `round` 1 on the `candidateSha` of that decision. Count it once, with the reason of that raise or re-raise. Its file is `findingLocation` of that reason and its dimension is `findingDimension` of that reason (`src/core/review-policy.ts`). Its class is its `class` field. A prose finding has a file that ends in `.md` and is not under `specs/tasks/`. The prose share of a cohort is its runs with a prose finding, over its runs.
8. Confounders. The commits of R7 (b) are those reachable from the main commit and committed at or after 2026-11-02. The tier of a card is the first segment of its id. Its `budget` is read from its card file at the main commit. The implementer agent is `.claude/agents/implementer.md`. A change is a commit in the period that changes its `model` or `effort` line, given with its committer time. An alias in the `model` line fixes no model version, so the record gives the line as written.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prose.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck and the prose test pass with no test line changed.

The DoD is a regression check only. No test reads `docs/reliability/prompt-study.md`. The R3 review verifies the record and its counts against the attempt evidence.
