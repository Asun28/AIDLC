---
id: T0-CARDS-VALIDATE-WORKTREE
title: "aidlc cards validate --worktree validates the card files of the checkout it runs in and names that checkout"
status: merged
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

## PR summary

### What
`aidlc cards validate` gets the option `--worktree`. With it, the command checks the card files of the checkout it runs in.

### Why / Intent
In a card worktree, the command read the cards of the main checkout. Card edits in the worktree were not checked before the merge.

### How / Behaviour
With `--worktree`, the command loads `cardsDir` and `archiveDir` under the worktree root. The configuration still comes from the main checkout. The JSON gets the key `checkout`, and the text gets a first line `checkout: <path>`.

### System impact
Only `cards validate` changes. Without the option, the command prints and exits as before. Other commands still read the main checkout.

### Security
The command only reads card files. It writes nothing and adds no network access.

### Tests and review
`tests/surface/cards-validate-one.test.ts` has 10 new tests in a real linked worktree. Each call checks that `git status` of both checkouts does not change. A guard sweep loosened each new guard, and a test failed for each one.

### Risk
Low. The change is an opt-in option. The existing tests of the file pass with no line changed.

### Ownership
The CLI command `cards validate` in `src/cli/main.ts`.

### Docs
`docs/OPERATIONS.md`, Setup section, has a new paragraph. A changelog fragment records the change.

## Attempt evidence

Attempt 1. RED: commit ae160ab8 adds the new tests alone. Receipt `/c/Users/Admin/AppData/Local/Temp/claude/ba6303180ca8049b/cd6e2600-d61a-407e-a8a5-5275dff8ad9c/scratchpad/T0-CARDS-VALIDATE-WORKTREE/red.tap`: 8 of the 11 new tests fail on main, each `--worktree` call with `error: unknown option '--worktree'` (or the empty stdout that follows it); the 3 tests that pass on main are the two calls without `--worktree` and the git status test (item 3), which RED does not ask for.

```
# tests 14
# pass 6
# fail 8
```

GREEN at 771990c7, then e71d71bd (the same behaviour in fewer lines, to fit the budget of 120).

DoD, the exact `dod_command` at e71d71bd, exit 0. `npm run typecheck` printed no error. TAP summary of `npm run check:tree`:

```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 5734.9458
```

TAP summary of the five DoD test files, in one `node --test` run:

```
# tests 85
# pass 85
# fail 0
# skipped 0
# duration_ms 35643.9596
```

Per file, each run alone at e71d71bd:

```
== tests/surface/cards-validate-one.test.ts
# tests 14
# pass 14
# fail 0
# skipped 0
# duration_ms 8928.0256
== tests/infra/cli-inprocess.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 26453.236
== tests/surface/card.test.ts
# tests 36
# pass 36
# fail 0
# skipped 0
# duration_ms 2152.6821
== tests/scenarios/registry-per-call.test.ts
# tests 18
# pass 18
# fail 0
# skipped 0
# duration_ms 2624.4621
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1225.5253
```

Every test file that reads `docs/OPERATIONS.md` (hygiene), at 771990c7, which has the same `docs/OPERATIONS.md` as e71d71bd. `node --test tests/surface/*.test.ts`, exit 0:

```
# tests 2131
# pass 2112
# fail 0
# skipped 19
```

The files under `tests/core`, `tests/infra` and `tests/scenarios` that name `OPERATIONS.md`, exit 0:

```
# tests 1282
# pass 1272
# fail 0
# skipped 10
```

`git diff --stat 89a46139..HEAD` and `git diff --numstat 89a46139..HEAD` before this evidence commit (net 118 lines, budget 120; the card file is excluded):

```
 changelog.d/T0-CARDS-VALIDATE-WORKTREE.md |   1 +
 docs/OPERATIONS.md                        |   2 +
 src/cli/main.ts                           |   9 ++-
 tests/surface/cards-validate-one.test.ts  | 106 ++++++++++++++++++++++++++++++
 4 files changed, 115 insertions(+), 3 deletions(-)
1	0	changelog.d/T0-CARDS-VALIDATE-WORKTREE.md
2	0	docs/OPERATIONS.md
6	3	src/cli/main.ts
106	0	tests/surface/cards-validate-one.test.ts
```

`git diff 89a46139..HEAD -U0 -- tests/surface/cards-validate-one.test.ts docs/OPERATIONS.md` has one hunk per file, `@@ -102,0 +103,106 @@` and `@@ -88,0 +89,2 @@`: no existing line removed or changed.

Self-check in this worktree: `node bin/aidlc.js --no-json cards validate --worktree --card T0-CARDS-VALIDATE-WORKTREE` printed `checkout: D:\wt\AIDLC\T0-CARDS-VALIDATE-WORKTREE`, one `[CARD-TIER]` warning and `check-cards: PASS (1 cards)`, exit 0.

| Item | Proof | Result |
|---|---|---|
| 1 | the four `T0-CARDS-VALIDATE-WORKTREE acceptance 1:` tests (worktree and main checkout, with and without `--worktree`) | pass |
| 2 | the six `T0-CARDS-VALIDATE-WORKTREE acceptance 2:` tests (JSON `checkout`, text first line, worktree-only card counted, main-only `--card` refused, archive `depends_on` not dangling, parse error) | pass |
| 3 | since repair 1: the `cli` call of `linkedWorktree`, used by every item 1 and item 2 test, compares `git status --porcelain` of both checkouts (exit 0 asserted) before and after the call, after the test has written its fixture files (see Repair 1) | pass |
| 4 | the three tests the file had on main, no line changed (diff hunk above); `cli-inprocess`, `card`, `registry-per-call` pass (TAP above) | pass |
| 5 | `docs/OPERATIONS.md` paragraph `Cards of a worktree (card T0-CARDS-VALIDATE-WORKTREE).` directly after `One card (card T0-VALIDATE-ONE-CARD).`, statements (a) to (e); `changelog.d/T0-CARDS-VALIDATE-WORKTREE.md` one line, `changelog-fragments.test.ts` pass | pass, reviewer to verify |
| 6 | `npm run typecheck` clean, `npm run check:tree` 102 pass | pass |

### Guard sweep

Each mutant alone on `src/cli/main.ts` at e71d71bd, then `node --test tests/surface/cards-validate-one.test.ts`, then the file restored from HEAD (`git status --porcelain -- src/cli/main.ts` empty after).

| Guard | Loosened form | Failing tests |
|---|---|---|
| `root = o.worktree ? c.repo.worktreeRoot : c.root` | always `c.repo.worktreeRoot` | 4 (worktree, no option, exits 0) |
| same | always `c.root` | 5, 8, 9, 10, 11, 12, 13 |
| archive under `root` | archive under `c.root` | 12 (archive `depends_on`) |
| `...(o.worktree ? { checkout: root } : {})` | key always present | 1, 2, 3 (main tests), 4 |
| same | key never present | 8, 11 |
| `...(o.worktree ? [\`checkout: ${root}\`] : [])` | line always printed | 1, 2, 9 |
| same | line never printed | 9 |

## Repair 1 (R3 decision 1, block-defect)

Finding: "[spec] [P0] 6 tests missing (class: incomplete-status-coverage) @ tests/surface/cards-validate-one.test.ts:202": the item 3 test used only the basic fixture, so the worktree-only card, main-only card, archive dependency and parse-error cases had no status check, and `git status` success was not asserted.

Repair at 5a4a200f: `linkedWorktree` returns `cli(argv, cwd)` in place of `env`. It runs `git status --porcelain` in both checkouts (asserting exit 0), makes the call through `runCliInProcess`, and asserts both outputs are unchanged. Each item 1 and item 2 test makes its calls through `cli`, after it has written its own fixture files. The separate item 3 test is removed, because each call now checks it. No assertion of items 1 and 2 changed; the three tests the file had on main are unchanged.

Class sweep (incomplete status coverage): every `runCliInProcess` call that the new tests make now goes through `cli`; `grep -c "runCliInProcess(" tests/surface/cards-validate-one.test.ts` prints 8: the 7 calls of the three old tests plus the one in `cli`.

Check of the check, each mutant alone after the `loadCardRegistry` line of `cards validate`, then the file restored from the index (`git status --porcelain -- src/cli/main.ts` empty after):

| Mutant | Failing tests |
|---|---|
| the call writes `stray.txt` into the checkout it reads | 4 to 13 (all 10 new tests) |
| the call writes `stray.txt` into the main checkout | 4 to 13 (all 10 new tests) |

DoD, the exact `dod_command` at 5a4a200f, exit 0. `npm run typecheck` printed no error. `npm run check:tree`:

```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 3527.0268
```

The five DoD test files in one run:

```
# tests 84
# pass 84
# fail 0
# skipped 0
# duration_ms 23785.6787
```

Per file, each alone at 5a4a200f:

```
== tests/surface/cards-validate-one.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 7054.4419
== tests/infra/cli-inprocess.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 22014.5617
== tests/surface/card.test.ts
# tests 36
# pass 36
# fail 0
# skipped 0
# duration_ms 2098.6067
== tests/scenarios/registry-per-call.test.ts
# tests 18
# pass 18
# fail 0
# skipped 0
# duration_ms 3070.6894
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1153.9733
```

`git diff --stat 89a46139..HEAD -- . ':!specs'` and `--numstat` at 5a4a200f (net 120 lines, budget 120):

```
 changelog.d/T0-CARDS-VALIDATE-WORKTREE.md |   1 +
 docs/OPERATIONS.md                        |   2 +
 src/cli/main.ts                           |   9 ++-
 tests/surface/cards-validate-one.test.ts  | 108 ++++++++++++++++++++++++++++++
 4 files changed, 117 insertions(+), 3 deletions(-)
1	0	changelog.d/T0-CARDS-VALIDATE-WORKTREE.md
2	0	docs/OPERATIONS.md
6	3	src/cli/main.ts
108	0	tests/surface/cards-validate-one.test.ts
```

Hunks of `git diff 89a46139..HEAD -U0 -- tests/surface/cards-validate-one.test.ts docs/OPERATIONS.md`: `@@ -102,0 +103,108 @@` and `@@ -88,0 +89,2 @@`, no existing line removed or changed. The guard sweep table above still holds: `src/cli/main.ts` is unchanged since e71d71bd, and the tests it names are now numbered 4 to 13 with the item 3 test removed.

Input forms and failure paths of the repair hunks (the `status` and `cli` arrows of `linkedWorktree`):

| Form or path | Result | Covered by |
|---|---|---|
| `git status` exits 0, output the same after the call | the call result is returned | every item 1 and 2 test (pass) |
| the call adds a file to the checkout it reads or to the main checkout | `deepEqual` fails, naming argv and cwd | the two mutants above (10 tests fail each) |
| `git status` exits non-zero (for example not a repository) | `assert.equal(s.status, 0, stderr)` fails before the call | equivalent for the passing suite: the fixture always makes both checkouts git repositories, so no test input reaches it; it turns a git failure into a named failure in place of a comparison of two empty outputs |
| a fixture file the test writes before its call | in `before`, so not a change | item 2 tests that add a card file (pass) |
