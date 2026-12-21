---
id: T0-SPEC-REQUIREMENT-LIST-FORMS
title: "`aidlc spec validate` reads a requirement entry at a `*`, `+`, `1.` or `1)` list mark as it reads one at `-`, so such an entry is no longer dropped without a report (issue 1326)"
status: todo
branch: T0-SPEC-REQUIREMENT-LIST-FORMS
worktree: D:\wt\AIDLC\T0-SPEC-REQUIREMENT-LIST-FORMS
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-REQUIREMENT-LIST-FORMS.md
  - specs/tasks/T0-SPEC-REQUIREMENT-LIST-FORMS.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Requirements line holds `R<n>.` after a list mark at any indent, which is `-`, `*`, `+`, or digits followed by `.` or `)`, the `parseSpec` function shall read that line as a requirement.
  - R2. WHEN a Requirements line starts with a list mark of R1, `R<n>`, any spaces and one of `:`, `;`, `,`, `)`, `-`, an en dash or an em dash not followed by another `R<n>`, the `parseSpec` function shall report `requirement R<n> is not declared: write "R<n>." before its text`.
  - R3. WHEN a Requirements line has no list mark, the `parseSpec` function shall read it as on its base: a requirement at `R<n>.` after any indent, and a malformed entry only with no indent.
  - R4. The `parseSpec` function shall apply its repeated-id, citation and EARS checks to a requirement at any list mark as to one at `-`, in the order of the lines.
  - R5. `changelog.d/T0-SPEC-REQUIREMENT-LIST-FORMS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-REQUIREMENT-LIST-FORMS acceptance 1`: each row of the Test cases table gets exactly its ids and problems. RED on the base at row `star`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the row it names. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the fragment meets R5. [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-OPEN-MARKERS
budget: 42
tdd: true
diagnosis:
  root_cause: "`parseSpec` removes only a `-` mark before it looks for `R<n>.` (src/artifacts/spec.ts:62 on 06a05925). A requirement at `*`, `+`, `1.` or `1)` is dropped with no problem, so a spec with a valid R1 passes without it. The malformed-entry check of T0-SPEC-REQUIREMENT-SYNTAX reads the `-` mark only."
  same_class: "The acceptance items of T0-SPEC-ACCEPTANCE-CITATIONS already start at `-`, `*`, `+`, `1.` and `1)` (spec.ts:87 on the base), and the intent's Open questions too (src/artifacts/intent.ts:91). Issue 1326 names spec requirements only, so the plan lists stay."
sweep: "spec.ts:62 holds on 06a05925 and is :66 on the base. `parseSpec` has one caller, `spec validate` (src/cli/main.ts:1230). No spec under specs/ holds `R<n>` after a `*`, `+` or numbered mark. Over the 34 specs, this prototype adds or removes no problem (repo-specs.txt)."
forbid:
  - network
  - "a change to the `R<n>.` declaration form, `classifyEars`, or the Design, acceptance or open-marker checks"
  - "a change to src/artifacts/plan.ts: T0-PLAN-CLOSED-TBD changes it"
non_goals:
  - "an entry with two marks, such as `- 1. R2.` or `- [ ] R2.`: it is dropped without a report, as before"
  - "an id with only spaces after it, a lowercase id, or a requirement wrapped over two lines: each reads as before"
  - "list marks in the plan, card or intent parsers"
hygiene: "Prototype on 06a05925 plus the T0-SPEC-REQUIREMENT-SYNTAX, T0-SPEC-DESIGN-CONTENT and T0-SPEC-OPEN-MARKERS prototypes: 33 changed lines (spec.ts 6, spec.test.ts 26, fragment 1). Budget 42 is 127% of 33. Evidence: _local/orch-2026-12-19/issue-1326/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/_TEMPLATE.md:14-18 shows the `- R<n>.` form, which stays valid, and no doc lists the list marks `spec validate` reads."
---

# T0-SPEC-REQUIREMENT-LIST-FORMS

Issue: 1326 (part 1 of 2; T0-PLAN-CLOSED-TBD is part 2)

## Deliverable
`aidlc spec validate` reads a requirement entry at a `*`, `+`, `1.` or `1)` list mark, at any indent, as it reads one at `-`. An entry with a wrong mark after its id is reported at each list mark.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1326 was filed at 12:25Z under the owner's account by the drafter session of issues 1312 to 1314. It is a new issue under that delegation. Codex's solution (answer A10) is the decision: class READY, two cards, this card first at 80-95 lines. It removes the marks `-`, `*`, `+`, `<digits>.` and `<digits>)`, indented entries included, in the declaration extraction and in the malformed-entry check. Bare declarations, continuation text and the id-list and range exceptions stay. Codex found no owner question. A10 corrects the issue: a bare `R3.` line parses on the base too. In card round 1 Codex agreed to this card, to one mark per line and to the empty space after a mark.

## Design
`parseSpec` keeps its two Requirements passes and widens the mark they remove. The extraction removes `^\s*(?:[-*+]|\d+[.)])\s*` in place of `^\s*-\s*`. The malformed-entry check takes the same mark as its optional prefix. As on the base, the space after a mark may be empty, and a line holds at most one mark. A line with no mark reads as before, so an indented line without a mark stays continuation text for the check. `sectionMap` trims the section, so its first nonblank line has no indent and is an entry.

## Test cases
Each row adds its lines to the Requirements section after `store` (R1). The acceptance item is `The order is stored. [R1]`. `list` is `R2. The service shall list each order.` `undeclared Rn` is `requirement Rn is not declared: write "Rn." before its text`.

| Row | Lines after `store` | Ids | Problems |
|---|---|---|---|
| `star` | `* <list>` | R1, R2 | none |
| `plus` | `+ <list>` | R1, R2 | none |
| `number dot` | `1. <list>` | R1, R2 | none |
| `number paren` | `10) <list>` | R1, R2 | none |
| `indented` | `  * <list>`, `   2. R3. The service shall delete each order.` | R1, R2, R3 | none |
| `vague` | `+ R2. The service should respond quickly.` | R1, R2 | the three EARS problems of R2 |
| `duplicate` | `* R1. The service shall list each order.` | R1, R1 | `requirement R1 is declared more than once` |
| `mixed` | `- <list>`, `* R3. The service shall delete each order.`, `2) R4: The service shall keep each order.` | R1, R2, R3 | `undeclared R4` |
| `id list` | `* R6, R7. Dropped.`, `2. R8-R9. Dropped.`, `+ See R2: below.` | R1 | none |
| `bare` | `<list>` | R1, R2 | none |
| `continuation` | `  R2: is kept apart from R1.` | R1 | none |
| `no space` | `-R2. The service shall list each order.`, `*R3: The service shall keep each order.` | R1, R2 | `undeclared R3` |
| `marks` | `<m> R2: The service shall list each order.` for each `<m>` of `*`, `+`, `1.`, `1)` and `  +` | | `undeclared R2` |
| `cited` | `1) <list>`, and the acceptance item cites `[R1] [R2]` | | none |

Rows `star` to `number paren` hold an uncited R2. On the base the spec passes without it: this is the silent loss of issue 1326. Rows `bare` and `continuation` pass on the base too. Row `no space` keeps the base reading of `-R2.`.

## RED
Stand-in: none needed. The new test calls only `parseSpec` through the helpers `store` and `specOf` of T0-SPEC-UNIQUE-IDS, which exist on the base. It imports no new export. On the base it fails at row `star` (expected ids R1 and R2, actual R1, problems none on both), not at load.

## Mutants
Each mutant fails acceptance 1 at the row named.

| Id | Change | Row |
|---|---|---|
| L1 | the extraction removes `-` only, as on the base | `star` |
| L2 to L5 | the extraction drops `*`, `+`, `<digits>.` or `<digits>)` | `star`, `plus`, `number dot`, `number paren` |
| L6 | the extraction reads a one-digit number only | `number paren` |
| L7 | the extraction allows no indent before a mark | `indented` |
| L8 | the extraction drops a line with no mark | `bare` |
| L9 | the extraction removes any first word | `bare` |
| L10 | the check reads `-` only, as in T0-SPEC-REQUIREMENT-SYNTAX | `mixed` |
| L11 to L14 | the check drops `*`, `+`, `<digits>.` or `<digits>)` | `no space` for `*`, `marks` for `+` and `1.`, `mixed` for `)` |
| L15 | the check allows no indent before a mark | `marks` for `  +` |
| L16 | the check reads an indented line without a mark | `continuation` |
| L17 | the check reports an id list or range | `id list` |
| L18, L19 | the extraction or the check needs white space after a mark | `no space` |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), T0-SPEC-UNIQUE-IDS (1310), T0-SPEC-ACCEPTANCE-CITATIONS (1311), T0-SPEC-REQUIREMENT-SYNTAX (1312), T0-SPEC-DESIGN-CONTENT (1313) and T0-SPEC-OPEN-MARKERS (1314). This card comes after them. The base is main after T0-SPEC-OPEN-MARKERS merges. This card replaces two regular expressions and one comment line of the T0-SPEC-REQUIREMENT-SYNTAX check. It reads entries that card leaves out as a non-goal and does not amend it. T0-REPO-SPEC-CITATION-FIXES (1322) runs `parseSpec` over three specs; this card adds no problem to any spec. T0-PLAN-CLOSED-TBD shares no file with this card.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 33 lines, which leaves 66 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on the base acceptance 1 fails at row `star`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1326/`, on 06a05925 plus the prototypes of issues 1312, 1313 and 1314 (`issue-<n>/proto.diff`, applied in order with no conflict): `card1-red.txt`, `card1-green.txt`, `card1-dod.txt`, `card1-mutants.txt` (by `mutants.mjs` over `mutants-card1.mjs`), `repo-specs.txt` (by `repo-specs.ts`), `card1-validate.txt` and `card1-proto.diff`.

## PR summary
### What
`aidlc spec validate` now reads a requirement at a `*`, `+`, `1.` or `1)` list mark, at any indent, as at `-`.
### Why / Intent
Issue 1326: a requirement at another list mark was dropped with no problem. So a spec could pass without it.
### How / Behaviour
`parseSpec` widens the list mark that both Requirements passes remove. A line with no mark reads as before.
### System impact
A spec with a requirement at another mark now gets its EARS, repeated-id and citation checks. No spec under `specs/` changes result.
CLI/API/state compatibility: no command, option, exit code or stored record changes.
Performance and resource lifetime: the same two regular expression passes; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: spec text. Each expression is anchored and has no nested quantifier.
Secrets and personal data: Not applicable: the problem text is fixed.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1: each Test cases row gets exactly its ids and problems.
Failure cases: a wrong mark after the id at each list mark, an id list, a range and continuation text.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a spec with a requirement at another list mark changes result.
Failure and detection: a wrong match shows as an extra or missing requirement or problem.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-SPEC-REQUIREMENT-LIST-FORMS, goal g-20261221021303-2bd564, issue 1326.
### Docs
`changelog.d/T0-SPEC-REQUIREMENT-LIST-FORMS.md` only; `templates/specs/_TEMPLATE.md` shows the `- R<n>.` form, which stays valid.

## Attempt evidence
RED on d6c3929c (test only, base ec42fb3b): acceptance 1 fails at row `star` (expected ids R1, R2; actual R1), not at load.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: typecheck clean (`check:tree` 476 pass), 20 tests, 20 pass, 0 fail | pass |
| 3 | L1-L19 each alone fail acceptance 1 at the row named in Mutants | pass |

Guard sweep: the mark class `[-*+]` (L1-L3, L11, L12), the number mark (L4-L6, L13, L14), the indent (L7, L15), the optional mark (L8, L16), the mark form (L9), the id-list lookahead (L17), the empty space after a mark (L18, L19); each loosened form fails a test. `equivalent:` none found. Over the 34 specs under `specs/`, no problem is added or lost.
