---
id: T0-REVIEW-R3-AREAS
title: "aidlc review r3 lists the reasons of a decided review under the seven review areas, and its JSON gives the count of each area"
status: merged
branch: T0-REVIEW-R3-AREAS
worktree: D:\wt\AIDLC\T0-REVIEW-R3-AREAS
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/review-r3-areas.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-R3-AREAS.md
  - specs/tasks/T0-REVIEW-R3-AREAS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/review-r3-areas.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For a decided review (outcome `pass`, `block-defect` or `block-advisory`) the JSON form of `aidlc review r3` shall hold `areas`, the eight entries of `areaReport` (card T0-REVIEW-AREA-TABLE) of the decision's `reasons` that its `advisory` list does not hold, as `{ area, findings }` with `findings` the number of reasons, and every other member as on main.
  - R2. For a decided review the line form shall print, in place of the reason list and of `  no findings`, one entry for each of the seven areas from the same reasons as R1, `  <area>: No findings reported` or `  <area>: <n>` followed by each reason as `    - <reason>`, and the `unclassified` entry in the second form only when it holds a reason.
  - R3. For every other outcome both forms shall be as on main, with no `areas` member.
  - R4. `docs/OPERATIONS.md`, Formal review (R3) as a command, shall state R1 to R3, that the areas come from the dimension number of each reason and from no statement of the reviewer, and that an empty area means no finding was reported under it; `changelog.d/T0-REVIEW-R3-AREAS.md` states R1 and R2 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/review-r3-areas.test.ts`, new. Set the repository up as `cliRepo` of `tests/scenarios/review-no-run.test.ts` does (from line 51): a Node reviewer script under `_local/` that prints the fixture verdict JSON as its last line (`REVIEWER`, lines 21 to 26), `formalReview.command` naming it, and every `aidlc` call made in this process through `runCliInProcess`, with no child process for the CLI. Use a fresh repository for the JSON, line-form and pass cases; validate variable receipt fields against their fixture records rather than comparing timings and temporary paths across executions. [R1] [R2] [dod arm 3]
  - 2. Same file. A blocked review with reasons on dimensions 6, 6 and 14 prints JSON whose `areas` is the eight entries in order with the counts 2 under Testing and verification, 1 under PR hygiene and documentation (including scope) and 0 elsewhere, and whose other members are those of main for that verdict. Fails on main, where the member is missing. [R1] [dod arm 3]
  - 3. Same file. With `--no-json` the output of that review holds, between its first line and its `state=` line, the seven area entries in order, `  Testing and verification: 2` with its two reasons indented below it, `  PR hygiene and documentation (including scope): 1` with its reason, `No findings reported` for the five empty areas and no `unclassified` entry. A pass prints seven `No findings reported` entries. Fails on main. [R2] [dod arm 3]
  - 4. Same file. A mixed defect/advisory verdict leaves advisory text unchanged and excludes it from area counts and grouped reasons. [R1] [R2] [dod arm 3]
  - 5. Same file, a preservation test that passes on main. A review that returns no verdict prints the reason list and the JSON of main, with no `areas` member and no area entry. [R3] [dod arm 3]
  - 6. RED is behavioural. Items 2 to 4 fail on main on the changed output, none on an import; item 5 is a preservation test that passes on main. [dod arm 3]
  - 7. `tests/scenarios/review-no-run.test.ts` and `tests/scenarios/review-r3-wait.test.ts` pass with no line changed. [R1] [R3] [dod arm 3]
  - 8. The docs state R4 and the changelog R1 and R2 (reviewer-verified against the diff). [R4] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-REVIEW-AREA-TABLE]
budget: 220
size_exception: "Owner, in session 2026-12-02 (ruling 1A): approved at the size Codex estimated before intake (about 220: about 165 test lines for the acceptance cases plus about 30 implementation, docs and changelog lines); the source-card cap is 150."
tdd: true
sweep: "Main ba595eca (refreshed before intake). T0-REVIEW-AREAS (a76e0437, REVIEW.md@9) and T0-REVIEW-AREA-TABLE (c1cd583d) merged: `src/core/review-policy.ts` exports `findingDimension` (`:367`), `REVIEW_AREAS` (`:376`), `findingArea` (`:390`) and `areaReport` (`:396`), which returns `{ area, reasons }` per area, so a count is `reasons.length` after the exact-string advisory removal. The `summary` of the `review r3` action is `src/cli/main.ts:1344` and its line form `:1345`; `git grep -n -F 'no findings' -- src/cli/main.ts` gives that line and the line form of `review pre`, which stays. `classifyVerdict` (`src/core/review-policy.ts:92`) gives `reasons: []` for a pass (`:103`) and the verdict's reasons for a block (`:110`); it keeps the reasons of a failed verdict (`:101`) and gives a generated status text for a missing verdict (`:96-97`) and a stale one (`:100`), which is why R3 leaves those outcomes as on main. `CardRunner.formalReview` takes `advisory` from the panel (`src/loop/card-runner.ts:2737`), and `enforceCitations` (`src/review/pre-review.ts:924-948`) has already moved the uncited and tagged reasons of a command review there, so R1 removes by exact string only what a decision still holds in both lists. `tests/scenarios/review-no-run.test.ts:196-197` reads a decided `review r3` JSON result and asserts `outcome: 'pass'` and `decisions: 1`; it does not inspect reasons or areas. Its `cliRepo` (line 51) writes the Node reviewer `REVIEWER` (lines 21 to 26), which prints a pass only, and runs each command in this process when `child` is false (`:87`), so the new tests use that mode; its `cli` wrapper (`:100`) appends `--json`, so the line-form case calls `raw` or `runCliInProcess` with `--no-json`, which `src/cli/main.ts:84` honours on a stream that is no TTY. `tests/scenarios/card-goal.test.ts:61` and `tests/scenarios/card-terminal-goal.test.ts:41` list refusal cases. `tests/scenarios/review-r3-wait.test.ts:176,194,209,232` invokes R3 for error and wait cases; its setup configures the reviewer `aidlc-test-no-reviewer` (`:126`), runs the bin as a child process (`:142-146`) and reaches the review step (`:152-161`)."
forbid: [network, credentials]
non_goals:
  - "a change to the verdict document, to `VERDICT_SCHEMA`, to a gate, to `classifyVerdict` or to what a reason blocks"
  - "the areas in `aidlc review pre`, in the directive of `card next`, in a pull request or in a file under `.review/`"
  - "the areas in `aidlc review stats` (card T0-REVIEW-STATS-AREAS)"
  - "an area for the advisory reasons: the `advisory` member and its line stay as on main"
doc_sync: "docs/OPERATIONS.md, Formal review (R3) as a command"
---

# T0-REVIEW-R3-AREAS

## Deliverable
The third card of the owner's request of 2026-12-01: the review reports by the seven areas. Card T0-REVIEW-AREAS puts the areas in `REVIEW.md` and card T0-REVIEW-AREA-TABLE gives the loop the table. This card shows the areas where a decided formal review is read: `aidlc review r3` groups the reasons of the decision under the seven areas, in the order of `REVIEW.md`, and its JSON gives the count of each area. The grouping is computed from the dimension number each reason already carries. The reviewer states nothing new, the verdict document does not change, and an empty area reads `No findings reported`, never checked or passed.

The line form of a block, after this card:

    formal review codex: block-defect (success, 91234 ms); decisions 1/2, blocks 1
      Security and data privacy: No findings reported
      Code quality and maintainability: No findings reported
      Architecture and system design: No findings reported
      Testing and verification: 2
        - [spec] [P0] 6 tests (class: no-red) @ tests/a.test.ts:3: ... -> ...
        - [spec] [P0] 6 tests (class: no-red) @ tests/b.test.ts:9: ... -> ...
      Performance and scalability: No findings reported
      Reliability and observability: No findings reported
      PR hygiene and documentation (including scope): 1
        - [spec] [P2] 14 scope (class: extra-flag) @ src/a.ts:7: ... -> ...
    state=REVIEW_FIX; next: `aidlc card next <id>`

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
`aidlc review r3` groups the reasons of a decided review under the seven review areas of `REVIEW.md`. Its JSON adds `areas`, the number of reasons in each area.

### Why / Intent
The owner asked on 2026-12-01 that the review reports by area. This is the third card of that request.

### How / Behaviour
For `pass`, `block-defect` and `block-advisory`, `areaReport` groups the reasons by the dimension number each reason names. Reasons that the `advisory` list holds are removed by exact string first. The line form prints each area with `No findings reported` or its count and reasons. It prints `unclassified` only when that area holds a reason.

### System impact
Only the `review r3` output changes. The verdict document, the gates, `classifyVerdict` and the records do not change.

### Security
No new input, file or process. The output prints the same reason text as before.

### Tests and review
`tests/scenarios/review-r3-areas.test.ts` runs the CLI in process against a fake reviewer. It covers a block, a pass, an advisory block, a mixed advisory verdict and a review with no verdict. A guard sweep loosened each added guard. R3 decision 1 blocked on two weak test checks; attempt 2 checks each variable member against its invocation's records.

### Risk
Low. A script that parses the old line form of a decided review sees area entries in place of `  - <reason>` lines. The JSON keeps every old member.

### Ownership
The `review r3` command in `src/cli/main.ts`.

### Docs
`docs/OPERATIONS.md`, Formal review (R3) as a command, gets one paragraph. `changelog.d/T0-REVIEW-R3-AREAS.md` records the change.

## Attempt evidence

Attempt 2 (REVIEW-FIX of R3 decision 1, block-defect, two findings, both in `tests/scenarios/review-r3-areas.test.ts`; `src/cli/main.ts`, the docs and the changelog are unchanged):

- `receipt-values-unverified` (:94): `reviewed` now reads the one `.result.json` envelope of the invocation under `<repo>/.review/` before cleanup and whether its `verdictRef` and `logRef` files exist. `json` asserts that the three members equal the envelope's and that both files exist; `lineForm` asserts the whole first line, with the envelope's `durationMs`. The same class swept: every JSON case goes through `json` and every line-form case through `lineForm`, so no case checks a variable member by type alone.
- `preservation-test-self-oracle` (:146): acceptance 5 now asserts main's values as literals: `outcome: 'no-verdict'`, `mergeBlocking: false`, `runStatus: 'malformed'`, `decisions: 0`, `blocks: 0`, `reasons: ['missing or malformed verdict; never pass']`, `advisory: []`, `state: 'SHIP'`, no `areas` member, and the whole line form (first line, `  - missing or malformed verdict; never pass`, the `state=SHIP` line).

The repaired test file on the code of main 538f8b3f (`src/cli/main.ts` of main in place, then the candidate's restored): acceptance 5 passes, the five others fail:

```
    not ok 1 - acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 under testing, 1 under PR hygiene, 0 elsewhere [R1]
    not ok 2 - acceptance 3: the line form of that block lists the seven areas with their reasons and no unclassified entry [R2]
    not ok 3 - acceptance 3: a pass prints seven No findings reported entries and its JSON counts 0 in each area [R1] [R2]
    not ok 4 - acceptance 2 and 3: an advisory block counts its reason with no dimension under unclassified, which the line form then lists [R1] [R2]
    not ok 5 - acceptance 4: an uncited reason stays in advisory as written and is in no area count or area entry [R1] [R2]
    ok 1 - acceptance 5: a review with no verdict prints its reason list and the JSON of main, with no areas member and no area entry [R3]
# tests 6
# suites 2
# pass 1
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 17717.8882
```

Attempt 2 DoD run: exit 0. Raw summaries, check:tree then the four files together:

```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4079.4284
# tests 25
# suites 8
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 23284.035
```

Each DoD test file alone, attempt 2, exit 0 each:

```
== tests/scenarios/review-r3-areas.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 36648.2047
== tests/scenarios/review-no-run.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 13267.713
== tests/scenarios/review-r3-wait.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 18114.5548
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1308.6593
```

`git diff --numstat 538f8b3f -- . ':!specs'` at attempt 2 (budget 220): total 183 lines.

```
1	0	changelog.d/T0-REVIEW-R3-AREAS.md
2	0	docs/OPERATIONS.md
9	3	src/cli/main.ts
168	0	tests/scenarios/review-r3-areas.test.ts
```

The guard sweep below ran at attempt 1; attempt 2 changes no guard and only strengthens assertions.

Attempt 1 RED: commit 100bb347 holds `tests/scenarios/review-r3-areas.test.ts` alone, run on the code of main 538f8b3f. Raw summary of that run:

```
# tests 5
# suites 2
# pass 1
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20096.0055
```

The four failures are on the changed output, none on an import: acceptance 2 and 4 on `areas` (`+ undefined`), acceptance 3 (block) on the line form (`+   '  - [spec] [P0] 6 tests (class: no-red) @ src/t0-ra.ts:1: ...'`), acceptance 3 (pass) on `+   '  no findings'`. Acceptance 5 passed on main (a preservation test). After RED one test was added for the guard sweep (`acceptance 2 and 3: an advisory block ...`); no assertion of the RED commit changed.

| Item | Proof | Result |
|---|---|---|
| 1 | every test of `tests/scenarios/review-r3-areas.test.ts` runs `aidlc` through `runCliInProcess` on a fresh repository; from attempt 2, `durationMs`, `verdictRef` and `logRef` of each JSON result equal the result envelope that invocation published under `.review/` (read before the repository is removed, both files present), and the duration of each line form's first line equals its envelope's | pass |
| 2 | `acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 under testing, 1 under PR hygiene, 0 elsewhere [R1]`; also `acceptance 2 and 3: an advisory block counts its reason with no dimension under unclassified ...` | pass |
| 3 | `acceptance 3: the line form of that block lists the seven areas ...` and `acceptance 3: a pass prints seven No findings reported entries ...` (both `--no-json`) | pass |
| 4 | `acceptance 4: an uncited reason stays in advisory as written and is in no area count or area entry [R1] [R2]` | pass |
| 5 | `acceptance 5: a review with no verdict prints its reason list and the JSON of main, with no areas member and no area entry [R3]`, passed on main in the RED run | pass |
| 6 | the RED run above | fail on main as required |
| 7 | `tests/scenarios/review-no-run.test.ts` and `tests/scenarios/review-r3-wait.test.ts`, no line changed (`git diff --numstat 538f8b3f` lists neither) | pass |
| 8 | `docs/OPERATIONS.md` paragraph "Areas in `aidlc review r3`", `changelog.d/T0-REVIEW-R3-AREAS.md` | reviewer-verified at R3 |
| 9 | `npm run typecheck` and `npm run check:tree` in the DoD run | pass |

DoD run (`npm run typecheck && npm run check:tree && node --test <the four files>`): exit 0. Raw summaries, check:tree then the four files together:

```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3946.0636
# tests 25
# suites 8
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 23449.2525
```

Each DoD test file alone, exit 0 each:

```
== tests/scenarios/review-r3-areas.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 20759.4545
== tests/scenarios/review-no-run.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 15147.4887
== tests/scenarios/review-r3-wait.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 17049.413
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 2038.4641
```

Docs pins also run: `node --test tests/surface/doc-claims.test.ts tests/surface/readme.test.ts tests/surface/command-lines.test.ts tests/scenarios/candidate-pins.test.ts tests/surface/loop-evidence-docs.test.ts`: `# tests 58`, `# pass 58`, `# fail 0`.

`git diff --numstat 538f8b3f -- . ':!specs'` (budget 220, card file excluded):

```
1	0	changelog.d/T0-REVIEW-R3-AREAS.md
2	0	docs/OPERATIONS.md
9	3	src/cli/main.ts
152	0	tests/scenarios/review-r3-areas.test.ts
```

Total 167 lines.

Guard sweep: each anchor occurs once in `src/cli/main.ts`; each mutant ran `node --test tests/scenarios/review-r3-areas.test.ts`, then the file was restored. Raw lines:

```
decided: always true: exit 1; # tests 6, # pass 5, # fail 1; failed: acceptance 5: a review with no verdict prints its reason list and the 
decided: drop pass: exit 1; # tests 6, # pass 5, # fail 1; failed: acceptance 3: a pass prints seven No findings reported entries and its
decided: drop block-defect: exit 1; # tests 6, # pass 3, # fail 3; failed: acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 und | acceptance 3: the line form of that block lists the seven areas with t | acceptance 4: an uncited reason stays in advisory as written and is in
decided: drop block-advisory: exit 1; # tests 6, # pass 5, # fail 1; failed: acceptance 2 and 3: an advisory block counts its reason with no dimens
advisory filter removed: exit 0; # tests 6, # pass 6, # fail 0; failed: none
unclassified filter: always shown: exit 1; # tests 6, # pass 4, # fail 2; failed: acceptance 3: the line form of that block lists the seven areas with t | acceptance 3: a pass prints seven No findings reported entries and its
unclassified filter: never shown: exit 1; # tests 6, # pass 5, # fail 1; failed: acceptance 2 and 3: an advisory block counts its reason with no dimens
empty-area branch: always count form: exit 1; # tests 6, # pass 3, # fail 3; failed: acceptance 3: the line form of that block lists the seven areas with t | acceptance 3: a pass prints seven No findings reported entries and its | acceptance 2 and 3: an advisory block counts its reason with no dimens
```

`equivalent:` the advisory filter (`.filter((x) => !r.advisory.includes(x))`, R1). On a command review `enforceCitations` (`src/review/pre-review.ts`) puts a reason in the kept reasons only when `citedReason` holds and in `advisory` only when it does not, so one string is never in both; a pass carries `reasons: []` (`classifyVerdict`), and a panel adds ` (<perspective>)` to each advisory note, a suffix that does not change whether the text is cited. No input reaching `review r3` puts one string in both lists, so no test can tell the filter from its removal. R1 requires it, and it is kept.
