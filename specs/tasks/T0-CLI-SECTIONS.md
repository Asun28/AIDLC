---
id: T0-CLI-SECTIONS
title: "`mainProgram` in `src/cli/main.ts` is cut at its section comments: each group of commands is a function of its own (issue 1563, option B)"
status: todo
branch: T0-CLI-SECTIONS
worktree: D:\wt\AIDLC\T0-CLI-SECTIONS
allow_paths:
  - src/cli/main.ts
  - tests/surface/cli-sections.test.ts
  - changelog.d/T0-CLI-SECTIONS.md
  - specs/tasks/T0-CLI-SECTIONS.md
dod_command: npm run typecheck && node --test tests/surface/cli-sections.test.ts tests/infra/cli-inprocess.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/web-guidance.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/doc-claims.test.ts tests/surface/enum-once.test.ts tests/surface/release-version.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `mainProgram` shall create the program, read the global options, call one function for each of the 11 sections in the present order, and parse. It shall add no command itself.
  - R2. The text of the commands shall stay where it is. The diff shall hold the ends and heads of the functions, the calls, the type `Cli`, and the two lines that Contract change names.
  - R3. No command, option, default, help text, output or exit code shall change.
  - R4. `changelog.d/T0-CLI-SECTIONS.md` shall state the change.
acceptance:
  - "1. tests/surface/cli-sections.test.ts :: `T0-CLI-SECTIONS acceptance 1`: read from the syntax tree, 11 functions add commands, `mainProgram` is none of them and calls each once, in the order of the file. [R1] [dod arm 2]"
  - "2. The other tests of the DoD files pass unchanged. [R3] [dod arm 2]"
  - "3. Attempt evidence: the command tree of the base and of the candidate, read in one process each (`help.mjs` of the draft folder: name, aliases, help text, options with default and choices, and whether there is an action), is the same text for 117 commands. [R3]"
  - "4. Attempt evidence: each mutant alone fails acceptance 1: a command added in `mainProgram`; a call left out; a call made twice; two calls in the other order. [R1]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: R2 and the text of R4. [R2] [R4] [dod arm 2]"
depends_on: []
budget: 130
tdd: true
sweep: "The names that `mainProgram` on 43007af0 declares at its top level, and the sections that use them: `program`, `g` and `fileArg` in most sections; `workDir` in one action of the cards; `runnerFor`, `checkedGoal`, `runCtx`, `cardCtx` and `reviewCtx` of the cards also in review / ci / ops; `webGroup` of web also in web devtools; `toolArgs` in web devtools. Each other name is used in its own section only. Tests that read the text or the syntax tree of the file look for a text or a call anywhere in it, not in `mainProgram`."
forbid:
  - "a change of the text of a command, an option or a message"
  - "a change of an existing test"
non_goals:
  - "a file for each section: option A of issue 1563"
  - "a cut of the long sections: goals, cards and review / ci / ops"
doc_sync: "none: no document names `mainProgram`."
---

# T0-CLI-SECTIONS

## Deliverable
Issue 1563, option B. A reader of one group of commands reads one function that names what it takes from the program.

## Contract change
- `planRef` in the action of a card command read `workDir`, a variable of `mainProgram`. It reads `g().cwd` now, which is that variable.
- `const card = program.command('card')` moves below the helpers of the cards. These become the function `cardTools`, which the cards and the reviews share. They hold no state.
- The lines keep their indentation, since a section was already one level deep.

## RED
On 43007af0 acceptance 1 fails: the only function that adds commands is `mainProgram`.

## Order
T0-CLI-JSON-ERRORS changes the head of the same file (`fail`, `main` and the first lines of `mainProgram`). The two run one after the other. T0-CLI-JSON-ERRORS waits for the claim on `docs/OPERATIONS.md`, so this card goes first.

## PR text
Closes #1563

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/cli-sections.test.ts` | fails on d54f8768 (the test alone: 1 function adds commands, 11 expected), passes on the candidate |
| 2 | the DoD, arm 2 | passes, no existing test changed |
| 3 | `help.mjs` on `src/cli/main.ts` of 4541cbd1 and of the candidate, then `cmp` | equal, 117 commands each, SHA-256 64bc159d2d701e5b... of both files |
| 4 | `mut.mjs`: the four mutants of item 4, each alone, and a control | control passes, 4 of 4 fail acceptance 1 |
| 5 | `tests/surface/changelog-fragments.test.ts`, and the diff read against R2 and R4 | passes; the section comments are unchanged lines, each now the first line of its function |

Guard sweep: the change adds no guard. The condition of `planRef` reads the same variable through `g()`; with the condition set to `true`, or to `false`, tests of `tests/surface/cli-cwd-paths.test.ts` fail.
