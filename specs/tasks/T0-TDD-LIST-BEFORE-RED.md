---
id: T0-TDD-LIST-BEFORE-RED
title: "The implementer reads the list of missed faults before RED, and the list names a test that changed after its first failing run and a hand-written reader of text (issue 1834)"
status: merged
branch: T0-TDD-LIST-BEFORE-RED
worktree: D:\wt\AIDLC\T0-TDD-LIST-BEFORE-RED
allow_paths: [.claude/skills/tdd/SKILL.md, templates/claude/skills/tdd/SKILL.md, .claude/skills/tdd/references/missed-faults.md, templates/claude/skills/tdd/references/missed-faults.md, tests/surface/tdd-reference.test.ts, changelog.d/T0-TDD-LIST-BEFORE-RED.md, specs/tasks/T0-TDD-LIST-BEFORE-RED.md]
dod_command: npm run typecheck && node --test tests/surface/tdd-reference.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
requirements:
  - R1. Step 4 of "The loop" in `tdd/SKILL.md` shall ask the implementer to read `references/missed-faults.md` before RED and to go through it before the first review, and shall keep the record in `--evidence` of the attempt.
  - R2. `references/missed-faults.md` shall say that the implementer chooses inputs with it before RED.
  - R3. The list shall have an entry for a test that changed after its first failing run. It asks for the fault of each input, case or assertion that is gone.
  - R4. The list shall have one entry for a hand-written reader of commands, options, code, Markdown or JSON, in place of the entry on quotes and the entry on commands. It asks for the real parser, or for named forms and a refusal of the rest, and it keeps the inputs of both.
  - R5. Each of the two files shall stay within 3500 bytes, keep each other rule and entry, and equal its copy under `templates/claude/`. The list shall have at most 10 entries.
acceptance:
  - 1. tests/surface/tdd-reference.test.ts :: `T0-TDD-MISSED-FAULTS acceptance 1` holds the new step 4 and the new SHA-256 of `tdd/SKILL.md`, in both trees. RED with the test file alone. [R1] [R5] [dod arm 2]
  - 2. tests/surface/tdd-reference.test.ts :: `T0-TDD-MISSED-FAULTS acceptance 2` holds the new SHA-256 of the list, in both trees. Its checks of the cap, the number and the form of the entries stay. RED with the test file alone. [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. tests/surface/mirror.test.ts (in the typecheck), templates.test.ts and guard-sweep.test.ts pass with no line changed. [R5] [dod arm 1] [dod arm 2]
  - 4. The diff of each `SKILL.md` is step 4 only. The diff of each list is one added line in the opening, two added entries and two removed entries (reviewer-verified against the diff). [R5]
  - 5. Each new entry holds for any language, and a name of this repository stands only in the column Source (reviewer-verified against the diff). [R3] [R4]
depends_on: [T0-TDD-CACHED-RESULT]
budget: 50
tdd: true
sweep: "On ec80b8e0 `git grep -ln 'missed-faults'` gives both SKILL.md, tdd-reference.test.ts, one line in the path list of docs/OPERATIONS.md, one changelog fragment and two merged cards. No document repeats step 4 or an entry. eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv quotes other sentences of SKILL.md, which stay."
forbid: [removing or loosening a check in tests/surface/tdd-reference.test.ts, a change under src/ or docs/]
non_goals: ["Another choice of the lessons in a directive. The measurement below shows no gain.", "An instruction to search or read docs/LESSONS.md. T1-PREPARE-LESSONS-REF decided against it, and the trial below shows little gain.", "A claim that the change lowers the number of R3 blocks. The review records of the next 30 cards can show it."]
---

# T0-TDD-LIST-BEFORE-RED
PR text: `Part of #1834`.

## Why
Measured on 2027-01-02 (decision D63) over the last 40 merged cards with an R3 block: 142 findings of severity P0 or P1. For 102 of them a lesson on the same fault existed before the card started. 20 cards shaped the rules and 20 were kept aside.

| Way to show lessons | 20 cards that shaped the rule (64 findings) | 20 cards kept aside (38 findings) |
|---|---|---|
| The five newest, as today | 7 | 2 |
| Five by the words of the card, the best of seven forms | 16 | 0 |
| Five by `matchedLessons`, the rule of the second R3 pass | 3 | 0 |
| An agent searches the file (six cards kept aside, 17 findings) | not run | 2 |

The words of a card name its feature. A lesson names the fault. So the directive keeps its five newest lessons, and this card uses the short list, which is sorted by what the diff does.

## The two entries
Each number is the count of cards with the gap, as the list asks.
- **A test changed after its first failing run, 9 cards.** T0-CARD-ID-COMMENT-BRANCH F1, T1-REPEAT-RESULTS F1, T0-SURFACE-SHORT-DIFF F2, T0-DOC-TABLE-CELLS F8, T0-R3-STARTUP-HOLD F3, T0-GH-ACCOUNT-HTTP F1, T1-PRICE-COVERAGE F1, T0-GUARD-FILE-FORMS F7, T0-RUN-WITHOUT-LOGIN F5. Four of them are in the first group of 20 cards and five in the second.
- **A hand-written reader of text, 11 cards.** T0-TDD-MISSED-FAULTS F1, T0-GIT-OFFLINE-DEFAULT F2, T0-JOURNAL-SEAL-SNAPSHOT F9, T0-GUARD-BASH-WORDS F2, T0-DOC-TABLE-CELLS F1, T0-GUARD-GIT-SETTINGS F3, T0-R3-STARTUP-HOLD F5, T1-PRICE-COVERAGE F2, T0-GH-ACCOUNT-HTTP F4, T0-HOOK-NESTED-COMMANDS F2, T0-GUARD-GIT-KNOWN F5. The last two are the sources of the two entries that it replaces.

The second entry is the reason for "before RED". "Use the real parser" is a choice of design, and after GREEN it costs a new test. That reading the list earlier helps is a judgment, not a measurement. Cost: the implementer reads the same file once, only earlier, and both caps stay.

| Input of a replaced entry | Words of the new entry |
|---|---|
| single quotes, double quotes, an escaped quote | "quotes, an escaped quote" |
| the separator inside quotes | "a separator in quotes" |
| short, cut short, joined, with its value attached | "each short, joined, cut" |
| over two lines | "two-line form" |
