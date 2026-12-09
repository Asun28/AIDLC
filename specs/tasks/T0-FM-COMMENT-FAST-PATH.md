---
id: T0-FM-COMMENT-FAST-PATH
title: "`commentStart` and `referenceCuts` return without a run of the yaml lexer when the text holds no hash that can start a comment"
status: merged
branch: T0-FM-COMMENT-FAST-PATH
worktree: D:\wt\AIDLC\T0-FM-COMMENT-FAST-PATH
allow_paths:
  - src/artifacts/frontmatter.ts
  - tests/surface/fm-comment-fast-path.test.ts
  - changelog.d/T0-FM-COMMENT-FAST-PATH.md
  - specs/tasks/T0-FM-COMMENT-FAST-PATH.md
dod_command: npm run typecheck && node --test tests/surface/fm-comment-fast-path.test.ts tests/surface/frontmatter.test.ts tests/surface/frontmatter-lazy.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a value holds no `#`, `commentStart` shall return -1 with no run of the yaml lexer.
  - R2. WHEN a front matter holds no `#` directly followed by a non-blank character, `referenceCuts` shall return an empty list with no run of the yaml lexer.
  - R3. `commentStart`, `stripComment` and `referenceCuts` shall return for every text the value main returns.
  - R4. `changelog.d/T0-FM-COMMENT-FAST-PATH.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/fm-comment-fast-path.test.ts` counts the calls of `Lexer.prototype.lex` of the `yaml` package (wrapped for the test, restored after it). Six values with no `#` give `commentStart` -1 and the trimmed `stripComment`, and a front matter whose only comments are a hash, a space and text gives `referenceCuts` an empty list, with 0 calls. RED on main (18 calls). [R1] [R2] [dod arm 2]
  - 2. Same file. `parseCardText` on a valid card text with no `#` and no flow list returns the card with 0 calls. RED on main (25 calls). [R1] [R2] [dod arm 2]
  - 3. Same file. For each of the 111,110 values over ten characters (`a`, `#`, space, tab, both quotes, `:`, `[`, `]`, `,`) up to length 5, `commentStart` equals the reading of main, written out in the test on the yaml lexer; more than 1,000 of the values hold a comment. [R3] [dod arm 2]
  - 4. Same file. A hash and `12` after `a` and a space, and after `a` and a tab, cut at offset 2; with no blank before the hash, or with the hash first, `commentStart` is -1. `referenceCuts` lists the cut of a hash and `12` after a list item and of a hash and `34 b` after a tab, and lists nothing for a hash, a space and text. [R3] [dod arm 2]
  - 5. `tests/surface/frontmatter.test.ts`, `tests/surface/frontmatter-lazy.test.ts` and `tests/surface/card.test.ts` pass with no line changed. [R3] [dod arm 2]
  - 6. The attempt evidence gives five paired runs, on main and on the candidate, of `parseCardText` over every file of `specs/tasks` and of one `loadCardRegistry`, with the medians, and states that the registry of the two is equal as JSON. No test asserts a time. [R3]
  - 7. Reviewer-verified against the diff. The fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R4]
  - 8. The typecheck and `npm run check:tree` pass. [R1] [R2] [R3] [dod arm 1]
depends_on: []
budget: 90
tdd: true
sweep: "Main 8f66b534. `git grep -n -E 'commentStart\\(|referenceCuts\\(|stripComment\\(' -- src` gives the definitions at frontmatter.ts:81, :107 and :131, the callers at frontmatter.ts:108, :178, :193, :201 and :217, and card.ts:152 and :204. The guards are in the two definitions that run the lexer, so every caller takes them."
forbid: [network, credentials, changing a finding or an error text of a card plan spec or intent reader]
non_goals:
  - "a token cursor, a cache or another parser: the cursor of the round 1 prototype is not part of this card"
  - "`flowItems`: still runs the lexer for a one-line flow list"
  - "a claim about goal time: one registry load saves about 0.9 s"
  - "a time assertion in a test or in CI"
hygiene: "Measured on a copy of the tree at 8f66b534, 801 card files, medians of five paired runs: `parseCardText` over all files 1,380 ms to 577 ms, one `loadCardRegistry` 1,564 ms to 692 ms, the registry equal as JSON; `aidlc cards validate` 1,897 ms to 1,407 ms with the same 269,895 characters of output. `git diff --numstat`: src/artifacts/frontmatter.ts 2 added, 0 deleted; new test 74 lines; with the fragment (1) the estimate is 77; budget 90 adds 15%. Mutants the prototype tests catch: a guard removed (acceptance 1 and 2), a guard that asks for a space before the hash (acceptance 3 and 4, the tab rows), a `referenceCuts` guard on any hash (semantically correct but violates R2; caught by acceptance 1's annotation-only input)."
doc_sync: none
---

# T0-FM-COMMENT-FAST-PATH

## Deliverable
Comment detection skips the yaml lexer for values without `#`, and reference-cut detection skips it for front matter without `#` followed by a non-whitespace character; parsed results remain unchanged.

## Context
`stripComment` runs the yaml lexer on every front-matter value to find a comment, and `referenceCuts` lexes every front matter to list reference-like comments. A yaml comment starts with `#`, and a reference cut starts with `#` and a non-blank character, so a text with neither has no result to find. Two guards return before the lexer runs.

The registry of this repository holds 801 cards. A command that reads the registry, such as `aidlc cards validate`, loads it once, so the saving repeats on each such command. These measurements cover parser and registry work only; they do not establish a goal-duration reduction.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/fm-comment-fast-path.test.ts tests/surface/frontmatter.test.ts tests/surface/frontmatter-lazy.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; the three existing test files pass with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | 2 of 4 tests fail (18 and 25 lexer calls where 0 are expected); acceptance 3 and 4 pass on main |
| Prototype test with the two guards | pass 4 of 4 |
| `frontmatter.test.ts`, `frontmatter-lazy.test.ts`, `card.test.ts` with the guards | 55 pass, 0 fail |
| Found by | Codex round 1 (profile of `aidlc next`); Claude measured the guards without the cursor |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## Attempt evidence
Base a9de99a5, Node 22.23.1, Windows 11.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/surface/fm-comment-fast-path.test.ts` | RED at ea9ce7b4 (test only): 18 lexer calls, expected 0. GREEN: ok, 0 calls |
| 2 | `acceptance 2` of the same file | RED at ea9ce7b4: 25 lexer calls, expected 0. GREEN: ok |
| 3 | `acceptance 3` of the same file: 111,110 values against the lexer reading of main | ok on the base and on the candidate |
| 4 | `acceptance 4` of the same file | ok on the base and on the candidate |
| 5 | `frontmatter.test.ts`, `frontmatter-lazy.test.ts`, `card.test.ts` in the DoD; `git diff a9de99a5 -- tests/surface/frontmatter.test.ts tests/surface/frontmatter-lazy.test.ts tests/surface/card.test.ts` is empty | pass, no line changed |
| 6 | five paired runs, alternating, over the 809 files of `specs/tasks` (script `fmtime.mjs` of the consensus evidence, run with the source tree of main and of the candidate) | see the timing table |
| 7 | `changelog.d/T0-FM-COMMENT-FAST-PATH.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |
| 8 | `npm run typecheck` (tsc, then `npm run check:tree`) | exit 0; check:tree 269 pass, 0 fail |

DoD: `npm run typecheck && node --test tests/surface/fm-comment-fast-path.test.ts tests/surface/frontmatter.test.ts tests/surface/frontmatter-lazy.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts`, exit 0; check:tree 269 pass, 0 fail; card tests 189: 187 pass, 0 fail, 2 skipped.

Timing, medians of five paired runs (main a9de99a5 against the candidate, 809 cards):
| Measure | Main | Candidate | Ratio |
|---|---|---|---|
| `parseCardText` over every file of `specs/tasks` | 2,158 ms | 763 ms | 2.83x |
| one `loadCardRegistry` | 1,811 ms | 626 ms | 2.89x |

The registry of main and of the candidate is equal as JSON (`JSON.stringify` of both loads). No test asserts a time.

Guard sweep (each loosened form applied alone; `tests/surface/fm-comment-fast-path.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| `commentStart`: no `#` returns -1 | guard removed | acceptance 1 and 2 fail (lexer runs) |
| `commentStart`: no `#` returns -1 | asks for `' #'` | acceptance 3 and 4 fail (tab rows) |
| `commentStart`: no `#` returns -1 | asks for a space or tab before `#` | acceptance 3 fails |
| `referenceCuts`: no `#\S` returns [] | guard removed | acceptance 1 and 2 fail |
| `referenceCuts`: no `#\S` returns [] | any `#` | acceptance 1 fails (annotation-only front matter) |
| `referenceCuts`: no `#\S` returns [] | `#[^ ]` | acceptance 1 fails (row with a hash before a tab and before a line end, added by this sweep) |
| `referenceCuts`: no `#\S` returns [] | ` #\S` (space before) | acceptance 4 fails (tab-only row, added by this sweep) |
| `referenceCuts`: no `#\S` returns [] | `#\w` | acceptance 4 fails (`#-12` row, added by this sweep) |
| `referenceCuts`: no `#\S` returns [] | `#S` (letter S) | acceptance 4 fails |

The sweep first found that ` #\S`, `#\w` and `#[^ ]` passed the prototype test. Two assertions close them: one in acceptance 1 and one in acceptance 4.

## PR summary

### What
`commentStart` returns -1 without a yaml lexer run when a value holds no `#`. `referenceCuts` returns an empty list without one when no `#` is followed by a non-blank character. Every result stays the same.

### Why / Intent
The card registry reader lexed every front-matter value and every front matter to find comments. Most card text holds no hash, so that work found nothing. A token cursor or a cache was not taken: two guards remove most of the cost.

### How / Behaviour
A yaml comment starts with `#`, so a value with no `#` has no comment. A reference cut starts with `#` and a non-blank character, and `referenceCuts` already requires `/^#\S/` for each cut. Each guard returns before the lexer runs.

### System impact
Callers get the same results. One `loadCardRegistry` of 809 cards falls from 1,811 ms to 626 ms (median of five).
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: fewer lexer runs; no process, file or handle is added.
Concurrency and locking: Not applicable: pure functions, no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, read, write or process.
Untrusted input: card text, as before; the guards only read it.
Secrets and personal data: Not applicable: nothing new is logged or stored.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/fm-comment-fast-path.test.ts` counts yaml lexer runs and compares `commentStart` with the lexer reading of main over 111,110 values.
Failure cases: tab before the hash, hash with no blank before it, hash first, annotation comments, a hash before a tab or a line end.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: two early returns, each a necessary condition of a non-empty result.
Failure and detection: a wrong guard drops a comment or a cut; the exhaustive comparison test fails.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-FM-COMMENT-FAST-PATH, goal g-20261209203244-ee1740.

### Docs
Not applicable: no command or documented behaviour changes; `changelog.d/T0-FM-COMMENT-FAST-PATH.md` records it.
