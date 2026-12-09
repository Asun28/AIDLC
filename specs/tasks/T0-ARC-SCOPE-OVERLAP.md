---
id: T0-ARC-SCOPE-OVERLAP
title: "`resourcesDisjoint` reads an `allow_paths` entry as the scope gate reads it, so two cards that allow one path are never disjoint"
status: merged
branch: T0-ARC-SCOPE-OVERLAP
worktree: D:\wt\AIDLC\T0-ARC-SCOPE-OVERLAP
allow_paths:
  - src/core/arc.ts
  - src/core/path-match.ts
  - tests/core/arc-scope-overlap.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ARC-SCOPE-OVERLAP.md
  - specs/tasks/T0-ARC-SCOPE-OVERLAP.md
dod_command: npm run typecheck && node --test tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `pathAllowed` allows one path for an entry of each of two cards, `resourcesDisjoint` shall return false for the two cards in either order.
  - R2. `src/core/arc.ts` shall read the `\`, `./`, `/...` and outer-space forms of an entry through the one function of `src/core/path-match.ts` that `pathAllowed` reads them through.
  - R3. WHEN literal entries remain disjoint under main's case-insensitive prefix rule after R2 normalization, and resource and `parallelizable_with` checks permit the pair, `resourcesDisjoint` shall return true.
  - R4. Except for literal-token behavior owned by T0-PATH-LITERAL-TOKENS, `pathAllowed` shall retain main's entry normalization, case sensitivity, slash handling and segment handling.
  - R5. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state (a) that `arc.ts` reads an entry through `path-match.ts` and (b) that an entry with `*` or `?` overlaps every entry.
  - R6. `changelog.d/T0-ARC-SCOPE-OVERLAP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/core/arc-scope-overlap.test.ts`. For each of `src/?.ts`, `./src/a.ts`, `src/...`, ` src/a.ts`, `src/a.ts `, `.\src\a.ts` and `src/a.t?` against `src/a.ts`: `pathAllowed` allows `src/a.ts` for both entries, `resourcesDisjoint` is false in both orders, and `selectArc` at `maxWorkers` 2 returns the wave `['T1-A']` with a reason that holds `T1-B serialised`. [R1] [dod arm 2]
  - 2. Same file. These pairs are disjoint: `src/a.ts` and `src/b.ts`; `src/a/` and `src/b/`; `./src/a.ts` and `src/b.ts`; `src/a/...` and `src/b/...`; `src/a/...` and `docs/`; ` src/a.ts` and `src/b.ts`. The pairs `src/A.ts` versus `src/a.ts` and `src/a.ts` versus `src/a.ts/b` remain overlapping in both orders. [R3] [dod arm 2]
  - 3. Same file. Over the 780 entries of 1 to 4 characters of `a / ? * .` and 13 listed spellings (`a/...`, `./a/`, ` a/`, `a/ `, `A/`, `./a/b`, `a/b/...`, `a\b`, `.\a`, ` a`, `a `, `./?`, `?/...`), against the 154 paths of 1 to 4 characters of `a b / .` that have no leading or trailing slash, no empty segment and no `.` or `..` segment: no two entries that allow a common path are disjoint, in either order. The test asserts exact counts of 793 generated entries, 154 paths, 468 distinct entries that allow a path and 45,139 pairs that share one. [R1] [dod arm 2]
  - 4. Same file. `pathAllowed` refuses nine pairs it refuses on main (letter case either way, `//` either way, a `..` segment either way, `././`, `src/a.ts/...` for `src/a.ts`, an empty entry) and allows seven it allows on main (`./`, `/...`, outer spaces, `\` in the entry; `./` and `\` in the changed path; `src/a.ts/b` for `src/a.ts/...`). GREEN on main. [R4] [dod arm 2]
  - 5. Every test of `tests/core/arc.test.ts`, `tests/core/orch-select.test.ts`, `tests/core/orch-groups.test.ts` and `tests/surface/path-match-core.test.ts` passes with no line changed. [R4] [dod arm 2]
  - 6. Reviewer-verified against the diff. `pathsOverlap` holds no replacement of its own for `\`, `./`, `/...` or outer spaces; the paragraph makes statements (a) and (b) of R5; the fragment states the deliverable in one line and `tests/surface/changelog-fragments.test.ts` passes. [R2] [R5] [R6]
  - 7. The typecheck and `npm run check:tree` pass. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "One fact, the paths an entry allows, is decided by two rules. `pathAllowed` (`src/core/path-match.ts:8`) drops a `./` prefix, reads `/...` as `/`, trims outer spaces and reads `?` as a glob. `pathsOverlap` (`src/core/arc.ts:84`) does none of the four and reads only `*` as a glob."
  same_class: "`resourcesDisjoint` is the only caller of `pathsOverlap`; its callers `arc.ts:172`, `src/core/orch.ts:93` and `:109` are corrected by it. A third rule, the `[CARD-PARALLEL-OVERLAP]` check of `src/artifacts/card.ts:324`, compares raw prefixes for a declared `parallelizable_with` pair; it agrees with both arc rules on the 6 declared links of the registry and is a non-goal. `groupKey` (`orch.ts:41`) groups small bugs by directory and isolates nothing."
sweep: "Main 8f66b534. `git grep -n -E 'overlap|Overlap' -- src` gives arc.ts:84, :89, :97 and card.ts:289, :324, :325 for card scopes. Of the 6,482 `allow_paths` entries of the 801 cards, 0 hold `?`, 0 start with `./`, 0 end with `/...`, 0 have an outer space and 1 holds `*`; the two arc rules agree on all 320,400 card pairs, so no real pair changes today."
forbid: [network, credentials]
non_goals:
  - "the `[CARD-PARALLEL-OVERLAP]` check of `src/artifacts/card.ts:324`: unchanged; a pair it passes is still serialised by `resourcesDisjoint` at dispatch"
  - "letter case: `pathsOverlap` compares without it and `pathAllowed` with it, so two entries that differ only in case overlap, as on main"
  - "an entry with `*` or `?`: overlaps every entry, whether or not a common path exists"
  - "the literal texts `<<ANY>>` and `<<DIRS>>` in an entry: card T0-PATH-LITERAL-TOKENS"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/core/arc.ts 4 added, 2 deleted; src/core/path-match.ts 4 added, 1 deleted; new test 66 lines; with the doc sentence (2) and the fragment (1) the estimate is 80; budget 90 adds 13%. Mutants the prototype test catches: restore the `*`-only glob test (acceptance 1 and 3), restore the local normaliser (acceptance 1 and 3), return true always (acceptance 2), collapse `//` or drop letter case in the shared function (acceptance 4)."
---

# T0-ARC-SCOPE-OVERLAP

## Deliverable
`resourcesDisjoint` returns false for two cards whenever one path is allowed by both, because the arc reads each `allow_paths` entry through the function the scope gate uses.

## Context
`selectArc` and `aidlc orch` run two cards together only when `resourcesDisjoint` holds. On main three spellings pass it while both cards may change the same file:

```
allow_paths ["src/?.ts"]   and ["src/a.ts"]: resourcesDisjoint true, pathAllowed("src/a.ts") true for both
allow_paths ["./src/a.ts"] and ["src/a.ts"]: the same
allow_paths ["src/..."]    and ["src/a.ts"]: the same
```

The fix exports the entry reading of `pathAllowed` from `src/core/path-match.ts` and uses it in `pathsOverlap`. `tests/surface/path-match-core.test.ts` requires that `pathAllowed` stays defined in that file only.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | acceptance 1 and 3 fail (first failing pair of 3: `a` and `?` both allow `a`); acceptance 2 and 4 pass |
| Prototype test with the prototype change | pass 4 of 4 |
| The four existing DoD test files on the prototype | pass, no line changed |
| The two arc rules on the 801 real cards | 0 of 320,400 pairs differ |
| Found by | Codex round 1 (counterexamples 3 to 5); enumeration by a Claude agent (1,668 unsound pairs of 107,416) |
| The change alone on the tree at 8f66b534 (no other prototype) | its test passes; the four existing DoD test files pass |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## Attempt evidence
Base b5bc5260 (main after T0-ARC-ACTIVE-BARRIERS), Node 22.23.1, Windows 11.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/core/arc-scope-overlap.test.ts` | RED at e8b14cbf (test only): `resourcesDisjoint` true for `src/?.ts`. GREEN: ok |
| 2 | `acceptance 2` of the same file | ok on the base and on the candidate |
| 3 | `acceptance 3` of the same file: counts 793, 154, 468, 45,139 asserted | RED at e8b14cbf: `a` and `?` both allow `a` and are disjoint. GREEN: ok |
| 4 | `acceptance 4` of the same file | ok on the base and on the candidate |
| 5 | `arc.test.ts`, `orch-select.test.ts`, `orch-groups.test.ts`, `path-match-core.test.ts` in the DoD; `git diff b5bc5260 -- tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/path-match-core.test.ts` is empty | pass, no line changed |
| 6 | `pathsOverlap` calls `scopeEntry` and keeps only the trailing-slash trim and letter case; `docs/ARCHITECTURE.md` `src/core/` paragraph, sentence after the barrier sentences; `changelog.d/T0-ARC-SCOPE-OVERLAP.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |
| 7 | `npm run typecheck` (tsc, then `npm run check:tree`) | exit 0; check:tree 459 pass, 0 fail |

DoD: `npm run typecheck && node --test tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts`, exit 0; check:tree 459 pass, 0 fail; card tests 38 pass, 0 fail.

Every test file that reads `docs/ARCHITECTURE.md` or names `arc.ts` or `path-match.ts` (`cards impact`): 1,383 tests, 1,374 pass, 0 fail, 9 skipped.

Guard sweep (each loosened form applied alone; `tests/core/arc-scope-overlap.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| `pathsOverlap` reads an entry through `scopeEntry` | the local normaliser of main | acceptance 1 and 3 fail |
| glob test `/[*?]/` on both entries | `*` only, as on main | acceptance 1 and 3 fail |
| glob test `/[*?]/` on both entries | the first entry only | acceptance 1 and 3 fail |
| glob test `/[*?]/` on both entries | `*` only on the first entry | acceptance 1 and 3 fail |
| glob test `/[*?]/` on both entries | always overlap | acceptance 2 fails |
| `scopeEntry`: `\` as `/` | removed | acceptance 1, 3 and 4 fail |
| `scopeEntry`: drop a leading `./` | removed | acceptance 1, 3 and 4 fail |
| `scopeEntry`: drop a leading `./` | every `./`, not only the first | acceptance 3 and 4 fail |
| `scopeEntry`: `/...` as `/` | removed | acceptance 1, 3 and 4 fail |
| `scopeEntry`: trim outer spaces | removed | acceptance 1, 3 and 4 fail |
| `scopeEntry`: keeps `//` | collapses `//` | acceptance 3 and 4 fail |
| `scopeEntry`: keeps letter case | lower case | acceptance 3 and 4 fail |

## PR summary

### What
`resourcesDisjoint` no longer calls two cards disjoint when one path is allowed by both. The arc reads each `allow_paths` entry through `scopeEntry`, the function the scope gate uses.

### Why / Intent
Two rules read one entry. `pathAllowed` drops `./`, reads `/...` as `/`, trims spaces and reads `?` as a glob; `pathsOverlap` did none of these. So `selectArc` and `aidlc orch` could run two cards that can change one file. No registered card has such an entry today.

### How / Behaviour
`scopeEntry` in `src/core/path-match.ts` holds the entry reading of `pathAllowed`, unchanged. `pathsOverlap` in `src/core/arc.ts` calls it, then drops a trailing slash and letter case as before. An entry with `*` or `?` overlaps every entry.

### System impact
Pairs with these spellings now run one after the other. `pathAllowed` gives the same results as before.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes; `scopeEntry` is not exported from `src/index.ts`.
Performance and resource lifetime: Not applicable: the same string work per entry; no process, file or handle.
Concurrency and locking: Not applicable: pure functions, no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, read, write or process.
Untrusted input: card `allow_paths` entries, read as before by the scope gate.
Secrets and personal data: Not applicable: nothing new is logged or stored.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/arc-scope-overlap.test.ts` checks the seven spellings, disjoint pairs, 45,139 entry pairs that share a path, and that `pathAllowed` keeps its main results.
Failure cases: `?`, `./`, `/...`, outer spaces, `\`, letter case, `//`, `..` and an empty entry.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: the change only makes more pairs overlap.
Failure and detection: a wrong reading serialises or parallelises a pair; the enumeration test fails.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-ARC-SCOPE-OVERLAP, goal g-20261209231043-3c28eb.

### Docs
`docs/ARCHITECTURE.md`, `src/core/` paragraph: one sentence. `changelog.d/T0-ARC-SCOPE-OVERLAP.md` records the change.
