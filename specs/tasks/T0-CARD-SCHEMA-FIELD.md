---
id: T0-CARD-SCHEMA-FIELD
title: "cards validate names the field of each schema error"
status: merged
branch: T0-CARD-SCHEMA-FIELD
worktree: D:\wt\AIDLC\T0-CARD-SCHEMA-FIELD
allow_paths:
  - src/artifacts/card.ts
  - src/core/quoted-text.ts
  - tests/surface/card.test.ts
  - changelog.d/T0-CARD-SCHEMA-FIELD.md
  - specs/tasks/T0-CARD-SCHEMA-FIELD.md
dod_command: npm run typecheck && node --test tests/core/ci-observation.test.ts tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/surface/card-render-lists.test.ts tests/surface/outcome-ingest.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a card file outside the archive has front matter and fails the card schema, the error text of its entry in `loadCardRegistry` shall be `card schema violation` and then the message of each finding of that file in the form of R4, in order, joined with `; `.
  - R2. The error text of a file with no front matter shall stay `no front matter`.
  - R3. `parseCardText` shall return the same error and the same findings as before.
  - R4. In the error text of R1, each control character, format character, line separator and paragraph separator shall be written as its `\uXXXX` escape, and every other character shall stay as it is.
acceptance:
  - 1. tests/surface/card.test.ts :: cards validate prints, for a card that fails the schema, the message of each finding with the field it names - five rows, in JSON and in plain output; they hold a wrong status, a budget with a unit, an `allow_paths` that is no list, a lower-case card id, a missing `dod_command`, a quoted path, a line without a colon and a wrong tier. The fifth row has ESC, BEL and U+009B in a line without a colon, in a tier value and in a quoted path, U+202E and U+2028, and other text that is not ASCII. The finding keeps the raw text. [R1] [R3] [R4] [dod arm 2]
  - 2. tests/surface/cards-validate-one.test.ts passes unchanged; it holds the exact entry of a file with no front matter. [R2] [dod arm 2]
  - 3. tests/surface/outcome-ingest.test.ts passes unchanged; its reader joins the error of `parseCardText` with the findings itself. [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
  - 5. tests/core/ci-observation.test.ts passes unchanged; it holds the exact text of `quotedText`, whose escape moves into a function of its own. [R4] [dod arm 2]
depends_on: []
budget: 50
tdd: true
sweep: "git grep -n 'registry.errors' -- src gives two readers, both in src/cli/main.ts: `aidlc cards validate` prints the text, `aidlc doctor` prints only the count. git grep -n 'schema violation' -- src bench scripts tests gives no reader that compares the whole text except tests/surface/card.test.ts."
forbid: ["Weaker existing assertions", "A change of src/cli/main.ts", "Exceeding 50 changed lines"]
non_goals:
  - "Other words for the schema messages."
  - "An error for an archived card, which the loader does not report."
  - "One sentinel in place of several equal ones."
  - "The BLOCK and warn lines of a card that passes the schema, and the file name before the error text. src/cli/main.ts printed both raw before this card; a follow-up issue covers them."
diagnosis:
  root_cause: "The command prints the error text of an entry and its sentinels, never the messages of its findings. `loadCardRegistry` put only the messages of `[CARD-LIST-QUOTED]` into the error text."
  same_class: "Each finding that stands before the schema check has the same gap: `[CARD-FM-GARBAGE]`, `[CARD-TIER-BADVALUE]`, `[CARD-FM-COMMENT-CUT]` and `[CARD-DOD-QUOTED]`. The card covers all of them."
doc_sync: "docs/OPERATIONS.md names neither `[CARD-SCHEMA]` nor the error text, so no guide text changes."
---

# T0-CARD-SCHEMA-FIELD

## Deliverable

A writer whose card fails the schema reads which field is wrong and why.

## The case

A card with `status: done`, `allow_paths: src/a.ts`, `depends_on: [T1-foo]` and `budget: 150 lines` gives on main:

`ERROR T1-BAD.md: card schema violation [CARD-SCHEMA] [CARD-SCHEMA] [CARD-SCHEMA] [CARD-SCHEMA]`

No field is named, in plain output or in JSON. `aidlc cards project` also drafts such cards: for a plan whose task table has other columns it writes a budget number into `depends_on`, and each drafted card then fails with this line.

## Decisions

Decision D77 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- The change is in the loader, not in the command. The loader already added the messages of quoted paths to the error text.
- The existing test of that case becomes one row of the new table. Its expected text gains the message on `dod_command`, and no assertion is dropped.
- Decision D81 of 2027-01-02, same delegation, after R3 decision 1 (F1): R4 is new, and R1 refers to it. The error text is the text for a reader, in plain output and in JSON, so the loader escapes it. An escape at the plain output alone would leave U+009B raw in the JSON output. The raw text stays in the findings. The escape is the one of `quotedText`.
