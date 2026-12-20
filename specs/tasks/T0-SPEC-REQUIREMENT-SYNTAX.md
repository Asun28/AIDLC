---
id: T0-SPEC-REQUIREMENT-SYNTAX
title: "`aidlc spec validate` fails a spec whose requirement entry puts `:` or another mark in place of the `.` after its id (issue 1312)"
status: todo
branch: T0-SPEC-REQUIREMENT-SYNTAX
worktree: D:\wt\AIDLC\T0-SPEC-REQUIREMENT-SYNTAX
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-REQUIREMENT-SYNTAX.md
  - specs/tasks/T0-SPEC-REQUIREMENT-SYNTAX.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Requirements entry starts with `R<n>`, any spaces and one of `:`, `;`, `,`, `)`, `-`, an en dash or an em dash, the `parseSpec` function shall report `requirement R<n> is not declared: write "R<n>." before its text`.
  - R2. WHEN the mark of such an entry is followed by another `R<n>`, as in `R6, R7.` or `R1-R3.`, the `parseSpec` function shall report nothing for it.
  - R3. The `parseSpec` function shall read as an entry the first nonblank Requirements line, each line that starts with a `-` mark after any indent, each line with no indent, and no other line.
  - R4. WHEN a Requirements line holds `R<n>.` after its `-` mark, the `parseSpec` function shall classify it against the five EARS patterns, as on the base.
  - R5. `changelog.d/T0-SPEC-REQUIREMENT-SYNTAX.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-REQUIREMENT-SYNTAX acceptance 1`: each row of the Test cases table gets exactly its problems. RED on the base. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, test `T0-SPEC-REQUIREMENT-SYNTAX acceptance 2`: one requirement of each EARS pattern gets no problem and its pattern name; the base gives the same. [R4] [dod arm 2]
  - 3. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: the fragment meets R5. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-ACCEPTANCE-CITATIONS
budget: 45
tdd: true
diagnosis:
  root_cause: "`parseSpec` keeps only the Requirements lines that start with `R<n>.` after the `-` mark and drops every other line without a report (src/artifacts/spec.ts:60-63 on 4098683f). A mistyped `R2:` vanishes, and the empty-list check cannot see it while R1 is valid."
  same_class: "`parseSpec` strips only a `-` mark, so an entry at `*`, `+` or `1.` is dropped the same way; issue 1312 names the id mark only, so that is a follow-up issue. The card validator ignores a malformed requirement item too (src/artifacts/card.ts:176-179), but a citation of it is a blocking `[CARD-REQ-DANGLING]`."
sweep: "The cited lines spec.ts:60-69 hold on 4098683f; the file has not changed since c5a2d262. `parseSpec` has one caller, `spec validate` (src/cli/main.ts:1222). Over the 34 specs under specs/, this prototype adds no problem to the ones the 1309-1311 cards add. specs/pstack-study.md:19 holds `- R6, R7. Dropped`, which R2 keeps silent."
forbid:
  - network
  - "a change to the `R<n>.` declaration form or to `classifyEars`"
  - "a change to the Design check or the open-marker check: T0-SPEC-DESIGN-CONTENT and T0-SPEC-OPEN-MARKERS change those"
non_goals:
  - "an entry at a `*`, `+` or numbered mark: it is dropped without a report, as before"
  - "an id with only spaces after it, such as `R2 The service ...`: it reads as prose and is dropped, as before"
  - "a lowercase id such as `r2:`: it is dropped, as before"
  - "a requirement wrapped over two lines: each requirement stays one line, as before"
hygiene: "Prototype on 4098683f plus chain-1309-1311.diff: 35 changed lines (spec.ts 5, spec.test.ts 29, fragment 1). Budget 45 is 129% of 35. Evidence: _local/orch-2026-12-19/issue-1312/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/_TEMPLATE.md:14-18 already shows the `- R<n>.` form, and no doc lists the problems of `spec validate`."
---

# T0-SPEC-REQUIREMENT-SYNTAX

Issue: 1312

## Deliverable
`aidlc spec validate` fails a spec whose requirement entry puts another mark than `.` after its id. The problem names the id and the `R<n>.` form to write.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1312 was filed at 09:30Z under the owner's account by another session. It is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 80-95 lines, dispatch 6, after issue 1311. It inspects entry starts, names the id and the `R2.` form, and keeps the indent to tell continuation text apart. Codex found no owner question. The mark set and R2 read "invalid declaration delimiter" and "incidental identifier mentions". In card round 1 Codex agreed to both and asked for the first-line rule of R3.

## Design
After the existing filter, `parseSpec` reads each Requirements line again. A line is an entry when it starts with a `-` mark, after any indent, or has no indent. An indented line without a mark is continuation text. `sectionMap` trims the section, so its first nonblank line has no indent and is an entry. An entry that starts with `R<n>`, any spaces and one of `:`, `;`, `,`, `)`, `-`, an en dash and an em dash gives one problem. A mark followed by another `R<n>` lists or ranges ids, so it gives none. The entry stays out of `requirements`, as on the base, so it gets no EARS problem. The problems come after the missing-section problems and before `no EARS requirements`.

## Test cases
Each row adds its lines to the Requirements section after `store` (R1). The acceptance item is `The order is stored. [R1]`. `undeclared Rn` is `requirement Rn is not declared: write "Rn." before its text`.

| Row | Lines after `store` | Problems |
|---|---|---|
| `mixed` | `- R2: The service should respond quickly.` | `undeclared R2` |
| `dot` | `- R2. The service should respond quickly.` | the three EARS problems of R2 |
| `corrected` | `- R2. The service shall list each order.` | none |
| `standalone` | `R2: The service should respond quickly.` | `undeclared R2` |
| `nested` | `  - R2: The service should respond quickly.` | `undeclared R2` |
| `spaced` | `- R12 : The service should respond quickly.` | `undeclared R12` |
| `continuation` | `  R2: is kept apart from R1.` | none |
| `prose` | `Each requirement is one line.`, `- See R2: below.`, `- R2 and R3 share one store.` | none |
| `id list` | `- R6, R7. Dropped on 2026-11-08.`, `- R8 <en dash> R9. Dropped.`, `- R10-R12. Dropped.` | none |
| `R word` | `- R2: Requests must be stored.` | `undeclared R2` |
| `blank lines` | an empty line, a line of a space and a tab, `- R2. The service shall list each order.` | none |
| `indented first` | none; `  R2: The service should respond quickly.` comes before `store`, as the first section line | `undeclared R2` |
| `marks` | `- R2<m> The service shall list each order.` for each `<m>` of `;`, `,`, `)`, `-`, an en dash and an em dash | `undeclared R2` |

Rows `mixed` and `dot` are the reproduction and control of issue 1312.

## RED
Stand-in: none needed. The new tests call only `parseSpec` through the helpers `store` and `specOf` of T0-SPEC-UNIQUE-IDS, which exist on the base. They import no new export. On the base acceptance 1 fails at row `mixed` (expected `undeclared R2`, actual none), not at load. Acceptance 2 passes there.

## Mutants
Each mutant fails acceptance 1 at the row named.

| Id | Change | Row |
|---|---|---|
| M1 | no malformed-entry check | `mixed` |
| M2 | an indented line without a mark is an entry | `continuation` |
| M3 | an indented `-` line is no entry | `nested` |
| M4 | a line with no `-` mark is no entry | `standalone` |
| M5 | the id anywhere in the line | `continuation` |
| M6 | any character but `.` after the id | `prose` |
| M7, M8 | no space before the mark; a one-digit id only | `spaced` |
| M9 | `.` counts as a wrong mark | `mixed`, acceptance 2 and five existing tests |
| M10 | an id list or range reported | `id list` |
| M11 to M17 | one of the seven marks dropped | `mixed` for `:`, else `marks` |
| M18 | any `R` after the mark counts as an id list | `R word` |
| M19 | the first line never an entry | `indented first` |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), T0-SPEC-UNIQUE-IDS (1310), T0-SPEC-ACCEPTANCE-CITATIONS (1311), this card, T0-SPEC-DESIGN-CONTENT (1313) and T0-SPEC-OPEN-MARKERS (1314). The base is main after T0-SPEC-ACCEPTANCE-CITATIONS merges. This card adds one loop over the Requirements lines and changes no existing line. It shares no changed file with the intent cards of 1304 and 1305, and reads `sectionMap` unchanged.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 35 lines, which leaves 64 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass; on the base acceptance 1 fails at row `mixed`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1312/`, on 4098683f plus `issue-1311/chain-1309-1311.diff`: `repro.txt` and `repro-after.txt` (by `repro.ts`, all three issues), `red.txt` (by `red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `repo-specs.txt` (by `repo-specs.ts`), `validate.txt` and `proto.diff`.

## PR summary
### What
`aidlc spec validate` now fails a spec whose requirement entry puts another mark than `.` after its id. For `- R2: ...` it reports `requirement R2 is not declared: write "R2." before its text`.
### Why / Intent
Issue 1312: `parseSpec` dropped such an entry without a report, so a mistyped requirement vanished. The `R<n>.` form and the EARS check stay as they were.
### How / Behaviour
After the existing filter, `parseSpec` reads each Requirements line again. An entry at a `-` mark or with no indent, whose id ends in `:`, `;`, `,`, `)`, `-`, an en dash or an em dash, gets one problem. A mark before another id, as in `R6, R7.`, is an id list and gets none.
### System impact
A spec with such an entry now fails validation. No spec under `specs/` gets the new problem.
CLI/API/state compatibility: no command, option, exit code or stored record changes; only the problem list of `spec validate` grows.
Performance and resource lifetime: one more pass over the section lines; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: spec text, read by one fixed regular expression with no nested quantifier.
Secrets and personal data: Not applicable: the problem names the id only.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1 (each Test cases row gets exactly its problems) and acceptance 2 (the five EARS patterns still pass).
Failure cases: mixed, standalone, nested, spaced, R word, indented first line and each of the seven marks.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a spec with a mistyped requirement id mark changes result.
Failure and detection: a wrong match shows as an extra or missing `requirement R<n> is not declared` problem.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-SPEC-REQUIREMENT-SYNTAX, goal g-20261220225908-6ac7f3, issue 1312.
### Docs
`changelog.d/T0-SPEC-REQUIREMENT-SYNTAX.md` only; `templates/specs/_TEMPLATE.md` already shows the `- R<n>.` form.

## Attempt evidence
RED on 9975d5f9 (test only, base 0a3e09cf): acceptance 1 fails at row `mixed` (expected `undeclared R2`, actual none), not at load; acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 5, 6 | the DoD: typecheck clean, 17 tests, 17 pass, 0 fail | pass |
| 4 | M1-M19, each alone, fail acceptance 1 at the row named (M9 also acceptance 2 and five existing tests) | pass |

Guard sweep: the anchor and `-` prefix (M2-M5), the id digits and space (M7, M8), the mark class (M9, M11-M17), the id-list lookahead (M10, M18), the first line (M19) and the report (M1, M6); each loosened form fails acceptance 1.
