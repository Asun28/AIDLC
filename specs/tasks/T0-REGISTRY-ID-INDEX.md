---
id: T0-REGISTRY-ID-INDEX
title: "`validateRegistry` indexes the cards by id once per call and finds duplicate ids, replaced cards and declared parallel cards in that index, with the same findings in the same order (issue 1128)"
status: todo
branch: T0-REGISTRY-ID-INDEX
worktree: D:\wt\AIDLC\T0-REGISTRY-ID-INDEX
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/registry-id-index.test.ts
  - changelog.d/T0-REGISTRY-ID-INDEX.md
  - specs/tasks/T0-REGISTRY-ID-INDEX.md
dod_command: npm run typecheck && node --test tests/surface/registry-id-index.test.ts tests/surface/card.test.ts tests/surface/card-replaces-link.test.ts tests/surface/card-plan-ref.test.ts tests/surface/cards-validate-one.test.ts tests/core/path-overlap-rule.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `validateRegistry` shall build one index per call from each card id to the cards with that id, in registry order, and keep no index between calls.
  - R2. `validateRegistry` shall find the cards with a given id for `[CARD-ID-DUPLICATE]`, `[CARD-REF-DANGLING]`, `[CARD-REPLACES-UNLINKED]` and `[CARD-PARALLEL-OVERLAP]` in the R1 index, with no pass over the registry for each card.
  - R3. `validateRegistry` shall return the findings of the pairwise scan of main, with the same keys, severities and messages, in the same order.
  - R4. For `[CARD-ID-DUPLICATE]`, `validateRegistry` shall name the other cards with the id in registry order and leave out a card read from the same file.
  - R5. For `[CARD-REPLACES-UNLINKED]`, `validateRegistry` shall read the first card in registry order with the replaced id.
  - R6. For `[CARD-PARALLEL-OVERLAP]`, `validateRegistry` shall take each declared id once, visit its cards in registry order and leave out the declaring card itself.
  - R7. `changelog.d/T0-REGISTRY-ID-INDEX.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/registry-id-index.test.ts`, new, the test `T0-REGISTRY-ID-INDEX acceptance 1`. A Proxy counts every property read of the registry's card list and of each card. The registry holds 100, then 200, cards with distinct ids and paths, and two of them list a third card in `parallelizable_with`. The reads at 200 cards are at most twice the reads at 100 and fewer than 39,800 (200 times 199). The test counts reads, not time. RED on 9a0e7c85 with the T0-PATH-OVERLAP-RULE prototype patch, Windows, Node 22.23.1: exit 1, `200 cards: 283209 reads, more than twice the 71609 of 100 cards`. The prototype reads 1,808 and 3,608. [R1] [R2] [dod arm 2]
  - 2. Same file, the test `T0-REGISTRY-ID-INDEX acceptance 2`. One registry holds the issue's cases: a card that lists two cards against registry order, one id twice, a missing id and itself; an archived card with an active card's id; one id in two files; one file read as a card and as an archived card; a replaced id held by two cards; and a replaced card with no `superseded_by`. The ordered findings, `[CARD-TIER]` left out, equal the list the test holds. Passes on the base with T0-PATH-OVERLAP-RULE; fails under M1 to M5 of item 5. [R3] [R4] [R5] [R6] [dod arm 2]
  - 3. Existing tests, no line changed. `tests/surface/card.test.ts`, `tests/surface/card-replaces-link.test.ts`, `tests/surface/card-plan-ref.test.ts`, `tests/surface/cards-validate-one.test.ts` and `tests/core/path-overlap-rule.test.ts` pass. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R3] [dod arm 2]
  - 4. Repository registry, in the attempt evidence. `node bin/aidlc.js cards validate --json` prints the same bytes on the base and on the candidate. The issue's counter, run from a script file outside the worktree, counts no `parallelizable_with.includes` call; the base counts 803,712 (897 times 896) on cbb9c190. [R3] [R4]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named test fails. M1 declared cards visited in declaration order: item 2. M2 a repeated declaration visited twice: item 2. M3 the last card with the replaced id read: item 2. M4 no same-file exception for duplicates: item 2. M5 the declaring card visits itself: item 2. M6 the declared cards found by a filter over the registry: item 1. [R2] [R4] [R5] [R6]
  - 6. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PATH-OVERLAP-RULE]
budget: 109
tdd: true
diagnosis:
  root_cause: "`validateRegistry` (src/artifacts/card.ts:295-336) finds cards by id with a pass over the whole registry for each card. Duplicate ids: `registry.cards.filter` (:306). Replacement links: `registry.cards.find` (:313), only for a title with `(replaces `. Parallel overlap: `for (const other of registry.cards)` (:324) calls `parsed.card.parallelizable_with.includes(other.card.id)` (:326) for every ordered pair. On cbb9c190 one call over 897 cards, 3 of which declare parallel cards, makes 803,712 `includes` calls (897 times 896) and 3,251,592 card property reads."
  same_class: "Other per-card registry scans, read with git grep -n on 9a0e7c85. `findRegistryCard` (src/artifacts/card.ts:256-276) reads one id, once per call. `cardImpact` (src/artifacts/card-impact.ts:64, :69) filters the open cards once per entry of one card. `selectArc` (src/core/arc.ts:112) and `topologicalOrder` (:61) already index by id. None runs once per card of the registry."
sweep: "Base: origin/main 9a0e7c85 with T0-PATH-OVERLAP-RULE merged; src/artifacts/card.ts there equals cbb9c190. The prototype ran on cbb9c190 with the T0-PATH-OVERLAP-RULE prototype patch staged, so its numbers exclude that card. Line numbers read with git grep -n on 9a0e7c85. Tests that read the four index findings: card.test.ts, card-replaces-link.test.ts, card-plan-ref.test.ts and cards-validate-one.test.ts, all in the DoD. Overlap: T0-PATH-OVERLAP-RULE (issue 1129) holds src/artifacts/card.ts and changes the `[CARD-PARALLEL-OVERLAP]` lines this card moves; this card depends on it, and acceptance 2 holds its message form. None of T0-USAGE-MODEL-STAGE, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE or the draft T0-PREPARE-MODULES-LINK holds a path of this card."
forbid:
  - network
  - "a new file under src/"
  - "a change to an existing line of a test file"
non_goals:
  - "card parsing, `loadCardRegistry` and any cache kept between calls (the issue's scope)"
  - "the path overlap rule: card T0-PATH-OVERLAP-RULE"
  - "dense declarations and duplicate groups: their work stays proportional to their matches"
  - "a doc change: no doc states how `validateRegistry` finds cards"
hygiene: "Issue 1128, its proposed change: a per-call map from id to ordered entries and positions; twins in the bucket with the same-file exception; the first match for replacement links; distinct declared ids visited in registry order. The new test file replaces the issue's `tests/surface/card.test.ts` location, so no existing test line changes. Prototype on cbb9c190 plus the T0-PATH-OVERLAP-RULE patch: 87 changed lines outside the card file (src 25, the new test file 61, the fragment 1). Budget 109 is 125% of 87, rounded up; the issue's cap is 130. RED, Windows, Node 22.23.1: on that base, `node --test tests/surface/registry-id-index.test.ts` exits 1 and item 1 fails as it states. On plain 9a0e7c85 item 2 fails too: the overlap messages there lack the entry pair. On the prototype the DoD test files pass (73 tests), the full typecheck exits 0, and the 26 other test files `aidlc cards impact` lists for src/artifacts/card.ts give 756 pass, 0 fail, 9 skipped. Each mutant of item 5 failed its named test on the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists for card.ts before R3); T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction)."
doc_sync: "changelog.d/T0-REGISTRY-ID-INDEX.md. docs/ARCHITECTURE.md (line 26, `card.ts` validates cards) and the `[CARD-REPLACES-UNLINKED]` paragraph of docs/OPERATIONS.md (line 112) state no traversal and stay."
---

# T0-REGISTRY-ID-INDEX

Issue: 1128

## Deliverable
`aidlc cards validate` reads each card a fixed number of times, not once for every other card. `validateRegistry` indexes the cards by id once per call and returns the same findings in the same order.

## Context
The registry holds about 900 cards, and few declare `parallelizable_with`. `validateRegistry` still passes over the whole registry for each card to find duplicate ids and declared parallel cards. The work grows with the square of the registry. This card builds one map from id to cards per call. Each check then reads only the cards with the id it names. Acceptance 1 shows the change by a count of reads, not by a time.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/registry-id-index.test.ts tests/surface/card.test.ts tests/surface/card-replaces-link.test.ts tests/surface/card-plan-ref.test.ts tests/surface/cards-validate-one.test.ts tests/core/path-overlap-rule.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on the base item 1 fails as it states. Item 3 holds every existing test of the DoD files.

## PR summary

### What
`aidlc cards validate` now reads each card a fixed number of times. Before, it read every card once for each other card. The findings and their order do not change.

### Why / Intent
Issue 1128: the registry holds about 900 cards, and one validation made 812,702 `includes` calls. The work grew with the square of the registry. A cache kept between calls was not taken, because the issue keeps loading out of scope.

### How / Behaviour
`validateRegistry` in `src/artifacts/card.ts` builds one map per call from each id to its cards and their registry positions. Duplicate ids, dangling references, replacement links and parallel overlap read that map. Parallel overlap takes each declared id once and sorts its cards by registry position.
Files, in reading order: `src/artifacts/card.ts`, `tests/surface/registry-id-index.test.ts`.

### System impact
No command, option, exit code or finding text changes.
CLI/API/state compatibility: `cards validate --json` on this registry prints the same bytes before and after. No stored record changes.
Performance and resource lifetime: the work grows with the number of cards, not with its square. The map lives for one call only.
Concurrency and locking: Not applicable: the function is pure and takes no lock.

### Security
The change adds no input, output or permission.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: card files are parsed as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/surface/registry-id-index.test.ts` adds two tests. Acceptance 1 counts property reads through a Proxy at 100 and 200 cards, with two declaring cards, and with all but one declaring and every card replacing the last. Acceptance 2 fixes the ordered findings for duplicate, archived, same-file, replaced and parallel cases.
Failure cases: six mutants each fail a named test; the attempt evidence lists them.
Evidence and verification limits: the DoD passed on Windows, Node 22.23.1. The full suite runs in CI only.

### Risk
Low: the findings on the real registry are byte-identical, and the existing card tests pass unchanged.
Failure and detection: a changed order or a lost finding fails acceptance 2 or the existing card tests.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T0-REGISTRY-ID-INDEX, goal g-20261218100545-44699e, issue 1128.

### Docs
Not applicable: no document states how `validateRegistry` finds cards. The changelog fragment records the change.

## Attempt evidence

Base origin/main 8e1aaa28 (T0-PATH-OVERLAP-RULE merged as b6bf680a). `validateRegistry` starts at src/artifacts/card.ts:296 there; the card cites 295. Windows, Node 22.23.1.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/registry-id-index.test.ts`, acceptance 1 | RED on f5cf24d1 (base code): `200 cards: 445213 reads, more than twice the 112613 of 100 cards`. Passes on the candidate. The Proxy also counts reads of each `card` object, so the numbers differ from the card's 71,609 and 283,209. |
| 2 | Same file, acceptance 2 | Passes on the base code and on the candidate. |
| 3 | DoD test files, no existing test line changed | 73 tests pass; `git diff origin/main...HEAD -- tests/` adds one new file only. |
| 4 | `node bin/aidlc.js cards validate --json` on base and candidate; `count-includes.ts` from the lane scratch directory | Same bytes, 292,190, sha256 369f916c. Includes calls: base 812,702 (902 times 901), candidate 0. |
| 5 | Mutant sweep in a copy with a node_modules junction | M1 to M5 fail acceptance 2. M6 (a filter over the registry for each card) fails acceptance 1: `200 cards: 207212 reads, more than twice the 53612 of 100 cards`. M6 guarded to declaring cards only fails acceptance 1 after the R3 repair: `200 cards, all declaring: 129597 reads, more than twice the 34797 of 100 cards`. M7, the replaced card found by `registry.cards.find`, fails acceptance 1: `130000 reads, more than twice the 35000`. |
| 6 | `tests/surface/changelog-fragments.test.ts` | Passes. |
| 7 | `npm run typecheck` | Exit 0, in the DoD. |

Guard sweep, each guard loosened in a copy and restored:
- `.sort` by registry position: removed (M1), acceptance 2 fails.
- `new Set` over declared ids: removed (M2), acceptance 2 fails.
- `[0]` first card with the replaced id: `.at(-1)` (M3), acceptance 2 fails.
- `sameFile` exception, moved into the bucket filter: removed (M4), acceptance 2 fails.
- `other === parsed` skip: removed (M5), acceptance 2 fails.
- `?? []` for an undeclared id: `!`, acceptance 2 fails (T0-MISSING throws).
- `?.` for a replaced id with no card: `!`, card-replaces-link.test.ts fails 2 tests.
- A registry filter run only for each declaring card: R3 decision 2 found that two declaring cards keep it linear. Repair: acceptance 1 also runs a registry where every card but the target declares it and every card's title replaces the last card. The guarded filter (M6) and a `find` for the replaced card (M7), the other per-card lookup of the same class, now fail there. The repair hunks handle three input forms: two declaring cards (first assertion pair), all but one declaring (third assertion), and every card replacing a late card (third assertion).
