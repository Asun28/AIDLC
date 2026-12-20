---
id: T0-SPEC-ACCEPTANCE-CITATIONS
title: "`aidlc spec validate` fails an acceptance item that cites no requirement as `[R<n>]` (issue 1311)"
status: todo
branch: T0-SPEC-ACCEPTANCE-CITATIONS
worktree: D:\wt\AIDLC\T0-SPEC-ACCEPTANCE-CITATIONS
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-ACCEPTANCE-CITATIONS.md
  - specs/tasks/T0-SPEC-ACCEPTANCE-CITATIONS.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a nonblank Acceptance line is the first of the section, follows a blank or whitespace-only line, or starts with a list marker, the `parseSpec` function shall start an acceptance item at it.
  - R2. WHEN a nonblank Acceptance line starts no item, the `parseSpec` function shall join it to the item before it.
  - R3. WHEN an acceptance item holds no `[R<n>]`, the `parseSpec` function shall report `acceptance item <k> cites no requirement; cite one as [R<n>]`, where `<k>` is the item's one-based position.
  - R4. WHEN an acceptance item cites an id that no requirement declares, the `parseSpec` function shall report `acceptance cites <id> which is not declared`, whatever else the item cites.
  - R5. WHEN the Acceptance section has no nonblank line, the `parseSpec` function shall report `no acceptance items`, as on the base.
  - R6. `changelog.d/T0-SPEC-ACCEPTANCE-CITATIONS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-ACCEPTANCE-CITATIONS acceptance 1`: each row of the Test cases table gets exactly its problems. RED on the base. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: the fragment meets R6. [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-UNIQUE-IDS
budget: 45
tdd: true
diagnosis:
  root_cause: "`parseSpec` reads each nonblank acceptance line alone and checks only the citations it finds (src/artifacts/spec.ts:71-75 on 11163cf9). A line with no citation gives no problem, so a section with none passes."
  same_class: "The card validator treats requirements as optional, so its acceptance items need no citation (src/artifacts/card.ts:175-185); it stays. Plan and intent files have no citations."
sweep: "The cited lines spec.ts:70-75 and spec.test.ts:29-44 hold on 11163cf9. Over the 34 specs under specs/, the three prototypes add problems to three: review-coverage.md item 8 and pstack-study.md item 3 cite nothing, and orchestrator.md declares R41 twice. No test or CI job validates those files."
forbid:
  - network
  - "a change to the requirement lines, the Design check or the open-marker check: cards for issues 1312, 1313 and 1314 change those"
non_goals:
  - "Markdown nesting: a nested list item and an indented paragraph after a blank line are items of their own, each needing a citation"
  - "a citation in another form, such as `R1` or `[R1, R2]`: it counts as no citation, as before"
  - "a requirement that no item cites: it passes, as before"
  - "the specs under specs/ that now fail: their repair is a follow-up issue"
hygiene: "Prototype on 11163cf9 plus the T0-SPEC-PERCENT-EVIDENCE and T0-SPEC-UNIQUE-IDS prototypes: 35 changed lines (spec.ts 11, spec.test.ts 23, fragment 1). Budget 45 is 130% of 35. Evidence: _local/orch-2026-12-19/issue-1311/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/README.md:7-8 and specs/README.md:7-8 already say acceptance items cite `[R<n>]`."
---

# T0-SPEC-ACCEPTANCE-CITATIONS

Issue: 1311

## Deliverable
`aidlc spec validate` fails a spec whose acceptance item cites no requirement as `[R<n>]`. The problem names the item by its position, and a wrapped line belongs to the item before it.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1311 was filed at 09:30Z under the owner's account by another session. It is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 90-99 lines, dispatch 5, after issue 1310. It groups the section into list items and paragraphs, joins wrapped text, and requires one `[R<n>]` per item. Codex kept this card apart from issue 1310 and found no owner question. In card round 1 Codex agreed that a nested list item and an indented paragraph after a blank line are items of their own. The prototype needs 35 lines, so the card does not split.

## Design
A list marker is `-`, `*`, `+`, `<n>.` or `<n>)` at the line start, after any indentation, and then white space. `parseSpec` builds the items in one pass over the section lines. A nonblank line starts an item when it is the first, follows a blank or whitespace-only line, or starts with a list marker. Any other nonblank line joins the item before it. Each item without `[R<n>]` gives one problem. The undeclared-citation check runs over every citation of each item.

## Test cases
Each row replaces the Acceptance section of `renderSpec` of the `spec` fixture. The requirements are `store` (R1) and `R2. The service shall list each order.` `uncited k` is `acceptance item k cites no requirement; cite one as [R<n>]`.

| Row | Acceptance section | Problems |
|---|---|---|
| `cited` | `- 1. The order is stored. [R1]` | none |
| `undeclared` | `- 1. The order is stored. [R9]` | `acceptance cites R9 which is not declared` |
| `uncited` | `- 1. The order is stored.` | `uncited 1` |
| `second citation` | `- 1. The order is stored. [R1] [R9]` | `acceptance cites R9 which is not declared` |
| `mixed` | items `- 3.` with `[R1] [R2]`, `- 7.` with none, `- 9.` with `[R2]` | `uncited 2` |
| `wrapped` | `- 1. The order is stored`, then `  and kept. [R1]` | none |
| `lazy` | as `wrapped`, continuation not indented | none |
| `wrapped number` | `- 1. The order is stored within`, then `2.5 seconds. [R1]` | none |
| `inline marker` | `- 1. The order is stored`, then `after step 4 - then kept. [R1]` | none |
| `paragraphs` | two lines ending `[R1]`, a line of spaces and a tab, `The order is listed.` | `uncited 2` |
| `indented paragraph` | `- 1. ... [R1]`, a blank line, `  The order is kept.` | `uncited 2` |
| `numbered` | `1) ... [R1]`, `2. The order is kept.`, `3) The order is listed.` | `uncited 2`, `uncited 3` |
| `bullets` | `+ ... [R1]`, `* The order is kept.`, `+ The order is listed.` | `uncited 2`, `uncited 3` |
| `nested` | `- 1. ... [R1]`, then `  - The order is kept.` | `uncited 2` |
| `bare id` | `- 1. The order meets R1 (R1).` | `uncited 1` |

Rows `cited`, `undeclared` and `uncited` are the three controls of issue 1311. In row `mixed` the author's numbers differ from the positions.

## RED
The new test calls only `parseSpec`, `renderSpec` and the helper `store` of T0-SPEC-UNIQUE-IDS, which exist on the base. It imports no new export, so it needs no stand-in. On the base it fails at row `uncited` (expected `uncited 1`, actual none), not at load.

## Mutants
Each mutant fails acceptance 1 at the row named.

| Id | Change | Row |
|---|---|---|
| M1 | no uncited-item check | `uncited` |
| M2 | each nonblank line is an item | `wrapped` |
| M3, M4 | a blank line starts no item; a whitespace-only line is not blank | `paragraphs` |
| M5, M6 | `*` is no marker; `+` is no marker | `bullets` |
| M7, M8 | `<n>.` is no marker; `<n>)` is no marker | `numbered` |
| M9 | an indented marker starts no item | `nested` |
| M10 | a marker needs no white space after it | `wrapped number` |
| M11 | a marker anywhere in a line starts an item | `inline marker` |
| M12, M13 | item positions from 0; the author's number as the position | `uncited`; `mixed` |
| M14 | a bare `R<n>` counts as a citation | `bare id` |
| M15 | no undeclared-citation check | `undeclared`, and an existing test |
| M16 | only the first citation of an item checked | `second citation` |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), T0-SPEC-UNIQUE-IDS (1310), this card, then the cards for 1312, 1313 and 1314. The base is main after T0-SPEC-UNIQUE-IDS merges. This card changes only the acceptance lines of `parseSpec`. Issue 1312 changes the requirement lines, 1313 the Design check and 1314 the open-marker check. The intent cards of 1304 and 1305 change `src/artifacts/intent.ts`, and the plan cards change `src/artifacts/plan.ts`. This card shares no changed file with them. It still reads `sectionMap` of `src/artifacts/intent.ts`, unchanged.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 35 lines, which leaves 64 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on the base acceptance 1 fails at row `uncited`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1311/`, on 11163cf9 plus the two earlier prototypes: `repro.txt`, `repro-after.txt`, `red.txt` (by `issue-1309/red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`; it names the first failing row), `repo-specs.txt` (by `repo-specs.ts`), `validate.txt` and `proto.diff`.

## PR summary
### What
`aidlc spec validate` now fails a spec whose acceptance item cites no requirement as `[R<n>]`. It reports `acceptance item 2 cites no requirement; cite one as [R<n>]`, by the item's position.
### Why / Intent
Issue 1311: `parseSpec` checked only the citations it found, so a section with no citation passed. Card acceptance items stay optional (`src/artifacts/card.ts`).
### How / Behaviour
`parseSpec` groups the Acceptance lines into items in one pass. A list marker or a blank line before it starts an item; other lines join the item before it.
### System impact
A spec with an uncited acceptance item now fails validation. Two specs in `specs/` fail now; their repair is a follow-up issue.
CLI/API/state compatibility: no command, option, exit code or stored record changes; only the problem list of `spec validate` grows.
Performance and resource lifetime: one pass over the section lines; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: spec text, read by two fixed regular expressions with no nested quantifier.
Secrets and personal data: Not applicable: the problem names a position only.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1: each row of the Test cases table gets exactly its problems.
Failure cases: uncited, undeclared, second citation, mixed, paragraphs, indented paragraph, numbered, bullets, nested, bare-id and `[R1, R2]` rows.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a spec with an uncited or misgrouped item changes result.
Failure and detection: a wrong grouping shows as an extra or missing `acceptance item <k>` problem.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-SPEC-ACCEPTANCE-CITATIONS, goal g-20261220212349-665c41, issue 1311.
### Docs
`changelog.d/T0-SPEC-ACCEPTANCE-CITATIONS.md` only; the spec READMEs already require `[R<n>]`.

## Attempt evidence
RED on dd3eb374 (test only, base 9e23fb47): acceptance 1 fails at row `uncited` (expected `uncited 1`, actual none), not at load.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: typecheck clean, 15 tests, 15 pass, 0 fail | pass |
| 3 | M1-M16, each alone, fail the row named (M15 also an existing test) | pass |

Guard sweep: the marker regex (M5-M11), the blank-line test (M3, M4), the citation regex (M1, M14), the position (M12, M13) and the citation loop (M15, M16); each loosened form fails acceptance 1.
Second R3 pass, combined citation: a row asserts `[R1, R2]` alone gives `uncited 1`; mutant M17 (the citation regex accepts `[R1,`) fails it.
