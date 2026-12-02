---
id: T0-CARDS-IMPACT-WRITERS
title: "The planner's ready check and the plan and project-cards narrations tell the card writer to read aidlc cards impact for each card"
status: merged
branch: T0-CARDS-IMPACT-WRITERS
worktree: D:\wt\AIDLC\T0-CARDS-IMPACT-WRITERS
allow_paths:
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - src/loop/controller.ts
  - tests/scenarios/project-cards-narration.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARDS-IMPACT-WRITERS.md
  - specs/tasks/T0-CARDS-IMPACT-WRITERS.md
dod_command: npm run typecheck && node --test tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/scenarios/web-route.test.ts tests/scenarios/narration-quote.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Both planner copies shall hold the item of section `Planner text` in their Ready check list.
  - R2. The four narrations that hold the lesson sentence of `cardWriterLessons` (`src/loop/controller.ts:324`) shall hold the sentence of section `Narration text` directly after it.
  - R3. `changelog.d/T0-CARDS-IMPACT-WRITERS.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
  - R4. `docs/OPERATIONS.md` shall hold a paragraph stating that (a) the planner's Ready check and (b) the `plan` and `project-cards` narrations ask for `aidlc cards impact <id>` on each card.
acceptance:
  - 1. `tests/scenarios/project-cards-narration.test.ts`, one test per narration of R2, with no lessons file. The existing test covers the `project-cards` narration of a T0 goal with a resolved card (`:337`); its `SUFFIX` (`:8`) gains one space and the sentence of `Narration text`. New tests cover the `project-cards` narration of a goal with an accepted plan (`:345`) and of a goal with no registered card (`:363`), and the `plan` narration of a T1 goal (`:351`). Each narration ends with the lesson sentence, one space and that sentence. The `:345` and `:363` narrations equal their whole text of main with the sentence appended. Each added or changed narration assertion holds the sentence and fails on main. [R2] [dod arm 2]
  - 2. With no line changed, `tests/scenarios/card-writer-lessons.test.ts` passes: `:97` keeps the text of main before the lesson sentence in all five directives, and `:94` to `:98`, `:119` and `:127` check with `includes` and order only. `tests/scenarios/narration-quote.test.ts` passes, and `tests/scenarios/web-route.test.ts:139` still finds the `plan` narration of a web goal ending with the lookup sentence. [R2] [dod arm 2]
  - 3. `.claude/agents/planner.md` and `templates/claude/agents/planner.md` hold the item of `Planner text`, character for character, directly after the item that starts `- No acceptance item asks for output` (`:54`); every other line is as on main (reviewer-verified against the diff). `tests/surface/templates.test.ts` passes with no line changed, `:921` among it, which holds the two copies equal. `tests/surface/mirror.test.ts` and `tests/surface/prose.test.ts` pass inside `npm run typecheck`. [R1] [dod arm 1] [dod arm 2]
  - 4. The changelog fragment holds its one line (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R3] [dod arm 2]
  - 5. The paragraph of R4 is new and stands directly after the Card impact paragraph (`docs/OPERATIONS.md:93`); it states (a) and (b), and no existing line of the file changes (reviewer-verified against the diff). [R4] [dod arm 1]
  - 6. The typecheck is clean and the `check:tree` list passes inside `npm run typecheck`. [dod arm 1]
depends_on: [T0-CARDS-IMPACT-CLI, T0-CARD-WRITING-RULES]
budget: 140
tdd: true
sweep: "Main at e800581d. Since the card commit 22ffad20, T0-CARDS-IMPACT-CLI (PR 743) added the command (`src/cli/main.ts:1126`) and its paragraph `docs/OPERATIONS.md:93`. T0-STE-CARD-ITEMS (PR 739) added Ready check items after the anchor, now at `.claude/agents/planner.md:54`. Three cards moved lines of `src/loop/controller.ts`, not `cardWriterLessons`. `git grep 'cards impact'` outside `specs/tasks/` finds only the command, its test, its changelog line and `OPERATIONS.md:93`. `cardWriterLessons` (`controller.ts:322`) returns the lesson sentence (`:324`) that four narrations append: `project-cards` at `:337`, `:345` and `:363`, and `plan` at `:351`, where `WEB_LOOKUP` (`:75`) may follow. `git grep` of `tests/` for the lesson sentence and the four narration texts: `project-cards-narration.test.ts:8` and `:19` pin a whole narration; `card-writer-lessons.test.ts:94` to `:98`, `:119` and `:127` check with `includes` and order; `web-route.test.ts:139` checks the end. `t0-flow.test.ts:2108` checks the PREPARE narration of `src/loop/card-runner.ts:1563`, not these, so it left the DoD. `aidlc cards impact --worktree` on this draft lists 11 references and 7 mentions for controller.ts, 1 mention for the template planner (templates.test.ts) and 80 mentions for OPERATIONS.md. No open card lists controller.ts or a planner copy. Eleven open cards list OPERATIONS.md. T0-CARD-DRIFT-REPORT, as refreshed on 2026-12-02, appends to the end of the `:93` paragraph, the line next to this card's new paragraph, so the two do not run in parallel. The other ten change other paragraphs: T1-DOD-GATE, T1-INIT-HOOK-LOCAL-DOCS, T1-INIT-PROFILE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN; the second to ship syncs its base. A trial of the three texts on e800581d (the sentence appended to the lesson sentence at `:324`, a new paragraph after `OPERATIONS.md:93`, the planner item) ran the 93 listed test files on Windows: 2375 tests, 0 failures, 16 skipped. On that trial `npm run typecheck` passed, and of the DoD files only the two tests of `project-cards-narration.test.ts` that `SUFFIX` pins failed."
forbid: [network, credentials]
non_goals:
  - "a gate on the report, a new field of a card for what was read, or an automatic change of a card's DoD"
  - "the prepare directive (card T0-CARD-DRIFT-PREPARE) and the implementer agent"
  - "retiring the lessons of 2026-11-25 to 2026-11-28 that ask for the grep by hand, an owner decision once the command has been used"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARDS-IMPACT-CORE. Refreshed on 2026-12-02 against main e800581d. The text must not say that a listed test passes: reading a test is not running it. Agent text is instruction text, so the planner item is proved by the diff and the mirror test, and the narration, which a program builds, by tests. RED: the tests of acceptance 1 fail on main on the missing sentence. Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE); the sweep names the trial run of them."
doc_sync: none
---

# T0-CARDS-IMPACT-WRITERS

## Deliverable
Whoever writes cards is told, where they already read their instructions, to run `aidlc cards impact` on each draft card and to settle every test file and every other open card it lists before the card runs.

The command exists since card T0-CARDS-IMPACT-CLI (PR 743). No agent file, skill or narration names it yet.

## Planner text
One item, added to the `Ready check` list of both planner copies:

```
- `aidlc cards impact <id>` was read for every card (with `--worktree`
  for a card edited in a worktree): each test file it lists is in the
  card's DoD or was read and found unaffected, which does not say that
  it passes, and each other card it lists is ordered with this one by
  `depends_on` or named in `sweep`.
```

## Narration text
One sentence, with a space before it, directly after the lesson sentence:

```
After each draft card file exists, read `aidlc cards impact <id>` (with `--worktree` for a card edited in a worktree): every listed test is in its DoD or was read and found unaffected, and every other listed card is ordered by `depends_on` or named in `sweep`.
```

## Budget
Added plus deleted lines of the lane. The refresh of this card is committed to main before the lane starts, so it does not count.

| Part | Lines |
|---|---|
| `src/loop/controller.ts:324`: the sentence, and the doc comment of `cardWriterLessons` | 4 |
| `tests/scenarios/project-cards-narration.test.ts`: `SUFFIX` and two constants (8), three new tests of 11 to 14 lines (39), imports (3) | 50 |
| The two planner copies, 5 lines each | 10 |
| `docs/OPERATIONS.md`: a blank line and the paragraph | 2 |
| The changelog fragment | 1 |
| This card: Attempt evidence (RED and DoD output, numstat, item table) about 35, PR summary about 30 | 65 |
| Total | 132 |

`budget: 140` keeps 8 lines of margin. The `src/` part is 4 lines.

## Acceptance
```powershell
npm run typecheck && node --test tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/scenarios/web-route.test.ts tests/scenarios/narration-quote.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Card writers are now told to run `aidlc cards impact <id>` on each draft card. The planner's Ready check and four narrations of the `plan` and `project-cards` directives carry the request.

### Why / Intent
The command exists since card T0-CARDS-IMPACT-CLI, but no agent file or narration named it. A gate on the report was not chosen; it is a non-goal of the card.

### How / Behaviour
`cardWriterLessons` in `src/loop/controller.ts` appends one sentence to the lesson sentence. Each narration that carries the lesson sentence now carries the new sentence after it.

### System impact
Agents that read the narrations get one more sentence. The planner copies get one more Ready check item.
CLI/API/state compatibility: Only narration text changes. No command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: the change adds a string constant only.
Concurrency and locking: Not applicable: no lock or file write changes.

### Security
Permissions and trust boundaries: Not applicable: no new path runs or reads anything.
Untrusted input: Not applicable: the sentence is a fixed literal.
Secrets and personal data: Not applicable: the text holds no data.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/project-cards-narration.test.ts` checks all four narrations for the new sentence after the lesson sentence. The two pinned tests gain the sentence; three tests are new.
Failure cases: Each changed assertion failed on main for the missing sentence.
Evidence and verification limits: The DoD and the test files that read `docs/OPERATIONS.md` ran on Windows; see Attempt evidence. CI runs the full suite and the build.

### Risk
Low: the change is narration text, a planner item and documentation.
Failure and detection: A wrong sentence shows as a failure of the narration tests.
Rollback and state recovery: Revert the merge commit. The change leaves no stored state.

### Ownership
Card T0-CARDS-IMPACT-WRITERS, goal g-20261202074645-b9786f.

### Docs
`docs/OPERATIONS.md` gains one paragraph after Card impact. `changelog.d/T0-CARDS-IMPACT-WRITERS.md` holds the changelog line.

## Attempt evidence

Attempt 1, Windows, Node from `node_modules` of main. RED commit a23aac9e, `node --test tests/scenarios/project-cards-narration.test.ts`; all five fail on the missing sentence, exit 1.
Lines in order: RED; DoD (exit 0) `check:tree` inside `npm run typecheck`; DoD the six files; one `node --test` run (exit 0) of the 85 test files that hold `OPERATIONS.md` (`grep -rl "OPERATIONS.md" tests/`).
```
# tests 5 / # pass 0 / # fail 5 / # skipped 0 / # duration_ms 727.5666
# tests 176 / # pass 176 / # fail 0 / # skipped 0 / # duration_ms 4995.7933
# tests 268 / # pass 268 / # fail 0 / # skipped 0 / # duration_ms 5422.6971
# tests 2336 / # pass 2320 / # fail 0 / # skipped 16 / # duration_ms 346124.0823
```
`git diff --numstat fa5654eb`, card file left out:
```
5	0	.claude/agents/planner.md
1	0	changelog.d/T0-CARDS-IMPACT-WRITERS.md
2	0	docs/OPERATIONS.md
4	2	src/loop/controller.ts
5	0	templates/claude/agents/planner.md
47	2	tests/scenarios/project-cards-narration.test.ts
```
Guard sweep: the change adds no guard; it appends a fixed string to `checkLessons`.

| Item | Proof | Result |
|---|---|---|
| 1 | `project-cards-narration.test.ts`, 5 tests, RED above then DoD | fail on main, pass |
| 2 | `card-writer-lessons`, `narration-quote`, `web-route` tests in the DoD, no line changed | pass |
| 3 | diff of both planner copies; `templates.test.ts`, `mirror.test.ts`, `prose.test.ts` in the DoD | pass |
| 4 | the fragment line; `changelog-fragments.test.ts` in the DoD | pass |
| 5 | diff of `docs/OPERATIONS.md`: 2 added lines after `:93`, none deleted | 2 0 |
| 6 | `npm run typecheck` with `check:tree` | exit 0 |
