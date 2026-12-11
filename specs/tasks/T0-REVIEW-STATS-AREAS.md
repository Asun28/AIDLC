---
id: T0-REVIEW-STATS-AREAS
title: "aidlc review stats counts the formal findings of each card run by review area, with the author's response to each"
status: merged
branch: T0-REVIEW-STATS-AREAS
worktree: D:\wt\AIDLC\T0-REVIEW-STATS-AREAS
allow_paths:
  - src/review/stats.ts
  - tests/surface/stats.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-STATS-AREAS.md
  - specs/tasks/T0-REVIEW-STATS-AREAS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/stats.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `FindingStats` (`src/review/stats.ts:40`) shall gain `byArea`, with one member for each name of `REVIEW_AREAS` in its order and then `unclassified`, each holding `total`, `fixed`, `wrong`, `intentional`, `notWorthFixing` and `open`.
  - R2. `countFindings` (`:294`) shall count each formal finding once in the member that `findingArea` of its `reason` names, in `total` and in the response that the rule of `responses` (`:310-316`) gives that finding, and count no finding of stage `pre`.
  - R3. A family total (`:458`) shall add `byArea` member by member, and a card run with no finding reports every count as 0.
  - R4. `docs/OPERATIONS.md`, Review statistics, shall name `findings.byArea`, its eight members and six counts, state that it counts formal findings only, that the `total` values sum to `formal` and the five responses of a member to its `total`, and that the responses are the author's answers and no measure of how often the reviewer was right; `changelog.d/T0-REVIEW-STATS-AREAS.md` states R1 to R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/stats.test.ts`, new test. A run with formal findings on dimensions 2, 6, 6, 14, 99 and one with no leading number, of which one dimension 6 finding is resolved, one is disputed as intentional, the dimension 14 finding is disputed as not worth fixing and the dimension 2 finding is disputed as wrong, and with two R2 findings on dimension 6, reports `byArea` with the eight members in order, `total` 1, 2, 1 and 2 under Security and data privacy, Testing and verification, PR hygiene and documentation (including scope) and `unclassified`, each response in its member, 0 in every other count, and no count from the R2 findings. Fails on main, where `byArea` is missing. [R1] [R2] [dod arm 3]
  - 2. Same test. For that run and for the runs of the existing tests the `total` values of `byArea` sum to `formal`, and the five responses of each member sum to its `total`. [R2] [dod arm 3]
  - 3. Same file. The family total of two runs adds each of the 48 counts, and a run with no finding reports 48 zeros. [R3] [dod arm 3]
  - 4. Named contract changes, no other row changed. The four whole-object expectations of `findings` (lines 131, 141, 177 and 549) gain `byArea` with the counts their fixtures give. [R1] [dod arm 3]
  - 5. `tests/surface/templates.test.ts` passes with no line changed, so every sentence the Review statistics checks pin stays. [R4] [dod arm 3]
  - 6. RED is behavioural. Items 1 to 3 fail on main on the missing member, not on an import. [dod arm 3]
  - 7. The docs state R4 and the changelog R1 to R3 (reviewer-verified against the diff). [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-REVIEW-R3-AREAS]
budget: 180
size_exception: "Owner, in session 2026-12-02 (ruling 2): approved at the size Codex estimated before intake (about 180: about 130 test lines for the 48 counters, existing-fixture conservation, family and zero cases and the four expectation replacements, about 40 source and 10 docs and changelog lines); the source-card cap is 150."
tdd: true
sweep: "Main f9110898 (refreshed before intake; docs/OPERATIONS.md moved, the other cited files are unchanged). T0-REVIEW-AREA-TABLE (c1cd583d) and T0-REVIEW-R3-AREAS (b42092e1) merged: `REVIEW_AREAS`, `findingArea` and `areaReport` are `src/core/review-policy.ts:376-397`, and `review r3` drops decision advisories before `areaReport` (`src/cli/main.ts:1400`); stats counts stored formal findings whatever their tags. The Review statistics section is `docs/OPERATIONS.md:694`. `git grep -n -F 'bySeverity' -- src tests docs` gives `src/review/stats.ts:54,174,300,458`, `tests/surface/stats.test.ts:131,141,177,549,644-646`, `docs/OPERATIONS.md:614` and `docs/ARCHITECTURE.md:210`; `byArea` follows it at the same four places of `stats.ts`. `git grep -n -E 'deepEqual\\((summary|family)\\?\\.(findings|totals\\.findings)' -- tests/surface/stats.test.ts` gives lines 131, 141, 177 and 549. The line form (`statsLine`, `findingsText`) does not print `bySeverity` and stays."
forbid: [network, credentials]
non_goals:
  - "a change to the line form of `aidlc review stats`, and a total over the listed cards: a reader sums the JSON"
  - "the R2 findings and the advisory reasons by area"
  - "a stored area on a finding: the area is read from the reason on each call, so a record written before this card is counted as a new one is"
  - "a gate, an allowance or a rule that reads `byArea`"
doc_sync: "docs/OPERATIONS.md, Review statistics"
---

# T0-REVIEW-STATS-AREAS

## Deliverable
The fourth card of the owner's request of 2026-12-01. `aidlc review stats` reports, for each card run and each family, the formal findings under each of the seven review areas with the author's response to each. It reads `REVIEW_AREAS` and `findingArea` of card T0-REVIEW-AREA-TABLE, and runs after card T0-REVIEW-R3-AREAS because both change `docs/OPERATIONS.md`. A stored formal finding is counted whatever tag its reason carries; the advisory reason lists of a decision are not findings and stay out.

Why. The areas of `REVIEW.md@9` add two dimensions that can block. The owner needs the number of findings each area raises and how the author answered them to decide whether a dimension stays a block or becomes advisory (the field check of card T0-REVIEW-AREAS). The responses are the author's answers. They are not a measure of how often the reviewer was right.

## Acceptance
The `dod_command` above; expected exit code 0.
