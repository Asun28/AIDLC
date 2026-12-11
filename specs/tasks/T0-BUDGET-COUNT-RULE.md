---
id: T0-BUDGET-COUNT-RULE
title: "The docs, the card templates and the planner and lane instructions state that a card budget counts the added plus deleted lines outside the card file"
status: merged
branch: T0-BUDGET-COUNT-RULE
worktree: D:\wt\AIDLC\T0-BUDGET-COUNT-RULE
allow_paths:
  - docs/OPERATIONS.md
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - .claude/skills/aidlc-loop/card-loop.md
  - templates/claude/skills/aidlc-loop/card-loop.md
  - tests/surface/budget-doc.test.ts
  - changelog.d/T0-BUDGET-COUNT-RULE.md
  - specs/tasks/T0-BUDGET-COUNT-RULE.md
dod_command: npm run typecheck && node --test tests/surface/budget-doc.test.ts tests/surface/card.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/OPERATIONS.md` shall hold, as the line directly after the paragraph that starts `Card size (card T0-CARD-SIZE).`, the paragraph of section Rule text.
  - R2. The `# budget:` line of `specs/tasks/_TEMPLATE.md` and of `templates/cards/_TEMPLATE.md` shall read `# budget: 150          # declared net changed lines (added+deleted) outside the card file; a merge gate only on the scaffold ship path, advisory on github and dry-run`.
  - R3. The budget bullet of `.claude/agents/planner.md` and of `templates/claude/agents/planner.md`, its lines joined by single spaces, shall hold `added plus deleted lines per card outside the card file`, and the two files shall stay byte-equal.
  - R4. The first line of step 2 of `.claude/agents/implementer.md` and of `templates/claude/agents/implementer.md` shall read `2. GREEN: implement inside \`allow_paths\` only, so that the general behaviour of each acceptance item passes; code that recognizes a test input to make it pass is not GREEN. Stay within the card's budget (added plus deleted lines outside the card file);`, and the two files shall stay byte-equal.
  - R5. In `.claude/skills/aidlc-loop/card-loop.md` and `templates/claude/skills/aidlc-loop/card-loop.md`, the sentence that starts `A diff over about 150 lines` shall read, its lines joined by single spaces, `A diff over about 150 lines outside the card file, not mandated => stop and ask.`, and the two files shall stay byte-equal.
  - R6. `changelog.d/T0-BUDGET-COUNT-RULE.md` shall hold one line in the form of `changelog.d/README.md` that holds `outside the card file`, `## PR summary` and `## Attempt evidence`.
  - R7. The candidate shall change no file under `src/`, no other card file, no line of `tests/surface/card.test.ts`, `tests/surface/templates.test.ts` or `tests/surface/guard-sweep.test.ts`, and no line 2 of step 2 of `implementer.md`.
acceptance:
  - 1. `tests/surface/budget-doc.test.ts`: the `LINE` constant becomes the line of R2, and acceptance 1 of that file passes for both templates. It fails on main, where the templates hold the old line. [R2] [dod arm 2]
  - 2. Same file, new test: `docs/OPERATIONS.md` split on line feeds holds the paragraph of section Rule text once, at the index after the line that starts `Card size (card T0-CARD-SIZE).`. It fails on main. [R1] [dod arm 2]
  - 3. Same file, new test: in each copy of `planner.md`, the lines from the one that starts `- For T1/T2:` up to the next line that starts `- ` or is empty, joined by single spaces after trimming, hold the phrase of R3. The two copies are byte-equal. It fails on main. [R3] [dod arm 2]
  - 4. Same file, new test: each copy of `implementer.md` holds the line of R4 exactly once, directly before the line `   a diff over about 150 lines not mandated by the card means stop and ask.`. It fails on main. The line keeps the text that T0-PROMPT-QUALITY-BAR (PR 805) added to it. [R4] [dod arm 2]
  - 5. Same file, new test: in each copy of `card-loop.md`, the text with each line feed and the indent after it made one space holds the sentence of R5. The two copies are byte-equal. It fails on main. [R5] [dod arm 2]
  - 6. Same file, new test: `fragmentEntry(root, 'T0-BUDGET-COUNT-RULE')` from `tests/infra/changelog.ts` holds `outside the card file`, `## PR summary` and `## Attempt evidence`. It fails on main, where the file is absent. [R6] [dod arm 2]
  - 7. `tests/surface/card.test.ts` (the `Card size` paragraph pin at `:439`), `tests/surface/templates.test.ts` (byte caps and copy parity) and `tests/surface/guard-sweep.test.ts` (the step-2 anchor) pass with no line changed. `tests/surface/changelog-fragments.test.ts` passes with the new fragment. [R6] [R7] [dod arm 2]
  - 8. Guard sweep in the attempt evidence, each row one edit, the named file run alone, then restored by copy: the old `LINE` back in one template fails item 1; the paragraph moved one line down fails item 2; the planner phrase moved out of the budget bullet into another bullet fails item 3; one copy of each pair changed alone fails its parity check. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 9. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 70
tdd: true
sweep: "Main f462d5a9. Owner ruling in session 2026-12-05: a card budget excludes the `## PR summary` and `## Attempt evidence` sections the lane adds to the card file. `git grep -n -E 'budget: 150|net changed lines|budgets about|over about 150|card.s budget' -- docs src tests templates specs/tasks/_TEMPLATE.md .claude PR-TEMPLATE.md`. The texts: `docs/OPERATIONS.md:87` (Card size paragraph, pinned whole by `tests/surface/card.test.ts:439`, silent on what counts); `specs/tasks/_TEMPLATE.md:38` and `templates/cards/_TEMPLATE.md:37` (the `# budget:` line, pinned by `tests/surface/budget-doc.test.ts:13`); `.claude/agents/planner.md:22-23` and its byte-equal copy (`budgets about <= 150 net lines per card`, no pin); `.claude/agents/implementer.md:20-21` and its byte-equal copy (line 2 of step 2 is the anchor `STEP2_LINE2` of `tests/surface/guard-sweep.test.ts:32`; the test checks only that the line before it starts with `2. GREEN`, `:56`); `.claude/skills/aidlc-loop/card-loop.md:54-55` and its byte-equal copy (`A diff over about 150 lines the card does not mandate => stop and ask.`). `card-loop.md` is 6483 bytes against the cap of 6500 (`tests/surface/templates.test.ts:20`); R5 adds 10 bytes, so 6493. No code renders budget guidance: `src/artifacts/card.ts:164` prints the `[CARD-SIZE]` finding and :391 sets the projected default. No code measures the budget on the github or dry-run ship path (`docs/OPERATIONS.md:168`). Earlier lanes already ran `git diff --numstat` with the card file excluded (the evidence of `specs/tasks/T0-GRACE-CONST.md`). Cards that state the old count in their own Budget section: T0-PUBLIC-SURFACE-LIST, T0-REVIEW-EVIDENCE-IDS and twelve T1-ORCH cards; the four cards of commit 09b5b831 state the new one."
forbid: [network, credentials]
non_goals:
  - "editing the Budget section or the `budget` of any other card: under the rule an old table only overstates its own count"
  - "a check in `aidlc cards validate` or a ship path that measures a diff against `budget`"
  - "the 150 limit itself, `MAX_CODE_CARD_BUDGET` and the `[CARD-SIZE]` check"
hygiene: "Add the new paragraph as its own line after line 87 and leave line 87 byte-equal, so the pin of `tests/surface/card.test.ts:439` holds. Keep each pair of copies byte-equal and ASCII, and keep `card-loop.md` at or under 6500 bytes. Leave line 2 of step 2 of `implementer.md` byte-equal: it is the guard-sweep anchor. Restore a guard-sweep edit by copy from a backup: the PreToolUse hook refuses `git checkout --`. Overlap, main f462d5a9: `docs/OPERATIONS.md` is in the allow_paths of 14 active cards (status `todo`, no `superseded_by`): T0-GRACE-STORED-GE, T0-LOCK-DUMMY-READ-DROP, T0-RELEASE-DEADLINE-EXTEND, T1-DOD-GATE, T1-INIT-HOOK-LOCAL-DOCS, T1-INIT-PROFILE, T1-ORCH-SKILL, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN; this card runs in no parallel lane beside them."
doc_sync: required
---

# T0-BUDGET-COUNT-RULE

## Deliverable
The owner's ruling of 2026-12-05 is written where planners and lanes read budget guidance: a card budget counts the added plus deleted lines outside the card file.

## Why
Six code cards counted their own PR summary and attempt evidence in the budget and overran it (151 to 253 lines against 150). The owner ruled on 2026-12-05 that those card sections do not count. The rule is now only in the Budget sections of four cards (commit 09b5b831).

## Rule text
R1 and acceptance 2. One line in `docs/OPERATIONS.md`:

Budget count (card T0-BUDGET-COUNT-RULE). A card's `budget` counts the added plus deleted lines of its lane outside the card file. The `## PR summary` and `## Attempt evidence` sections the lane adds to the card file do not count (owner ruling 2026-12-05). A Budget section of an older card that lists those sections overstates its own count; it is not edited.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `docs/OPERATIONS.md`: one paragraph, one blank line | 2 |
| Two template lines, each replaced | 4 |
| Two planner bullets, two lines each replaced | 8 |
| Two implementer lines, each replaced | 4 |
| Two `card-loop.md` copies, two lines each replaced | 8 |
| `tests/surface/budget-doc.test.ts`: `LINE` replaced; five new tests, one shared reader | 34 |
| Changelog fragment | 1 |
| Total | 61 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/budget-doc.test.ts tests/surface/card.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 fail on main and pass after; items 7 and 9 pass after.
