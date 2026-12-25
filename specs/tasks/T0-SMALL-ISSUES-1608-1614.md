---
id: T0-SMALL-ISSUES-1608-1614
title: "A published verdict document is repaired also after a ship result under the name of the formal reviewer (point 2 of issue 1608), and two comments stand where the code is (issues 1608, 1614)"
status: merged
branch: T0-SMALL-ISSUES-1608-1614
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-1608-1614
allow_paths:
  - src/loop/card-formal-gate.ts
  - src/review/bench.ts
  - src/cli/main.ts
  - tests/scenarios/r3-fallback.test.ts
  - changelog.d/T0-SMALL-ISSUES-1608-1614.md
  - specs/tasks/T0-SMALL-ISSUES-1608-1614.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/card-runner-family.test.ts tests/surface/cli-sections.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the last decision on the candidate under the name of a formal reviewer is a ship result, `aidlc card next` shall repair a missing or stale published verdict document from the last R3 decision on that candidate, if the two have the same outcome. If they differ, or there is no R3 decision, it shall write no document.
  - R2. WHEN that last decision is an R3 decision, the repair shall stay as on dcade931.
  - R3. The comment above `bindToCandidate` in `src/review/bench.ts` shall name the file that holds `classifyFormal`. The section comment of the cards in `src/cli/main.ts` shall stand in `cardCommands`.
  - R4. `changelog.d/T0-SMALL-ISSUES-1608-1614.md` shall state R1.
acceptance:
  - "1. tests/scenarios/r3-fallback.test.ts :: `T0-SMALL-ISSUES-1608-1614 acceptance 1`: three cards, each with an R3 pass and then a ship result under the same reviewer name. The missing document is written and names the R3 pass; the same with a later R3 pass on another candidate in between; with a later R3 block on the candidate in between, whose review file exists, no document is written. [R1] [dod arm 2]"
  - "2. The other tests of the DoD files pass unchanged. [R2] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails acceptance 1: the last decision alone, as on the base; the first R3 decision and not the last; an R3 decision on any candidate; any outcome; a ship result that stands for a ship result. [R1]"
  - "4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: R3 and the text of R4. [R3] [R4] [dod arm 2]"
depends_on: [T0-CLI-SECTIONS]
budget: 60
tdd: true
sweep: "`repairCanonical` has two callers in `formalReviewGate`, for a pass and for an advisory block, and both give it `lastFormalInvocation`. No other code writes the document again after a decision: `publishRuled` handles a pass by ruling, and `formalReview` publishes at the decision. `classifyFormal` is named with a path once in `src/` and not in `docs/`."
forbid:
  - "a change of `lastFormalInvocation`: the allowance and the second pass use it too"
  - "a change of an existing test"
non_goals:
  - "a refusal of a configuration where `reviewer` and `formalReview.reviewer` are equal"
diagnosis:
  root_cause: "`repairCanonical` takes the review file from the id of the last decision. The id of a ship result starts with `ship:`, so it returns without a repair."
  repro: "Give the top-level `reviewer` and `formalReview.reviewer` the same name, let a ship record its own decision after an R3 pass, delete the published document and run `aidlc card next`: the document is not written."
  same_class: "The sweep."
doc_sync: "none: docs/ARCHITECTURE.md and docs/OPERATIONS.md do not say which decision a repair takes."
---

# T0-SMALL-ISSUES-1608-1614

## Deliverable
Point 2 of issue 1608, the last one, and issue 1614. The path in the comment of `bench.ts` was found while T0-SMALL-ISSUES-1544-1608 was built.

## Why the outcomes must be equal
An R3 block can come between an R3 pass and the ship result. A repair that looks for a pass would then publish a pass that a later review took back.

## RED
On dcade931 acceptance 1 fails at its first row: no document is written.

## Contract change
None for this repository, whose two reviewer names differ.

## Order
T0-CLI-JSON-ERRORS changes the head of `src/cli/main.ts` and runs after this card. T0-HOOK-GUARD-FILES shares no file.

## PR text
Closes #1608
Closes #1614
