---
id: T0-PATH-OVERLAP-RULE
title: "`aidlc cards validate` decides `[CARD-PARALLEL-OVERLAP]` by the path overlap rule of `resourcesDisjoint`, one function in `path-match.ts`, and the finding names the two entries (issue 1129)"
status: merged
branch: T0-PATH-OVERLAP-RULE
worktree: D:\wt\AIDLC\T0-PATH-OVERLAP-RULE
allow_paths:
  - src/core/path-match.ts
  - src/core/arc.ts
  - src/artifacts/card.ts
  - tests/core/path-overlap-rule.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-PATH-OVERLAP-RULE.md
  - specs/tasks/T0-PATH-OVERLAP-RULE.md
dod_command: npm run typecheck && node --test tests/core/path-overlap-rule.test.ts tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/card.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/path-match.ts` shall export `overlappingEntries`, which returns the first pair of overlapping entries, one from each of two `allow_paths` lists, or undefined.
  - R2. `overlappingEntries` shall read each entry through `scopeEntry`, then without letter case or a trailing slash. Two entries shall overlap when they are equal, one lies below the other at a `/` boundary, or either holds `*` or `?`.
  - R3. `resourcesDisjoint` shall decide path overlap only through `overlappingEntries` and keep its resource and `parallelizable_with` checks as on main.
  - R4. WHEN a card outside the archive lists id X in `parallelizable_with`, `validateRegistry` shall report one blocking `[CARD-PARALLEL-OVERLAP]` for each other card with id X whose `allow_paths` overlap by R2, and for no other card.
  - R5. The R4 message shall be `parallelizable_with <X> but allow_paths overlap: <a> and <b>`, with the R1 pair as JSON strings. WHEN either entry of the pair holds `*` or `?`, the message shall end with `; an entry with * or ? overlaps every entry, as the scheduler reads it`.
  - R6. `pathAllowed` (the scope gate), the `cards` lists of `aidlc cards impact` and `computeTier` shall keep their main behaviour.
  - R7. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state that `overlappingEntries` decides path overlap for both `resourcesDisjoint` and `[CARD-PARALLEL-OVERLAP]`.
  - R8. `changelog.d/T0-PATH-OVERLAP-RULE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/core/path-overlap-rule.test.ts`, new, the test `T0-PATH-OVERLAP-RULE acceptance 1`. T1-A lists T1-B in `parallelizable_with`; each card has one path. Twelve pairs, each in both orders: the four rows of the issue (`src/a.ts`/`src/a.tsx`, `./src/lib/...`/`src/lib/a.ts`, `src/A.ts`/`src/a.ts`, `src/a.ts`/`src/a.ts`), two backslash pairs, four directory boundary pairs (`src/a/`/`src/a/inner.ts`, `src/a`/`src/ab/x.ts`, `src/a/`/`src/ab.ts`, `src/a.ts`/`src/b.ts`) and `probes/**`/`src/a.ts` and `src/?.ts`/`docs/x.md`. For each, T1-A has one `[CARD-PARALLEL-OVERLAP]` exactly when the pair overlaps, and `resourcesDisjoint` in both orders is the negation. RED on 9a0e7c85, Windows, Node 22.23.1: exit 1, `validation: "src/a.ts" | "src/a.tsx"`, expected 0, actual 1. [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, the test `T0-PATH-OVERLAP-RULE acceptance 2`. The `probes/**`/`src/a.ts` finding is `block` with the message `parallelizable_with T1-B but allow_paths overlap: "probes/**" and "src/a.ts"; an entry with * or ? overlaps every entry, as the scheduler reads it`. The `src/A.ts`/`src/a.ts` finding ends at `"src/a.ts"`. RED on 9a0e7c85: the glob pair has no finding (`deepStrictEqual`, actual `[]`). [R5] [dod arm 2]
  - 3. Same file, the test `T0-PATH-OVERLAP-RULE acceptance 3`. T1-A (`src/a.ts`, resource `db`) lists T1-B (`src/b.ts`, resource `DB`). T1-A has no `[CARD-PARALLEL-OVERLAP]`, and `resourcesDisjoint` is false in both orders. Passes on 9a0e7c85; fails under M8 of item 6. [R3] [R4] [dod arm 2]
  - 4. Existing tests, no line changed. `tests/core/arc-scope-overlap.test.ts` (acceptance 1 to 4, with the 45,139-pair sweep), `tests/core/arc.test.ts`, `tests/core/orch-select.test.ts`, `tests/core/orch-groups.test.ts`, `tests/surface/card.test.ts` (T1-A `src/a/` and T1-B `src/a/inner.ts` still block) and `tests/surface/path-match-core.test.ts` pass. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R3] [R6] [dod arm 2]
  - 5. Repository registry, in the attempt evidence. `node bin/aidlc.js cards validate --json` prints the same bytes on the base and on the candidate. The 5 declared `parallelizable_with` links of the registry (T1-BENCH-CLEAN-40 and T1-BENCH-CLEAN-40-2 to T1-BENCH-FORMAL-COMMAND and T1-REVIEW-POLICY-PIN, and T1-BENCH-FORMAL-COMMAND to T1-BENCH-CLEAN-40) stay disjoint, so no declaration becomes blocked. [R4]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 validation keeps the raw prefix rule: items 1 and 2. M2 no glob sentence: item 2. M3 the glob sentence on every finding: item 2. M4 letter case kept: item 1 and arc-scope-overlap acceptance 2. M5 no `/` boundary: item 1. M6 no glob rule: item 1 and arc-scope-overlap acceptance 1 and 3. M7 no `scopeEntry` reading: item 1 and arc-scope-overlap acceptance 1 and 3. M8 validation reports a pair that `resourcesDisjoint` refuses: item 3. [R2] [R3] [R4] [R5]
  - 7. Reviewer-verified against the diff. `src/core/arc.ts` holds no overlap rule of its own. `src/artifacts/card.ts` calls `overlappingEntries` once per declared pair. The `src/core/` paragraph meets R7. [R1] [R3] [R7]
  - 8. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included (`tests/surface/export-importers.test.ts` holds no export without an importer). [R1] [dod arm 1]
depends_on: []
budget: 128
tdd: true
diagnosis:
  root_cause: "Two rules decide whether two cards' `allow_paths` overlap. `validateRegistry` compares raw entries by `===` and `startsWith` (src/artifacts/card.ts:327): no `scopeEntry` reading, no letter-case fold, no `/` boundary and no glob rule. `pathsOverlap` (src/core/arc.ts:85-95), behind `resourcesDisjoint` (:98-99), reads each entry through `scopeEntry` (src/core/path-match.ts:6), folds case, checks the `/` boundary and reads `*` or `?` as overlapping every entry (:91). So `src/a.ts`/`src/a.tsx` and `src/a`/`src/ab/x.ts` are refused at validation but scheduled together, while `./src/lib/...`/`src/lib/a.ts`, `src\\a.ts`/`src/a.ts`, `src/A.ts`/`src/a.ts` and `probes/**`/`src/a.ts` pass validation and are serialised."
  same_class: "Every site that compares `allow_paths` entries, read with git grep -n on 9a0e7c85. The rule to share is the scheduler's (`pathsOverlap`); its callers through `resourcesDisjoint` are `selectArc` (src/core/arc.ts:178) and `aidlc orch` claim and selection (src/core/orch.ts:98, :114). The scope gate `pathAllowed` (src/core/path-match.ts:8-27, called at src/loop/card-formal-review.ts:230 and src/loop/card-pre-review.ts:260) matches a changed path, not two entries, keeps letter case and reads `dir/` as a prefix (:14); the issue keeps it. `cardImpact` (src/artifacts/card-impact.ts:69) lists other todo cards whose entry equals a literal path: a listing aid, not an overlap decision. `computeTier` (src/artifacts/card.ts:358) prefix-matches tier paths without a `/` boundary: a tier rule. The browser check (src/loop/card-runner.ts:582) reads one card's entries."
sweep: "Base: origin/main 9a0e7c85; src/core/arc.ts, src/core/path-match.ts and src/artifacts/card.ts there equal cbb9c190, the prototype base, and the prototype patch applies on 9a0e7c85. Line numbers read with git grep -n on 9a0e7c85. `[CARD-PARALLEL-OVERLAP]` appears in tests/ only in tests/surface/card.test.ts:188; no test or doc pins the old message. `src/index.ts` exports `core/arc.ts` but not `core/path-match.ts`, so tests/surface/public-surface.txt does not change. `scopeEntry` loses its only importer (arc.ts:10) and becomes module-private, as `tests/surface/export-importers.test.ts` requires. Overlap: T0-REGISTRY-ID-INDEX (issue 1128) holds src/artifacts/card.ts and depends on this card. None of T0-USAGE-MODEL-STAGE, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE or the draft T0-PREPARE-MODULES-LINK holds a path of this card; T0-EVAL-SUITE-QUOTA and T0-CI-RERUN-ATTEMPT, which changed docs/ARCHITECTURE.md, are merged. `aidlc cards impact` also lists T1-R3-PANEL (todo) on docs/ARCHITECTURE.md; `aidlc orch` serialises the two."
forbid:
  - network
  - "a new file under src/"
  - "a change to an existing line of a test file"
non_goals:
  - "the scheduler rule itself: an entry with `*` or `?` still overlaps every entry, so one card with `probes/**` is serialised against every other card (an owner decision, not this issue)"
  - "the scope gate `pathAllowed` and its letter case"
  - "the `cards` lists of `aidlc cards impact` (src/artifacts/card-impact.ts:69) and `computeTier` (src/artifacts/card.ts:358)"
  - "a finding for a glob entry on a card that declares no `parallelizable_with`"
  - "the traversal of `validateRegistry`: card T0-REGISTRY-ID-INDEX (issue 1128)"
hygiene: "Issue 1129, its proposed change: move the path-only predicate beside `scopeEntry` and call it from both sites; keep resources and the mutual `parallelizable_with` check in `resourcesDisjoint`; keep the glob rule and explain it in the finding. Prototype on cbb9c190: 102 changed lines outside the card file (src 40, the new test file 59, docs 2, the fragment 1). Budget 128 is 125% of 102, rounded up; the issue's cap is 108. RED, Windows, Node 22.23.1, on 9a0e7c85: `node --test tests/core/path-overlap-rule.test.ts` exits 1, 2 of 3 tests fail as items 1 and 2 state. On the prototype the DoD test files pass (79 tests), the full typecheck exits 0, and the 68 other test files `aidlc cards impact` lists for the card's paths give 1,844 pass, 0 fail, 16 skipped. Each mutant of item 6 failed its named tests on the prototype. Lessons checked (docs/LESSONS.md, ten newest): T1-TEXT-PILOT-BOUNDARY (both callers decide on the one normalized value of `overlappingEntries`); T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists for the three src files before R3); T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction)."
doc_sync: "docs/ARCHITECTURE.md, the `src/core/` paragraph (line 12): the T0-ARC-SCOPE-OVERLAP sentence names `overlappingEntries` as the reader of each entry, and a new sentence states R7. changelog.d/T0-PATH-OVERLAP-RULE.md. specs/orchestrator.md (R13, R21) and docs/OPERATIONS.md (line 1074) name `resourcesDisjoint`, whose result does not change, and stay. The `parallelizable_with` comment of templates/cards/_TEMPLATE.md:35 and specs/tasks/_TEMPLATE.md:36 stays true."
---

# T0-PATH-OVERLAP-RULE

Issue: 1129

## Deliverable
A card author learns at validation whether two declared parallel cards can run together. `[CARD-PARALLEL-OVERLAP]` and `resourcesDisjoint` decide path overlap by one function, `overlappingEntries` in `src/core/path-match.ts`, and the finding names the two entries.

## Context
`aidlc cards validate` refuses a declared `parallelizable_with` pair whose `allow_paths` overlap. `aidlc orch` and `selectArc` run two cards together only when `resourcesDisjoint` holds. The two sites use different path rules, which disagree in both directions. This card moves the scheduler's rule beside `scopeEntry` and calls it from both sites. The scheduler and the scope gate keep their behaviour. A declared pair with a glob entry is now refused at validation, and the finding says why. On the repository registry no declared pair changes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/path-overlap-rule.test.ts tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/card.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 9a0e7c85 items 1 and 2 fail as each states. Item 4 holds every existing test of the DoD files.

## PR summary

### What
`aidlc cards validate` now decides `[CARD-PARALLEL-OVERLAP]` by the same path rule as the scheduler. The finding names the two entries. Before: `parallelizable_with T1-B but allow_paths overlap`. After: `parallelizable_with T1-B but allow_paths overlap: "src/A.ts" and "src/a.ts"`.

### Why / Intent
Issue 1129: validation and the scheduler used different path rules, and they disagreed in both directions. A card author could not learn at validation whether two declared parallel cards run together. The scheduler rule stays as it is; changing the glob rule is an owner decision.

### How / Behaviour
Read `src/core/path-match.ts` first. `overlappingEntries` returns the first overlapping pair: equal entries, an entry below the other at a `/`, or a `*` or `?` entry. `resourcesDisjoint` in `src/core/arc.ts` and `validateRegistry` in `src/artifacts/card.ts` both call it. A glob pair gets an extra sentence that explains the rule.

### System impact
The scheduler decides as before. Validation now refuses a declared pair the scheduler would serialise, and accepts a pair it would run together. No stored record changes.
CLI/API/state compatibility: Only the `[CARD-PARALLEL-OVERLAP]` message text and the pairs it covers change. `cards validate --json` on this registry prints the same bytes as on the base.
Performance and resource lifetime: Not applicable: the check reads the same in-memory entries; no process, file or lock is added.
Concurrency and locking: Not applicable: pure functions, no shared state.

### Security
The change adds no new input path. Card entries already come from the card files.
Permissions and trust boundaries: Not applicable: no new command, file access or process.
Untrusted input: Card entries reach the message as JSON strings, so a quote or line break cannot change the message form.
Secrets and personal data: Not applicable: the message holds only card ids and path entries.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/path-overlap-rule.test.ts` is new. It checks twelve path pairs in both orders against validation and `resourcesDisjoint`, the two message forms, and a shared resource that is no path overlap.
Failure cases: Each mutant of acceptance item 6 failed its named tests; the Attempt evidence lists them.
Evidence and verification limits: The DoD passed on Windows, Node 22. The full suite runs in CI only.

### Risk
Low. The change moves one existing function and uses it at a second site.
Failure and detection: A wrong rule shows as a blocking `[CARD-PARALLEL-OVERLAP]` from `aidlc cards validate` or `aidlc doctor`.
Rollback and state recovery: Revert the merge commit. The change leaves no state behind.

### Ownership
Card T0-PATH-OVERLAP-RULE, issue 1129.

### Docs
`docs/ARCHITECTURE.md`, the `src/core/` paragraph, and `changelog.d/T0-PATH-OVERLAP-RULE.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/path-overlap-rule.test.ts` acceptance 1; RED on c366d705 (base bcd3a65b): `validation: "src/a.ts" \| "src/a.tsx"`, expected 0, actual 1 | pass on candidate |
| 2 | same file, acceptance 2; RED on c366d705: the glob pair had no finding | pass on candidate |
| 3 | same file, acceptance 3 | pass on base and candidate |
| 4 | DoD: arc-scope-overlap, arc, orch-select, orch-groups, card, path-match-core tests; `git diff origin/main...HEAD -- tests/` adds one file only | pass |
| 5 | `node bin/aidlc.js cards validate --json` on an archive of origin/main bcd3a65b and on the candidate: `cmp` reports identical bytes (291,788 bytes, sha256 8823055736b860c2...); no `[CARD-PARALLEL-OVERLAP]` in either | pass |
| 6 | mutants in archive copies, path-overlap-rule and arc-scope-overlap tests: M1 fails acc 1, 2; M2 acc 2; M3 acc 2; M4 acc 1, 2 and arc-scope acc 2; M5 acc 1; M6 acc 1, 2 and arc-scope acc 1, 3; M7 acc 1 and arc-scope acc 1, 3; M8 acc 3 | each fails its named tests |
| 7 | diff: `arc.ts` holds no path rule; `card.ts` calls `overlappingEntries` once per declared pair; ARCHITECTURE.md `src/core/` paragraph names it for both sites | for review |
| 8 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |
| 9 | `npm run typecheck` (with `check:tree`) in the DoD | pass |

Guard sweep (guards the change adds, each loosened alone):
- the glob sentence test `overlap?.some(...)`: loosened to the first entry only (G1) fails acceptance 2 (assertion with the glob in the second entry); removed (M2) or always on (M3) fails acceptance 2.
- `if (overlap)` before the finding: loosened to every card with a path (G2) fails acceptance 1 and 3.
- the rules of `overlappingEntries` (case fold, `/` boundary, glob, `scopeEntry`): M4 to M7 above.
- Line numbers of the sweep read on bcd3a65b: `validateRegistry` overlap at src/artifacts/card.ts:327 and `pathsOverlap` at src/core/arc.ts:85 hold as the card states.
