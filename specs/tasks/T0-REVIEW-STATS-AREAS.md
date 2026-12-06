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

## PR summary

### What
`aidlc review stats` now reports `findings.byArea` for each card run and each family total. It counts the formal findings under each of the seven review areas and `unclassified`, with the author's response to each finding.

### Why / Intent
The owner needs the number of findings each review area raises, and how the author answered them, to decide if a dimension stays a block or becomes advisory. A stored area on each finding was not chosen: the area is read from the reason on each call, so older records count too.

### How / Behaviour
`countFindings` in `src/review/stats.ts` computes the response of a finding once and adds it to `responses`. For a formal finding it also adds it to the `byArea` member that `findingArea` reads from the reason. The family total adds the eight members count by count.

### System impact
The JSON form of `aidlc review stats` gains one field; the line form does not change.
CLI/API/state compatibility: `FindingStats` gains `byArea`. No stored record changes, and a record written before this change is counted the same way.
Performance and resource lifetime: Not applicable: the count is in memory over the findings that the command already reads.
Concurrency and locking: Not applicable: the command reads state and writes nothing.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: the reason text of a stored finding; `findingArea` reads only its leading dimension number, and any other text gives `unclassified`.
Secrets and personal data: Not applicable: the output holds counts only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/stats.test.ts` adds three tests: the counts of each area with each response and no R2 finding, the sums of the counts over six fixtures, and the family total with the zero case. Four existing expectations of `findings` gain `byArea` with the counts their fixtures give.
Failure cases: a reason with no dimension, a dimension that no area holds, and R2 findings each have a test.
Evidence and verification limits: the DoD result is in the Attempt evidence section. CI runs the full suite and the build.

### Risk
Low: the change adds a reported count and no gate, allowance or rule reads it.
Failure and detection: a wrong count shows in the JSON output; the sum checks of acceptance 2 fail on a lost or double count.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-REVIEW-STATS-AREAS, goal g-20261201235510-b7ca99.

### Docs
`docs/OPERATIONS.md`, Review statistics, has a new Review areas paragraph. `changelog.d/T0-REVIEW-STATS-AREAS.md` states the change.

## Attempt evidence

Attempt 1. RED commit 31a9e5a3 (tests only, on base 18c09892): `node --test tests/surface/stats.test.ts` gave `# tests 31`, `# pass 24`, `# fail 7`; all seven failures are `ERR_ASSERTION` on the missing `byArea` (the three new tests and the four whole-object expectations), none on an import or the typecheck, which passed. GREEN commit 79db771a.

DoD (`npm run typecheck && npm run check:tree && node --test tests/surface/stats.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts`), exit 0:

```
typecheck: tsc -p tsconfig.test.json --noEmit, no output
check:tree
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 4359.2654
stats + templates + changelog-fragments (one run)
# tests 129
# pass 129
# fail 0
# skipped 0
# duration_ms 9843.8108
```

Per file:

```
tests/surface/stats.test.ts
# tests 31
# pass 31
# fail 0
# skipped 0
# duration_ms 8575.1882
tests/surface/templates.test.ts
# tests 94
# pass 94
# fail 0
# skipped 0
# duration_ms 897.4229
tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1631.9959
```

Diff against 18c09892 (`git diff --numstat`; 110 lines without this card file, budget 180):

```
1	0	changelog.d/T0-REVIEW-STATS-AREAS.md
2	0	docs/OPERATIONS.md
25	7	src/review/stats.ts
71	4	tests/surface/stats.test.ts
```

| Item | Proof | Result |
| --- | --- | --- |
| 1 | stats.test.ts `acceptance 1: byArea counts each formal finding ...` | pass; failed at RED on `byArea` |
| 2 | stats.test.ts `acceptance 2: the area totals sum to formal ...` (areaRun, reviewedRun, coveredRun, respondedRun, preExistingRun, an empty run) | pass; failed at RED |
| 3 | stats.test.ts `acceptance 3: the family total adds each of the 48 counts ...` | pass; failed at RED |
| 4 | stats.test.ts lines of the four `findings` expectations (reviewedRun: Testing 1 fixed; empty run: zeros; family T1-A-3: Testing 1 fixed; preExistingRun: zeros), values read from the fixtures by hand | pass; failed at RED |
| 5 | `git diff 18c09892 HEAD -- tests/surface/templates.test.ts` is empty; 94 of 94 pass | pass |
| 6 | RED run above: 7 `ERR_ASSERTION` failures, typecheck clean | pass |
| 7 | docs/OPERATIONS.md Review statistics, paragraph `Review areas`; changelog.d/T0-REVIEW-STATS-AREAS.md | reviewer to verify |
| 8 | typecheck and `npm run check:tree` in the DoD | pass |

Guard sweep (each guard loosened alone, `node --test tests/surface/stats.test.ts`, then restored):

| Guard | Loosened form | Tests that failed |
| --- | --- | --- |
| `if (f.stage !== 'pre')` (R2 findings stay out of `byArea`) | `if (true)` | 6, among them acceptance 1, 2, 3 |
| `area[response] += 1` | `area.open += 1` | 4, among them acceptance 1, 3 |
| `area.total += 1` | removed | 5, among them acceptance 1, 2, 3 |
| `AREA_KEYS` order (areas, then `unclassified`) | `unclassified` first | 1: acceptance 1 (key order) |
| family `into.total += from.total` | removed | 2: family test, acceptance 3 |
| family response loop | removed | 2: family test, acceptance 3 |
