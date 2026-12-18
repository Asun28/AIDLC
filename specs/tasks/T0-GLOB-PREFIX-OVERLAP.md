---
id: T0-GLOB-PREFIX-OVERLAP
title: "`aidlc orch`, `selectArc` and `[CARD-PARALLEL-OVERLAP]` read an `allow_paths` entry with `*`, `?` or `[` as its text before the first of them, so `eval/x/probes/**` no longer overlaps `src/a.ts` (issue 1174)"
status: merged
branch: T0-GLOB-PREFIX-OVERLAP
worktree: D:\wt\AIDLC\T0-GLOB-PREFIX-OVERLAP
allow_paths:
  - src/core/path-match.ts
  - src/artifacts/card.ts
  - tests/core/glob-prefix-overlap.test.ts
  - tests/core/path-overlap-rule.test.ts
  - tests/core/arc.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-GLOB-PREFIX-OVERLAP.md
  - specs/tasks/T0-GLOB-PREFIX-OVERLAP.md
dod_command: npm run typecheck && node --test tests/core/glob-prefix-overlap.test.ts tests/core/path-overlap-rule.test.ts tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/card.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `overlappingEntries` (`src/core/path-match.ts`) shall read each entry through `scopeEntry` and without letter case, then as a starting text. A glob, an entry with `*`, `?` or `[`, gives its text before the first of them. Any other entry gives itself without trailing slashes, followed by one `/`.
  - R2. `overlappingEntries` shall report two entries as overlapping exactly when one starting text starts with the other, so a glob whose starting text is empty overlaps every entry.
  - R3. For two entries without `*`, `?` or `[`, `overlappingEntries` shall give the result of main.
  - R4. WHEN an entry of the reported pair holds `*`, `?` or `[`, the `[CARD-PARALLEL-OVERLAP]` message shall end with `; an entry with *, ? or [ is read as its text before the first of them, as the scheduler reads it`.
  - R5. `resourcesDisjoint`, and through it `selectArc`, `selectOrch` and `admitClaim`, shall decide path overlap only through `overlappingEntries`. `pathAllowed`, the scope gate, shall keep its main behaviour.
  - R6. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state (a) the starting text of a glob and of any other entry, (b) that two entries overlap when one starting text starts with the other, and (c) that a glob that starts with `*`, `?` or `[` overlaps every entry.
  - R7. `changelog.d/T0-GLOB-PREFIX-OVERLAP.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/core/glob-prefix-overlap.test.ts`, new, test `T0-GLOB-PREFIX-OVERLAP acceptance 1`. T1-A lists T1-B in `parallelizable_with`; each card has one path. For each pair, in both orders, T1-A has one `[CARD-PARALLEL-OVERLAP]` exactly when the pair overlaps, and `resourcesDisjoint` in both orders is the negation. Disjoint: `eval/x/probes/**`/`src/a.ts`, `eval/x/probes/**`/`eval/x/fixtures/**`, `eval/x/probes/**`/`eval/x/probes-old.ts`, `src/a*.ts`/`src/b.ts`, `src/a/**`/`src/ab/**`, `src/[ab].ts`/`docs/x.md`. Overlapping: `eval/x/probes/**` with `eval/x/`, `eval/x/probes/a.ts` and `eval/x/probes`; `**/*.ts`/`docs/x.md`; `?`/`docs/x.md`; `src/a*.ts`/`src/ab.ts`; `src/**`/`src/a/*.ts`; `src/[ab].ts`/`src/c.ts`; `Eval/X/Probes/**` and `.\eval\x\probes\**` with `eval/x/probes/a.ts`. RED on b9357179, Windows, Node 22.23.1: exit 1, `validation: "eval/x/probes/**" | "src/a.ts"`, expected 0, actual 1. [R1] [R2] [R5] [dod arm 2]
  - 2. Same file, test `T0-GLOB-PREFIX-OVERLAP acceptance 2`. The findings of `eval/x/probes/**`/`eval/x/` and of `src/a.ts`/`src/[ab].ts` end with the R4 sentence; the finding of `src/a/`/`src/a/b.ts` ends at `"src/a/b.ts"`. RED on b9357179: the first message ends with `; an entry with * or ? overlaps every entry, as the scheduler reads it`. [R4] [dod arm 2]
  - 3. Same file, test `T0-GLOB-PREFIX-OVERLAP acceptance 3`. A claim runs T1-GLOB (`eval/x/probes/**`, `eval/x/fixtures/**`); T0-SRC (`src/a.ts`) and T0-EVAL (`eval/x/`) are ready. `selectOrch` gives the item T0-SRC and the reason `T0-EVAL: not resourcesDisjoint with T1-GLOB`. `admitClaim` admits T0-SRC and refuses T0-EVAL with `disjoint`. `aidlc orch` calls `selectOrch` (src/cli/main.ts:1573) and `aidlc orch claim` calls `admitClaim` (:1588). RED on b9357179: no item, reason `T0-SRC: not resourcesDisjoint with T1-GLOB`. [R2] [R5] [dod arm 2]
  - 4. Two existing files pin the main rule and change in six lines only. `tests/core/path-overlap-rule.test.ts` lines 27-28: `probes/**`/`src/a.ts` and `src/?.ts`/`docs/x.md` become disjoint. Its lines 40, 43 and 46: the glob finding is `probes/**`/`probes/a.ts`, and both glob messages end with the R4 sentence. `tests/core/arc.test.ts` line 70: `src/**`/`docs/` becomes `**/*.ts`/`docs/`, still not disjoint. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R4] [dod arm 2]
  - 5. Existing tests, no line changed, pass. `tests/core/arc-scope-overlap.test.ts`, whose acceptance 3 checks every pair of entries built from `a`, `/`, `?`, `*` and `.` against `pathAllowed`, finds no disjoint pair that shares an allowed path. `tests/core/orch-select.test.ts`, `orch-groups.test.ts`, `tests/surface/card.test.ts`, `path-match-core.test.ts` and the other lines of `tests/core/arc.test.ts` also pass. [R3] [R5] [dod arm 2]
  - 6. Repository registry, in the attempt evidence. `node bin/aidlc.js cards validate --json` prints the same bytes on the base and on the candidate. [R2] [R4]
  - 7. Mutant sweep in the attempt evidence. Each mutant runs alone and fails its named tests. M1 every glob has an empty starting text (main rule): items 1, 3 and T0-PATH-OVERLAP-RULE acceptance 1. M2 no `/` after a non-glob entry: T0-PATH-OVERLAP-RULE acceptance 1. M3 a glob read at its last `/`: item 1. M4 a `/` after the glob text: items 1, 2 and arc-scope-overlap acceptance 1 and 3. M5 `[` no glob character in the rule: items 1 and 2. M6 letter case kept: item 1. M7 no `scopeEntry`: item 1 and arc-scope-overlap acceptance 1 and 3. M8 one direction of the prefix test only: items 1 to 3. M9 `[` no glob character in the message: item 2. M10 the main message: item 2. [R1] [R2] [R4]
  - 8. Reviewer-verified against the diff: the `src/core/` paragraph meets R6, and the fragment meets R7. `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "`overlappingEntries` returns a pair as soon as either normalized entry holds `*` or `?` (src/core/path-match.ts:18), without reading the text before the glob. So `eval/x/probes/**` overlaps every entry of every other card, and one glob card blocks every orch claim and every declared parallel pair."
  same_class: "Lines read with git grep -n on 06d260d4. Path overlap callers: `resourcesDisjoint` (src/core/arc.ts:86-87), called by `selectArc` (:166), `admitClaim` (src/core/orch.ts:98) and `selectOrch` (:114); `validateRegistry` calls `overlappingEntries` once per declared pair and builds the glob sentence (src/artifacts/card.ts:331-333). The scope gate `pathAllowed` (src/core/path-match.ts:24-43) matches a changed path, not two entries, and reads `[` as a literal (:32); the issue keeps it. `cardImpact` and `computeTier` make no overlap decision."
sweep: "Base: origin/main 06d260d4. The prototype ran on b9357179; between the two only docs/ARCHITECTURE.md changed among this card's paths (the `trial-compare.ts` sentence), and the prototype patch applies on d69ae659. The registry holds one glob entry, `evals/review/clean/*.json` of T1-REPLAY-CLEAN (merged), which declares no `parallelizable_with`. Of its 911 card pairs, 882 become disjoint under the new rule; none is a declared pair, so no finding changes. `cards validate --json` on the base and the prototype: same bytes on the main checkout registry (913 cards), and equal but for the `checkout` path with `--worktree` (912 cards). An empty starting text (`**/*.ts`, `?`, `*`) overlaps every entry, as the issue asks. `[CARD-PARALLEL-OVERLAP]` appears in tests/ in tests/surface/card.test.ts:188 and tests/surface/registry-id-index.test.ts:67, both with entries without a glob character, and in tests/core/path-overlap-rule.test.ts, which pins the glob rule (lines 27, 28, 40, 43, 46). tests/core/arc.test.ts:70 also pins it: `src/**` against `docs/` is not disjoint. specs/orchestrator.md (R13, R21) and docs/OPERATIONS.md name `resourcesDisjoint`, whose contract does not change. Overlap: no open card (T0-SECOND-PASS-FOLLOWUP, T0-REPAIR-FORMS-RETIRE, T0-BOUNDS-RULING-TIME, T0-REVERT-RATE-14D, T0-SUBAGENT-CACHE-GAPS, the draft T0-EVAL-TRANSCRIPT-FIXTURES) holds a path of this card."
forbid:
  - network
  - "a new file under src/"
non_goals:
  - "the scope gate `pathAllowed` and its literal `[`: the scheduler reads `[` as a glob character, which can only serialise more cards"
  - "matching the rest of a glob: `src/**/*.ts` still overlaps `src/a.md`, since only the text before the first `*`, `?` or `[` is read"
  - "the `cards` lists of `aidlc cards impact` and `computeTier`"
  - "a finding for a glob entry on a card that declares no `parallelizable_with`"
hygiene: "Issue 1174, filed on the owner's ruling of 2026-12-18; T0-PATH-OVERLAP-RULE kept the main rule on purpose. Choices made here: (1) the starting text of a glob is compared as a string prefix, not as a directory, so `src/a*.ts` overlaps `src/ab.ts`, a path it can name; (2) the R4 sentence. Prototype on b9357179: 88 changed lines outside the card file (path-match.ts 15, card.ts 2, the new test 56, path-overlap-rule.test.ts 10, arc.test.ts 2, ARCHITECTURE.md 2, fragment 1). Budget 110 is 125% of 88. RED, Windows, Node 22.23.1: `node --test tests/core/glob-prefix-overlap.test.ts` exits 1, tests 3, fail 3, as items 1 to 3 state. On the prototype the DoD passed, exit 0 (check:tree 470 of 470, DoD tests 82 of 82). The 72 test files `aidlc cards impact` lists for the card paths gave 1,894 tests, 0 fail, 16 skipped. That list misses tests/core/arc.test.ts, which imports arc.ts; its line 70 failed the first DoD run, so the card holds it. M1 to M10 each failed the tests item 7 names. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists before R3); T1-TEXT-PILOT-BOUNDARY (the scheduler and validation decide on the one starting text of `overlappingEntries`). Older: T0-CARDS-IMPACT-CORE (the glob test runs after `scopeEntry`, which adds or removes no `*`, `?` or `[`); T0-EVALS-EXIT-LOAD (mutants in a copy with a node_modules junction)."
doc_sync: "docs/ARCHITECTURE.md, the `src/core/` paragraph (line 12): the T0-ARC-SCOPE-OVERLAP sentence loses its glob clause, and new sentences state R6. changelog.d/T0-GLOB-PREFIX-OVERLAP.md. specs/orchestrator.md and docs/OPERATIONS.md name `resourcesDisjoint` without its path rule and stay. The `parallelizable_with` comment of templates/cards/_TEMPLATE.md:35 and specs/tasks/_TEMPLATE.md:36 stays true."
---

# T0-GLOB-PREFIX-OVERLAP

Issue: 1174

## Deliverable
A card with a glob entry runs beside every card whose paths its glob cannot name. `overlappingEntries` reads a glob as its text before the first `*`, `?` or `[`, so `eval/x/probes/**` overlaps `eval/x/` but not `src/a.ts`.

## Context
On 2026-12-18 T1-TEXT-PILOT-HARNESS listed `eval/text-ablation/pilot/probes/**`, and `aidlc orch` refused every other item as `not resourcesDisjoint`. Since T0-PATH-OVERLAP-RULE, `resourcesDisjoint` and `[CARD-PARALLEL-OVERLAP]` share `overlappingEntries`, so this card changes both. Every path a glob names starts with its text before the first glob character. A non-glob entry names itself and the paths below it. Two entries can name one path only when one starting text starts with the other. The arc-scope-overlap sweep checks that no such pair is read as disjoint.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/glob-prefix-overlap.test.ts tests/core/path-overlap-rule.test.ts tests/core/arc-scope-overlap.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/card.test.ts tests/surface/path-match-core.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on b9357179 they fail as each states. Item 5 holds every existing test of the DoD files.
