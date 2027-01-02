---
id: T0-TDD-MISSED-FAULTS
title: "Before the first review the implementer goes through a short list of gaps that reviews found on two or more cards, and records the result (issue 1834, part 3 and a piece of part 4)"
status: merged
branch: T0-TDD-MISSED-FAULTS
worktree: D:\wt\AIDLC\T0-TDD-MISSED-FAULTS
allow_paths: [.claude/skills/tdd/SKILL.md, templates/claude/skills/tdd/SKILL.md, .claude/skills/tdd/references/missed-faults.md, templates/claude/skills/tdd/references/missed-faults.md, tests/surface/tdd-reference.test.ts, docs/OPERATIONS.md, changelog.d/T0-TDD-MISSED-FAULTS.md, specs/tasks/T0-TDD-MISSED-FAULTS.md]
dod_command: npm run typecheck && node --test tests/surface/tdd-reference.test.ts tests/surface/readme.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
requirements:
  - R1. The skill `tdd` shall have a reference file `references/missed-faults.md` with at most 10 entries, in which each entry gives the sign in the diff, what to try, the right result, the number of cards (two or more) and one source (card and finding).
  - R2. The reference file shall be ASCII and have at most 3500 bytes.
  - R3. The reference file shall say when an entry is added (a second card with the same gap that no automatic check can find) and when it is removed (an automatic check replaces it, or it found nothing in 30 cards).
  - R4. The section "The loop" of `tdd/SKILL.md` shall ask the implementer, before the first review, to go through the file and to put the command and its result, or why an entry does not apply, in `--evidence` of the attempt.
  - R5. `aidlc init` shall install the file, and the path list in `docs/OPERATIONS.md` shall name it in one added line.
  - R6. `tdd/SKILL.md` shall stay within 3500 bytes and keep each of its rules, and each file shall equal its copy under `templates/claude/`.
acceptance:
  - 1. tests/surface/tdd-reference.test.ts :: `T0-TDD-MISSED-FAULTS acceptance 1` - step 4 of "The loop", whole, in both trees. `tdd/SKILL.md` has, byte for byte, the SHA-256 that the test holds, so a change of any byte in any form fails. The checks of the section and of the text before it stay. RED with the tests alone. [R4] [R6] [dod arm 2]
  - 2. tests/surface/tdd-reference.test.ts :: `T0-TDD-MISSED-FAULTS acceptance 2` - ASCII, cap, number and form of the entries, and the two rules, in both trees. Each of the first three cells begins with a letter or a digit, or with a code span that does. The reference file has, byte for byte, the SHA-256 that the test holds, so a change of any byte in any form fails. RED with the tests alone. [R1] [R2] [R3] [dod arm 2]
  - 3. tests/surface/readme.test.ts :: `T1-INIT-SURFACE acceptance 2` passes with no line of it changed. It compares the paths that `init` writes with the list in `docs/OPERATIONS.md`. [R5] [dod arm 2]
  - 4. tests/surface/mirror.test.ts (in the typecheck), templates.test.ts and guard-sweep.test.ts pass, with no line changed. [R6] [dod arm 1] [dod arm 2]
  - 5. The five shortened places of `tdd/SKILL.md` lose no rule, as the table below says, and the diff of `docs/OPERATIONS.md` is one added line (reviewer-verified against the diff). [R5] [R6]
  - 6. Each entry holds for any language, and a name of this repository stands only in the column Source (reviewer-verified against the diff). [R1]
depends_on: [T0-DEPLOY-ACTIVE-GOAL]
budget: 150
tdd: true
sweep: "On ad4aba6d `git grep -ln 'skills/tdd/SKILL.md' -- docs README.md tests` gives docs/OPERATIONS.md, init.test.ts, evals.test.ts, guard-sweep.test.ts, hooks.test.ts and templates.test.ts: two hits in the document, of which only the path list needs the new file. readme.test.ts compares that list with what init writes. guard-sweep.test.ts pins the section Guards and its neighbours, which stay. templates.test.ts has the cap of SKILL.md."
forbid: [a change of an existing test, "a change of card-loop.md, of REVIEW.md or of a review prompt", a second changed line in docs/]
non_goals: ["A refusal or a warning of the loop when the record is missing. The owner has not decided it (issue 1834, open decision 1).", "A field of its own for the record, and its count in `aidlc review stats` (issue 1834, part 2).", "A claim that the list lowers the number of blocks. The stored records make that count possible."]
---

# T0-TDD-MISSED-FAULTS
PR text: `Part of #1834`.

The entries come from a count over the R3 findings of 28 cards. A gap with fewer than two cards has no entry.

To change `tdd/SKILL.md` or the list later, a card names both copies and `tests/surface/tdd-reference.test.ts` in `allow_paths`. It changes both copies, reads the whole file again, and replaces one SHA-256 in the test. The checks of the form still run on the new text, before the comparison of the SHA-256. They do not judge the meaning of a text, so the review of that card does.

Amended on 2027-01-02 after four R3 blocks (decision D57, under the owner's delegation of 2027-01-01T19:25Z): acceptance 1 and 2 add the SHA-256 of each whole file, and the budget is 150. No check is removed.

| Shortened in `tdd/SKILL.md` | Where the rule still stands |
|---|---|
| The opening names three parts of `card-loop.md` | The pointer to BUILD stays. RED and the receipt stand in "The loop" |
| "Tell: it breaks on a refactor without a behaviour change" | "A good test", first point |
| "so it can never disagree with the code" | It was the reason, not a rule |
| "Bulk tests assert an imagined shape" | It was the reason, not a rule |
| "each test answers what the last cycle taught" | "one test, one implementation, repeat", and step 3 |
