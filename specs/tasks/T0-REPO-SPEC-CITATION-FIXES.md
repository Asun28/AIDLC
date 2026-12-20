---
id: T0-REPO-SPEC-CITATION-FIXES
title: "`specs/orchestrator.md`, `specs/review-coverage.md` and `specs/pstack-study.md` pass the id and citation rules of `aidlc spec validate` (issue 1322)"
status: todo
branch: T0-REPO-SPEC-CITATION-FIXES
worktree: D:\wt\AIDLC\T0-REPO-SPEC-CITATION-FIXES
allow_paths:
  - specs/orchestrator.md
  - specs/review-coverage.md
  - specs/pstack-study.md
  - tests/surface/repository-specs.test.ts
  - specs/tasks/T0-REPO-SPEC-CITATION-FIXES.md
dod_command: npm run typecheck && node --test tests/surface/repository-specs.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The file `specs/orchestrator.md` shall declare the `aidlc orch bind` refusal as spec R41 and the `aidlc orch agree` `--metrics` line as spec R42, each once.
  - R2. The file `specs/orchestrator.md` shall keep every line other than the `--metrics` declaration unchanged, so acceptance item 10 and the Design text still cite spec R41.
  - R3. Acceptance item 8 of `specs/review-coverage.md` shall keep its text and end with the citations `[R1] [R2] [R4] [R8] [R9] [R11] [R12]`.
  - R4. The Non-goals of `specs/pstack-study.md` shall state that spec R6, spec R7 and acceptance item 3 were dropped on 2026-11-08 with card T1-VERDICT-PATCH-ID in goal revision 1, with the reason the section gives.
  - R5. The Requirements and Acceptance sections of `specs/pstack-study.md` shall hold no line for spec R6, spec R7 or acceptance item 3, and keep every other line unchanged.
  - R6. WHEN `parseSpec` reads one of the three specs, the function shall report no repeated requirement id, no acceptance item without a citation and no citation of an undeclared id.
  - R7. WHEN `aidlc spec validate` runs on one of the three specs, the command shall report the problems of the base less the ones R6 names.
acceptance:
  - 1. `tests/surface/repository-specs.test.ts`, the three tests `T0-REPO-SPEC-CITATION-FIXES acceptance 1: specs/<name>.md`: `parseSpec` reports no problem of the three classes of R6 for that spec. Each is RED on the base. [R6] [dod arm 2]
  - 2. Same file, test `T0-REPO-SPEC-CITATION-FIXES acceptance 2`: the requirement that holds the `aidlc orch bind` refusal has id R41, and the one that holds `--metrics` has id R42. RED on the base. [R1] [dod arm 2]
  - 3. Reviewer-verified against the diff: the orchestrator diff changes only the id of the `--metrics` declaration. [R2]
  - 4. Reviewer-verified against the diff: the review-coverage diff only appends the seven citations to item 8. [R3]
  - 5. Reviewer-verified against the diff: pstack-study loses the two dropped notes, and its Non-goals item meets R4. [R4] [R5]
  - 6. Attempt evidence: per spec, the `aidlc spec validate` problems on the candidate are those on the lane's base less the R6 ones. [R7]
  - 7. Attempt evidence: each mutant of the Mutants table, applied alone, gives the result the table names. [R1] [R2] [R3] [R5] [R6]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-ACCEPTANCE-CITATIONS
budget: 45
tdd: true
diagnosis:
  root_cause: "The three specs predate the id and citation rules of issues 1310 and 1311. Card T0-ORCH-AGREE-METRICS doc_sync (f4ad480e) added its requirement as R41, which already named the bind refusal. Review-coverage item 8 (69bfed0e) lists documentation work with no citation. The pstack-study revision of 2026-11-08 (05db3eb6) left notes for the dropped R6, R7 and item 3 in the sections the validator reads."
  same_class: "On the base 14 of the 34 top-level specs fail `parseSpec`; 11 others fail on legacy rules (two `shall`, EARS form and the like). Card T0-REPO-SPEC-VALIDATION baselines them; this card repairs only the three problems issue 1322 names."
sweep: "On 7c3f911d `git grep -n R41` finds specs/orchestrator.md:45 (bind refusal), :62 (metrics), :86 (Design, bind) and :148 (item 10, bind), plans/orchestrator.md:14, :91 and :94, five T1-ORCH-* cards and src/state/orch-ledger.ts:73. Each names the bind refusal and keeps R41. The metrics text in docs/OPERATIONS.md:1149, changelog.d/T0-ORCH-AGREE-METRICS.md and its card names no requirement id. No registered card holds a path of this card."
forbid:
  - network
  - "a change under `src/`: the validator rules stay as they are"
non_goals:
  - "the other problems of the two specs that still fail: orchestrator R19 and pstack-study R5, R8 and R10 stay; card T0-REPO-SPEC-VALIDATION baselines them and does not repair them"
  - "the 11 other specs that fail `parseSpec` on the base, and a check of every spec in a test or CI job: card T0-REPO-SPEC-VALIDATION adds the check with a baseline of those legacy problems"
  - "an acceptance item that cites spec R42: an uncited requirement passes, and no item checks it today"
  - "restoring spec R6 or R7 of pstack-study: the decision of 2026-11-08 stands"
hygiene: "Prototype on 7c3f911d plus the src part of the T0-SPEC-ACCEPTANCE-CITATIONS prototype: 36 changed lines (orchestrator 2, pstack-study 10, review-coverage 2, test 22). Budget 45 is 125% of 36. Evidence: _local/orch-2026-12-19/issue-1322/."
doc_sync: "None. No command, flag, template or aidlc behaviour changes, so the card adds no changelog fragment. specs/README.md:7-8 already says acceptance items cite `[R<n>]`."
---

# T0-REPO-SPEC-CITATION-FIXES

Issue: 1322

## Deliverable
Three repository specs no longer report a repeated requirement id or an uncited acceptance item in `aidlc spec validate`. Their other problems stay.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1322 is a new issue under that delegation. Codex's solution is the decision: class READY, two cards. This card is the first, forecast 50-70 lines. It renames the metrics declaration to the unused R42 and keeps R41 for the bind refusal. It appends `[R1] [R2] [R4] [R8] [R9] [R11] [R12]` to review-coverage item 8. It moves the dropped pstack-study notes into Non-goals with their date and reason. It invents no citation and restores neither R6 nor R7. Card T0-REPO-SPEC-VALIDATION adds the check of every spec and runs after this card and the cards of issues 1312 to 1314. Codex found no owner question.

## Design
- `specs/orchestrator.md:62`: `- R41. WHEN --metrics` becomes `- R42. WHEN --metrics`. R42 is unused. Line 45 keeps R41.
- `specs/review-coverage.md:109`: item 8 ends with the seven citations.
- `specs/pstack-study.md`: line 19 (`R6, R7. Dropped ...`) and line 58 (`3. Dropped with R6 and R7.`) go. The Non-goals item on carrying an R3 pass across a base-sync merge names R6, R7, acceptance item 3, the card, the date and goal revision 1. Its reason text stays.
- `tests/surface/repository-specs.test.ts`: one test per spec filters the `parseSpec` problems to the three R6 classes and expects none. A second test maps the bind refusal to R41 and `--metrics` to R42.

## Diagnostics
`aidlc spec validate` problems in the draft. Base: 7c3f911d plus the T0-SPEC-ACCEPTANCE-CITATIONS prototype. Candidate: that base plus the prototype of this card.

| Spec | Base | Candidate |
|---|---|---|
| orchestrator.md | `requirement R41 is declared more than once`; `R19: expected exactly one "shall", found 2` | the R19 problem only |
| review-coverage.md | `acceptance item 8 cites no requirement; cite one as [R<n>]` | none: PASS, exit 0 |
| pstack-study.md | `acceptance item 3 cites no requirement; cite one as [R<n>]`; R5, R8 and R10 two `shall`; R10 no EARS pattern | R5, R8 and R10 two `shall`; R10 no EARS pattern |

Over the 34 top-level specs, 14 fail on the base and 13 on the candidate. No spec gains a problem. A card of issues 1312 to 1314 that merges first can add problems to the Base column. The lane then records its own base and candidate lists for acceptance 6.

## RED
The tests call `parseSpec` and read the three specs; both exist on the base. They import no new export and need no stand-in at load. On the base each of the four tests fails at its `deepEqual`. Acceptance 1 names the targeted problem of its spec. Acceptance 2 shows R41 where R42 is expected. The draft ran on 7c3f911d plus the T0-SPEC-ACCEPTANCE-CITATIONS prototype. That prototype is a stand-in for the merged card; the lane's base holds the merged card. IF the RED on the lane's base does not name each targeted problem THEN the lane stops and reports.

## Mutants

| Id | Change | Result |
|---|---|---|
| M1 | metrics declaration back to R41 | fails acceptance 1 (orchestrator) and acceptance 2 |
| M2 | ids swapped: bind refusal R42, metrics R41 | fails acceptance 2 |
| M3 | item 8 citations removed | fails acceptance 1 (review-coverage) |
| M4 | item 8 cites an undeclared R13 instead | fails acceptance 1 (review-coverage) |
| M5 | pstack-study note 3 restored | fails acceptance 1 (pstack-study) |
| M6 | note 3 restored citing R6 and R7 | fails acceptance 1 (pstack-study) |
| M7 | orchestrator item 10 cites R42 for R41 | passes every test; acceptance 3 covers it |

## Order with other cards
The base is main after T0-SPEC-ACCEPTANCE-CITATIONS merges. The cards of issues 1312 to 1314 change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts`. This card shares no file with them. Its test reads only the three R6 problem texts, so a new rule changes its result only if a new problem text holds one of them. Card T0-REPO-SPEC-VALIDATION runs after this card. It adds its check of every spec to `tests/surface/repository-specs.test.ts`.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 36 lines, which leaves 63 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/repository-specs.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 8 pass; on the base the four tests of items 1 and 2 fail at their `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1322/`, on 7c3f911d plus the src part of `issue-1311/proto.diff`: `before.txt` and `after.txt` (CLI output), `three-before.txt`, `three-after.txt`, `corpus-before.txt` and `corpus-after.txt` (by `diag.ts`), `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `validate.txt` and `proto.diff`.

## PR summary
### What
Three repository specs no longer report a repeated requirement id or an uncited acceptance item in `aidlc spec validate`. Their other problems stay.
### Why / Intent
Issue 1322: the specs predate the id and citation rules of issues 1310 and 1311. The change invents no citation and restores neither pstack-study R6 nor R7.
### How / Behaviour
Orchestrator: the `--metrics` declaration takes the unused id R42, and R41 keeps the bind refusal. Review-coverage item 8 cites its requirements. Pstack-study moves its dropped notes into Non-goals with the date and reason.
### System impact
Only spec text and one test change.
CLI/API/state compatibility: Not applicable: no code, command or stored record changes.
Performance and resource lifetime: Not applicable: no code changes.
Concurrency and locking: Not applicable: no code changes.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the test reads three repository files.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/repository-specs.test.ts` checks the three specs with `parseSpec` and maps R41 and R42 in the orchestrator spec.
Failure cases: mutants M1-M6 each fail a test; M7 passes by design, and the reviewer checks it.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: spec text only.
Failure and detection: a wrong id or citation shows as a failing test in this file.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-REPO-SPEC-CITATION-FIXES, goal g-20261220221905-e39547, issue 1322.
### Docs
Not applicable: no command, flag or behaviour changes.

## Attempt evidence
RED on e27b9db9 (test only, base 06a05925): the four tests fail at `deepEqual`, each naming its targeted problem, not at load.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 8 | the DoD: typecheck clean, 4 tests, 4 pass, 0 fail | pass |
| 3, 4, 5 | reviewer against the diff | R3 |
| 6 | `spec validate`, base to candidate: orchestrator loses the R41 repeat; review-coverage loses item 8 and passes; pstack-study loses item 3 | pass |
| 7 | M1-M6 fail the tests the table names; M7 passes, as the table names | pass |

Guard sweep: the filter regex of acceptance 1 has three alternatives; dropping each alone lets M1, M3 or M4 respectively pass that spec's test.
