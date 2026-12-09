---
id: T0-PATH-LITERAL-TOKENS
title: "`pathAllowed` reads the texts `<<ANY>>` and `<<DIRS>>` in an `allow_paths` entry as literal text, not as wildcards"
status: merged
branch: T0-PATH-LITERAL-TOKENS
worktree: D:\wt\AIDLC\T0-PATH-LITERAL-TOKENS
allow_paths:
  - src/core/path-match.ts
  - tests/surface/path-literal-tokens.test.ts
  - changelog.d/T0-PATH-LITERAL-TOKENS.md
  - specs/tasks/T0-PATH-LITERAL-TOKENS.md
dod_command: npm run typecheck && node --test tests/surface/path-literal-tokens.test.ts tests/surface/path-match-core.test.ts tests/core/review-effort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a glob entry holds the text `<<ANY>>` or `<<DIRS>>`, `pathAllowed` shall match that text only against the same characters of the changed path.
  - R2. WHEN an entry holds neither text, `pathAllowed` shall return the value it returns on main for every changed path.
  - R3. `changelog.d/T0-PATH-LITERAL-TOKENS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/path-literal-tokens.test.ts`. `pathAllowed` returns false for `anythingX` against `<<ANY>>?`, `docs/x/y.md` against `docs/<<ANY>>?`, `src/x/a.ts` against `src/<<DIRS>>*.ts` and `a/b` against `<<DIRS>>*`, and true for `<<ANY>>X` against `<<ANY>>?`, `docs/<<ANY>>y` against `docs/<<ANY>>?`, `src/<<DIRS>>a.ts` against `src/<<DIRS>>*.ts` and `<<DIRS>>b` against `<<DIRS>>*`. [R1] [dod arm 2]
  - 2. Same file. A reference matcher written in the test with no regular expression, from the doc comment of `pathAllowed`, agrees with `pathAllowed` on every entry of at most 4 characters of `a / * ? . <` without `***` against every path of at most 4 characters of `a b / . <`: 1,543 entries, 781 paths, 1,205,083 pairs. [R2] [dod arm 2]
  - 3. Same file. The reference matcher agrees with `pathAllowed` on every entry of at most 3 parts of `<<ANY>>`, `<<DIRS>>`, `*`, `**`, `**/`, `?`, `a`, `/`, `.` without `***` against every path of at most 3 parts of `<<ANY>>`, `<<DIRS>>`, `a`, `b`, `/`, `.`: 732 entries, 259 paths, 189,588 pairs. [R1] [R2] [dod arm 2]
  - 4. Every test of `tests/surface/path-match-core.test.ts` and `tests/core/review-effort.test.ts` passes with no line changed. [R2] [dod arm 2]
  - 5. Reviewer-verified against the diff. The fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R3]
  - 6. The typecheck and `npm run check:tree` pass. [R1] [R2] [dod arm 1]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "`pathAllowed` (`src/core/path-match.ts:14`) compiles a glob by replacing `**/` and `**` with the texts `<<DIRS>>` and `<<ANY>>` and replacing those texts with regular expression source two steps later. An entry that already holds one of the texts gets the same replacement, so `<<ANY>>?` allows every path of one segment or more."
  same_class: "The file holds the only glob compiler of `src/` (`tests/surface/path-match-core.test.ts` asserts it). The escape step before it covers every regular expression metacharacter; `<` and `>` are not metacharacters. No other placeholder text is used."
sweep: "Main 8f66b534. `git grep -n -E '<<DIRS>>|<<ANY>>' -- src specs/tasks` gives path-match.ts:15, :16, :19, :20 only: no card entry holds either text, so no real scope changes."
forbid: [network, credentials]
non_goals:
  - "an entry with `***`: `**` then `*` on main and after this card; the reference matcher of the test leaves it out"
  - "a changed path with a line feed under `**`: refused on main and after this card, because `.` of the compiled expression matches no line feed"
  - "a `..` segment in a changed path: `git diff --name-only` prints none; unchanged"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/core/path-match.ts 5 added, 6 deleted; new test 85 lines; with the fragment (1) the estimate is 97; budget 110 adds 13%. The prototype splits the escaped entry at `**/` and at `**` in place of the placeholder texts. Mutants the prototype test catches: restore the placeholder replacement (acceptance 1 and 3), swap the order of the two splits (acceptance 2 and 3), let `*` cross a slash (acceptance 2)."
---

# T0-PATH-LITERAL-TOKENS

## Deliverable
An `allow_paths` entry that holds the text `<<ANY>>` or `<<DIRS>>` matches that text literally, and every other entry matches as on main.

## Context
`pathAllowed` is the scope gate of SHIP (REVIEW.md dimension 1). On main:

```
pathAllowed('anythingX', ['<<ANY>>?'])  -> true
pathAllowed('docs/x/y.md', ['docs/<<ANY>>?']) -> true
```

No card holds such an entry today. The card closes the case because the gate decides what a card may change without a model call.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/path-literal-tokens.test.ts tests/surface/path-match-core.test.ts tests/core/review-effort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | acceptance 1 and 3 fail; acceptance 2 passes |
| Prototype test with the prototype change | pass 3 of 3 |
| `path-match-core.test.ts` on the prototype | pass 4 of 4, no line changed |
| `pathAllowed` of main against the prototype | 0 differences on 5,331,690 pairs (entries of at most 5 characters of `a / * ? .`, paths of at most 5 of `a b / .`) and on 1,000,000 seeded pairs over 29 characters |
| Found by | Codex round 1 (counterexample 6); a Claude agent's differential check found the same with a second matcher |
| The change alone on the tree at 8f66b534 (no other prototype) | its test passes 3 of 3; `path-match-core.test.ts` and `review-effort.test.ts` pass |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## Attempt evidence
Base fed7c0a5 (main after T0-ARC-SCOPE-OVERLAP), Node 22.23.1, Windows 11.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/surface/path-literal-tokens.test.ts` | RED at 693150ed (test only): `anythingX` allowed by `<<ANY>>?`. GREEN: ok |
| 2 | `acceptance 2` of the same file: counts 1,543 entries, 781 paths, 1,205,083 pairs asserted | ok on the base and on the candidate |
| 3 | `acceptance 3` of the same file: counts 732 entries, 259 paths, 189,588 pairs asserted | RED at 693150ed: path `""` allowed by `<<ANY>>*`. GREEN: ok |
| 4 | `path-match-core.test.ts`, `review-effort.test.ts` in the DoD; `git diff fed7c0a5 -- tests/surface/path-match-core.test.ts tests/core/review-effort.test.ts` is empty | pass, no line changed |
| 5 | `changelog.d/T0-PATH-LITERAL-TOKENS.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |
| 6 | `npm run typecheck` (tsc, then `npm run check:tree`) | exit 0; check:tree 459 pass, 0 fail |

DoD: `npm run typecheck && node --test tests/surface/path-literal-tokens.test.ts tests/surface/path-match-core.test.ts tests/core/review-effort.test.ts tests/surface/changelog-fragments.test.ts`, exit 0; check:tree 459 pass, 0 fail; card tests 37 pass, 0 fail.

The other test files that name `path-match.ts` (`cards impact`: `arc-scope-overlap`, `card-render-lists`, `pre-review`, `web-card-skills`) with `path-literal-tokens`, `path-match-core` and `review-effort`: 159 pass, 0 fail.

Guard sweep (each loosened form applied alone; `tests/surface/path-literal-tokens.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| split at `**/` before `**` | split at `**` first | acceptance 2 and 3 fail |
| `*` in a segment as `[^/]*` | `.*` (crosses a slash) | acceptance 2 and 3 fail |
| `?` in a segment as `[^/]` | `.` | acceptance 2 and 3 fail |
| join at `**` with `.*` | `[^/]*` | acceptance 2 and 3 fail |
| join at `**/` with `(?:.*/)?` | `.*` | acceptance 2 and 3 fail |
| join at `**/` with `(?:.*/)?` | `(?:.*/)`, a directory required | acceptance 2 and 3 fail |
| join at `**/` with `(?:.*/)?` | `(?:[^/]*/)?`, one directory at most | acceptance 2 and 3 fail |
| no placeholder text | the placeholder replacement of main | acceptance 1 and 3 fail |

## PR summary

### What
An `allow_paths` entry that holds the text `<<ANY>>` or `<<DIRS>>` matches that text literally. Before, `pathAllowed('anythingX', ['<<ANY>>?'])` was true; now it is false.

### Why / Intent
`pathAllowed` compiled a glob by writing `**/` and `**` as placeholder texts, then replacing those texts. An entry that already held such a text was read as a wildcard. No card holds such an entry today; the gate decides scope without a model, so the case is closed.

### How / Behaviour
`pathAllowed` splits the escaped entry at `**/`, then each part at `**`. Each piece reads `*` as `[^/]*` and `?` as `[^/]`. The pieces join with `.*` for `**` and `(?:.*/)?` for `**/`, so no text of the entry stands for a token.

### System impact
Every entry without the two texts matches as before. The scope gate and the effort path rule share the function.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: string splits in place of replacements; no process, file or handle.
Concurrency and locking: Not applicable: a pure function, no lock.

### Security
Permissions and trust boundaries: the scope gate now refuses paths that such an entry does not name.
Untrusted input: card `allow_paths` entries and changed paths, as before.
Secrets and personal data: Not applicable: nothing new is logged or stored.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/path-literal-tokens.test.ts` checks eight rows and compares `pathAllowed` with a reference matcher without a regular expression on 1,394,671 pairs.
Failure cases: each placeholder text with `?` and `*`, `**`, `**/`, and paths with `<`.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: entries without the texts keep their results, shown by the reference comparison.
Failure and detection: a wrong split widens or narrows a scope; the comparison tests fail.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-PATH-LITERAL-TOKENS, goal g-20261209233419-ca8855.

### Docs
Not applicable: the documented glob reading does not change; `changelog.d/T0-PATH-LITERAL-TOKENS.md` records the change.
