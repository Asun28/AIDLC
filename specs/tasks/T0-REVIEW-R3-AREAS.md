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
