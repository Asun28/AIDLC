---
id: T0-REPO-SPEC-VALIDATION
title: "The test suite and the docs workflow fail when a top-level spec gains or loses an `aidlc spec validate` problem against a reviewed baseline (issue 1322)"
status: todo
branch: T0-REPO-SPEC-VALIDATION
worktree: D:\wt\AIDLC\T0-REPO-SPEC-VALIDATION
allow_paths:
  - tests/surface/repository-specs.test.ts
  - tests/surface/repository-specs-baseline.json
  - .github/workflows/docs-check.yml
  - package.json
  - tests/surface/check-tree.test.ts
  - changelog.d/T0-REPO-SPEC-VALIDATION.md
  - specs/tasks/T0-REPO-SPEC-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/repository-specs.test.ts tests/surface/ci-facts.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `T0-REPO-SPEC-VALIDATION acceptance 1` shall run `parseSpec` on each `.md` file directly under `specs/`, except `README.md` and `_SPEC-TEMPLATE.md`, in code-unit order of file name.
  - R2. IF that inventory holds no file, THEN the test shall fail with the message `specs/ holds no top-level spec`.
  - R3. WHEN a spec of the inventory has a problem that its entry in `tests/surface/repository-specs-baseline.json` does not list, the test shall fail and print the line `specs/<file>.md: <problem>`.
  - R4. WHEN the baseline lists a problem that its spec does not have, or holds an entry with no problem, the test shall fail and print the line `specs/<file>.md: <problem>`.
  - R5. The file `tests/surface/repository-specs-baseline.json` shall hold the Reviewed baseline block of this card, one line for each spec that has a problem.
  - R6. The `docs` job of `.github/workflows/docs-check.yml` shall run `node --test tests/surface/repository-specs.test.ts` in a step of its own.
  - R7. WHEN `ci.yml` runs on a pull request, its `npm test` step shall run the test of R1.
  - R8. The `check:tree` script of `package.json` and the `FILES` list of `tests/surface/check-tree.test.ts` shall name `tests/surface/repository-specs.test.ts`.
  - R9. `changelog.d/T0-REPO-SPEC-VALIDATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/repository-specs.test.ts`, test `T0-REPO-SPEC-VALIDATION acceptance 1`, passes. RED on the base with the stand-in baseline `{}`: it fails at its `deepEqual` and prints 49 `+` lines. [R1] [R3] [R5] [dod arm 2]
  - 2. Attempt evidence: the Baseline check on the lane's base passes, so the problems found there equal the Reviewed baseline. [R5]
  - 3. Attempt evidence: each row of the two Mutants tables, applied alone to the candidate, gives the result the row names. [R1] [R2] [R3] [R4]
  - 4. `tests/surface/ci-facts.test.ts` passes. Reviewer-verified against the diff: a new step of the `docs` job runs the test file. [R6] [dod arm 2]
  - 5. Reviewer-verified against the candidate: `ci.yml` runs `npm test` on `pull_request`, and the `test` script of `package.json` runs `tests/**/*.test.ts`. [R7]
  - 6. Reviewer-verified against the diff: the fragment meets R9. `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included, and `tests/surface/check-tree.test.ts` passes in it. [R8] [dod arm 1]
depends_on:
  - T0-SPEC-REQUIREMENT-LIST-FORMS
  - T0-REPO-SPEC-CITATION-FIXES
budget: 51
tdd: true
sweep: "On a80c979d `parseSpec` has one caller, `spec validate` (src/cli/main.ts:1230). `.github/workflows/docs-check.yml:34` runs the templates, prose and t1-plan tests and no spec check. `ci.yml` runs `npm test` (`tests/**/*.test.ts`) on pull requests and ignores `specs/**` on push. `tests/surface/ci-facts.test.ts` checks that each test file `docs-check.yml` names exists. No unmerged card other than T0-REPO-SPEC-CITATION-FIXES holds a path of this card. Four unmerged cards change `src/artifacts/spec.ts`; their prototypes add or remove no problem of a repository spec."
forbid:
  - network
  - "a change under `src/` or to a spec under `specs/`: the check records the problems and repairs none"
  - "a change to a workflow other than `docs-check.yml`"
non_goals:
  - "repairing the 49 problems of the 13 specs in the baseline: each repair is separate work and removes its lines from the baseline"
  - "specs under `specs/tasks/` or another subdirectory, and files under `intent/` or `plans/`: the check reads top-level specs only"
  - "a change to `aidlc spec validate` or a new command"
  - "a fixture test of the comparison: the Mutants tables prove it on the real specs"
hygiene: "Prototype on a80c979d plus the prototypes of issues 1312, 1313, 1314, 1326 (card 1) and 1322 (card 1), applied in that order with no conflict: 41 changed lines (test 19, baseline 15, workflow 3, package.json 2, check-tree test 1, fragment 1). Budget 51 is 124% of 41. Card round 1: Codex asked to sort full file names, not stems. Card round 2: Codex agreed. Evidence: _local/orch-2026-12-19/issue-1322/card2/."
doc_sync: "The changelog fragment, and the header comment of `docs-check.yml`, which names the new check. No doc lists the steps of `docs-check.yml` or the files of `check:tree`."
---

# T0-REPO-SPEC-VALIDATION

Issue: 1322 (part 2 of 2; T0-REPO-SPEC-CITATION-FIXES is part 1)

## Deliverable
A test checks every top-level repository spec against a reviewed baseline of its `parseSpec` problems. CI runs it on pull requests, and the docs workflow runs it on docs-only pushes.

## Decision
Under the owner's standing delegation of 2026-12-20 09:17Z, Codex's answer A9 is the decision for issue 1322: class READY, two cards. This card is the second, forecast 90-99 lines. A new spec has no baseline entry, so any problem in it fails. The legacy problems stay. Codex found no owner question. In card round 1 Codex agreed to the `check:tree` entry, which the card template asks for a test that pins documents any card can change.

## Design
- Inventory: each `.md` file directly under `specs/` except `README.md` and `_SPEC-TEMPLATE.md`, full names sorted. An empty inventory fails at an `assert.ok`.
- The test reads the baseline in its body. Found problems and baseline become sorted `specs/<file>.md: <problem>` lines, compared by one `deepEqual`. A `+` line is a problem the baseline lacks; a `-` line is a stale entry. An empty entry gives `specs/<file>.md: ` and fails.
- `.github/workflows/docs-check.yml` gains a last step that runs the test file and one header comment line. `check:tree` and the `FILES` list of `check-tree.test.ts` gain the file after `readme.test.ts`.

## Reviewed baseline
On the draft base 13 of the 34 inventory specs have 49 problems. The content of `tests/surface/repository-specs-baseline.json`:

```json
{
  "specs/init-no-node.md": ["missing front matter"],
  "specs/loop-evidence.md": ["R1: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R3: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/opus-5-5.md": ["R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R5: expected exactly one \"shall\", found 2"],
  "specs/orchestrator.md": ["R19: expected exactly one \"shall\", found 2"],
  "specs/pstack-study.md": ["R5: expected exactly one \"shall\", found 2","R8: expected exactly one \"shall\", found 2","R10: expected exactly one \"shall\", found 2","R10: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/reliability-baseline-2.md": ["R1: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R3: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R5: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/review-convergence.md": ["missing section \"## acceptance\"","no acceptance items","R8: expected exactly one \"shall\", found 2","R8: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R9: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/review-followups.md": ["R1: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/review-panel.md": ["R1: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R3: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R5: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R6: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R7: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/review-recall.md": ["missing section \"## acceptance\"","no acceptance items","R1: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R2: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R3: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R5: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R6: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R7: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R8: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R9: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)","R10: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"],
  "specs/review-ruling.md": ["missing section \"## requirements (ears)\"","missing section \"## design\"","missing section \"## acceptance\"","no EARS requirements (R<n>. ... shall ...)","no acceptance items"],
  "specs/second-r3-pass.md": ["missing front matter"],
  "specs/ste-writing.md": ["R4: does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)"]
}
```

## Baseline check
The lane runs it on its real base, before GREEN.
1. The RED regenerates the baseline: it prints one `+` line for each problem found on the base.
2. The lane writes the Reviewed baseline block byte for byte as the baseline file and runs the test. A pass means the found problems equal the reviewed ones.
3. IF the test fails with the Reviewed baseline THEN the lane stops and reports the `+` and `-` lines. It does not edit the baseline: a changed baseline needs a new review.

## RED
Stand-in: the baseline file holding `{}`. The test reads it in its body, so the module loads. On the base the new test fails at its `deepEqual` with 49 `+` lines (red.txt); the four T0-REPO-SPEC-CITATION-FIXES tests pass. The RED commit holds the test change and the stand-in.

## Mutants
Inputs: each row, applied alone to the candidate, gives the result named. Rows S1 to S3 are the three regressions of answer A9.

| Id | Input | Result |
|---|---|---|
| S1 | `specs/ste-writing.md` declares its R1 line twice | fails: `+ specs/ste-writing.md: requirement R1 is declared more than once` |
| S2 | `specs/ste-writing.md` gains `- 4. The docs build.` | fails: `+ specs/ste-writing.md: acceptance item 4 cites no requirement; cite one as [R<n>]` |
| S3 | new `specs/new-spec.md` holding `# New spec` | fails: `+ specs/new-spec.md: missing front matter` |
| S4 | `specs/init-no-node.md` deleted | fails: `- specs/init-no-node.md: missing front matter` |
| S5 | the orchestrator entry gains `R99: x` | fails: `- specs/orchestrator.md: R99: x` |
| S6 | the baseline gains `"specs/card-continuation.md": []` | fails: `- specs/card-continuation.md: ` |
| S7 | new `specs/new-valid.md`, a copy of `card-continuation.md` | passes |
| S8 | the `second-r3-pass.md` entry removed | fails: `+ specs/second-r3-pass.md: missing front matter` |
| S9 | every inventory spec deleted and the baseline `{}` | fails: `specs/ holds no top-level spec` |

Code mutants: each loosens the test and is run on the clean candidate and on S1 to S9. Each changes pass or fail on the inputs named.

| Id | Change | Killed by |
|---|---|---|
| C1 | `README.md` not excluded | clean, S7: `+ specs/README.md: missing front matter` |
| C2 | `_SPEC-TEMPLATE.md` not excluded | clean, S7: two `+ specs/_SPEC-TEMPLATE.md` lines |
| C3 | the inventory keeps `.mdx` files only | clean, S7: `specs/ holds no top-level spec` |
| C4 | the empty-inventory guard removed | S9 passes |
| C5 | the comparison reads spec paths only | S1, S2 and S5 pass |
| C6 | the comparison reports added problems only | S4, S5 and S6 pass |
| C7 | the comparison reports stale entries only | S1, S2, S3 and S8 pass |
| C8 | an empty entry gives no line | S6 passes |

## Order with other cards
The base is main after T0-SPEC-REQUIREMENT-LIST-FORMS and T0-REPO-SPEC-CITATION-FIXES merge. LIST-FORMS ends the chain of T0-SPEC-REQUIREMENT-SYNTAX, T0-SPEC-DESIGN-CONTENT and T0-SPEC-OPEN-MARKERS. Those four cards change `parseSpec`, and their allow_paths hold no baseline. Their prototypes add or remove no problem of a repository spec. T0-REPO-SPEC-CITATION-FIXES removes three problems and creates the test file. After this card, a card that changes `parseSpec` or a spec updates the baseline in the same change.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines, which leaves 58 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/repository-specs.test.ts tests/surface/ci-facts.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 4, 6 and 7 pass; on the base with the stand-in, acceptance 1 fails at its `deepEqual` with 49 `+` lines.

## Draft evidence
In `_local/orch-2026-12-19/issue-1322/card2/`, on a80c979d plus the prototypes `issue-1312/proto.diff`, `issue-1313/proto.diff`, `issue-1314/proto.diff`, `issue-1326/card1-proto.diff` and `issue-1322/proto.diff`: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `stack-vs-main.txt` (by `issue-1326/repo-specs.ts`), `gen-baseline.ts`, `validate.txt`, `impact.txt`, `numstat.txt` and `proto.diff`.

## Attempt evidence
RED 716f7f07: acceptance 1 fails at its `deepEqual` with 49 `+` lines; the four citation-fix tests pass. Guard sweep: C1-C8 of item 3.
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/repository-specs.test.ts` on 2995fc10 | pass, 5 of 5 |
| 2 | Reviewed baseline block written byte for byte on base d5b2d470; equals `spec validate` output there | pass |
| 3 | drafter `mutants.mjs` on 2995fc10: S1-S9 and C1-C8 | each row as named; all 8 code mutants killed |
| 4 | `node --test tests/surface/ci-facts.test.ts`; new last step of the `docs` job | pass |
| 5 | `ci.yml` `pull_request` runs `npm test`; `test` script runs `tests/**/*.test.ts` | reviewer |
| 6 | `node --test tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck`, `check:tree` included | pass, 481 of 481 |

## PR summary
### What
A new test compares the `spec validate` problems of each top-level spec with a reviewed baseline. CI and the docs workflow run it.
### Why / Intent
Issue 1322: spec problems grew with no check. Repairing all 49 legacy problems now was not taken; each repair is separate work.
### How / Behaviour
The test runs `parseSpec` on each `specs/*.md` except `README.md` and `_SPEC-TEMPLATE.md`. One `deepEqual` compares sorted `specs/<file>.md: <problem>` lines with `tests/surface/repository-specs-baseline.json`.
### System impact
CLI/API/state compatibility: Not applicable: only tests, a workflow step and a script list change.
Performance and resource lifetime: the test reads 34 small files once; it starts no process.
Concurrency and locking: Not applicable: the test only reads files.
### Security
Permissions and trust boundaries: Not applicable: no new runtime path.
Untrusted input: the test reads repository files only.
Secrets and personal data: none reach logs or records.
Dependency changes: none.
### Tests and review
`repository-specs.test.ts` gains acceptance 1. A `+` line is a new problem; a `-` line is a stale baseline entry.
Failure cases: the card's Mutants tables, nine inputs and eight code mutants, all give the named result.
Evidence and verification limits: the DoD passed on Windows, Node 22. CI runs the full suite.
### Risk
Low: test and workflow only.
Failure and detection: a spec change without a baseline change fails `npm test` with the changed lines.
Rollback and state recovery: revert the commit; no state remains.
### Ownership
Card T0-REPO-SPEC-VALIDATION, issue 1322 part 2 of 2.
### Docs
The changelog fragment and the header comment of `docs-check.yml`.
