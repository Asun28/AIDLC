---
id: T0-INTAKE-ROUTE-FACTS
title: "`routeRequest` of `src/core/router.ts` returns the routing with the routed card reference and the several-cards fact, and `createGoal` reads both from it, not from the routing reasons"
status: merged
branch: T0-INTAKE-ROUTE-FACTS
worktree: D:\wt\AIDLC\T0-INTAKE-ROUTE-FACTS
allow_paths:
  - src/core/router.ts
  - src/loop/controller.ts
  - src/index.ts
  - tests/core/router.test.ts
  - tests/scenarios/goal-card-count.test.ts
  - tests/surface/route-reasons-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - docs/ARCHITECTURE.md
  - changelog.d/T0-INTAKE-ROUTE-FACTS.md
  - specs/tasks/T0-INTAKE-ROUTE-FACTS.md
dod_command: npm run typecheck && node --test tests/core/router.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/web-route.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/amendment.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/config.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/incident.test.ts tests/surface/removed-surface.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/install-smoke.test.ts tests/surface/hooks.test.ts tests/surface/stop-journal.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same input, `classifyRequest` of `src/core/router.ts` shall return a result deep-equal to its base result, `reasons` included.
  - R2. `routeRequest(input)` of `src/core/router.ts` shall return `{ routing, ref, namesSeveral }`, with `routing` deep-equal to `classifyRequest(input)`.
  - R3. `routeRequest` shall return as `ref` the reference of the `ref=<ref>` reason of its `routing.reasons`, and `undefined` when no reason starts with `ref=`.
  - R4. `routeRequest` shall return `namesSeveral` true exactly when its `routing.reasons` hold a reason that starts with `named cards: `.
  - R5. For the same request, options, registry and clock, `createGoal` shall give the goal its base cards and deadlines.
  - R6. Of the `.ts` files under `src/`, only `src/core/router.ts` shall hold the texts `ref=` and `named cards: `.
  - R7. No `.ts` file under `src/` shall hold the text `routing.reasons`.
  - R8. The runtime export names of `src/index.ts` shall equal the base names.
  - R9. The second sentence of `docs/ARCHITECTURE.md:52` shall state that (a) `createGoal` takes the goal's card from the `ref` of `routeRequest`, and (b) `createGoal` reads no routing reason.
  - R10. `changelog.d/T0-INTAKE-ROUTE-FACTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/router.test.ts`, new test `T0-INTAKE-ROUTE-FACTS acceptance 1`, through a namespace import of `src/core/router.ts`, on the Round-trip rows. Each row gives `routing` deep-equal to `classifyRequest` of the same input, the row's `ref` and `namesSeveral` literals, and the same two values decoded from `routing.reasons`. [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/scenarios/goal-card-count.test.ts`, new test `T0-INTAKE-ROUTE-FACTS acceptance 2`, on the Intake rows in one `withCards()` fixture. Each goal has the row's `cards` and `goalDeadline`. Passes on the base. [R5] [dod arm 2]
  - 3. `tests/surface/route-reasons-once.test.ts`, new. Over every `.ts` file under `src/`, read with `readdirSync(path.join(root, 'src'), { recursive: true })`, the files holding `ref=` and those holding `named cards: ` each deep-equal `['src/core/router.ts']`, and those holding `routing.reasons` deep-equal `[]`. [R6] [R7] [dod arm 1]
  - 4. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the item 3 file; `check-tree.test.ts` passes in the typecheck. [R6] [R7] [dod arm 1]
  - 5. The base tests of the DoD files pass with no line changed: the `reasons` arrays of `router.test.ts` and `goal-card-reason.test.ts`, and the deadlines of `goal-card-count.test.ts`. [R1] [R5] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `public-surface.test.ts` (the list does not change), `export-importers.test.ts` and `layers.test.ts`. `src/index.ts` re-exports `classifyRequest`, `formatRouting` and the type `RouterInput` by name. [R8] [dod arm 1]
  - 7. RED receipt: the complete raw TAP of items 1 and 3 on the base. Item 1 fails with `is not a function`; item 3 fails on `src/loop/controller.ts`. [R2] [R6] [R7]
  - 8. Guard sweep in the attempt evidence. Each row is one edit, run alone against the named file, then restored by copy. G1: `createGoal` ignores `ref`; fails item 2. G2: `createGoal` takes `namesSeveral` as false; fails T0-GOAL-CARD-COUNT-3 acceptance 3 (`goal-card-count.test.ts:85`). G3: `ref` from the first card id of the text; fails `goal-card-reason.test.ts` acceptance 6. G4: `namesSeveral` true for one named card; fails item 1. [R3] [R4] [R5] [dod arm 2]
  - 9. Reviewer-verified against the diff. `classifyRequest` returns `routeRequest(input).routing`. The `ref=` reason and `ref` come from one variable; the `named cards: ` reason and `namesSeveral` from one condition. The R9 sentence states (a) and (b); the first sentence of line 52 is unchanged. [R1] [R3] [R4] [R9]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R10] [dod arm 2]
depends_on: []
budget: 115
tdd: true
sweep: "Main 5882b793, `git grep -n -E \"ref=|named cards|routing\\.reasons\" -- src docs`. Writers: `router.ts:218` (`named cards: `) and `:259` (`ref=<ref>`). Readers: `controller.ts:187` and `:195` only. Kept: `classifyRequest` at `controller.ts:1071` and `src/hooks/index.ts:865`. `docs/ARCHITECTURE.md:52`: the first sentence is pinned by `goal-card-count.test.ts:117`. `docs/OPERATIONS.md:137` describes reason texts that do not change. Text readers outside check:tree, found by grep for the touched file names and for `src` and `src/loop` directory reads: `controller.ts` by `goal-machine.test.ts:133`, `directive-base.test.ts:13`, `enum-once.test.ts` and `effort-ladder-once.test.ts:52`; `index.ts` by `incident.test.ts` and `removed-surface.test.ts`; `ARCHITECTURE.md` by `goal-card-count.test.ts:117`, the one reader of line 52, and by `config.test.ts:215`, `loop-evidence-docs.test.ts:62`, `command-lines.test.ts:111` and `templates.test.ts:105`, which read other sentences; `package.json` by `install-smoke.test.ts:145`. Other readers of these files pin other text; the full suite runs them in CI. Issue 535 cited fc3b8684 lines."
forbid: [network, credentials]
non_goals:
  - "a change to `RoutingResult`, to any reason text, to the stored routing or to the `GOAL_ROUTED` event"
  - "a change to the other `classifyRequest` callers"
  - "a public `routeRequest`: `src/index.ts` names the base exports, so `tests/surface/public-surface.txt` (busy) does not change"
  - "the busy-card guard of issue 663: cards T0-INTAKE-BUSY-CARD-SETUPS, -HELD and -MERGED"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Item 1 uses a namespace import. Item 3 asserts on file lists. Item 8 sweeps the checks `createGoal` keeps (T0-JOURNAL-PAYLOAD-AUDIT). Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new `src/` module, so bench `startFsCalls` does not move. No verify-card-run-writes file changes. Overlap: `controller.ts` and `goal-card-count.test.ts` with T0-INTAKE-BUSY-CARD-SETUPS, -HELD and -MERGED (todo); item 2 gives each goal its own card, so their guard admits it. `controller.ts` with T0-CLI-PROTOCOLS-TAKEOVER and -REVIEW (todo, other methods); `package.json` and `check-tree.test.ts` with any card that registers a check:tree file. Issue 535, audit index 532."
---

# T0-INTAKE-ROUTE-FACTS

From issue 535 (audit index 532). One card.

## Deliverable
`createGoal` reads the routed card and the several-cards fact as values that the router returns, and every goal and reason stays as on the base.

## Round-trip rows
`routeRequest` with `knownCardIds: ['T3-API', 'T0-GATE', 'T0-GATE-2', 'T1-A', 'T1-B']`, unless the row says otherwise.

| Input | `ref` | `namesSeveral` |
|---|---|---|
| text `implement T3-API` | `T3-API` | false |
| text `Build the gate, successor of T0-GATE`, `ref` `T0-GATE-2` | `T0-GATE-2` | false |
| text `T1-A then T1-B` | `T1-A` | true |
| text `T1-A then T1-B`, no `knownCardIds` | `T1-A` | true |
| text `implement T9-NEW` | `T9-NEW` | false |
| text `fix issue #42`, `knownIssueNumbers: [42]` | `issue #42` | false |
| text `say hello`, `ref` `T3-API` | `T3-API` | false |
| text `say hello` | `undefined` | false |

## Intake rows
`createGoal` with `source: 'natural-language'` and `affectedSurfaces: []` unless the row says otherwise, and no `cards` option. The clock is `T0`.

| Request | `cards` | `goalDeadline` |
|---|---|---|
| text `implement T1-STORE-CAS`, `source: 'card'`, `ref` `T1-PARSE-GUARD` | `['T1-PARSE-GUARD']` | `T0` + 3 h |
| the issue #73 text (`ISSUE_73`) | `[]` | `T0` + 12 h |
| text `implement T9-UNKNOWN` | `['T9-UNKNOWN']` | `T0` + 3 h |
| text `implement T1-STORE-CAS`, `explicitSize: 'T1'` | `[]` | `T0` + 12 h |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/router.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/web-route.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/amendment.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/config.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/incident.test.ts tests/surface/removed-surface.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/install-smoke.test.ts tests/surface/hooks.test.ts tests/surface/stop-journal.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on the base and pass after; item 2 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/router.ts` | 14 |
| `src/loop/controller.ts` | 10 |
| `src/index.ts` | 3 |
| `tests/core/router.test.ts` | 26 |
| `tests/scenarios/goal-card-count.test.ts` | 16 |
| `tests/surface/route-reasons-once.test.ts` | 18 |
| `package.json`, `check-tree.test.ts` | 3 |
| `docs/ARCHITECTURE.md` | 2 |
| Changelog fragment | 1 |
| Margin | 22 |
