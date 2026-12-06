---
id: T0-REVIEW-AREA-TABLE
title: "review-policy exports the seven review areas of REVIEW.md, the dimension and the area of a reason, and the reasons of a decision by area"
status: merged
branch: T0-REVIEW-AREA-TABLE
worktree: D:\wt\AIDLC\T0-REVIEW-AREA-TABLE
allow_paths:
  - src/core/review-policy.ts
  - tests/core/review-policy.test.ts
  - changelog.d/T0-REVIEW-AREA-TABLE.md
  - specs/tasks/T0-REVIEW-AREA-TABLE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/scenarios/finding-identity.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `REVIEW_AREAS`, the seven areas of the `## Review areas` section of `REVIEW.md` in its order, each with its name (the text of its bullet before the colon, cut at the first comma) and the dimension numbers the bullet gives.
  - R2. `findingDimension(reason)` shall return the raw leading digit string extracted by main's `findingIdentity`, using the prefix before the first `FINDING_LOCATION` match or the whole reason when absent, with the existing `LEADING_TAGS` stripping and digit regex; otherwise it returns undefined, and `findingIdentity` uses that string without numeric conversion.
  - R3. `findingArea(reason)` shall return the name of the area whose dimensions hold the number that the digit string of `findingDimension(reason)` reads as in base 10, and `unclassified` where there is no digit string or no area holds the number.
  - R4. `areaReport(reasons)` shall return eight entries, the seven areas in order and then `unclassified`, each with its `area` and the `reasons` it holds in the order given; `changelog.d/T0-REVIEW-AREA-TABLE.md` states R1 to R4 in the form of `changelog.d/README.md` and says that no command output changes.
acceptance:
  - 1. `tests/core/review-policy.test.ts`, which reads the new exports through a namespace import, so the file loads on main. `REVIEW_AREAS` equals the seven bullets of the `## Review areas` section read from `REVIEW.md` and from `templates/REVIEW.md`: the names in order, the last one `PR hygiene and documentation (including scope)`, and the dimension numbers of each; the numbers 1 to 19 each stand in one area. Fails on main on the missing export. [R1] [dod arm 3]
  - 2. Same file. `findingDimension` on `[spec] [P0] 6 tests (class: a-b) @ src/a.ts:3: why -> fix`, on the same reason with no severity tag, with no axis tag and with `[standards]`, gives the string `6`; on `14 scope @ src/a.ts:1: x` gives `14`; on `[spec] 06 tests @ src/a.ts:3: x` gives `06`; on `[spec] 6 tests missing`, a reason with no location, gives `6`; on a reason whose text opens with a word, on `[question] is 6 right @ src/a.ts:1`, and on a reason whose only number follows the location, gives undefined. Fails on main on the missing export. [R2] [dod arm 3]
  - 3. Same file, a preservation row that passes on main. `findingIdentity` of two reasons that differ only in `06` and `6`, over the same file and lines, gives the two values main gives, written in the test as literals taken from main before the change, and the two differ. `tests/core/finding-identity.test.ts` and `tests/scenarios/finding-identity.test.ts` pass with no line changed. [R2] [dod arm 3]
  - 4. Same file. `findingArea` gives the area of each number 1 to 19 as text A of card T0-REVIEW-AREAS maps it, Testing and verification for `06`, and `unclassified` for 0, 20, 99 and a reason with no digit string. Fails on main. [R3] [dod arm 3]
  - 5. Same file. `areaReport` of five reasons on dimensions 6, 2, 6, 99 and none gives eight entries in order, the two dimension 6 reasons under Testing and verification in the order given, the last two under `unclassified`, and five empty lists; `areaReport([])` gives eight empty entries. Fails on main. [R4] [dod arm 3]
  - 6. RED is behavioural. Items 1, 2, 4 and 5 fail on main on the missing exports, each in its own row and none on the load of the file; item 3 passes on main. [dod arm 3]
  - 7. The changelog states R1 to R4 and that no command output changes (reviewer-verified against the diff). [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-REVIEW-AREAS]
budget: 110
tdd: true
sweep: "Main 495a6087 (refreshed before intake; the cited lines hold there). The dimension is read at `src/core/review-policy.ts:360` inside `findingIdentity` (`:348`), as a digit string that enters the hash unchanged (`:361-362`); `LEADING_TAGS` is `:337`. `git grep -n -E 'REVIEW_AREAS|findingDimension|findingArea|areaReport' -- src tests docs` finds nothing on main. The section this card reads, `## Review areas`, is on main: card T0-REVIEW-AREAS merged as a76e0437 (policy REVIEW.md@9), and both `## Review areas` sections exist."
forbid: [network, credentials]
non_goals:
  - "a change to the output of a command: card T0-REVIEW-R3-AREAS shows the areas and documents them"
  - "a change to an identity, to `findingSeverity`, to `findingClass`, to `classifyVerdict` or to what a reason blocks"
  - "a stored area or dimension on a finding, and an area read from the text of `REVIEW.md` at run time"
---

# T0-REVIEW-AREA-TABLE

## Deliverable
The second card of the owner's request of 2026-12-01, after T0-REVIEW-AREAS. It gives the loop the table that `REVIEW.md` states in words: the seven review areas and the dimension numbers of each, with three functions that read a reason. Cards T0-REVIEW-R3-AREAS and T0-REVIEW-STATS-AREAS use them. No command changes its output in this card.

A test holds the table equal to the section of both `REVIEW.md` copies, so the text and the table cannot differ without a red test. The dimension stays the digit string `findingIdentity` reads on main: a reason that writes `06` keeps the identity it has, and reads as dimension 6 for its area.

All 710 formal findings of the card runs started since 2026-11-01, as counted on 2026-12-01, open with a dimension number.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
`src/core/review-policy.ts` exports `REVIEW_AREAS`, `findingDimension`, `findingArea` and `areaReport`. `findingIdentity` now reads its dimension through `findingDimension`.

### Why / Intent
REVIEW.md states seven review areas in words. Later cards T0-REVIEW-R3-AREAS and T0-REVIEW-STATS-AREAS need the same table in code.

### How / Behaviour
`findingDimension` returns the leading digit string after the opening tags and before the location. `findingArea` reads that string in base 10 and finds the area that holds it, else `unclassified`. `areaReport` groups reasons into the seven areas and `unclassified`, in order.

### System impact
No command output changes. The finding identity stays the same, because the dimension stays the digit string as written.

### Security
No new input, file, network or credential use.

### Tests and review
Five new rows in `tests/core/review-policy.test.ts`. A test holds `REVIEW_AREAS` equal to the `## Review areas` section of both REVIEW.md copies.

### Risk
Low. A change to the REVIEW.md areas without a change to the table makes a test fail.

### Ownership
The loop maintainers own `src/core/review-policy.ts`.

### Docs
The changelog fragment `changelog.d/T0-REVIEW-AREA-TABLE.md` records the change. No loop behaviour changes, so ARCHITECTURE.md and OPERATIONS.md stay as they are.

## Attempt evidence

### Attempt 1

RED, commit e43d7497 (test only, on main 0460c1bc), rerun with the final test file against main's `src/core/review-policy.ts`:
`node --test --test-name-pattern "REVIEW_AREAS|findingDimension|findingIdentity keeps|findingArea|areaReport" tests/core/review-policy.test.ts`

```
    not ok 1 - REVIEW_AREAS holds the seven areas of both REVIEW.md copies in order, each dimension 1 to 19 in one area
      error: |-
        REVIEW.md
        + actual - expected
        + undefined
    not ok 2 - findingDimension is the leading digit string after the opening tags and before the location
      error: 'policy.findingDimension is not a function'
    ok 3 - findingIdentity keeps the dimension as written: 06 and 6 keep the identities they had
    not ok 4 - findingArea maps each dimension 1 to 19 to its area and anything else to unclassified
      error: 'policy.findingArea is not a function'
    not ok 5 - areaReport lists the seven areas then unclassified, each with its reasons in the order given
      error: "Cannot read properties of undefined (reading 'map')"
# tests 5
# pass 1
# fail 4
# skipped 0
# duration_ms 269.8373
```

The identity literals of item 3 (`be9689ccf94e614f` for `06`, `d554bf65538efe78` for `6`) were printed by main's `findingIdentity` at 0460c1bc before the change.

DoD (`npm run typecheck && npm run check:tree && node --test tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/scenarios/finding-identity.test.ts tests/surface/changelog-fragments.test.ts`): exit 0, combined run

```
# tests 75
# pass 75
# fail 0
# skipped 0
# duration_ms 8464.676
```

Per file:

```
== tests/core/review-policy.test.ts
# tests 61
# pass 61
# fail 0
# skipped 0
# duration_ms 301.6144
== tests/core/finding-identity.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 247.8736
== tests/scenarios/finding-identity.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 8439.2918
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1098.5392
```

`git diff --numstat 0460c1bc` (card file excluded), 107 lines on a budget of 110:

```
1	0	changelog.d/T0-REVIEW-AREA-TABLE.md
38	3	src/core/review-policy.ts
64	1	tests/core/review-policy.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | `REVIEW_AREAS holds the seven areas of both REVIEW.md copies in order, each dimension 1 to 19 in one area` | pass; RED on main (actual undefined) |
| 2 | `findingDimension is the leading digit string after the opening tags and before the location` | pass; RED on main (not a function) |
| 3 | `findingIdentity keeps the dimension as written: 06 and 6 keep the identities they had`; `tests/core/finding-identity.test.ts` 3/3 and `tests/scenarios/finding-identity.test.ts` 7/7, no line changed | pass on main and after |
| 4 | `findingArea maps each dimension 1 to 19 to its area and anything else to unclassified` | pass; RED on main (not a function) |
| 5 | `areaReport lists the seven areas then unclassified, each with its reasons in the order given` | pass; RED on main (REVIEW_AREAS undefined) |
| 6 | RED run above: rows 1, 2, 4, 5 fail each on the missing export, row 3 passes, the file loads | met |
| 7 | `changelog.d/T0-REVIEW-AREA-TABLE.md` states R1 to R4 and "No command output changes."; `tests/surface/changelog-fragments.test.ts` 4/4 | pass (reviewer-verified) |
| 8 | `npm run typecheck` and `npm run check:tree` in the DoD, exit 0 | pass |

Guard sweep (each guard loosened in `src/core/review-policy.ts`, `node --test tests/core/review-policy.test.ts`, then restored):

| Guard | Loosened form | Result |
|---|---|---|
| G1 cut at the first location in `findingDimension` | read the whole reason | equivalent: `FINDING_LOCATION` matches at an `@`, and neither `LEADING_TAGS` nor `^\s*(\d+)` can match an `@`, so the match on the whole reason never reaches past the cut; kept because R2 names the prefix |
| G2 `LEADING_TAGS` strip | no strip | # pass 57 # fail 4: rows 2, 3, 4, 5 |
| G3 `^` anchor of the digit regex | no anchor | # pass 60 # fail 1: row 2 |
| G4 `\d+` quantifier | `\d` | # pass 57 # fail 4: rows 2, 3, 4, 5 |
| G5 base-10 read in `findingArea` (`Number`) | string match of the digit string | # pass 60 # fail 1: row 4 (`06`) |
| G6 `areaReport` filter by area | every reason in every entry | # pass 60 # fail 1: row 5 |
| G7 `unclassified` after the seven areas | `unclassified` first | # pass 60 # fail 1: row 5 |
| G8 the table rows | dimension 18 moved to 17 | # pass 59 # fail 2: rows 1, 4 |
