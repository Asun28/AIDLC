---
id: T0-CARD-DRIFT-CORE
title: "cardDrift names the allow_paths files that changed on the base since the last commit of the card file, through two read-only git probe methods"
status: merged
branch: T0-CARD-DRIFT-CORE
worktree: D:\wt\AIDLC\T0-CARD-DRIFT-CORE
allow_paths:
  - src/artifacts/card-impact.ts
  - src/probes/git.ts
  - tests/surface/card-impact.test.ts
  - tests/infra/git-drift.test.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-CARD-DRIFT-CORE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitProbe.lastCommitOf(cwd, tip, file)` shall return the id of the newest commit reachable from `tip` that changes `file`, read with `git --literal-pathspecs log -1 --format=%H <tip> -- <file>`, and nothing when git prints no id or exits with a code other than 0.
  - R2. `GitProbe.changedBetween(cwd, from, to, files)` shall return the names that `git --literal-pathspecs diff --name-only -z --no-renames <from> <to> -- <files>` prints, split on NUL and not trimmed, nothing when git exits with a code other than 0, and an empty list with no git call when `files` is empty.
  - R3. `cardDrift`, in `src/artifacts/card-impact.ts`, given the path of the card file, the card's `allow_paths`, the id of the base commit or none, and a reader with the two methods of R1 and R2, shall return `status` `unknown` with `reason` `base` when it is given no base id, `card` when the card file has no commit reachable from the base, and `compare` when the comparison gives no answer.
  - R4. In every other case it shall return `status` `compared` with `base` (the id it was given), `basis` (the last commit of the card file reachable from the base), `changed` (the names the comparison of `basis` with `base` gives for the compared items, each once, sorted by code unit, without the card file) and `notCompared` (the `allow_paths` items that are absolute, hold a `..` segment, end in `/` or hold `*`, `?` or `[`), every item read with backslashes as slashes and one leading `./` removed, and every other item compared.
  - R5. `docs/ARCHITECTURE.md`, Module map, shall state in one sentence added at the end of the paragraph that starts with `src/artifacts/` in backticks (a) that `cardDrift` compares the last commit of a card file on the base with the base for the card's literal `allow_paths` items, (b) that its answer is `unknown` when there is no base, no commit of the card file on the base or no comparison, and never an empty list in those cases, (c) that the basis is the last commit of the card file, which a metadata edit also moves, so the answer does not say when the card's facts were last checked, and (d) that it fetches nothing and writes nothing; and, in one sentence added to the `git.ts` part of the paragraph that starts with `src/probes/` in backticks, (e) that `lastCommitOf` and `changedBetween` read with literal pathspecs and (f) that each gives no answer when git fails.
acceptance:
  - 1. `tests/infra/git-drift.test.ts`, new file, on a temporary git repository, one test per case. `lastCommitOf` gives the newer of two commits that change a file, nothing for a file no commit changes, nothing for a tip that does not exist, and for the file named `[a].md` the commit that changes that file and not the one that changes only `a.md`. RED on main, where the method does not exist. [R1] [dod arm 3]
  - 2. Same file, one test per case. `changedBetween` lists a changed, a deleted and an added file, leaves out an unchanged file and a file changed and changed back between the two commits, returns a name with a space unquoted, reads `[a].md` literally, gives nothing for an id git does not know, returns a renamed file under its old and its new name when both are among `files` in a repository whose `diff.renames` is true, and for an empty `files` returns an empty list while a runner that records its calls records none. RED on main. [R2] [dod arm 3]
  - 3. `tests/surface/card-impact.test.ts`, new tests with a reader held in memory, one test per case. Each of the three `unknown` reasons; a `compared` answer whose `changed` is sorted, holds each name once and leaves out the card file; the four kinds of `notCompared` item, none of which reaches the reader; `.\src\a.ts` compared as `src/a.ts`; a `basis` equal to `base` with an empty `changed`; `lastCommitOf` called once with the base id. RED on main. [R3] [R4] [dod arm 3]
  - 4. The two argument lists the probe hands to git are exactly those of R1 and R2 (a runner that records them), so no call fetches or writes; the existing tests of `tests/surface/card-impact.test.ts` and `tests/infra/git.test.ts` pass with no line changed. [R1] [R2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence: with `--literal-pathspecs` removed from each call, with `--no-renames` removed, with the empty-`files` return removed, with each `unknown` reason replaced by an empty `compared` answer, with the removal of the card file removed and with the sort removed, at least one test of items 1 to 3 fails, named in a table of rule, test and result. [R1] [R2] [R3] [R4]
  - 6. `docs/ARCHITECTURE.md` holds the two sentences of R5 with their six statements and no other sentence of the file changed (reviewer-verified against the diff). [R5]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-CARDS-IMPACT-CORE]
budget: 150
tdd: true
sweep: "Main at b91a70fc. `GitProbe` (`src/probes/git.ts`) reads with argument arrays through `this.git`; `commitOf` (`:193`), `contains` (`:211`) and `changedPaths` (`:239`, `-z --no-renames`, split by `nulList`) are the patterns the two methods follow, and no method there reads the history of one file or compares two commits for named files. `src/artifacts/card-impact.ts` is merged (T0-CARDS-IMPACT-CORE, PR 721): `cardImpact(card: ImpactCard, cards: readonly ImpactCard[], readers: ImpactReaders): ImpactEntry[]` (`:57`), entries `{ path, kind, references, mentions, cards }`, helpers `readItem` (`:31`), `lexicallyExcluded` (`:37`) and `uniqSorted` (`:55`); `cardDrift` is added beside `cardImpact` and changes neither, and it runs the lexical checks of R4 on the item before the leading `./` is removed, as `cardImpact` does (lesson of PR 721). The drift tests are appended to `tests/surface/card-impact.test.ts` with their own reader helpers, keeping its existing tests and helpers (`:7-143`); `tests/infra/git-drift.test.ts` imports `git(cwd, args)` from `tests/infra/helpers.ts` (`:171`), since the guard of T0-TEST-GIT-HELPER refuses a new top-level `git`. `src/artifacts/` is unranked in the layer rule, so `cardDrift` takes its reader as a parameter and imports nothing of `src/probes/`. A pathspec of `[a].md` without `--literal-pathspecs` matches the file `a.md`; `*` cannot be in a file name on Windows, so the tests use the bracket form. Card T1-REVIEW-POLICY-PIN (todo, parked by issue 383) also lists `src/probes/git.ts`."
forbid: [network, "a git call that fetches, or one that writes a ref or the index"]
non_goals:
  - "the callers: the section of `aidlc cards impact` and the PREPARE narration (card T0-CARD-DRIFT-REPORT)"
  - "a stored field for when a card was last checked, and any stop or refusal based on the answer"
  - "a change inside a file that leaves the file itself unchanged between the two commits, and whether a changed file makes the card wrong"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. Lesson of 2026-11-25 (T1-GIT-MIN-VERSION): the card was written on 2026-11-17, PR 454 moved the code it cited, the difference was found after the goal was opened, and the card took two owner amendments, the first answered after the 3 h deadline. ai-sdlc charges a dead reference to the change that moves the file (`.backlog-drift.yml` and `scripts/check-governance-on-push.sh:62-94` at 01dae642); this card gives the same signal from git with no stored field. Before the first R3, run every test file that reads `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE)."
doc_sync: none
---

# T0-CARD-DRIFT-CORE

## Deliverable
A pure function, with the two git reads it needs, that answers one question: which files a card may change have changed on the base since the card file was last committed. It answers `unknown` when it cannot tell. Card T0-CARD-DRIFT-REPORT shows the answer to the card writer and to the session that prepares the card.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts
```
- Expected exit code: 0

## PR summary
### What
`cardDrift` names the `allow_paths` files that changed on the base since the last commit of the card file. `GitProbe` gets two read-only methods for it: `lastCommitOf` and `changedBetween`.

### Why / Intent
A card can cite code that a later merge moved. This gives that signal from git, with no stored field.

### How / Behaviour
`cardDrift` takes the card file, its `allow_paths`, the base id and a reader. It answers `unknown` with the reason `base`, `card` or `compare`, or `compared` with the changed names. Absolute, `..`, trailing `/` and pattern items are not compared; the check reads the item before the leading `./` is removed.

### System impact
No caller yet. Card T0-CARD-DRIFT-REPORT adds the callers. `cardImpact` does not change.

### Security
The two git calls only read. They use argument arrays and literal pathspecs. Nothing fetches or writes.

### Tests and review
`tests/infra/git-drift.test.ts` runs the two methods on temporary repositories. New tests in `tests/surface/card-impact.test.ts` use a reader held in memory. R3 reviews the candidate.

### Risk
Low. The function is new and has no caller. A git failure gives `unknown`, never an empty list.

### Ownership
The aidlc loop maintainers.

### Docs
`docs/ARCHITECTURE.md`, Module map, gets one sentence in the `src/artifacts/` paragraph and one in the `src/probes/` paragraph.

## Attempt evidence
Attempt 1. Base 408b5c12. RED commit c0a863fa (tests only).

RED, `node --test tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts` at c0a863fa, exit 1. `card-impact.test.ts` fails to load: `SyntaxError: The requested module '../../src/artifacts/card-impact.ts' does not provide an export named 'cardDrift'`; each `git-drift.test.ts` test fails with `probe(...).p.lastCommitOf is not a function` (or `changedBetween`):
```
# tests 14
# pass 0
# fail 14
# skipped 0
# duration_ms 2209.9044
```
Test correction after RED, before GREEN: the helper `drift` gave `base` a default of `BASE`, so the test `cardDrift given no base id ...` passed `undefined` and got `BASE`. The default was removed and each call passes the base. The other assertions did not change.

DoD, `npm run typecheck && npm run check:tree && node --test tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts`, exit 0. Typecheck: no output. `check:tree`:
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 2722.4142
```
The three card files together:
```
# tests 69
# pass 69
# fail 0
# skipped 0
# duration_ms 2776.8376
```
Per file. `tests/surface/card-impact.test.ts`:
```
# tests 47
# pass 47
# fail 0
# skipped 0
# duration_ms 150.2334
```
`tests/infra/git-drift.test.ts`:
```
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 2687.6027
```
`tests/infra/git.test.ts`:
```
# tests 9
# pass 9
# fail 0
# skipped 0
# duration_ms 1230.9471
```
Every test file that reads `docs/ARCHITECTURE.md` (41 files, `grep -l ARCHITECTURE.md -r tests`) plus `tests/surface/test-git-helper.test.ts`, exit 0. This ran before the last trim of code and test lines; the docs did not change after it:
```
# tests 1094
# pass 1085
# fail 0
# skipped 9
# duration_ms 205398.4565
```
`git diff --numstat 408b5c12` (card file excluded), 147 changed lines on a budget of 150:
```
2	2	docs/ARCHITECTURE.md
19	0	src/artifacts/card-impact.ts
12	0	src/probes/git.ts
73	0	tests/infra/git-drift.test.ts
39	0	tests/surface/card-impact.test.ts
```
`git diff --stat 408b5c12`: `5 files changed, 145 insertions(+), 2 deletions(-)`. `tests/surface/card-impact.test.ts` and `tests/infra/git.test.ts` have no deleted or changed line.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/git-drift.test.ts`, the four `lastCommitOf` tests | pass (RED at c0a863fa) |
| 2 | Same file, the eight `changedBetween` tests | pass (RED at c0a863fa) |
| 3 | `tests/surface/card-impact.test.ts`, the eight `cardDrift` tests after `// Acceptance 3` | pass (RED at c0a863fa) |
| 4 | `git-drift.test.ts`, `the two reads hand git exactly the arguments of R1 and R2`; existing tests of `card-impact.test.ts` (39) and `git.test.ts` (9) pass with no line changed | pass |
| 5 | Guard sweep below | each loosened form caught |
| 6 | `docs/ARCHITECTURE.md` lines 22 and 26, one sentence added to each | reviewer-verified |
| 7 | `npm run typecheck`, `npm run check:tree` | pass |

Guard sweep. A script applied each loosened form, ran the test file and restored the source:

| Rule (loosened form) | Test that failed | Result |
|---|---|---|
| `--literal-pathspecs` removed from `lastCommitOf` | `lastCommitOf reads [a].md literally ...`; `the two reads hand git exactly the arguments of R1 and R2` | fail 2 |
| `--literal-pathspecs` removed from `changedBetween` | `changedBetween reads [a].md literally`; `the two reads hand git ...` | fail 2 |
| `--no-renames` removed | `changedBetween lists a changed, a deleted and an added file`; `changedBetween returns a renamed file under its old and its new name ...`; `the two reads hand git ...` | fail 3 |
| empty-`files` return removed | `changedBetween of no files returns an empty list and calls git not at all` | fail 1 |
| `\|\| undefined` removed (no id gives `''`) | `lastCommitOf gives nothing for a file no commit changes` | fail 1 |
| exit check removed in `changedBetween` | `changedBetween gives nothing for an id git does not know` | fail 1 |
| reason `base` replaced by an empty `compared` answer | `cardDrift given no base id is unknown for the reason base` | fail 1 |
| reason `card` replaced by an empty `compared` answer | `cardDrift is unknown for the reason card ...` | fail 1 |
| reason `compare` replaced by an empty `compared` answer | `cardDrift is unknown for the reason compare ...` | fail 1 |
| removal of the card file removed | `a compared answer lists each changed name once, sorted by code unit, without the card file` | fail 1 |
| sort removed | same test | fail 1 |
| dedupe removed | same test | fail 1 |
| lexical exclusion of compared items removed | `absolute, .. , trailing-slash and pattern items are not compared and none reaches the reader` | fail 1 |
| `readItem` removed from compared items | `the item .\\src\\a.ts is compared as src/a.ts` | fail 1 |
| `readItem` removed from `notCompared` items | `absolute, .. , trailing-slash and pattern items ...` | fail 1 |
| lexical check moved after the `./` removal | `absolute, .. , trailing-slash and pattern items ...` (`./` and `.\` reach the reader as `''`) | fail 1 |
