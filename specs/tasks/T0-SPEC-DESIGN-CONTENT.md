---
id: T0-SPEC-DESIGN-CONTENT
title: "`aidlc spec validate` fails a spec whose Design section is empty or holds only the design prompt of the installed template (issue 1313)"
status: todo
branch: T0-SPEC-DESIGN-CONTENT
worktree: D:\wt\AIDLC\T0-SPEC-DESIGN-CONTENT
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-DESIGN-CONTENT.md
  - specs/tasks/T0-SPEC-DESIGN-CONTENT.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the Design section holds no text or only white space, the `parseSpec` function shall report `section "## design" is empty or still a placeholder`.
  - R2. WHEN the trimmed Design section equals the Design prompt of `templates/specs/_TEMPLATE.md`, the `parseSpec` function shall report `section "## design" is empty or still a placeholder`.
  - R3. WHEN a spec has no Design heading, the `parseSpec` function shall report `missing section "## design"` and no other Design problem, as on the base.
  - R4. WHEN the Design section holds other text, with angle brackets or beside the prompt, the `parseSpec` function shall report no Design problem.
  - R5. `changelog.d/T0-SPEC-DESIGN-CONTENT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-DESIGN-CONTENT acceptance 1`: each row of the Test cases table gets exactly its problems. RED on the base. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R3] [R4] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: the fragment meets R5. [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-REQUIREMENT-SYNTAX
budget: 32
tdd: true
diagnosis:
  root_cause: "`parseSpec` checks only that the Design heading exists (src/artifacts/spec.ts:59 on 4098683f). The placeholder check (:77) lists no part of the Design prompt, so an empty section and the installed prompt both pass."
  same_class: "The intent validator already reports an empty or placeholder section with the message R1 reuses (src/artifacts/intent.ts:102 on 4098683f, :107 on 8a93c9c7); T0-INTENT-EXACT-PLACEHOLDERS (issue 1305) matches its exact template prompts. The plan check did the same for its prompts in T0-PLAN-SHIPPED-DEFAULTS. The other spec sections are optional and stay (non-goal)."
sweep: "The cited lines spec.ts:58-60 and :76-78 hold on 4098683f; the file has not changed since c5a2d262. templates/specs/_TEMPLATE.md:21 holds the prompt, and specs/_SPEC-TEMPLATE.md is identical. Over the 34 specs under specs/, this prototype adds no problem."
forbid:
  - network
  - "a change to `sectionMap`, the template or the other spec sections"
  - "a change to the requirement lines or the open-marker check: T0-SPEC-REQUIREMENT-SYNTAX and T0-SPEC-OPEN-MARKERS change those"
non_goals:
  - "a general placeholder rule: angle brackets or a prompt the template does not ship count as design text"
  - "the parenthesised default of the test helper `renderSpec`: it is no installed text and passes, as before"
  - "a Design section that holds only a subheading or an HTML comment: it counts as text"
hygiene: "Prototype on 4098683f plus chain-1309-1311.diff and the T0-SPEC-REQUIREMENT-SYNTAX prototype: 24 changed lines (spec.ts 4, spec.test.ts 19, fragment 1). Budget 32 is 133% of 24. Evidence: _local/orch-2026-12-19/issue-1313/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/README.md:11 says `spec validate` checks structure, which stays true."
---

# T0-SPEC-DESIGN-CONTENT

Issue: 1313

## Deliverable
`aidlc spec validate` fails a spec whose Design section is empty, white space only, or the untouched prompt of the installed spec template. A missing Design heading keeps its own problem.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1313 was filed at 09:30Z under the owner's account by another session. It is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 75-90 lines, dispatch 7, after issue 1312. It rejects a trimmed-empty Design section and the exact installed prompt, with no extra problem for a missing heading. Real designs with angle brackets pass, and optional sections stay. Codex found no owner question. The problem text is the intent validator's, so both validators name a placeholder section alike. In card round 1 Codex agreed that this one text is Design-specific.

## Design
`DESIGN_PROMPT` in `src/artifacts/spec.ts` holds the Design text of `templates/specs/_TEMPLATE.md`. `parseSpec` reads the Design section from `sectionMap`, which trims it. An empty string or the exact prompt gives the problem. A missing heading gives no section, so only the existing missing-section problem. The problem comes after the missing-section problems. Acceptance 1 reads the template file, so a changed prompt that `DESIGN_PROMPT` does not follow fails row `installed`.

## Test cases
Each row starts from `templates/specs/_TEMPLATE.md` with its five requirement lines replaced by `- R1. The service shall store each order.` and its acceptance item by `- 1. The order is stored. [R1]`. A row then replaces the Design prompt line. `placeholder` is `section "## design" is empty or still a placeholder`.

| Row | Design section | Problems |
|---|---|---|
| `installed` | the prompt as shipped | `placeholder` |
| `empty` | no line | `placeholder` |
| `white space` | a space and a tab, then two spaces | `placeholder` |
| `no heading` | heading and prompt removed | `missing section "## design"` |
| `concrete` | `One endpoint behind existing auth.` | none |
| `angle brackets` | ``A `Map<string, Order>` holds each order <by id>.`` | none |
| `prompt and text` | the prompt as read from the template, then `One table holds each order.` | none |

Rows `installed`, `empty` and `no heading` are the three steps of the issue 1313 reproduction.

## RED
Stand-in: none needed. The new test calls only `parseSpec`, `readFileSync` and the helper `store` of T0-SPEC-UNIQUE-IDS, which exist on the base. It imports no new export from `src/`; its one new import is `readFileSync` of `node:fs`. On the base it fails at row `installed` (expected `placeholder`, actual none), not at load.

## Mutants
Each mutant fails acceptance 1 at the row named.

| Id | Change | Row |
|---|---|---|
| M1 | no empty-section check | `empty` |
| M2 | no template-prompt check | `installed` |
| M3 | a missing heading also counts as empty | `no heading` |
| M4 | a section that contains the prompt counts as the prompt | `prompt and text` |
| M5 | any angle-bracket text counts as the prompt | `angle brackets` |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), T0-SPEC-UNIQUE-IDS (1310), T0-SPEC-ACCEPTANCE-CITATIONS (1311), T0-SPEC-REQUIREMENT-SYNTAX (1312), this card and T0-SPEC-OPEN-MARKERS (1314). The base is main after T0-SPEC-REQUIREMENT-SYNTAX merges. This card adds a constant and one check after the missing-section loop, and changes no existing line. T0-INTENT-EXACT-PLACEHOLDERS (1305) changes `src/artifacts/intent.ts`. This card shares no changed file with it and reads `sectionMap` unchanged.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 24 lines, which leaves 75 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on the base acceptance 1 fails at row `installed`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1313/`, on 4098683f plus `issue-1311/chain-1309-1311.diff` and the T0-SPEC-REQUIREMENT-SYNTAX prototype: `red.txt` (by `issue-1312/red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `issue-1312/mutants.mjs` over `mutants-list.mjs`), `validate.txt` and `proto.diff`. `issue-1312/repro.txt` and `issue-1312/repo-specs.txt` cover all three cards.

## PR summary
### What
`aidlc spec validate` now fails a spec whose Design section is empty, white space only, or the untouched Design prompt of `templates/specs/_TEMPLATE.md`. It reports `section "## design" is empty or still a placeholder`.
### Why / Intent
Issue 1313: `parseSpec` checked only that the Design heading exists, so an empty section and the installed prompt both passed.
### How / Behaviour
`DESIGN_PROMPT` holds the template's Design text. `parseSpec` reads the trimmed Design section from `sectionMap`. An empty string or the exact prompt gives the problem, after the missing-section problems. A missing heading keeps only `missing section "## design"`.
### System impact
A spec with an empty or untouched Design section now fails validation. Under `specs/`, only `_SPEC-TEMPLATE.md`, a copy of the template that already failed, gets the new problem.
CLI/API/state compatibility: no command, option, exit code or stored record changes; only the problem list of `spec validate` grows.
Performance and resource lifetime: two string comparisons; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: spec text, compared as a whole string; no regular expression.
Secrets and personal data: Not applicable: the problem text is fixed.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1: each Test cases row, built from the template file, gets exactly its problems.
Failure cases: installed, empty, white space and no heading; concrete, angle brackets, and prompt plus text pass.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a spec with no Design text changes result.
Failure and detection: a wrong match shows as an extra or missing placeholder problem.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-SPEC-DESIGN-CONTENT, goal g-20261220233031-616457, issue 1313.
### Docs
`changelog.d/T0-SPEC-DESIGN-CONTENT.md` only; `templates/specs/README.md:11` says `spec validate` checks structure, which stays true.

## Attempt evidence
RED on 09065af4 (test only, base 1949dc42): acceptance 1 fails at row `installed` (expected `placeholder`, actual none), not at load; 13 existing tests pass.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: typecheck clean, 18 tests, 18 pass, 0 fail | pass |
| 3 | M1-M6, each alone, fail acceptance 1 at the row named (M6: a falsy section counts as empty, row `no heading`) | pass |

Guard sweep: the empty check (M1, M6), the prompt check (M2), the missing heading (M3), the exact match (M4, M5); each loosened form fails acceptance 1. `equivalent:` `design?.trim() === ''` for `design === ''`, as `sectionMap` trims every section.
