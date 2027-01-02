---
id: T0-CLI-RESULT-MARKS
title: "the result of a command shows no raw control character"
status: todo
branch: T0-CLI-RESULT-MARKS
worktree: D:\wt\AIDLC\T0-CLI-RESULT-MARKS
allow_paths:
  - src/core/quoted-text.ts
  - src/cli/main.ts
  - tests/surface/cli-control-marks.test.ts
  - changelog.d/T0-CLI-RESULT-MARKS.md
  - specs/tasks/T0-CLI-RESULT-MARKS.md
dod_command: npm run typecheck && node --test tests/surface/cli-control-marks.test.ts tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/surface/evals-exit.test.ts tests/surface/json-errors.test.ts tests/surface/cli-cwd-paths.test.ts tests/scenarios/status.test.ts tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command prints its result through `out` of src/cli/main.ts, in text or in JSON, the CLI shall write each character that `escapeMarks` escapes as its `\u` escape, apart from the characters of R2.
  - R2. The CLI shall leave a line feed, a carriage return before a line feed, a tab, U+200C and U+200D of that output as they are.
  - R3. WHEN a command prints JSON through `out`, a JSON parser shall read the same values from it as before.
acceptance:
  - 1. tests/surface/cli-control-marks.test.ts :: cards validate and evals run print the text of a file without a raw control character, and their JSON holds that text - a card that passes the schema and holds ESC, BEL, U+009B, U+202E and U+2028 in a line without a colon; a file name with U+009B before an ERROR text; a case id with the same characters. Text beside them that is not ASCII stays. [R1] [R3] [dod arm 2]
  - 2. tests/surface/cli-control-marks.test.ts :: printable escapes each control and format character apart from a line end, a tab and the joiners - CRLF, LF, an empty line, a tab, both joiners; and a carriage return alone, NUL, U+200B and a format character outside the BMP. [R1] [R2] [dod arm 2]
  - 3. The earlier tests of the DoD pass with no assertion changed. [R2] [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 60
tdd: true
forbid: ["Weaker existing assertions", "A second list of the characters to escape", "A change of the findings or of a stored record", "Exceeding 60 changed lines"]
non_goals:
  - "Errors, the option parser and `aidlc board`: T0-CLI-ERROR-MARKS."
  - "Output that does not go through `out`: the hooks, `aidlc web`, the drafts of `aidlc cards project`, the progress lines and notes on standard error, and the output of a program that the CLI starts with its own terminal."
  - "`aidlc bounds` and `aidlc board --watch`, which escape the text of a record themselves."
diagnosis:
  root_cause: "`out` writes the text of files as it is. JSON.stringify escapes ESC but leaves U+007F to U+009F and the format characters."
doc_sync: "none: no guide describes the characters of a result."
---

# T0-CLI-RESULT-MARKS

Issue: 1861 (first part)

## Deliverable

The result of a command shows a control character of a file as text, and a terminal does not act on it.

## The case

A card that passes the schema can hold ESC or U+009B, for example in a front-matter line without a colon. `aidlc cards validate --no-json` prints the message of that finding, and the terminal clears its screen or changes its colours. The JSON leaves U+009B raw. `aidlc evals run` does the same with the id of a valid case.

## Decisions

Under the owner's delegation of 2027-01-02T07:56Z.

- One place, `out`, and not one escape per command: every command that prints through it is covered, and a later one too.
- `printable` stands beside `escapeMarks` and calls it, so the characters to escape have one list.
- Line ends and tabs belong to the layout of a result. U+200C and U+200D belong to ordinary words and emoji, and a goal request can hold them.
- The JSON changes its bytes only where a raw character stood. Its values stay.
