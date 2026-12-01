---
id: T0-CARDS-VALIDATE-WORKTREE
title: "aidlc cards validate --worktree validates the card files of the checkout it runs in and names that checkout"
status: todo
branch: T0-CARDS-VALIDATE-WORKTREE
worktree: D:\wt\AIDLC\T0-CARDS-VALIDATE-WORKTREE
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-validate-one.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARDS-VALIDATE-WORKTREE.md
  - specs/tasks/T0-CARDS-VALIDATE-WORKTREE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card.test.ts tests/scenarios/registry-per-call.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. With `--worktree`, `aidlc cards validate` shall load the cards from `<W>/<cardsDir>` and the archived cards from `<W>/<archiveDir>`, where `<W>` is the root of the checkout the command runs in (`repo.worktreeRoot`) and `cardsDir`, `archiveDir` and `tierPaths` are those of the main checkout's configuration.
  - R2. With `--worktree`, the JSON form shall hold the key `checkout` with the absolute path `<W>` and the text form shall begin with the line `checkout: <W>`, while `--card`, the `[CARD-NOT-FOUND]` refusal, the registry errors and the exit code follow the rules the command has on main, applied to the registry of R1.
  - R3. Without `--worktree`, the command shall print and exit as on main, with no `checkout` key and no `checkout:` line.
  - R4. `docs/OPERATIONS.md`, Setup section, shall hold a paragraph of its own that starts `Cards of a worktree (card T0-CARDS-VALIDATE-WORKTREE).`, directly after the paragraph that starts `One card (card T0-VALIDATE-ONE-CARD).`, which states (a) that `aidlc cards validate --worktree` reads the card files and the archive of the checkout the command runs in, (b) that the directory names and the tier paths still come from the configuration of the main checkout, (c) that its output names that checkout, as the key `checkout` and as the first text line, (d) that without the option the command reads the main checkout and prints what it printed before, and (e) that a card edited in a card worktree is validated there with `--worktree` before the merge (card T0-CARDS-VALIDATE-WORKTREE).
  - R5. `changelog.d/T0-CARDS-VALIDATE-WORKTREE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/cards-validate-one.test.ts`, new tests through `runCliInProcess` in a temporary git repository with one commit and a linked worktree made with `git worktree add`. Card `T0-A` is valid in the main checkout and has a `dod_command` of `echo` in the worktree. From the worktree, `cards validate` exits 0 and `cards validate --worktree` exits 1 with the `[CARD-DOD-NOOP]` block of `T0-A`; from the main checkout both forms exit 0. One test per form and directory. RED on main for each `--worktree` call, which is refused there as an unknown option. [R1] [R3] [dod arm 3]
  - 2. Same file, each case a test of its own, from the worktree with `--worktree`. The JSON holds `checkout` equal to the worktree root and the `--no-json` output begins `checkout: <that path>`; a card file that only the worktree has is counted in `cards`; `--card` with an id that only the main checkout has gives the `[CARD-NOT-FOUND]` refusal and exit 1; a card whose `depends_on` names a card of the worktree's archive directory gets no `[CARD-REF-DANGLING]`; a card file of the worktree that does not parse is printed as a registry error and the exit code is 1. RED on main. [R1] [R2] [dod arm 3]
  - 3. Same file. `git status --porcelain` of each checkout prints after the calls of items 1 and 2 what it printed before them. [R1] [R3] [dod arm 3]
  - 4. The tests the file holds on main pass with no line of them changed, and `tests/infra/cli-inprocess.test.ts`, `tests/surface/card.test.ts` and `tests/scenarios/registry-per-call.test.ts` pass unchanged. [R3] [dod arm 3]
  - 5. `docs/OPERATIONS.md` holds the paragraph of R4 with its five statements and no other sentence of the file changed (reviewer-verified against the diff), and the changelog fragment holds its one line. [R4] [R5] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
sweep: "Main at 51485a2b. `cards validate` (`src/cli/main.ts:1057`) loads the registry at `:1061` from `c.root`, which is `repo.mainRoot` (`:86`); `repo.worktreeRoot` is what `doctor` hands to `hookWiringReport` (`:443`). `git grep -n -- \"'--worktree\" -- src` is empty. `loadCardRegistry` is also called at `:218` (`findCard`), `:413` (doctor), `:701` (board --watch) and `:1417` (review stats); this card leaves those on the main checkout. The anchor paragraph `One card (card T0-VALIDATE-ONE-CARD).` is `docs/OPERATIONS.md:87`."
forbid: [network, "a change of what the command prints or returns without --worktree"]
non_goals:
  - "the checkout any other command reads (`card next`, `doctor`, `review stats`, `cards project`)"
  - "a configuration read from the worktree, or a change of a validation rule"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. ai-sdlc runs its filing checks on the tree that holds the draft (`pipeline-cli/src/cli/file.ts:491-534` at 01dae642). Lesson of 2026-11-29 (T1-ARMS-REPORT-2, from T0-CARD-SIZE-150): `cards validate` run in a card worktree read the cards of the main checkout, and 11 blocking findings appeared for card edits that were only in the worktree. Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE) and read `git diff origin/main...HEAD -U0 -- tests/surface/cards-validate-one.test.ts docs/OPERATIONS.md` (lesson of 2026-11-29, T0-CLOSE-LEFTOVER-DIR: item 4 protects the existing lines of that test file). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-CARDS-VALIDATE-WORKTREE

## Deliverable
`aidlc cards validate --worktree` checks the card files of the checkout it runs in, so a card edited in a card worktree is validated before the merge. Without the option the command reads the main checkout and prints what it printed before.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/card.test.ts tests/scenarios/registry-per-call.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
