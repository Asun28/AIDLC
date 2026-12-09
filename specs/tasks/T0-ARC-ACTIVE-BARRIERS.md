---
id: T0-ARC-ACTIVE-BARRIERS
title: "`selectArc` dispatches nothing while a freeze card runs, and holds a contraction card while a card of another phase runs"
status: merged
branch: T0-ARC-ACTIVE-BARRIERS
worktree: D:\wt\AIDLC\T0-ARC-ACTIVE-BARRIERS
allow_paths:
  - src/core/arc.ts
  - tests/core/arc-barriers.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ARC-ACTIVE-BARRIERS.md
  - specs/tasks/T0-ARC-ACTIVE-BARRIERS.md
dod_command: npm run typecheck && node --test tests/core/arc-barriers.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an acyclic arc has ready cards and a running or waiting freeze card, `selectArc` shall return an empty wave with a freeze-barrier reason naming a blocking freeze card and every ready card.
  - R2. WHILE a card whose `migration_phase` is not `contract` runs or waits, `selectArc` shall exclude every ready `contract` card without `freeze` from its wave.
  - R3. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state (a) that active freeze cards prevent dispatch and (b) that non-freeze contraction cards wait for running or waiting non-contract cards, including cards with no phase.
  - R4. `changelog.d/T0-ARC-ACTIVE-BARRIERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/core/arc-barriers.test.ts`. With `T1-IFACE` (`freeze: true`) `running`, and again `waiting`, beside two independent todo cards at `maxWorkers` 2, `selectArc` returns the wave `[]`, the verdict `wait` and one reason explicitly asserted to contain `freeze card T1-IFACE`, `T1-B` and `T1-C` together. With `T1-IFACE` `closed` the wave is both cards. [R1] [dod arm 2]
  - 2. Same file. With a card of phase `expand`, `deploy`, `backfill`, `verify` or none `running`, and again `waiting`, a ready `contract` card stays out of the wave with a reason that matches `contraction card <id> deferred`. With a `contract` card `running`, a second ready `contract` card is in the wave. With the first card `closed`, the `contract` card is in the wave. [R2] [dod arm 2]
  - 3. Same file. Over every arc of three cards (4 dependency shapes; per card 5 kinds, none, freeze, `expand`, `contract`, freeze with `contract`, and 5 outcomes; `maxWorkers` 1 and 2; 125,000 arcs): the wave is empty when a freeze card is running or waiting; a wave that holds a freeze card holds one card while none runs or waits; no wave holds a `contract` card without `freeze` beside a running, waiting or ready card of another phase. The test asserts the count 125,000. [R1] [R2] [dod arm 2]
  - 4. Every test of `tests/core/arc.test.ts`, `tests/core/orch-select.test.ts` and `tests/core/orch-groups.test.ts` passes with no line changed. [R1] [R2] [dod arm 2]
  - 5. Reviewer-verified against the diff. The paragraph makes statements (a) and (b) of R3, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R3] [R4]
  - 6. The typecheck and `npm run check:tree` pass. [R1] [R2] [dod arm 1]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "`selectArc` reads both barriers from `ready` (`src/core/arc.ts:152` and `:168`), and `ready` leaves out a card whose outcome is `running` or `waiting` (`arc.ts:117`). So a freeze card stops being a barrier at the call after its dispatch, and a running expansion no longer defers a contraction card."
  same_class: "`src/state/board.ts:53` calls `selectArc` and shows the corrected wave. `src/core/orch.ts` reads neither field: its lanes take cards of different goals, and both barriers hold inside one goal. No other reader of `freeze` or `migration_phase` decides a dispatch (`src/artifacts/card.ts:133`, `:415` parse and render them)."
sweep: "Main 8f66b534. `git grep -n -E '\\.freeze\\b|migration_phase' -- src` gives arc.ts:152, :163, :168, card.ts:133, :387, :415, :416 and types.ts:206. In `specs/tasks`, 6 cards carry `freeze: true` (4 merged, 2 superseded) and 0 carry `migration_phase`, so no open card changes its dispatch today."
forbid: [network, credentials]
non_goals:
  - "a card with both `freeze: true` and `migration_phase: contract`: dispatched by the freeze rule, first and alone, as on main"
  - "a `stopped` card: it neither runs nor waits, so it holds back nothing, as on main"
  - "`aidlc orch`: `src/core/orch.ts` reads neither field and is unchanged"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/core/arc.ts 8 added, 4 deleted; new test 55 lines; with the doc sentence (2) and the fragment (1) the estimate is 70; budget 90 adds 29%. Mutants the prototype test catches: drop the running-freeze branch (acceptance 1 and 3), drop the active-phase condition (acceptance 2 and 3)."
---

# T0-ARC-ACTIVE-BARRIERS

## Deliverable
While a freeze card runs or waits, `selectArc` dispatches no card, and a contraction card stays out of the wave while a card of another phase runs or waits.

## Context
The arc rules are stated in `src/core/arc.ts:5` and `.claude/skills/aidlc-loop/arc.md:15`: a freeze card runs alone before its dependents, and a contraction is a later compatibility step. On main both hold only at the call that dispatches. Reproduction:

```
selectArc({ cards: [T1-A freeze, T1-B], outcomes: { T1-A: running }, maxWorkers: 2 })   -> wave ["T1-B"]
selectArc({ cards: [T1-A expand, T1-B contract], outcomes: { T1-A: running }, maxWorkers: 2 }) -> wave ["T1-B"]
```

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/arc-barriers.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 8f66b534 | acceptance 1, 2 and 3 fail |
| Prototype test with the prototype change | pass 3 of 3 |
| `arc.test.ts`, `orch-select.test.ts`, `orch-groups.test.ts` on the prototype | pass, no line changed |
| Selection on main against the prototype, 125,000 arcs | 3,480 selections differ, each with a freeze card running or waiting, or a contraction card beside a running or waiting card of another phase; 0 other |
| Found by | Codex round 1 (counterexamples 1 and 2); enumeration by a Claude agent (16,128 and 37,482 failing cases of 8,192,000) |
| The change alone on the tree at 8f66b534 (no other prototype) | its test passes 3 of 3; `arc.test.ts`, `orch-select.test.ts`, `orch-groups.test.ts` pass |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## Attempt evidence
Base a1cdce19, Node 22.23.1, Windows 11.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/core/arc-barriers.test.ts` | RED at 654c9079 (test only): wave `['T1-B','T1-C']`, expected `[]`. GREEN: ok |
| 2 | `acceptance 2` of the same file | RED at 654c9079: the contract card is in the wave. GREEN: ok |
| 3 | `acceptance 3` of the same file: 125,000 arcs, count asserted | RED at 654c9079. GREEN: ok |
| 4 | `arc.test.ts`, `orch-select.test.ts`, `orch-groups.test.ts` in the DoD; `git diff a1cdce19 -- tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts` is empty | pass, no line changed |
| 5 | `docs/ARCHITECTURE.md` `src/core/` paragraph, sentences after the `arc.ts` sentence; `changelog.d/T0-ARC-ACTIVE-BARRIERS.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |
| 6 | `npm run typecheck` (tsc, then `npm run check:tree`) | exit 0; check:tree 459 pass, 0 fail |

DoD: `npm run typecheck && node --test tests/core/arc-barriers.test.ts tests/core/arc.test.ts tests/core/orch-select.test.ts tests/core/orch-groups.test.ts tests/surface/changelog-fragments.test.ts`, exit 0; check:tree 459 pass, 0 fail; card tests 33 pass, 0 fail.

Every test file that reads `docs/ARCHITECTURE.md`, plus `bug-properties.test.ts`, `planning-limit-constants.test.ts` and `removed-surface.test.ts` (they name `arc.ts`): 1,311 tests, 1,302 pass, 0 fail, 9 skipped.

Guard sweep (each loosened form applied alone; `tests/core/arc-barriers.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| `if (frozen)`: an active freeze card holds the wave | `if (false)` | acceptance 1 and 3 fail |
| `frozen`: a freeze card that runs or waits | only a `running` freeze card | acceptance 1 and 3 fail |
| `if (ready.length)` before the freeze reason | `if (true)` | acceptance 1 fails (row with no ready card, added by this sweep) |
| `earlierPhase`: an active card of another phase | `false` | acceptance 2 and 3 fail |
| `earlierPhase`: phase `!== 'contract'` | phase `=== 'expand'` | acceptance 2 and 3 fail |
| `earlierPhase`: a card that runs or waits | only a `running` card | acceptance 2 and 3 fail |
| `earlierPhase`: phase `!== 'contract'` | any active card | acceptance 2 fails (a running contract card) |

## PR summary

### What
`selectArc` dispatches no card while a freeze card runs or waits. A contraction card without `freeze` stays out of the wave while a card of another phase runs or waits.

### Why / Intent
Both barriers were read only from the ready cards, and a running or waiting card is not ready. So a freeze card stopped being a barrier at the call after its dispatch. Codex and a Claude enumeration found it; no open card is affected today.

### How / Behaviour
`selectArc` finds a freeze card among the running and waiting cards first; when one exists, the wave is empty and one reason names it and every ready card. Otherwise a contraction card is deferred when any running or waiting card has another phase or no phase.

### System impact
Arcs with a freeze card or a migration phase dispatch fewer cards at once. `aidlc orch` does not read either field and is unchanged.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: one more pass over the running cards; no process, file or handle.
Concurrency and locking: Not applicable: a pure function, no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, read, write or process.
Untrusted input: Not applicable: card front matter, as before.
Secrets and personal data: Not applicable: nothing new is logged or stored.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/arc-barriers.test.ts` checks both barriers by example and over all 125,000 arcs of three cards.
Failure cases: a running and a waiting freeze card, each other phase and no phase beside a contraction card, a running contraction card.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: the change only removes cards from a wave.
Failure and detection: a wrong barrier dispatches or holds a card; the enumeration test fails.
Rollback and state recovery: revert the commit; no state is written.

### Ownership
Card T0-ARC-ACTIVE-BARRIERS, goal g-20261209224609-d9ba2a.

### Docs
`docs/ARCHITECTURE.md`, `src/core/` paragraph: two sentences on the barriers. `changelog.d/T0-ARC-ACTIVE-BARRIERS.md` records the change.
