---
id: T0-REVIEW-AREAS
title: "REVIEW.md names seven review areas with the dimensions of each, gains dimensions 18 and 19, and the policy version moves to REVIEW.md@9"
status: merged
branch: T0-REVIEW-AREAS
worktree: D:\wt\AIDLC\T0-REVIEW-AREAS
allow_paths:
  - REVIEW.md
  - templates/REVIEW.md
  - aidlc.config.json
  - templates/aidlc.config.json
  - .claude/agents/reviewer.md
  - templates/claude/agents/reviewer.md
  - tests/surface/templates.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-AREAS.md
  - specs/tasks/T0-REVIEW-AREAS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/config.test.ts tests/surface/agent-text-audit.test.ts tests/surface/pre-review.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `REVIEW.md` and `templates/REVIEW.md` shall each hold text A of section Exact text as the section `## Review areas`, directly after the should-flag list and directly before `## What Important means here`.
  - R2. Both copies shall hold the two lines of text B directly after the line of dimension 17.
  - R3. The Bugs line of `## Passes` (`REVIEW.md:9`) shall read text C in both copies, and no other line of main changes in either copy.
  - R4. `reviewPolicyVersion` shall be `REVIEW.md@9` in `aidlc.config.json` and in `templates/aidlc.config.json`.
  - R5. `.claude/agents/reviewer.md` and `templates/claude/agents/reviewer.md` shall each read text D at line 16, in place of `sound; REVIEW.md dimensions 7-17).`.
  - R6. The policy version sentence of `docs/OPERATIONS.md` (line 493) shall read `reviewPolicyVersion` is `REVIEW.md@9` in both configs, with the clause of text E first, the clause that T0-REVIEW-REPORT-SCRIPTS moved it to `REVIEW.md@8` with the report scripts section second, and the five earlier moves as on main.
  - R7. `docs/OPERATIONS.md` shall hold one paragraph, directly after the report scripts paragraph (line 608), that names the section and its seven areas with the dimensions of each, states that an area is a reporting group and changes no rule of a dimension, and states dimensions 18 and 19 and the changed Bugs line; `changelog.d/T0-REVIEW-AREAS.md` states R1 to R5 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/templates.test.ts`, one new test. Both `REVIEW.md` copies hold the nine lines of text A as one section, its heading directly after the blank line that follows the line of dimension 19 and its last line directly before the blank line and `## What Important means here`. Removing any one of the nine lines, and moving the section below `## Cap the nits`, each fail the check. RED on main, where neither copy holds the heading. [R1] [dod arm 3]
  - 2. Same file, one new test. Both copies hold the two lines of text B directly after the line that begins `17. Bugfix root cause`, and the line of text C directly after `Run three passes and tag each finding with its pass:`. Removing either line of text B, and the Bugs line of main in place of text C, each fail the check. RED on main. [R2] [R3] [dod arm 3]
  - 3. `git diff --numstat <base> -- REVIEW.md` reports 1 deleted line, the Bugs line, and `tests/surface/mirror.test.ts` passes unchanged, so the two copies and the two agent copies stay identical. [R3] [R5] [dod arm 2]
  - 4. Same file, the version. The three assertions that read the version of both configs (lines 241, 646 and 758) expect `REVIEW.md@9`. The five test titles that name `REVIEW.md@8` (lines 235, 632, 650, 749 and 821) name `REVIEW.md@9`, so the title check of T0-REVIEW-VERSION-TITLES passes; the title of line 235 reads `REVIEW.md@9 since T0-REVIEW-AREAS` where it reads `REVIEW.md@8 since T0-REVIEW-REPORT-SCRIPTS`. The four sentence checks (lines 654, 766, 777 and 830) read `REVIEW.md@9`, and `HISTORY` (lines 823 to 829) opens with `(card T0-REVIEW-AREAS added the review areas section and dimensions 18 and 19;` and ` T0-REVIEW-REPORT-SCRIPTS moved it to` followed by the version 8 in code quotes and ` with the report scripts section;`, then its five later clauses unchanged; removing either new clause fails that test as removing an old one does. No other assertion of the file changes. [R4] [R6] [dod arm 3]
  - 5. Same file, one new test. Both reviewer agent copies hold text D as line 16 and neither holds `dimensions 7-17`. RED on main. [R5] [dod arm 3]
  - 6. `tests/surface/config.test.ts`, `tests/surface/agent-text-audit.test.ts` and `tests/surface/pre-review.test.ts` pass with no line changed, and `tests/surface/prose.test.ts` passes, so no review prompt built from the new text carries a removed instruction. [R1] [R2] [R4] [dod arm 2] [dod arm 3]
  - 7. Doc text (reviewer-verified against the diff, the sentence of R6 by item 4). `docs/OPERATIONS.md` holds the paragraph of R7 after the report scripts paragraph, and the fragment states R1 to R5. [R7] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 160
tdd: true
sweep: "Main 2076f117 (refreshed before intake: docs/OPERATIONS.md, src/loop/card-runner.ts and src/review/pre-review.ts moved since c12a0237; line numbers below are at 2076f117). `git grep -n -F 'REVIEW.md@8' -- tests docs src templates .claude aidlc.config.json` gives aidlc.config.json:13, templates/aidlc.config.json:13, docs/OPERATIONS.md:493, docs/reliability/arms.md:127 (a dated record, it stays) and tests/surface/templates.test.ts:235, :241, :632, :646, :650, :654, :749, :758, :766, :777, :821 and :830. `git grep -n -F 'dimensions 7-17'` gives .claude/agents/reviewer.md:16 and templates/claude/agents/reviewer.md:16. `git grep -n -F 'logic errors, broken edge cases' -- REVIEW.md templates src tests` gives REVIEW.md:9, templates/REVIEW.md:9 and src/review/pre-review.ts:411 (the R2 angle text, it stays). The section-order checks of the file are `barHolds` (lines 806 to 808, the impact bar after `## What Important means here`) and the report scripts check (lines 881 to 905); neither reads the text above `## What Important means here`, and no test pins the line after dimension 17. `git grep -n -E 'Review areas|REVIEW\\.md@9|State recovery|Performance and resource lifetime' -- REVIEW.md templates .claude docs tests aidlc.config.json` finds nothing on main."
forbid: [network, credentials, "a change to `VERDICT_SCHEMA`, to `gateRequired`, to `tierPaths` or to an allowance constant of `src/core/types.ts`"]
non_goals:
  - "a member of the verdict for an area, a change to `VERDICT_SCHEMA`, and a statement by the reviewer that it checked an area"
  - "a documentation dimension and a concurrency dimension: a document update the card requires stays a Compliance finding"
  - "a change to the Impact bar, the Severity section, the Report scripts section, the R2 angle texts (`PERSPECTIVES`) or an existing dimension line"
  - "the area view of `aidlc review r3` and of `aidlc review stats` (cards T0-REVIEW-AREA-TABLE, T0-REVIEW-R3-AREAS and T0-REVIEW-STATS-AREAS), and review text in a pull request (issue 629)"
  - "a reviewer bench run in the DoD: the bench calls models, and a comparison before and after is the owner's option"
hygiene: "The owner's request of 2026-12-01: the review reports by the seven areas of the pull request template. RED first: the three new tests and the changed version assertions and titles, committed before the text. Both `REVIEW.md` copies, both agent copies and both configs change in one commit each pair, so no test sees one copy ahead of the other. Other open cards allow `docs/OPERATIONS.md` (T0-REVIEW-POOL-LIMIT, T0-PR-TEMPLATE): read every line number again at PREPARE. The text of every formal and pre-review prompt changes, since both carry `REVIEW.md`. Before this card merges, finish or recover every formal review reservation of the other runs, and start no formal review of another card until the main checkout holds the merge: a request keeps its own key across the version move (`src/loop/card-runner.ts:2886` reads the reservation's version), but a decision recovered afterwards is recorded with the configured version (`:3032`), so a version 8 review recovered after the merge would be recorded as version 9 beside its old policy hash."
doc_sync: "docs/OPERATIONS.md lines 493 and 608"
---

# T0-REVIEW-AREAS

## Deliverable
The owner's request of 2026-12-01. The pull request template (card T0-PR-TEMPLATE) gives the author seven review areas as labelled lines. This card gives the reviewer the same seven areas: `REVIEW.md` names them, says which dimensions report under each, and gains the two dimensions that no area had, performance with resource lifetime and state recovery. The verdict document and the reason format do not change: a block reason already names its dimension, so its area follows from the number.

Why this form. `VERDICT_SCHEMA` is frozen for the Codex reviewer, so the verdict takes no member for an area. A statement that an area was checked is not asked: it proves nothing, it lengthens every verdict line, and one study of review prompts (arXiv 2603.00539) found more misjudgements where the prompt asked for more explanation.

The card runs started since 2026-11-01 hold 710 formal findings, as counted on 2026-12-01, and each opens with a dimension number. They fall under the seven areas as follows: security and data privacy 93, code quality and maintainability 0, architecture and system design 56, testing and verification 156, performance and scalability 0, reliability and observability 127, PR hygiene and documentation (including scope) 278, of which 260 are dimension 14, scope fidelity.

## Exact text
Texts A to E are the indented blocks below with the four-space indent removed.

### Text A, the section
    ## Review areas
    The three passes together cover seven areas. An area is a reporting group: it changes no rule of a dimension, and each dimension reports under one area. Report a defect once, under the dimension it breaks.
    - Security and data privacy: dimension 2.
    - Code quality and maintainability: dimensions 8 and 16.
    - Architecture and system design, separation and backward compatibility included: dimensions 3, 13 and 15.
    - Testing and verification: dimensions 6 and 11.
    - Performance and scalability: dimension 18.
    - Reliability and observability, supported concurrent runs and interrupted operations included: dimensions 9, 10, 12, 17 and 19.
    - PR hygiene and documentation (including scope): dimensions 1, 4, 5, 7 and 14.

The areas are bullets and carry no number, so that a reason never opens with the number of an area.

### Text B, the two dimensions
    18. Performance and resource lifetime: growth of work or memory that causes a demonstrated failure or timeout on a normal-run input; unintended retention of a process, lock, file handle or temporary file beyond its intended lifetime that causes a named normal-run failure. A slower path with no failure is a `[suggestion]`, unless the card's requirements or `forbid:` name it; Security findings and the Report scripts section keep their rules.
    19. State recovery: a reachable interruption or failed partial write that leaves persisted state inconsistent or unrecoverable. Name the failed recovery path and its consequence, considering restoration and forward completion. Dimension 13 covers data design and migration compatibility.

### Text C, the Bugs line
    - Bugs: logic errors, broken edge cases, subtle regressions, failures under supported concurrent runs and interrupted operations.

### Text D, line 16 of both reviewer agents
       sound; every REVIEW.md dimension other than 1, 6 and 14).

The line keeps the three-space indent of main before `sound`.

### Text E, the first clause of the history
    (card T0-REVIEW-AREAS added the review areas section and dimensions 18 and 19;

## After the merge
A field check, not a gate. After 15 card runs have a first formal decision under `REVIEW.md@9`, inspect `.aidlc/cards/*/*.json` read-only. Include every run attempted from the first sampled run's start through that checkpoint, including stopped and undecided runs. Report attempted and decided counts, first-decision pass rate, stops, and dimension-18/19 findings with their responses. Use `aidlc review stats` for supplementary area totals. Baseline, card runs started from 2026-11-25 to 2026-12-01: 93 started, 92 with a decided formal review, 52 first decisions passed (56.5%), 156 formal findings (1.70 a run), no run on STOP. Where most findings of dimension 18 or 19 are answered wrong, intentional or not worth fixing, the owner makes that dimension advisory in a later card.

The reviewer bench stays the owner's option (`docs/OPERATIONS.md`, Reviewer bench). The cheapest comparison `aidlc review bench compare` can call conclusive is one confirmed clean case with `--trials 3` before and after, 6 formal reviews; the 40 confirmed cases of `evals/review/clean/` cost 240. Use `--rounds 1`, identical case IDs and unchanged reviewer settings and lessons. The 40 cases are marked confirmed from prior passing reviews; no person checked them. Independently validate the selected clean examples. That set shows blocks of code that earlier reviews passed; read each new block to see whether it is on dimension 18 or 19.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary
### What
`REVIEW.md` names seven review areas and the dimensions that report under each. It gains dimension 18 and dimension 19. The review policy version moves from 8 to 9.

### Why / Intent
The owner asked on 2026-12-01 that the review report by the seven areas of the pull request template. No area had a dimension for performance or for state recovery.

### How / Behaviour
Both `REVIEW.md` copies get a `## Review areas` section and two new dimension lines. The Bugs pass line adds failures under supported concurrent runs and interrupted operations. Both reviewer agents give the `standards` axis every dimension other than 1, 6 and 14.

### System impact
Every R2 and R3 prompt carries the new `REVIEW.md` text. A pass recorded under policy version 8 stays valid for its candidate only. The verdict schema does not change.

### Security
The change adds no code, input or credential. Dimension 2 keeps its rule.

### Tests and review
Three new tests in `tests/surface/templates.test.ts` check the section, the dimensions, the Bugs line and the agent line. The version assertions and titles move to version 9. R3 reviews the candidate.

### Risk
Reviewers can raise new findings on dimensions 18 and 19. A later card can make either dimension advisory.

### Ownership
The aidlc loop owns `REVIEW.md` and the reviewer agents. The owner decides on later changes to the dimensions.

### Docs
`docs/OPERATIONS.md` names the areas and the new version. The fragment `changelog.d/T0-REVIEW-AREAS.md` records the change.

## Attempt evidence
Attempt 1, base 8a25ff0d.

RED commit 697748e2 (tests only, before any text change): `node --test tests/surface/templates.test.ts`, exit 1:
```
# tests 94
# pass 84
# fail 10
# skipped 0
# duration_ms 494.7754
```
Failures: the three new tests (`templates\REVIEW.md: the review areas section`, `templates\REVIEW.md: dimensions 18 and 19 and the Bugs line`, the reviewer line 16 assertion) and the seven version checks (configs at `REVIEW.md@8`, the OPERATIONS sentence, the HISTORY clauses, the title check).

DoD on the candidate (`npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/config.test.ts tests/surface/agent-text-audit.test.ts tests/surface/pre-review.test.ts tests/surface/changelog-fragments.test.ts`), exit 0. typecheck clean; check:tree:
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 3184.4316
```
The five DoD test files together:
```
# tests 232
# pass 232
# fail 0
# skipped 0
# duration_ms 3652.6856
```
Per file:
```
== tests/surface/templates.test.ts
# tests 94
# pass 94
# fail 0
# skipped 0
# duration_ms 553.3847
== tests/surface/config.test.ts
# tests 52
# pass 52
# fail 0
# skipped 0
# duration_ms 3097.653
== tests/surface/agent-text-audit.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 249.1981
== tests/surface/pre-review.test.ts
# tests 76
# pass 76
# fail 0
# skipped 0
# duration_ms 1799.2359
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1246.8725
== tests/surface/mirror.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 377.2194
== tests/surface/prose.test.ts
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 450.6076
```
Every test file that reads `REVIEW.md`, `reviewPolicyVersion` or `reviewer.md` (`git grep -l` over tests/), one run:
```
# tests 804
# pass 799
# fail 0
# skipped 5
```

`git diff --numstat 8a25ff0d -- . ':!specs/tasks/T0-REVIEW-AREAS.md'`:
```
1	1	.claude/agents/reviewer.md
13	1	REVIEW.md
1	1	aidlc.config.json
1	0	changelog.d/T0-REVIEW-AREAS.md
3	1	docs/OPERATIONS.md
13	1	templates/REVIEW.md
1	1	templates/aidlc.config.json
1	1	templates/claude/agents/reviewer.md
75	13	tests/surface/templates.test.ts
 9 files changed, 109 insertions(+), 20 deletions(-)
```
129 changed lines against the budget of 160.

Sweep after the change: `git grep -n -F 'REVIEW.md@8' -- tests docs src templates .claude aidlc.config.json` gives docs/OPERATIONS.md:493 (the history clause of T0-REVIEW-REPORT-SCRIPTS), docs/reliability/arms.md:127 (dated record) and tests/surface/templates.test.ts:825 (that HISTORY clause). `git grep -n -F 'dimensions 7-17'` outside specs/ and changelog.d/ gives only the new test's title and assertion.

Guard sweep. The change adds no code guard: it is policy text, agent text, config and docs. The checks of the new tests were each loosened against the files:
- `templates/claude/agents/reviewer.md` line 16 changed to `other than 1 and 6)`: acceptance 5 test, `# pass 0`, `# fail 1`; restored.
- `templates/REVIEW.md` area line changed to `Performance and scalability: dimension 19.`: acceptance 1 test, `# pass 0`, `# fail 1`; restored.
- In the tests themselves: removing each of the nine section lines, moving the section before `## Do not report`, removing each dimension line, and the Bugs line of main each fail (assertions run green above).

| Item | Proof | Result |
|---|---|---|
| 1 | templates.test.ts `acceptance 1: both copies hold the review areas section...` | pass (RED at 697748e2) |
| 2 | templates.test.ts `acceptance 2: both copies hold dimensions 18 and 19...` | pass (RED at 697748e2) |
| 3 | `git diff --numstat 8a25ff0d -- REVIEW.md` = `13 1`; mirror.test.ts 11/11 unchanged | pass |
| 4 | templates.test.ts version assertions, titles, sentence checks and HISTORY; title check | pass (RED at 697748e2) |
| 5 | templates.test.ts `acceptance 5: both reviewer agent copies...` | pass (RED at 697748e2) |
| 6 | config 52/52, agent-text-audit 6/6, pre-review 76/76, prose 21/21, no line changed | pass |
| 7 | OPERATIONS.md Review areas paragraph after Report scripts; changelog.d/T0-REVIEW-AREAS.md | reviewer-verified |
| 8 | `npm run typecheck` clean; `npm run check:tree` 102/102 | pass |
