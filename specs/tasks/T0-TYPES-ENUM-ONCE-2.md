---
id: T0-TYPES-ENUM-ONCE-2
title: "The CLI, the card runner and the GitHub ship path take the enumerations of core/types.ts"
status: todo
branch: T0-TYPES-ENUM-ONCE-2
worktree: D:\wt\AIDLC\T0-TYPES-ENUM-ONCE-2
allow_paths:
  - src/cli/main.ts
  - src/loop/card-runner.ts
  - src/delivery/github-ship.ts
  - tests/surface/enum-once.test.ts
  - specs/tasks/T0-TYPES-ENUM-ONCE-2.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/scenarios/t0-flow.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-no-run.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. These sites shall take the schema or its type from `src/core/types.ts` in place of a written member list. `src/cli/main.ts:825`, the `effort` option type of `card next`: `EffortLevel`. `src/loop/card-runner.ts:83`, the `mode` of the `ship` member of `CardDirective`: `ShipMode`. `src/loop/card-runner.ts:2908`, read at `:2923`, the outcome check of `completeEnvelope`: `PreReviewOutcome.options`, in the form of the `RunStatus` check at `:2924`. `src/delivery/github-ship.ts:621`, the `mode` parameter of `baseSync`: `ShipMode`. `src/core/types.ts` does not change.
  - R2. Behaviour shall stay as on main. The `--effort` value of `card next` reaches `CardRunner.next` as on main (`main.ts:824` declares no choices, so commander checks nothing). `completeEnvelope` recovers an R3 result envelope for exactly the outcomes `pass`, `block`, `no-verdict` and `quota-hold`. The ship directive JSON and the base sync of both modes do not change.
  - R3. The check of acceptance 1 shall be one new test appended to `tests/surface/enum-once.test.ts` that reuses its `SCAN`, `listOf` and `read`; no existing line of that file changes, and no other test file changes.
acceptance:
  - 1. Scan test, new in `enum-once.test.ts`: no member list of `SCAN` (`:17-25`) occurs in `src/cli/main.ts`, `src/loop/card-runner.ts` or `src/delivery/github-ship.ts`. RED on main (`src/cli/main.ts: low, medium, high, xhigh, max`). [R1] [R3] [dod arm 3]
  - 2. Mutants in the attempt evidence, each alone at the candidate, then restored: each R1 site back to main's written list fails item 1 with its file and list (`src/cli/main.ts: low, medium, high, xhigh, max`; `src/loop/card-runner.ts: local, remote`; `src/loop/card-runner.ts: pass, block, no-verdict, quota-hold`; `src/delivery/github-ship.ts: local, remote`). [R1] [dod arm 3]
  - 3. Kept, unchanged and passing: tests 1 to 4 of `enum-once.test.ts`; `t0-flow.test.ts`, whose R3 envelope recovery tests run the `:2923` check (main's list without `quota-hold` fails 3 of them); `github-ship.test.ts` (base sync in both modes); `review-no-run.test.ts` (`card next` through the CLI). `git diff origin/main...HEAD -- tests/` holds added lines only, all in `enum-once.test.ts`. [R2] [R3] [dod arm 3]
  - 4. Reviewer-verified against `git diff origin/main...HEAD`: only allow_paths change; `src/core/types.ts` is unchanged; each R1 site names `EffortLevel`, `ShipMode` or `PreReviewOutcome` imported from `src/core/types.ts`; `completeEnvelope` still refuses a non-string outcome and every string outside the four. [R1] [R2]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
  - 6. Issue 571's `npm run check`: before closure the candidate's CI `check` jobs are green (they run the typecheck and the full suite, `.github/workflows/ci.yml:39-40`); a local full run, where one is made, has each failing test failing at the base on the same machine as well (both summaries pasted). [R2] [R3]
depends_on: []
budget: 35
tdd: true
sweep: "Main 0c288616, the `listOf` regex of `enum-once.test.ts` for the six `SCAN` lists over every `.ts` file under src: outside `types.ts` only `cli/main.ts:825`, `loop/card-runner.ts:83` and `:2908`, `delivery/github-ship.ts:621` and the claude ladder `core/effort.ts:244`. At the prototype only `effort.ts:244` remains. The four lists are whole copies in the schema's order; none is a subset or a reorder, so none is left out."
forbid: [network, changing an accepted value or default, changing an existing test]
non_goals:
  - "the family ladders `src/core/effort.ts:242-244` and the `low, medium, high` fallbacks (`roles.ts:45`, `card-runner.ts:1619`, `:1702`, `controller.ts:456`): ladders and subsets, kept by T0-TYPES-ENUM-ONCE"
  - "`VerdictValue` (`types.ts:213`) written again at `review-policy.ts:76` and `pre-review.ts:342`, `:347`, `:348`, `:963`: issue 571 does not name it"
  - "the unions in test files (`tests/infra/github-ship.test.ts:1672`, `:1718`, `tests/scenarios/prepare-start-command.test.ts:20`)"
  - "a refusal of an unknown `card next --effort` level: a behaviour change for its own card"
hygiene: "Issue 571, follow-up of T0-TYPES-ENUM-ONCE (PR 733). Cited lines re-read at intake on main 008596bb, after T0-REVIEW-R3-AREAS, T0-CARDS-IMPACT-CLI and T0-DOCTOR-HOOK-ACTIVITY merged (main.ts :824-825). Opened ahead of the stopped T0-PATH-MATCH-CORE (PR 742, owner decision pending): its card-runner.ts edits (imports, effort calls) and this card's (types import, ship mode, envelope check) are separate, so the later lane keeps both at a merge-based sync; once it merges, its one added import moves `card-runner.ts:83`, `:2908`, `:2923` and `:2924` down one. No behaviour change, so no changelog fragment and no changelog.d path (precedent T0-TYPES-ENUM-ONCE). Budget: added plus deleted lines under src/ and tests/, the card file excluded. Prototype (`git archive 0c288616`, Windows, Node 22.23.1): src +7 -8, test +6, 21 in all; item 1 RED on main and green at the candidate; each mutant of item 2 fails item 1 with the text it names; DoD exit 0 in 69 s (last arm 197 pass). DoD on main 0c288616: exit 0 in 83 s (check:tree 102 pass, last arm 196 pass). Main b5bb494a changes none of the cited files."
doc_sync: none
---

# T0-TYPES-ENUM-ONCE-2

## Deliverable
Issue 571, its last four lists: the `card next` effort option, the card runner's ship directive and R3 envelope check, and the GitHub ship path's base sync take `EffortLevel`, `ShipMode` and `PreReviewOutcome` from `src/core/types.ts`. T0-TYPES-ENUM-ONCE left these lists because other lanes held the files.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/scenarios/t0-flow.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-no-run.test.ts
```
- Expected exit code: 0

## PR summary

### What
The last four written copies of `EffortLevel`, `ShipMode` and `PreReviewOutcome` outside `src/core/types.ts` now use the schema or its type.

### Why / Intent
Issue 571: a member added to one of these enumerations did not reach the copies. T0-TYPES-ENUM-ONCE removed the other copies.

### How / Behaviour
`card next` types its effort option as `EffortLevel`; the ship directive and `baseSync` type their mode as `ShipMode`; the R3 envelope recovery checks the outcome against `PreReviewOutcome.options`. Accepted values do not change.

### System impact
No change to stored records, the directive JSON or command output.

### Security
No change. An envelope with an unknown outcome is still not recovered.

### Tests and review
One new test in `tests/surface/enum-once.test.ts` scans the three files for every list of its `SCAN` table. Mutants are in the attempt evidence.

### Risk
Low. Three of the four changes are type-only.

### Ownership
`src/core/types.ts` and its users.

### Docs
None. No behaviour change, so no changelog fragment.
