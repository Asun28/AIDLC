---
id: T0-CARD-RENDER-SCOPE
title: "`renderCard` writes each list item as the card reader reads it, and refuses an item the reader would return changed"
status: merged
branch: T0-CARD-RENDER-SCOPE
worktree: D:\wt\AIDLC\T0-CARD-RENDER-SCOPE
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card-render-lists.test.ts
  - changelog.d/T0-CARD-RENDER-SCOPE.md
  - specs/tasks/T0-CARD-RENDER-SCOPE.md
dod_command: npm run typecheck && node --test tests/surface/card-render-lists.test.ts tests/surface/card.test.ts tests/surface/frontmatter.test.ts tests/infra/init.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/t0-flow.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `renderCard` returns text for otherwise schema-valid input, `parseCardText` shall preserve every supplied nonempty list field item-for-item.
  - R2. IF the card reader would return an item of a list field changed, THEN `renderCard` shall throw an error that names `renderCard` and the field, and return no text.
  - R3. WHEN no list item needs YAML quoting, `renderCard` shall return the text main returns.
  - R4. `renderCard` shall write every value that is not a list as main writes it.
  - R5. `changelog.d/T0-CARD-RENDER-SCOPE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/card-render-lists.test.ts`. A card rendered with `allowPaths` `*.ts`, `src/**/*.ts`, `[abc].ts`, an acceptance item `1. a: b. [dod arm 1]`, non-goals `it's: left out` and `- a dash first`, and resources `db:main` and `*` reads back each list equal to its input, and `pathAllowed('a.ts', card.allow_paths)` is true. [R1] [dod arm 2]
  - 2. Same file. For each of the six list fields (`allowPaths`, `acceptance`, `requirements`, `dependsOn`, `nonGoals`, `resources`), an item with a line feed, a carriage return, a space and a hash followed by text, a leading space or a trailing space makes `renderCard` throw `renderCard: an item of <key> cannot be written`. [R2] [dod arm 2]
  - 3. Same file. Generate 6,000 lists across the six fields; use valid card IDs for `dependsOn` and the existing 28-character alphabet for other fields. Every render either throws the R2 error naming that field, or parses successfully with that field present and exactly equal to its input. No parse error or missing field skips an assertion. More than 1,000 lists are written and more than 1,000 refused. [R1] [R2] [dod arm 2]
  - 4. Same file. A card with plain values in every field renders front matter equal to the pinned text of main, line for line. [R3] [R4] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed, including `tests/scenarios/board-watch.test.ts`, which renders a title with control characters. [R4] [dod arm 2]
  - 6. Reviewer-verified against the diff. The fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R5]
  - 7. The typecheck and `npm run check:tree` pass. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "`renderCard` (`src/artifacts/card.ts:393`) writes the front matter with `YAML.stringify`, which quotes an item that holds a YAML indicator. The card reader takes a list item raw (`blockList`, `src/artifacts/frontmatter.ts`) and keeps the quote characters. `allowPaths: ['*.ts']` reads back as `\"*.ts\"`, an entry that allows no file; `1. a: b` reads back inside quotes."
  same_class: "A scalar field is read through `scalar`, which preserves quote characters; scalar round-tripping is outside this card; the title of `tests/scenarios/board-watch.test.ts` stays as YAML writes it. A hand-written card is not rendered and is not affected. The second caller of the YAML writer for cards, `aidlc cards project` (`src/cli/main.ts:1176`), goes through `renderCard`."
sweep: "Main 8f66b534. `git grep -n -E 'renderCard\\(' -- src` gives card.ts:393 and cli/main.ts:1176. The test fixtures call it through `writeCard` (`tests/scenarios/_harness.ts:150`); the full suite on the prototype shows which fixture items the reader changes today."
forbid: [network, credentials]
non_goals:
  - "the card reader (`parseCardText`, `blockList`, `scalar`): unchanged; a hand-written card reads as on main"
  - "scalar fields (`title`, `dod_command`, `worktree`): written by YAML as on main"
  - "an empty list and a field that is not given: written as on main"
  - "multi-line items, anchors, tags and general YAML round-tripping"
  - "`renderFrontMatter` and its other callers: unchanged"
  - "validation of otherwise schema-invalid list values: unchanged; a losslessly written invalid dependency ID may still be rejected by `parseCardText`"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/artifacts/card.ts 7 added, 2 deleted; new test 60 lines; the original prototype plus fragment totals 70 lines; budget 90 reserves 20 lines for the stronger acceptance-3 assertions. Mutants the prototype tests catch: YAML quoting kept (acceptance 1 and 3), no refusal (acceptance 2 and 3), the refusal without the field name (acceptance 2), a changed plain rendering (acceptance 4)."
---

# T0-CARD-RENDER-SCOPE

## Deliverable
A card that `renderCard` writes holds the same list items the caller gave, so a generated card cannot lose its file scope or carry quote characters in its acceptance items.

## Context
On main 8f66b534:

```
parseCardText(renderCard({ ..., allowPaths: ['*.ts'] })).card.allow_paths   -> ['"*.ts"']   pathAllowed('a.ts', ...) -> false
parseCardText(renderCard({ ..., acceptance: ['1. a: b'] })).card.acceptance -> ['"1. a: b"']
```

The reader takes a list item as the text after the dash, cut at a comment and trimmed. The acceptance case is reachable today: `aidlc cards project` builds each acceptance item from a plan row, and a row with a colon is quoted. The fix writes the item as that text and reads the written front matter back with `blockList` before it returns: an item that would come back changed (a line break, ` #` with text, an outer space) is refused. Of 801 registry cards none is written by `renderCard`; its callers are `aidlc cards project` and test fixtures.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-render-lists.test.ts tests/surface/card.test.ts tests/surface/frontmatter.test.ts tests/infra/init.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/t0-flow.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | 3 of 4 tests fail (acceptance 4 passes on main) |
| Prototype test with the prototype change | pass 4 of 4 |
| Prototype test after round 3 (valid ids for `dependsOn`, no skipped assertion), 61 lines | 3 of 4 fail on main, 4 of 4 pass |
| Eight existing card and front matter test files with the change | 108 pass, 0 fail |
| Found by | a Claude agent's round-trip enumeration; Claude reproduced both calls |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## PR summary
`renderCard` writes each nonempty list field one item to a line, as `blockList` reads it, and reads the written front matter back before it returns. An item the reader would return changed (a line break, ` #` with text, an outer space) makes it throw `renderCard: an item of <key> cannot be written to a card unchanged`. Every other value is written by YAML as on main. New test `tests/surface/card-render-lists.test.ts`.

## Attempt evidence
| Check | Result |
|---|---|
| RED at a196cfa2 (test only, main code) | acceptance 1 to 3 fail (quoted items read back; no refusal), acceptance 4 passes |
| Test correction after RED | acceptance 2 matched the error with `^renderCard`; `assert.throws` with a RegExp tests `Error: renderCard ...`, so the anchor now reads `^Error: renderCard` |
| DoD on the candidate | exit 0; 269 + 63 + 189 tests, 0 fail, 2 skipped (typecheck, `check:tree`, then the seven DoD files) |
| Size outside the card file | 81 of 90 after R3 decision 1 (card.ts 9/2, test 69, fragment 1) |
| Guard: `value.length > 0` in `isList` | loosened to `Array.isArray(value)`: acceptance 4 fails (`allow_paths:` with no item in place of `allow_paths: []`) |
| Guard: `Array.isArray(value)` in `isList` | removed: all 4 tests fail (a string value has a length and no `map`); loosened to `typeof value === 'object'`: equivalent, since the only other object value is `diagnosis`, which has no `length` |
| Guard: the read-back comparison | removed (never throws): acceptance 2 and 3 fail; compared by length only: acceptance 2 and 3 fail; compared on the first item only: acceptance 2 and 3 fail (each refused item follows a plain one) |
| Guard: `isList` in the refusal loop | loosened to `Array.isArray(value)`: equivalent, since `blockList` reads `<key>: []` back as `[]` and an empty list always compares equal |
| Guard: the field name in the error | replaced by a fixed text: acceptance 2 and 3 fail |
| R3 decision 1 (block, scalar trailing line feeds) | each scalar field was trimmed, so `title: 'a\n\n'` lost its blank line; each field is now written whole and only the joined front matter is trimmed, as main does. New acceptance 4 row pins main's text for three such scalars: fails on c4df2faa, passes on main and on the repair |
| Guard: the one `trimEnd` of the joined front matter | removed: acceptance 4 fails (a blank line before `---`); moved back to each field: acceptance 4 fails (the new row) |
