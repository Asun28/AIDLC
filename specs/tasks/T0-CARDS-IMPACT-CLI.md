---
id: T0-CARDS-IMPACT-CLI
title: "aidlc cards impact <id> prints the test files and the open cards that touch the files a card may change, as candidates and never as a complete list"
status: merged
branch: T0-CARDS-IMPACT-CLI
worktree: D:\wt\AIDLC\T0-CARDS-IMPACT-CLI
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARDS-IMPACT-CLI.md
  - specs/tasks/T0-CARDS-IMPACT-CLI.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc cards impact <id>` shall hand the card of that id to `cardImpact` with the cards and the archived cards of the main checkout and with readers over the main checkout, or, with `--worktree`, with those of the checkout the command runs in, list the files under `tests/` through every directory below it without following a directory link, and exit 0 after a report whatever its lists hold.
  - R2. The JSON form shall hold `card` (the id), `checkout` (the absolute path of the checkout that was read), `complete` (always false), `testFiles` (the number of files under `tests/` whose name ends in `.ts`, 0 when the checkout has no `tests` directory) and `entries` (what `cardImpact` returns).
  - R3. The text form shall begin with the line `impact <id> in <checkout>: candidates read from the text of <n> test files, not a complete list`, followed for each entry by the line `<path> [<kind>]` and, for each of its lists that is not empty, by one line of two spaces, the list name, a space, the number of names, a colon, a space and the names joined by a comma and a space.
  - R4. When no card of the registry that was read has the id, the command shall exit 1 with the message `card <id> not found in <cardsDir>` that the other card commands give, and print no report.
  - R5. When a reader fails, as for a `tests` entry that is a file, the command shall exit 1 and print no report.
  - R6. `docs/OPERATIONS.md`, Setup section, shall hold a paragraph of its own that starts `Card impact (card T0-CARDS-IMPACT-CLI).`, directly after the paragraph that starts `Cards of a worktree (card T0-CARDS-VALIDATE-WORKTREE).`, which states (a) that `aidlc cards impact <id>` lists, for each literal file of the card's `allow_paths`, the test files with a relative `.ts` string that resolves to the file, the other test files that hold its path as text, and the other todo cards that list it, (b) that the lists are candidates read from text and are never complete, since a file reached through another module, a reference built at run time and a path built from segments are not found, (c) that a directory, a pattern and a file that does not exist yet are named with their kind and not searched, (d) that `--worktree` reads the cards and the tests of the checkout the command runs in, (e) that the command exits 0 after a report and 1 for an id no card has or a read that fails, and (f) that it runs no test and writes nothing.
  - R7. `changelog.d/T0-CARDS-IMPACT-CLI.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts`, new file, through `runCliInProcess` in a temporary git repository with a linked worktree, one test per case. From the main checkout, for a card that lists a source file one test imports, a manual one test names and a file another todo card lists, the JSON holds the five keys of R2 with `complete` false and the three lists, and the `--no-json` output is the lines of R3 for the same report. RED on main, where `cards` has no `impact` command. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, one test per case. With `--worktree` from the worktree, `checkout` is the worktree root, a test file and a card edit that only the worktree has are in the report, and a test file that only the main checkout has is not; without the option from the worktree the report is that of the main checkout. RED on main. [R1] [R2] [dod arm 3]
  - 3. Same file, one test per case. An id no card has gives exit 1, the message of R4 on stderr and an empty stdout; with `--worktree`, the id of a card that only the main checkout has gives the same; a checkout whose `tests` entry is a file gives exit 1 and an empty stdout; a checkout with no `tests` entry gives exit 0, `testFiles` 0 and empty `references` and `mentions`; a `.ts` file two directories below `tests/` is counted in `testFiles` and can be a reference; a directory link under `tests/` (a junction on Windows) is not followed, so a `.ts` file reached only through it is not counted. RED on main. [R1] [R2] [R4] [R5] [dod arm 3]
  - 4. Same file. `git status --porcelain` of each checkout prints after every call of items 1 to 3 what it printed before it. [R1] [dod arm 3]
  - 5. `tests/surface/card-impact.test.ts`, `tests/surface/cards-validate-one.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed. [R1] [dod arm 3]
  - 6. `docs/OPERATIONS.md` holds the paragraph of R6 with its six statements and no other sentence of the file changed (reviewer-verified against the diff), and the changelog fragment holds its one line. [R6] [R7] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-CARDS-IMPACT-CORE, T0-CARDS-VALIDATE-WORKTREE]
budget: 220
size_exception: "Owner, in session 2026-12-02 (ruling 1A): approved at the size Codex estimated before intake (about 220: about 160 test lines for the output, checkout and failure cases plus about 60 implementation and docs lines); the source-card cap is 150."
tdd: true
sweep: "Main at a993da0a (refreshed before intake). The `cards` group (`src/cli/main.ts:1081`) has `validate` and `project`; `validate` picks the checkout at `:1089` and loads its registry at `:1090`, which `impact` reuses; `cardMissing` (`:232`) gives the message `card <id> not found in <cardsDir>` and `fail` (`:135`) prints `aidlc: <message>` on stderr and exits 1. `cardImpact(card, registry.cards.map((p) => p.card), readers)` (`src/artifacts/card-impact.ts:57`) comes from card T0-CARDS-IMPACT-CORE (merged, PR 721) and the `--worktree` reading of a checkout from card T0-CARDS-VALIDATE-WORKTREE (merged, PR 726), whose OPERATIONS paragraph (`docs/OPERATIONS.md:91`) is the anchor of R6. The import of `src/artifacts/card-impact.ts` adds one module to the CLI start: the `cli.start` journey of `npm run bench` counts about 261 modules on main with the source entry (262 with this import; not run before intake, since the bench writes files) against `max(254 * 1.05, 254 + 10)` = 266.7 (`bench/ratchet.ts:69`), and CI runs that check. This card adds no file under `src/`, so the start file-call count (at its ceiling of 138 on main) does not move."
forbid: [network, "a new package dependency"]
non_goals:
  - "test files outside `tests/`, files that are not TypeScript, and the `hooks.testPathPatterns` of the configuration"
  - "the card drift section (card T0-CARD-DRIFT-REPORT) and the planner text that names the command (card T0-CARDS-IMPACT-WRITERS)"
  - "the command lists of `CLAUDE.md`, `templates/CLAUDE.aidlc.md` and `README.md`"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARDS-IMPACT-CORE. The output must never read as complete: `complete` is false and the first text line says so. Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-CARDS-IMPACT-CLI

## Deliverable
`aidlc cards impact <id>` shows a card writer, once the draft card file is in the registry that is read and before the card runs, which test files refer to or name the files the card may change and which other open cards list them. It does by command the search of the tests that the lessons of 2026-11-26 and 2026-11-28 ask the card writer to make by hand.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
New command `aidlc cards impact <id>`. Before, `cards` had no `impact` command. After, it prints for each literal file of the card's `allow_paths` the test files that refer to or name it and the other todo cards that list it. The output says it is never a complete list.

### Why / Intent
Card writers searched the tests by hand for files a card may change (lessons of 2026-11-26 and 2026-11-28). This command does that search from the card text. It is not an import graph, so it gives candidates only.

### How / Behaviour
The action in `src/cli/main.ts` loads the registry of one checkout and finds the card. It lists files under `tests/` without following directory links, and calls `cardImpact` from `src/artifacts/card-impact.ts` with readers over that checkout. It exits 0 after a report, and 1 for an unknown id or a failed read.

### System impact
Operators get one new read-only command. Stored state does not change.
CLI/API/state compatibility: one new subcommand with the option `--worktree`; no other command changes. An older version refuses it with "unknown command".
Performance and resource lifetime: it reads every file under `tests/` once and starts no process. The CLI start loads one more module (bench `cli.start` 262 of a ceiling of 266).
Concurrency and locking: it takes no lock and writes nothing, so concurrent runs do not interact.

### Security
Permissions and trust boundaries: it reads files inside one checkout only, and it writes nothing.
Untrusted input: the card id selects a registry card; `allow_paths` items with `..`, absolute paths or patterns are not read (`cardImpact` rule).
Secrets and personal data: Not applicable: the output holds file paths and card ids only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/cards-impact.test.ts` runs the CLI in a temporary repository with a linked worktree. It checks the JSON and text forms, `--worktree`, and the failure cases. Every call checks that `git status` of each checkout stays the same.
Failure cases: an unknown id, an id only the main checkout has under `--worktree`, a `tests` entry that is a file, no `tests` entry, a directory link under `tests/`, and a `tests` entry that is itself a directory link.
Evidence and verification limits: the DoD passed on Windows with Node 22; see Attempt evidence. CI runs the full suite and the bench on Linux.

### Risk
Low. The change adds one read-only command and changes no existing path.
Failure and detection: a failed read exits 1 with `aidlc: <message>` on stderr and prints no report.
Rollback and state recovery: revert the commit. The command leaves no state behind.

### Ownership
Card T0-CARDS-IMPACT-CLI, goal g-20261201212828-d4382c. It builds on cards T0-CARDS-IMPACT-CORE and T0-CARDS-VALIDATE-WORKTREE.

### Docs
`docs/OPERATIONS.md`, Setup section: new paragraph "Card impact" after "Cards of a worktree". Changelog fragment `changelog.d/T0-CARDS-IMPACT-CLI.md`.

## Attempt evidence

Attempt 1. RED commit bed524da (test only, on base 21e361f2): `node --test tests/surface/cards-impact.test.ts` failed 10 of 10 with `error: unknown command 'impact'`:
```
# tests 10
# pass 0
# fail 10
```
GREEN commit 7314da9f. DoD command, exit 0 (the two summaries are the check:tree run and the card's test run):
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 3043.6837
# tests 87
# pass 87
# fail 0
# skipped 0
# duration_ms 19847.173
```
Per file:
```
== tests/surface/cards-impact.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 5416.1679
== tests/surface/card-impact.test.ts
# tests 47
# pass 47
# fail 0
# skipped 0
# duration_ms 141.7897
== tests/surface/cards-validate-one.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 6085.2172
== tests/infra/cli-inprocess.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 19045.4144
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1128.6862
```
Every test file that reads `docs/OPERATIONS.md` (hygiene), at the docs edit:
```
# tests 2336
# pass 2320
# fail 0
# skipped 16
# duration_ms 292414.3468
```
`npm run check` at 7314da9f (full suite, spec reporter), exit 0:
```
ℹ tests 6957
ℹ pass 6915
ℹ fail 0
ℹ skipped 42
ℹ duration_ms 535130.5248
```
`npm run build && npm run bench -- --check` at 7314da9f, exit 0:
```
ok   cli.start            [dist] modules 262/254  depBytes 1.27M/1.27M  startFsCalls 138/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
```
`git diff --numstat 21e361f2 7314da9f` (net 196 of a budget of 220, card file excluded):
```
1	0	changelog.d/T0-CARDS-IMPACT-CLI.md
2	0	docs/OPERATIONS.md
31	1	src/cli/main.ts
161	0	tests/surface/cards-impact.test.ts
```

Guard sweep (each mutant applied alone to `src/cli/main.ts`, anchor count 1, `node --test tests/surface/cards-impact.test.ts`, then restored):

| Guard | Loosened form | Result |
|---|---|---|
| checkout `o.worktree ? worktreeRoot : root` | always the worktree root | fail 1: acceptance 2, without --worktree |
| same | always the main root | fail 2: acceptance 2, --worktree |
| `if (!card) fail(cardMissing)` | removed | fail 2: acceptance 3, R4 message |
| recurse on `isDirectory()` | no recursion | fail 5: acceptance 1 and others |
| directory link not followed | `isDirectory() \|\| isSymbolicLink()` | fail 1: acceptance 3, directory link |
| only `isFile()` entries listed | every entry listed | fail 1: acceptance 3, directory link (named `linked.ts`) |
| `lstat(tests)` absent gives no files | always walk (attempt 2 form: `top!.isSymbolicLink()`) | fail 1: acceptance 3, no tests entry |
| `tests` itself a link gives no files (attempt 2, F1) | only an absent entry gives no files | fail 1: acceptance 3, tests entry that is itself a directory link |
| testFiles counts `.ts` names only | all files counted | fail 5: acceptance 1 (`tests/README.md`) |
| text lists only when not empty | every list printed | fail 1: acceptance 1, text form |
| kind `missing` | read as file | fail 4: acceptance 1 (`src/later.ts`) |
| kind `directory` | read as file | fail 4: acceptance 1 (`docs`) |

A try/catch around the reads was removed before the commit: its loosened form (no catch) passed, because the catch of `main` already prints `aidlc: <message>` and exits 1, so the two cannot be told apart.

| Item | Proof | Result |
|---|---|---|
| 1 | cards-impact.test.ts, acceptance 1 tests (JSON, text) | pass |
| 2 | cards-impact.test.ts, acceptance 2 tests (--worktree, without option) | pass |
| 3 | cards-impact.test.ts, seven acceptance 3 tests | pass |
| 4 | `cli` wrapper in cards-impact.test.ts asserts `git status --porcelain` of both checkouts on every call | pass |
| 5 | card-impact, cards-validate-one, cli-inprocess test files, unchanged | pass (47, 13, 13) |
| 6 | OPERATIONS.md paragraph after "Cards of a worktree"; changelog-fragments.test.ts | pass (4); paragraph reviewer-verified |
| 7 | `npm run typecheck`, `npm run check:tree` | exit 0 |

Attempt 2 (repair of R3 decision 1, F1, class tests-root-link-followed). `existsSync(tests)` followed a `tests` entry that is itself a directory link. The repair reads the entry with `lstatSync` and lists no file when it is absent or a link. Removing code alone does not fix it: without a check of the root, the walk reads the link target. Other sites of the class in allow_paths: the walk below `tests/` already skips every link (Dirent `isDirectory()` and `isFile()` are false for a link); the `kind` reader reads `allow_paths` items, not the test tree, so R1 does not apply to it.

Input forms of the repair hunk, each with its test in `tests/surface/cards-impact.test.ts`:
- no `tests` entry: "a checkout with no tests entry exits 0 ..." (testFiles 0).
- `tests` a directory link (junction on Windows): "a tests entry that is itself a directory link is not followed" (testFiles 0, no reference, no mention).
- `tests` a file: lstat gives a file, the walk throws ENOTDIR: "a tests entry that is a file exits 1 and prints no report".
- `tests` a directory: acceptance 1 and 2 tests.

RED of the repair at 9c526e69's parent (test added, fix not applied):
```
not ok 1 - acceptance 3: a tests entry that is itself a directory link is not followed (R3 decision 1, F1) [R1]
    +   testFiles: 1
    -   testFiles: 0
```
DoD at 9c526e69, exit 0 (check:tree, then the card's tests):
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 2843.6727
# tests 88
# pass 88
# fail 0
# skipped 0
# duration_ms 19899.4696
```
`tests/surface/cards-impact.test.ts` alone:
```
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 5942.5994
```
Bench at 9c526e69, exit 0:
```
ok   cli.start            [dist] modules 262/254  depBytes 1.27M/1.27M  startFsCalls 138/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
```
`git diff --numstat 21e361f2 9c526e69` (net 208 of 220, card file excluded):
```
1	0	changelog.d/T0-CARDS-IMPACT-CLI.md
2	0	docs/OPERATIONS.md
33	1	src/cli/main.ts
171	0	tests/surface/cards-impact.test.ts
```
