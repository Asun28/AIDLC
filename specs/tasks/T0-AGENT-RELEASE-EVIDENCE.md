---
id: T0-AGENT-RELEASE-EVIDENCE
title: "`evals/README.md` and `docs/OPERATIONS.md` give the release evidence procedure for a change to `.claude/**`, CLAUDE.md or REVIEW.md: one authorized variant run of the agent cases with 3 trials, a fixed record line, and the states `passed`, `failed`, `inconclusive` and `absent`, with no gate (issue 1111)"
status: todo
branch: T0-AGENT-RELEASE-EVIDENCE
worktree: D:\wt\AIDLC\T0-AGENT-RELEASE-EVIDENCE
allow_paths:
  - evals/README.md
  - templates/evals/README.md
  - docs/OPERATIONS.md
  - tests/surface/command-lines.test.ts
  - changelog.d/T0-AGENT-RELEASE-EVIDENCE.md
  - specs/tasks/T0-AGENT-RELEASE-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/command-lines.test.ts tests/surface/review-bench.test.ts tests/surface/ops-archive-inventory.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `evals/README.md` and the Evals section of `docs/OPERATIONS.md` shall each state (a) a release holding a change to `.claude/**`, CLAUDE.md or REVIEW.md; (b) a run from a checkout of the release candidate; (c) the previous release's commit as `<base>`; (d) `aidlc evals run --dir evals/agent --provider claude-code --variant <base> --trials 3 --json`.
  - R2. Both texts shall state that the run happens only where the owner authorized the model account and its allowance, never in a CI job that a pull request starts, and that no such job gets a model credential.
  - R3. Both texts shall state (a) that the exit code is not the result; (b) that the reader reads `verdict` in the saved report; (c) that a run stopped at a failed checkout exits 1 and still writes its report.
  - R4. Both texts shall give the record line `agent evidence <passed|failed|inconclusive|absent>: ...` for the release's pull request body, with the fields `candidate`, `base`, `cases`, `provider`, `model`, `results` and `artifacts`, in that order.
  - R5. Both texts shall map the states: (a) `passed` for `better` or `no-measurable-difference`; (b) `failed` for `worse`; (c) `inconclusive` for `inconclusive`; (d) `absent` when no report exists.
  - R6. Both texts shall state (a) that `<runs>` is the sum of a side's per-case `trials`; (b) that the report names no provider or model; (c) that no program reads the record.
  - R7. The Evals section of `docs/OPERATIONS.md` shall state (a) this card; (b) the owner's authority on issue 1111: the existing Claude Code account within its current allowance, no purchase, no overage; (c) that a quota hold stops the run as `inconclusive`.
  - R8. `templates/evals/README.md` shall stay byte-identical to `evals/README.md`.
  - R9. The lines that the card adds to `docs/OPERATIONS.md` shall hold no match of the search regex that `docs/archive/operations-inventory.md` quotes.
  - R10. `changelog.d/T0-AGENT-RELEASE-EVIDENCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test `T0-AGENT-RELEASE-EVIDENCE acceptance 1` of `tests/surface/command-lines.test.ts` passes. In both texts it finds the R1 (d) command, and it parses the record line into the four states and the seven fields in R4 order. [R1] [R4] [dod arm 2]
  - 2. RED on the base with the test change alone: the new test fails at `evals/README.md: the command`, not at module load, and the other 12 tests of the file pass. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R1] [R4]
  - 3. `T1-EVALS-NO-KEY acceptance 2` passes unchanged, so the template README equals the README. [R8] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line of it changed. `T1-REVIEW-BENCH acceptance 9` still finds its README sentence whole. `tests/surface/ops-archive-inventory.test.ts` still finds the Evals section on its `No candidate:` line. [R8] [R9] [dod arm 2]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R4] [R8]
  - 6. Attempt evidence holds the output of a script that counts matches of the R9 regex in the lines the card adds to `docs/OPERATIONS.md`: 0. [R9]
  - 7. Reviewer-verified against the diff: R1 (a) to (c), R2, R3, R5, R6 and R7 hold in the texts they name. The lane runs no model-backed eval. No file outside `allow_paths` changes. [R1] [R2] [R3] [R5] [R6] [R7]
  - 8. The fragment meets R10, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-SETUP]
budget: 58
tdd: true
sweep: "Base 31135c8f. `node bin/aidlc.js cards impact T0-AGENT-RELEASE-EVIDENCE --worktree` (impact.txt) lists four readers of `evals/README.md`: command-lines, init-ci-dependency, review-bench and text-inventory. command-lines T1-EVALS-NO-KEY acceptance 2 keeps the two READMEs equal; T1-REVIEW-BENCH acceptance 9 needs one README sentence whole. bench.test.ts and fault-points.test.ts read the `## Evals` heading only; prose.test.ts caps Sessions only. The `--json` report holds `variant.head`, `variant.commit`, `cases[].id`, the figures and `verdict`, and no provider or model (`EvalTrialsReport`, src/evals/runner.ts:462). A variant run writes its report, then exits 1 when a checkout failed and 0 otherwise (src/cli/main.ts:1854-1855). `--json` is a program flag (src/cli/main.ts:335, :384). T1-EVALS-NO-KEY acceptance 1 keeps `.github/workflows/agent-evals.yml` free of credentials."
forbid:
  - network
  - credentials
  - "a model-backed run of any eval suite, or any spend of the model allowance: the card documents the procedure only"
  - "a change to `.github/`, `templates/github/`, `src/` or `evals/agent/`"
non_goals:
  - "an automated release gate, a CI job or a loop step that reads the record"
  - "a record file, a schema or a command that writes the record"
  - "a run of the procedure: the next release that holds such a change runs it"
  - "the keep practice of the variant run for one change, which stays as written"
  - "docs/ARCHITECTURE.md: the card changes no loop module"
  - "a check that the record's model is the model the CLI used: the report names no model"
hygiene: "Prototype on 31135c8f: 48 changed lines outside the card file (evals/README.md 17, templates/evals/README.md 17, docs/OPERATIONS.md 2, the test 11, the fragment 1). Budget 58 is about 120% of 48."
---

# T0-AGENT-RELEASE-EVIDENCE

Issue: 1111

## Deliverable
`evals/README.md` and `docs/OPERATIONS.md` give one procedure for the agent evidence of a release. It applies to a release that holds a change to `.claude/**`, CLAUDE.md or REVIEW.md. It names the run, where it may run, how to read its result, the record line and four states. No program reads the record.

## Decision
Codex's solution is the decision: `_local/orch-2026-12-19/solutions/answer-A1.txt`, section `### #1111`, conditional card T0-AGENT-RELEASE-EVIDENCE, 60 to 90 lines. The owner accepted it in the session of 2026-12-20 at about 07:00Z. The owner's comment on issue 1111 of 2026-12-20T07:05:38Z records it, and it is this card's authority. Model-backed evidence for an agent-behaviour change runs on the existing account within its current allowance. It takes no purchase and no overage, and it stops on quota. The card documents the procedure. It runs no model-backed suite and spends no allowance.

## Design
The evidence run is the existing variant run on `evals/agent` with 3 trials. It runs from a checkout of the release candidate, with the commit of the previous release as `<base>`. The exit code does not give the result. A run exits 0 for any verdict, and a run that stops at a failed checkout writes its report and exits 1. So the person reads `verdict` in the saved `--json` report.

The record is one line in the release's pull request body:
`agent evidence <passed|failed|inconclusive|absent>: candidate <commit>; base <commit>; cases <ids>; provider <name>; model <id>; results <verdict>, HEAD <passed>/<runs>, base <passed>/<runs>; artifacts <paths>`.
The fields follow the owner's list. The report holds the commits, the case ids and the results. It names no provider or model, so the person records them by hand. `<runs>` is the sum of a side's per-case `trials`, since `total.head.trials` counts trials, not case runs.

`better` and `no-measurable-difference` give `passed`, as the keep practice reads them. `worse` gives `failed`. `inconclusive` gives `inconclusive`. A quota hold, a model error and a failed checkout each give that verdict. A run with no report gives `absent`.

The README text is generic, because `aidlc init` installs `templates/evals/README.md`. The OPERATIONS paragraph adds this repository's authority and the quota stop.

The test pins the interface: the command and the record line, its states and its fields. The prose statements are reviewer-verified (acceptance 7).

## RED
The test reads only `evals/README.md` and `docs/OPERATIONS.md`, which exist on the base. No stand-in is needed. On 31135c8f the new test fails at `evals/README.md: the command`, and the other 12 tests of the file pass.

## Mutants
Each is applied alone. A README mutant changes both copies, except M8.

| Id | Change | Fails |
|---|---|---|
| M1 | README: the command with `--trials 1` | new test, README command |
| M2 | README: the record without `absent` | new test, README record states |
| M3 | README: the record without `model <id>` | new test, README record fields |
| M4 | README: `results` renamed `verdict` in the record | new test, README record fields |
| M5 | OPERATIONS: `failed` and `inconclusive` merged in the record | new test, OPERATIONS record states |
| M6 | OPERATIONS: the record without `artifacts <paths>` | new test, OPERATIONS record fields |
| M7 | OPERATIONS: the paragraph moved under `## Fault-point check` | new test, OPERATIONS command |
| M8 | `evals/README.md` changed, the template left | T1-EVALS-NO-KEY acceptance 2 |

## Order with other cards
This card depends on T0-OPS-ARCHIVE-SETUP, the last registered card of the issue 1342 series that changes `docs/OPERATIONS.md`. The series plans T0-OPS-ARCHIVE-HOOKS, -REMAINDER and -VERIFY, which are not registered. QUOTA and SETUP change the lines before `## Setup`, the Setup section and the Pre-review (R2) section. This card adds one paragraph at the end of the Evals section. The inventory lists Evals on its `No candidate:` line, so no archive card moves it. R9 keeps it a section with no candidate. The four series prototypes and this card apply in that order on 31135c8f with no conflict, and the inventory test passes (series.txt).

The order is a choice, not a line conflict. Before the series, the card would need T0-OPS-ARCHIVE-INVENTORY, a registered card, to name it in `depends_on`. Without that, its order against the inventory's baseline is a race. After T0-OPS-ARCHIVE-SETUP the order is fixed with no change to a registered card. QUOTA and SETUP measure the guide on their own base and candidate, so a later paragraph changes none of their evidence. The unregistered series cards should list this card's paragraph as a change after the baseline.

`aidlc cards impact` names five more registered cards for `docs/OPERATIONS.md`. T0-RECOVERY-AUTH-EXAMPLE changes the Standalone release section. T0-SCOPE-STOP-RESUME-GUIDANCE changes the STOP reasons table. T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON change the Formal review (R3) and Review panel sections. None changes the Evals section.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 48 lines outside this file, which leaves 51 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/command-lines.test.ts tests/surface/review-bench.test.ts tests/surface/ops-archive-inventory.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 3, 4 and 8 pass; on 31135c8f the new test fails at `evals/README.md: the command`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1111/`, on 31135c8f: `red.txt`, `red-test.diff`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M8, run by `mutants.mjs`), `hits.txt` (run by `hits.mjs`), `series.txt` (this card on the four series prototypes), `readers.txt`, `impact.txt`, `validate.txt`, `numstat.txt` and `proto.diff`. Codex card agreement: `answer-1.txt` (NOT YET) and `answer-2.txt` (AGREE). `ops-archive-inventory.test.ts` does not exist on 31135c8f, so `dod.txt` runs the DoD without it, and `series.txt` runs it.

## PR summary
### What
`evals/README.md` and the Evals section of `docs/OPERATIONS.md` give the agent evidence procedure for a release. It applies to a release that holds a change to `.claude/**`, CLAUDE.md or REVIEW.md.
### Why / Intent
Issue 1111 asks for model-backed evidence of an agent-behaviour change. The owner set the account and the allowance on that issue.
### How / Behaviour
The text names one variant run with 3 trials, where it may run and how to read `verdict`. It gives one record line with four states. No program reads the record.
### System impact
Documentation and one test only. No file under `src/` changes.
### Security
The text forbids a model credential in a CI job that a pull request starts. No secret changes.
### Tests and review
A new test finds the command and parses the record line in both texts. Eight mutants each fail a named test.
### Risk
Low. The change adds text and runs no eval.
### Ownership
The aidlc maintainers own the evals README and the guide.
### Docs
`evals/README.md`, `templates/evals/README.md`, `docs/OPERATIONS.md` and the changelog fragment.

## Attempt evidence
RED 2e3a02ed, test file only (`_local/lanes/T0-AGENT-RELEASE-EVIDENCE/red.txt`, typecheck exit 0, pass 12, fail 1):
- `not ok 13 - T0-AGENT-RELEASE-EVIDENCE acceptance 1: the evals README and the OPERATIONS Evals section give the release evidence command and its record line [R1] [R4]`: `error: 'evals/README.md: the command'`

| Item | Proof | Result |
|---|---|---|
| 1, 3, 4, 8 | DoD: command-lines, review-bench, ops-archive-inventory, changelog-fragments tests | exit 0; 481 tests, 481 pass, 0 fail |
| 2 | RED list above | 1 test fails at the named assertion, 12 pass |
| 5 | `mutants.mjs` on the candidate (`mutants.txt`) | M1 to M8 each fail the named test, survivors 0 |
| 6 | `hits.mjs` against origin/main (`hits.txt`) | `docs/OPERATIONS.md: added lines 2; inventory regex hits 0` |
| 7 | Reviewer reads the diff; the lane ran no model-backed eval | for R3 |
| 9 | `npm run typecheck` (check:tree included) | exit 0 |

Guard sweep: the new test adds a command check (M1, M7 fail it), a states check (M2, M5) and a fields check (M3, M4, M6). M8 fails T1-EVALS-NO-KEY acceptance 2.
