---
id: T0-VALIDATE-ONE-CARD
title: "cards validate --card fails for an id no card has, and the project-cards directive names that form for each card"
status: merged
branch: T0-VALIDATE-ONE-CARD
worktree: D:\wt\AIDLC\T0-VALIDATE-ONE-CARD
allow_paths:
  - src/cli/main.ts
  - src/loop/controller.ts
  - tests/surface/cards-validate-one.test.ts
  - tests/scenarios/project-cards-narration.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-VALIDATE-ONE-CARD.md
  - specs/tasks/T0-VALIDATE-ONE-CARD.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/cards-validate-one.test.ts tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card.test.ts tests/scenarios/registry-per-call.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When no card of the registry has the id given to `aidlc cards validate --card <id>`, the command shall exit 1 with `ok` false, `cards` 0 and the one `blocking` line `<id>: [CARD-NOT-FOUND] no card has this id` in the JSON form, and the lines `BLOCK <id> [CARD-NOT-FOUND] no card has this id` and `check-cards: FAIL` in the text form.
  - R2. For an id a card or an archived card has, and with no `--card`, the command shall print what it prints on main and exit as on main.
  - R3. The `project-cards` narration of a T0 route with resolved cards (`src/loop/controller.ts`) shall name `aidlc cards validate --card <id>` once for each card of the goal, the commands joined by `; `, in place of `aidlc cards validate`, with the rest of the narration as on main.
  - R4. `docs/OPERATIONS.md`, Setup section, shall state R1 in a paragraph of its own after the paragraph that starts `Card size (card T0-CARD-SIZE).`, and `changelog.d/T0-VALIDATE-ONE-CARD.md` shall state R1 and R3.
  - R5. An empty `--card` value shall be read as an id no card has, only an omitted `--card` selecting the whole registry, and the JSON of a missing id shall keep the keys `ok`, `cards`, `blocking`, `errors` and `findings`, with `findings` empty and `errors` holding every registry parse error.
acceptance:
  - 1. `tests/surface/cards-validate-one.test.ts`, new file, through `runCliInProcess` in a temporary repository with one valid card and one archived card. `cards validate --card T0-NOPE` has status 1 and the JSON of R1; with `--no-json` its stdout holds the two lines of R1; `--card` with an empty value gives the same refusal for the empty id. RED on main, status 0 and `check-cards: PASS (0 cards)` for the first, and the whole registry for the second. [R1] [R5] [dod arm 3]
  - 2. Same file. `--card` with the valid id gives status 0 and `cards` 1, with the archived id what main gives, and with no `--card` every card of the two directories; each expectation is built from `validateRegistry` in the test, so the three hold on main too. With one more card file that fails to parse, its registry error is printed in the JSON and in the text form and the status is 1 for the valid id, for a missing id and with no `--card`. [R2] [R5] [dod arm 3]
  - 3. `tests/scenarios/project-cards-narration.test.ts`, new file, on the scenario fixture. `next` of a T0 goal with one resolved card returns `project-cards` whose narration holds `(aidlc cards validate --card <id>)`; with two resolved cards it holds both commands joined by `; `; neither holds `(aidlc cards validate)`. RED on main. The narration before the parenthesis and from ` and report cards-projected.` on equals main's. [R3] [dod arm 3]
  - 4. `tests/infra/cli-inprocess.test.ts`, `tests/surface/card.test.ts`, `tests/scenarios/registry-per-call.test.ts` and `tests/scenarios/card-writer-lessons.test.ts` pass unchanged. [R2] [R3] [dod arm 3]
  - 5. `docs/OPERATIONS.md` holds the paragraph of R4 (reviewer-verified against the diff), and `changelog.d/T0-VALIDATE-ONE-CARD.md` holds one line in the form of `changelog.d/README.md`. [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`src/cli/main.ts:979` filters the validation entries by the id and `:982` computes `ok` from the blocking findings and the registry errors alone, so an id that matches nothing leaves an empty list and `check-cards: PASS (0 cards)`, exit 0."
  same_class: "`aidlc card next`, `card attempt` and the other card commands reach `cardOf` (`src/cli/main.ts:223`), which fails with `card <id> not found in <cardsDir>`; `cards validate` is the one command that takes a card id and does not check it."
sweep: "Main at 71e98577. The form without `--card` prints 205,907 bytes on this repository (one `[CARD-TIER]` warn line per card, 312 `[CARD-SIZE]` warns of merged cards) and the form with `--card` 276 bytes; the narration at `src/loop/controller.ts:334` reads `validate the card (aidlc cards validate)`, and `.claude/skills/aidlc-loop/card-loop.md:23` already names the `--card <id>` form. `tests/scenarios/card-writer-lessons.test.ts:37` gives `validate the card` as the fragment its narration test expects, with the lesson suffix; neither pins the parenthesis that names the command. `[CARD-NOT-FOUND]` is a new sentinel; `git grep -n 'CARD-NOT-FOUND' -- src tests` is empty. The paragraphs `Card front matter (card T0-FM-COMMENT-CUT-2, issue 97).` and `Card size (card T0-CARD-SIZE).` of `docs/OPERATIONS.md` are pinned whole by `tests/surface/frontmatter.test.ts:113` and `tests/surface/card.test.ts:439`, which is why R4 asks for a paragraph of its own."
forbid: [network, a change of the output of cards validate for an id that exists or with no --card]
non_goals:
  - "the size of the output without `--card`, an owner decision (issue 612)"
  - "the command list of `CLAUDE.md` and `templates/CLAUDE.aidlc.md`"
  - "the registry load `--card` still makes (issue 601)"
hygiene: "Issue 632 (audit of 2026-11-29, index issue 600): the unknown-id defect found by Codex and reproduced by Claude, with the narration half of issue 612; both planners asked for one card, so the directive never recommends the form before it fails closed. 239 `CARDS_PROJECTED` events were journaled in November."
doc_sync: none
---

# T0-VALIDATE-ONE-CARD

## Deliverable
Issue 632. A mistyped card id no longer validates as PASS, and the directive that asks a session to validate its card names the 276-byte form in place of the 205 KB one.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/cards-validate-one.test.ts tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card.test.ts tests/scenarios/registry-per-call.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc cards validate --card <id>` now fails for an id that no card has. The `project-cards` directive names that form for each card.

### Why / Intent
Issue 632. A mistyped card id gave `check-cards: PASS (0 cards)` and exit 0. The directive named the form that prints the whole registry, about 205 KB on this repository.

### How / Behaviour
When `--card` is given and no card or archived card has the id, the command adds the blocking line `<id>: [CARD-NOT-FOUND] no card has this id`. It prints `BLOCK <id> [CARD-NOT-FOUND] no card has this id` and `check-cards: FAIL`, and exits 1. An empty `--card` value is such an id. The T0 `project-cards` narration lists `aidlc cards validate --card <id>` for each card, joined by `; `.

### System impact
Output for an existing id, and with no `--card`, does not change. The JSON keeps the keys `ok`, `cards`, `blocking`, `errors` and `findings`.

### Security
No new input, file, network or secret access. The id is printed only to the local output.

### Tests and review
New tests: `tests/surface/cards-validate-one.test.ts` and `tests/scenarios/project-cards-narration.test.ts`. Each guard was loosened in turn and a test failed. R3 review follows the DoD.

### Risk
Low. A script that relied on exit 0 for an unknown id now gets exit 1, which is the intended fix.

### Ownership
Card T0-VALIDATE-ONE-CARD, goal g-20261129070450-63db75, issue 632.

### Docs
`docs/OPERATIONS.md` Setup has a new paragraph after the `Card size` paragraph. `changelog.d/T0-VALIDATE-ONE-CARD.md` records R1 and R3.

## Attempt evidence

Fork point: 6123d841. RED commit: b8ad291c (both new test files; on 6123d841 code, 4 of 5 tests fail: status 0 for `--card T0-NOPE`, no `[CARD-NOT-FOUND]` line with a parse error, and the narration reads `(aidlc cards validate)`).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/cards-validate-one.test.ts` "acceptance 1: cards validate --card with an id no card has exits 1 ..." (`T0-NOPE` and empty id, JSON and `--no-json`) | RED at b8ad291c (status 0); pass |
| 2 | same file, the two "acceptance 2" tests (valid id, archived id, no `--card` built from `validateRegistry`; parse error with valid id, missing id, no `--card`) | first test passes on 6123d841 code and after; second RED at b8ad291c for the missing id, pass |
| 3 | `tests/scenarios/project-cards-narration.test.ts`, one and two resolved cards, full narration compared, no `(aidlc cards validate)` | RED at b8ad291c; pass |
| 4 | `tests/infra/cli-inprocess.test.ts`, `tests/surface/card.test.ts`, `tests/scenarios/registry-per-call.test.ts`, `tests/scenarios/card-writer-lessons.test.ts`, unchanged | pass in DoD |
| 5 | `docs/OPERATIONS.md` paragraph `One card (card T0-VALIDATE-ONE-CARD).` after `Card size`; states exit 1, `ok` false, `cards` 0, the `blocking` line, the two text lines; `changelog.d/T0-VALIDATE-ONE-CARD.md` checked by `tests/surface/changelog-fragments.test.ts`; `tests/surface/frontmatter.test.ts` and `tests/surface/prose.test.ts` pass | pass |
| 6 | `npm run typecheck`, `npm run check:tree` | pass in DoD |

Guard sweep (each loosened, test file run, then restored):

| Guard | Loosened form | Test that failed |
|---|---|---|
| filter `o.card === undefined \|\|` | `!o.card \|\|` | acceptance 1 (empty id) |
| `notFound`: `o.card !== undefined &&` | removed | both acceptance 2 tests (no `--card`) |
| `notFound`: `o.card !== undefined` | `!!o.card` | acceptance 1 (empty id) |
| `notFound`: `!validation.has(o.card)` | `!registry.cards.some(... && !p.archived)` | acceptance 2 (archived id) |
| narration join `'; '` | `', '` | narration test with two cards |
