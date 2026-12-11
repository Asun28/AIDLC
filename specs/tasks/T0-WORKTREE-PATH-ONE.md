---
id: T0-WORKTREE-PATH-ONE
title: "The ship paths share one verdict-file read, and the eight joins of the worktree root with a card id call `cardWorktreePath`"
status: merged
branch: T0-WORKTREE-PATH-ONE
worktree: D:\wt\AIDLC\T0-WORKTREE-PATH-ONE
allow_paths:
  - src/delivery/worktree.ts
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - src/loop/card-runner.ts
  - src/loop/worktree-reclaim.ts
  - tests/infra/ship.test.ts
  - tests/surface/worktree-path-once.test.ts
  - tests/surface/check-tree.test.ts
  - tests/surface/public-surface.txt
  - package.json
  - changelog.d/T0-WORKTREE-PATH-ONE.md
  - specs/tasks/T0-WORKTREE-PATH-ONE.md
dod_command: npm run typecheck && node --test tests/surface/worktree-path-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/worktree.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/worktree.ts` shall export `cardWorktreePath(worktreeRoot, cardId)`, which returns `path.join(worktreeRoot, cardId)`.
  - R2. Under `src/`, the only `path.join` call with two arguments whose second argument is `cardId`, a property named `cardId` or `card.id` shall be the call in `cardWorktreePath`.
  - R3. `src/delivery/ship.ts` shall export `readVerdictFile(worktree, cardId)`, which returns for `<worktree>/.review/<cardId with each / and \ replaced by ->.json` what `GitHubShipPath.readVerdict` returns for that file on the base.
  - R4. For the same files, `ScaffoldShipPath.readVerdict` and `GitHubShipPath.readVerdict` shall return what they return on the base.
  - R5. `ScaffoldShipPath.readVerdict` shall read the `.rounds` file before it calls `readVerdictFile`.
  - R6. For the same configuration and card, each of the eight callers shall get the path that it gets on the base, with its own override or fallback unchanged.
  - R7. The library shall export `cardWorktreePath` and `readVerdictFile`.
  - R8. `package.json` `check:tree` shall run `tests/surface/worktree-path-once.test.ts`.
  - R9. `changelog.d/T0-WORKTREE-PATH-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/worktree-path-once.test.ts`, new, test `acceptance 1`. A syntax-tree reader over every `.ts` file under `src/` returns the calls of R2 as `file:line`. The list is one entry in `src/delivery/worktree.ts`. On the base it is the eight sites of the sweep. [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`. On a fixture text the reader finds `path.join(r, cardId)`, `path.join(r, input.cardId)` and `path.join(r(), card.id)`. It finds none in `path.join(r, 'x', cardId)`, `path.join(r, card.name)` or `other.join(r, cardId)`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, through namespace imports. `cardWorktreePath('R', 'T1-A')` equals `path.join('R', 'T1-A')`. [R1] [dod arm 2]
  - 4. `tests/infra/ship.test.ts`, new test `T0-WORKTREE-PATH-ONE acceptance 4`, through a namespace import, under a temporary worktree. For card id `T1/A`, `file` ends in `T1-A.json`; an id with a backslash maps the same way. No file gives `{ file }`. A valid verdict gives `{ verdict, raw, file }`. Text that is not JSON gives `{ raw, file }`; JSON for which `parseVerdictDocument` returns `undefined`, such as `{}`, gives `{ verdict: undefined, raw, file }`. A verdict path that is a directory throws `EISDIR`. [R3] [dod arm 2]
  - 5. Same file, test `T0-WORKTREE-PATH-ONE acceptance 5`. A spy on `fs.readFileSync` (`mock.method`, then `syncBuiltinESMExports`) records each path read. When both the `.rounds` path and the verdict path are directories, `ScaffoldShipPath.readVerdict` throws code `EISDIR`, and the one recorded read is the `.rounds` path. Passes on the base. [R5] [dod arm 2]
  - 6. The base tests of the DoD files pass with no line changed. They pin both `readVerdict` methods, `worktreePath` (`ship.test.ts:271`), PREPARE start and attach, the reclaim skip, and CLOSE. [R4] [R6] [dod arm 2]
  - 7. `npm run typecheck` exits 0, with `tests/surface/check-tree.test.ts` (its list gains the new file), `tests/surface/public-surface.test.ts` (the list gains the two names) and `tests/surface/layers.test.ts`. [R7] [R8] [dod arm 1]
  - 8. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9] [dod arm 2]
  - 9. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 3 and 4 fail; items 2 and 5 pass. [R1] [R2] [R3]
  - 10. Reviewer-verified against the diff. The eight sites call `cardWorktreePath` and keep `run.worktree ??`, the dry-run branch and the reclaim comparison. Both `readVerdict` methods call `readVerdictFile`, and the scaffold one keeps its `.rounds` read first. [R4] [R5] [R6]
depends_on: [T0-MERGE-TOKEN-ONE]
budget: 145
tdd: true
sweep: "Main 7b26efc5. The two-argument joins: `src/delivery/ship.ts:378`, `src/delivery/github-ship.ts:321`, `src/delivery/worktree.ts:28`, `src/loop/card-runner.ts:388`, `:1530`, `:1537`, `:4200` and `src/loop/worktree-reclaim.ts:134`. The other joins with a card id have more arguments (`ship.ts:412`, `github-ship.ts:825`, `card-runner.ts:4211`, `worktree-reclaim.ts:193`). Verdict reads: `ship.ts:381-398` (`.rounds` first) and `github-ship.ts:834-843`. `card-runner.ts:35` already imports `src/delivery/worktree.ts`; `worktree-reclaim.ts` will import it (loop above delivery in `tests/surface/layers.test.ts:12`). `src/index.ts:36-37` re-exports `worktree.ts` and `ship.ts`. `src/config.ts:224` and `docs/OPERATIONS.md:78` stay true."
forbid: [network, credentials]
non_goals:
  - "a change to a returned path, an override (`run.worktree ??`), the dry-run decision or the reclaim comparison"
  - "`readRedReceipt`, the `.rounds` parse and the `.review` file names"
  - "a doc change: `src/config.ts:224` and `docs/OPERATIONS.md:78` stay true"
diagnosis:
  root_cause: "Each caller wrote the join of the worktree root with the card id itself, and the GitHub ship path copied the scaffold verdict read, so a change to either rule has several sites."
  same_class: "The merge-token copy is T0-MERGE-TOKEN-ONE. No other two-argument join with a card id is under `src/` (sweep)."
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, T0-SHIP-CI-RESUME to T0-GATE-LINE-SHIP. src/loop/card-runner.ts is in the coverage record of .claude/skills/verify-card-run-writes/SKILL.md, so tests/scenarios/fault-points.test.ts is in the DoD. The DoD holds fault-points, worktree-reclaim and github-ship files: run it in the background before card attempt and expect the 540 s loop-run DoD to time out (T0-LEASE-RELEASED-DIR, T0-SHIP-READ-TIMEOUTS). Tests that read a touched file as text are in the DoD: removed-surface.test.ts:103 (ship.ts), ship-replay-decision.test.ts:101 (card-runner.ts), base-sync-jsdoc.test.ts:27 (card-runner.ts), bench.test.ts:253 (all of `src/`), enum-once.test.ts:78, budget-doc.test.ts:31 and github-ship.test.ts:1295; path-match-core.test.ts:43 runs in check:tree (T0-GATE-LINE-CORE). Readers of package.json in the DoD: ci-shard, tsconfig-gate, release-version and small-issues-463-428-zod. install-smoke.test.ts:145 and build-atomic.test.ts:346 read only the `prepare` and `build` scripts, which the card does not change, and run a pack, an install or a build; CI runs them. Reader fixture per form (T0-CONVENTION-CHECKS); read back generated regexes (T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-BUDGET-COUNT-RULE). Overlap: card-runner.ts with T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -ON and T0-EFFORT-LADDER-ONE; package.json and check-tree.test.ts with T0-TEMP-CHECKOUT-EVALS and T0-EXPORT-IMPORTERS; public-surface.txt with T0-TEMP-CHECKOUT-BENCH and T0-EFFORT-LADDER-ONE. Issue 552, audit index 532; second card of two."
---

# T0-WORKTREE-PATH-ONE

From issue 552 (audit index 532). Second card of two, after T0-MERGE-TOKEN-ONE.

## Deliverable
One function joins the worktree root with a card id, and one function reads the verdict file; every caller gets the same result as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/worktree-path-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/worktree.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 3 and 4 fail on the base and pass after; items 2 and 5 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/worktree.ts` | 6 |
| `src/delivery/ship.ts` | 24 |
| `src/delivery/github-ship.ts` | 14 |
| `src/loop/card-runner.ts` | 10 |
| `src/loop/worktree-reclaim.ts` | 3 |
| `tests/surface/worktree-path-once.test.ts` | 45 |
| `tests/infra/ship.test.ts` | 32 |
| `public-surface.txt`, `check-tree.test.ts`, `package.json` | 5 |
| Changelog fragment | 1 |
| Margin | 5 |
