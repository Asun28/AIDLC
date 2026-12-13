---
id: T0-CARD-SIZE-PATHS
title: "aidlc.config.json gains codePaths, the path prefixes of the repository's code, and [CARD-SIZE] reads a card under one of them where it read src/ only"
status: merged
branch: T0-CARD-SIZE-PATHS
allow_paths:
  - src/config.ts
  - src/artifacts/card.ts
  - src/cli/main.ts
  - src/loop/controller.ts
  - tests/surface/config.test.ts
  - tests/surface/card.test.ts
  - tests/surface/cards-validate-one.test.ts
  - tests/scenarios/card-size-paths.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - templates/cards/_TEMPLATE.md
  - specs/tasks/_TEMPLATE.md
  - changelog.d/T0-CARD-SIZE-PATHS.md
  - specs/tasks/T0-CARD-SIZE-PATHS.md
dod_command: npm run typecheck && node --test tests/surface/config.test.ts tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/scenarios/card-size-paths.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/budget-doc.test.ts tests/surface/edge-scope.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ProjectConfig` shall hold the key `codePaths`, a list of non-blank strings whose default is the one entry `src/`.
  - R2. `[CARD-SIZE]` shall read a card when an `allow_paths` entry starts with a `codePaths` entry, with backslashes read as slashes and a leading `./` removed on both sides; an empty list reads no card.
  - R3. `aidlc cards validate`, `aidlc doctor` and the registry loader of `GoalController` shall each pass the configured `codePaths` to the card parser; a parser call without it reads `src/` alone.
  - R4. The `[CARD-SIZE]` message shall name a matching `codePaths` entry after R2's normalization, in the place where it names `src/` on main.
  - R5. The key list of `docs/OPERATIONS.md` shall name `codePaths` and its default.
  - R6. The Card size paragraph of `docs/OPERATIONS.md` shall explain the list of non-blank strings, the default, the empty list, the literal prefix comparison and the normalization.
  - R7. The `size_exception` line of both card templates and `changelog.d/T0-CARD-SIZE-PATHS.md` shall name the configured prefixes and the default.
  - R8. `docs/ARCHITECTURE.md` shall hold the sentence "The goal controller passes configured `codePaths` to its registry loader, so project-cards applies `[CARD-SIZE]` to those prefixes before RUN."
  - R9. The comment of `MAX_CODE_CARD_BUDGET` shall name a configured code prefix as the scope of the limit and `src/` cards as the source of the counts of 2026-11-28.
acceptance:
  - 1. `tests/surface/config.test.ts`, new test. `ProjectConfig.parse({})` gives `codePaths` equal to `['src/']`. A given list and an empty list are kept. A blank entry is refused with an issue at `codePaths.1`, and a string in place of the list with an issue at `codePaths`. [R1] [dod arm 2]
  - 2. `tests/surface/card.test.ts`, new test, on a todo card with `budget` 151. With `codePaths` `['android/']`, the entry `android/app/src/main/Foo.kt` gives one blocking finding whose message holds `a card that changes android/:`, and the entries `src/foo.ts` and `tools/android/Foo.kt` give none. With no `codePaths`, `src/foo.ts` gives a message that holds `a card that changes src/:`, and `android/app/Foo.kt` gives none. The entry `.\lib\foo.ts` under the second prefix of `['android/', '.\lib\']` gives one blocking finding that names `lib/`. The entry `lib/foo.ts` under `.\lib\`, and the entry `.\lib\foo.ts` under `lib/`, each give one blocking finding that names `lib/`. The entry `library/foo.ts` gives none under `lib/`, and one blocking finding that names `lib` under `lib`. An empty list gives none. [R2] [R4] [dod arm 2]
  - 3. `tests/surface/cards-validate-one.test.ts`, new test, through the command line in a temporary repository whose card has `allow_paths` `android/app/Foo.kt` and `budget` 151. With no `aidlc.config.json`, `cards validate --card` reports no `[CARD-SIZE]` block. With `{"codePaths":["android/"]}`, it reports one block that starts with `<id>` and `[CARD-SIZE] budget 151 is over 150 on a card that changes android/:`, and `doctor` reports `3 cards, 0 unparseable, 1 blocking findings`. [R3] [dod arm 2]
  - 4. `tests/scenarios/card-size-paths.test.ts`, new file. A `GoalController` built from the fixture deps without a `cards` loader projects a goal of that card. With `codePaths` `['android/']` the directive is `project-cards` and its narration starts with `Projection invalid` and names `[CARD-SIZE]` and `android/`; without the key it does not. [R3] [dod arm 2]
  - 5. Existing tests. Two assertion strings of `tests/surface/card.test.ts` follow the new text - the paragraph pin (line 439) and the template line pin (line 445). No other existing test line changes, and every other `[CARD-SIZE]` test of main passes as written. [R2] [R6] [R7] [dod arm 2]
  - 6. `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`, both card templates, the changelog fragment and the comment of `MAX_CODE_CARD_BUDGET` meet R5 to R9 (reviewer-verified against the diff; the comment holds the three lines of the section Comment of the constant). The count rule stays on the line after the Card size paragraph (`tests/surface/budget-doc.test.ts`), and the Edge scope paragraph stays after it (`tests/surface/edge-scope.test.ts`). [R5] [R6] [R7] [R8] [R9] [dod arm 2]
  - 7. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, its named test file runs, the named test fails, and the file is restored before the full DoD. [R1] [R2] [R3] [R4]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 120
tdd: true
sweep: "Main cdc54e22. A search of `src/` for code that reads the `src/` prefix of a path finds five places. This card changes one, `src/artifacts/card.ts:162`. The other four are non-goals. A `[CARD-SIZE]` finding reaches the reporting callers through `validateRegistry` (`src/artifacts/card.ts:296`). `cards validate` also reports parse errors directly from `registry.errors` (`src/cli/main.ts:1120`); a parse error is no `[CARD-SIZE]` finding. The three callers of `validateRegistry` are `aidlc doctor` (`src/cli/main.ts:465`), `aidlc cards validate` (`src/cli/main.ts:1114`) and the project-cards step (`src/loop/controller.ts:388`); their loaders are `src/cli/main.ts:464`, `src/cli/main.ts:1113` and `src/loop/controller.ts:161`. The other callers of `loadCardRegistry`, and `findRegistryCard`, read no finding and stay as they are."
forbid:
  - network
  - "a change to an assertion of an existing test, other than the two strings of acceptance 5"
  - "a change to how `[CARD-SIZE]` reads `budget`, `status`, `superseded_by` or `size_exception`, or to `MAX_CODE_CARD_BUDGET`"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "the four other readers of a `src/` prefix: the lane group key (`src/core/orch.ts:43`), the effort assessment (`src/core/roles.ts:102`), the module names of the context pack (`src/loop/context-pack.ts:90`) and the source filter of the mutant generator (`src/review/mutant-gen.ts:35`); each needs its own card"
  - "a `codePaths` line in `aidlc.config.json` or in `templates/aidlc.config.json`: neither file carries the key, and both keep the default"
  - "a check of a card that declares no `budget`"
  - "the `codePaths` value of a downstream repository; each repository sets it in a card of its own"
hygiene: "Owner, 2026-12-12, asked whether to fix the check in the downstream repository or here: \"yes please both may be because we will need to deploy aidlc to other projects as well\". Sketch on cdc54e22 in a scratch clone: 99 changed lines outside the card file (84 added, 15 deleted) in 13 files; the four new tests fail without the `src/` part and pass with it; the DoD test files pass. Mutants, each alone, each killed by the named test in the sketch (10 declared, 10 applied, 10 killed). `src/artifacts/card.ts`: (M1) the rule reads `src/` alone whatever `codePaths` holds, (M2) a `codePaths` entry is compared as written, (M3) the message names `src/` for every prefix, (M4) an entry matches when it holds the prefix anywhere, (M10) a slash is added to a `codePaths` entry that has none - each fails the new test of `tests/surface/card.test.ts`. `src/config.ts`: (M5) the default is an empty list, (M6) a blank entry is accepted - each fails the new test of `tests/surface/config.test.ts`. `src/cli/main.ts`: (M7) `cards validate` passes no `codePaths`, (M8) `doctor` passes none - each fails the new test of `tests/surface/cards-validate-one.test.ts`. `src/loop/controller.ts`: (M9) the registry loader passes none - fails `tests/scenarios/card-size-paths.test.ts`."
doc_sync: docs/OPERATIONS.md (key list and Card size paragraph), docs/ARCHITECTURE.md (project-cards validation), templates/cards/_TEMPLATE.md and specs/tasks/_TEMPLATE.md (the size_exception line), changelog.d/T0-CARD-SIZE-PATHS.md
---

# T0-CARD-SIZE-PATHS

## Deliverable
`aidlc.config.json` gains the key `codePaths`, the path prefixes of the repository's code. `[CARD-SIZE]` reads a card with an `allow_paths` entry under one of them. The default is `src/` alone, so a repository without the key behaves as on main.

## Context
`[CARD-SIZE]` reads a card that changes code and declares a `budget` over 150. It blocks a card that is neither merged nor superseded and has no non-blank `size_exception`; any other such card gets a warning. On main the rule reads only an entry that starts with `src/` (`src/artifacts/card.ts:162`), and no setting changes that. A repository that keeps its code elsewhere gets no size check: MyInspection keeps it under `android/`, so the rule reads no card for that code. The owner installs aidlc in more repositories, so the prefix is a setting.

The parser takes the list as an option (`CardParseOptions`, `src/artifacts/card.ts:81`), because `parseCardText` has no configuration. With this change, the two commands and the project-cards step pass `config.codePaths` through their registry loaders. `docs/LESSONS.md` (2026-12-02, T0-CARD-DRIFT-REPORT-2) asks for `tests/surface/cli-cwd-paths.test.ts` in the DoD of a card that changes `src/cli/main.ts`; the DoD holds it.

`tests/surface/card.test.ts` pins the Card size paragraph of `docs/OPERATIONS.md` and the `size_exception` line of both card templates as whole lines. R6 and R7 change both texts, so the two pin strings change with them (acceptance 5).

A prefix is compared as text. `lib/` matches `lib/foo.ts` and not `library/foo.ts`; `lib` matches both. Write a directory with its closing slash.

## Comment of the constant
The limit now applies under a configured prefix; its counts were measured on `src/` cards. The three text lines of the comment above `MAX_CODE_CARD_BUDGET` (`src/artifacts/card.ts:32-34`) become:

```ts
 * The largest budget a card under a configured code prefix may declare without a `size_exception` (card T0-CARD-SIZE;
 * 250 until card T0-CARD-SIZE-150). On the records of 2026-11-28, src/ cards passed their first R3 decision in 51 of 73
 * runs at a budget of 150 or less, in 50 of 108 from 151 to 250 and in 62 of 178 above.
```

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Command: the `dod_command` of the front matter, run from the card worktree root.
- Expected exit code: 0
- Assertion: the typecheck is clean and the eight test files pass, the four new tests among them.

## Attempt evidence
Attempt 1 on base d0055a8a, Windows 11, Node 22. The sketch `_local/T0-CARD-SIZE-PATHS-consensus/sketch-8887ed7b.diff` applied with no conflict: `git apply --include='tests/*'` for the RED commit c15fcd88, `--exclude='tests/*'` for the rest. Main moved from f9c06f22; in the cited files only two module-map lines of `docs/ARCHITECTURE.md` and `docs/OPERATIONS.md` changed. Every cited statement still holds. `validateRegistry` is at `src/artifacts/card.ts:292` on main, not `:296` as the sweep says, also on cdc54e22; the other cited lines match: `src/artifacts/card.ts:162`, `:81`, `src/cli/main.ts:464`, `:465`, `:1113`, `:1114`, `:1120` and `src/loop/controller.ts:161`, `:388`.

| Item | Proof | Result |
|---|---|---|
| 1-4 | RED on c15fcd88: the four new tests | 5 fail by AssertionError (the paragraph pin among them); 101 pass |
| 1-6, 8 | DoD (`dod_command`) on the GREEN commit | exit 0; 147 tests, 144 pass, 0 fail, 3 skipped (Windows-only skips of `cli-cwd-paths.test.ts`); typecheck clean |
| 5 | `git diff c15fcd88~1 c15fcd88 -- tests/surface/card.test.ts` | two pin strings changed, one test added; no other existing line |
| 7 | Mutants M1-M10 of the hygiene field, each alone in a `git archive` copy with a node_modules junction | 10 applied, 10 killed by the named test (`_local/lanes/T0-CARD-SIZE-PATHS/mutants.txt`) |

Guard sweep: the change adds the default `['src/']`, the `nonBlank` entry rule, the normalization of the prefix (`.map(slashed)`), the `startsWith` comparison, the matched prefix in the message and the three loader options. Loosened forms: M1 (default only), M2 (no prefix normalization), M3 (`src/` in the message), M4 (`includes`), M10 (slash added to a prefix) each fail `tests/surface/card.test.ts` acceptance 2; M5 (default `[]`) and M6 (`z.string()`) fail `tests/surface/config.test.ts` acceptance 1; M7 (`cards validate`) and M8 (`doctor`) fail `tests/surface/cards-validate-one.test.ts` acceptance 3; M9 (controller loader) fails `tests/scenarios/card-size-paths.test.ts`.

## PR summary

### What
`aidlc.config.json` gains `codePaths`, the path prefixes of the repository's code, default `src/` alone. `[CARD-SIZE]` reads a card with an `allow_paths` entry under one of them, and its message names that prefix.

### Why / Intent
A repository that keeps its code outside `src/`, such as `android/`, got no size check. The owner installs aidlc in more repositories, so the prefix is a setting.

### How / Behaviour
`CardParseOptions` takes `codePaths`; both sides are read with backslashes as slashes and a leading `./` removed, and compared with `startsWith`. `aidlc cards validate`, `aidlc doctor` and the registry loader of `GoalController` pass `config.codePaths`. A parser call without it reads `src/` alone.

### System impact
A repository without the key behaves as on main.
CLI/API/state compatibility: One optional config key and one optional parser option; no record changes.
Performance and resource lifetime: Not applicable: one list scan per card.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no permission changes.
Untrusted input: The key is parsed by its zod schema; a blank entry or a non-list is refused.
Secrets and personal data: Not applicable: nothing new is written.
Dependency changes: Not applicable: no package changes.

### Tests and review
Four new tests cover the default and schema, the prefix comparison and normalization, the two commands and the project-cards step.
Failure cases: Each of the ten mutants of the hygiene field fails its named test.
Evidence and verification limits: The DoD exited 0 on base d0055a8a, Windows 11. CI runs the full suite.

### Risk
Low: the default keeps the rule of main.
Failure and detection: A wrong prefix read shows as a missing or extra `[CARD-SIZE]` finding in `aidlc cards validate`.
Rollback and state recovery: Revert the commit. No state remains.

### Ownership
Card T0-CARD-SIZE-PATHS, goal g-20261213062512-cb3382.

### Docs
`docs/OPERATIONS.md` (key list, Card size), `docs/ARCHITECTURE.md` (project-cards validation), both card templates and `changelog.d/T0-CARD-SIZE-PATHS.md`.
