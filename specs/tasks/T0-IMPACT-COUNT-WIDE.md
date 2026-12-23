---
id: T0-IMPACT-COUNT-WIDE
title: "`aidlc cards impact` gives the number of test files in place of their names for a path that more than 30 of them name, and `--all` gives every name (issue 1503)"
status: todo
branch: T0-IMPACT-COUNT-WIDE
worktree: D:\wt\AIDLC\T0-IMPACT-COUNT-WIDE
allow_paths:
  - src/artifacts/card-impact.ts
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - changelog.d/T0-IMPACT-COUNT-WIDE.md
  - specs/tasks/T0-IMPACT-COUNT-WIDE.md
dod_command: npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an entry of `aidlc cards impact` has more than 30 files in `references` and `mentions` together, the report shall give their number in the new key `omitted`, both lists empty, and `path`, `kind` and `cards` as before.
  - R2. An entry with 30 such files or fewer shall stay as it is, with no key `omitted`.
  - R3. WHERE `--all` is given, the report shall be the one that the command gave before this card.
  - R4. For an entry of R1 the `--no-json` form shall print the line `test files <n>: more than 30, so not named; --all names them` in place of the `references` and `mentions` lines.
  - R5. `changelog.d/T0-IMPACT-COUNT-WIDE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/cards-impact.test.ts :: `T0-IMPACT-COUNT-WIDE acceptance 1` (a path with 1 reference and 30 mentions, a path with 30 mentions, a directory and a missing file; the whole report and the whole text output, with and without `--all`) [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of `cards-impact.test.ts` and `card-impact.test.ts` pass with no line changed: `cardImpact` itself, `testFiles`, `complete`, `drift` and the exit codes stay. [R2] [R3] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails acceptance 1: 30 files over the limit; a limit of 31; only `references` or only `mentions` counted; either list kept; no number; `cards` emptied; `--all` ignored or reversed; the names always given; no line in the text form; no names in the text form of a path with 30 files; a changed `testFiles` or `drift`. [R1] [R2] [R3] [R4]"
  - "4. reviewer-verified against the diff: the text of R5. [R5]"
depends_on: []
budget: 52
tdd: true
sweep: "`git grep -n 'cardImpact\\|ImpactEntry'` on 1108dc01: `src/artifacts/card-impact.ts`, the `impact` command in `src/cli/main.ts` and their two test files. No program reads the report."
forbid:
  - network
  - "a change to `cardImpact`"
non_goals:
  - "a ranking of the most likely test files (fix 2 of the issue): it needs a new git read"
  - "one total over all paths: a test file that names two such paths counts in both"
  - "the text of this change in `docs/OPERATIONS.md`: T0-REVIEW-FIXES-DOCS adds it"
  - "a change to the texts that ask a card writer to read each listed test file: they hold for the shorter list"
doc_sync: none
---

# T0-IMPACT-COUNT-WIDE

Issue: 1503

## Deliverable
The report of a card is short enough to read. On 1108dc01 the named test files go from 85 to 20 for T0-ORCH-CLAIM-CONFLICT, from 57 to 1 for T0-JOURNAL-SHORT-APPEND and from 120 to 30 for T0-ENDED-SHIP-WAITS.

## Decision
The issue offers two fixes and recommends this one. In its replay of 308 merged cards the names to read go from a median of 90 to 6. Of the 10 named files that a pull request later had to change outside its card, 4 stay named. CI runs every `*.test.ts` file under `tests/`.

## RED
On the base, acceptance 1 fails at its first comparison: the entry of `src/target.ts` holds 31 names and no `omitted`.

## Order
T0-ORCH-CLAIM-CONFLICT also changes `src/cli/main.ts`, at line 1602. This card changes line 34 and lines 1132 to 1171, and starts after the merge of that card.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-IMPACT-COUNT-WIDE acceptance 1` in `tests/surface/cards-impact.test.ts`; RED on `308139ca` | fails on RED at the first comparison (31 names, no `omitted`), passes on `98fa9169` |
| 2 | the DoD test arm; `git diff --numstat origin/main -- tests/surface/cards-impact.test.ts` gives 20 added, 0 deleted; `card-impact.test.ts` is unchanged | passes, no line of another test changed |
| 3 | 16 mutants, each alone, on `98fa9169` with only `src/artifacts/card-impact.ts` or `src/cli/main.ts` changed | see the table below |
| 4 | `changelog.d/T0-IMPACT-COUNT-WIDE.md` | one line; the reviewer reads its text |

With no mutant, acceptance 1 passes. Each mutant failed it on a comparison of the report or of the text output.

| Mutant | Requirement | Acceptance 1 |
|---|---|---|
| 30 files over the limit | R2 | fails |
| a limit of 31 | R1 | fails |
| only `references` counted | R1 | fails |
| only `mentions` counted | R1 | fails |
| `references` kept | R1 | fails |
| `mentions` kept | R1 | fails |
| no number | R1 | fails |
| `cards` emptied | R1 | fails |
| the number also on an entry within the limit | R2 | fails |
| `--all` ignored | R3 | fails |
| `--all` reversed | R1, R3 | fails |
| the names always given | R1 | fails |
| no line in the text form | R4 | fails |
| no names in the text form of a path with 30 files | R2 | fails |
| `testFiles` counts only the named files | R1 | fails |
| no `drift` without `--all` | R1 | fails |

Guard sweep: the change adds three conditions. The limit fails with `>=` and with 31, the choice by `--all` fails when ignored or reversed, and the text line fails when it is left out.
