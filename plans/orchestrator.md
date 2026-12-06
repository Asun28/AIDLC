---
slug: orchestrator
title: An orchestrator session keeps 3 to 5 lanes busy, sized by CPU, each lane taking the next ready card or a group of small bugs, with Codex agreement before a lane starts and a hold on disagreement
spec: specs/orchestrator.md
size: T1
status: draft
created: 2026-12-05T00:00:00Z
---

# Plan: An orchestrator session keeps 3 to 5 lanes busy (from specs/orchestrator.md)

## 1. Goal and boundaries
Goal: `aidlc orch` gives the orchestrator session one JSON directive of lanes and work items,
and the `orch` skill runs the loop. In scope: R1 to R41. Cut: issue intake, agent spawning in
the CLI. Success: the acceptance list of the spec, each card green under its DoD and R3.

## 2. Minimal acceptable loop
`aidlc orch` on this repository prints `dispatch` with a lane target from a real CPU sample and
the ready cards; `orch claim`, `orch agree --verdict disagree` and `orch holds` show the hold.

## 3. Tech stack
none this version

## 4. Directory structure
none this version

## 4.5 Module design
- `src/core/types.ts`: the zod schemas `OrchDirective`, `OrchItem`, `OrchLedger`, `OrchClaim`, `OrchHold`.
- `src/core/orch.ts` (new): `laneTarget`, `selectOrch`, `itemId`, `groupKey`, `liveClaims`, `admitClaim`. Pure; imports only `src/core/`.
- `src/core/roles.ts`: `baselineEffort(card, ladder)`, moved from the controller.
- `src/probes/cpu.ts` (new): `sampleCpuBusy`.
- `src/state/orch-ledger.ts` (new): the record `STATE/orch/ledger.json` and its `updateJson` sections.
- `src/cli/main.ts`: the `orch` command group.
- `.claude/skills/orch/SKILL.md` and `templates/claude/skills/orch/SKILL.md` (new).

## 5. Data model and state machine
One record, `STATE/orch/ledger.json`, zod-parsed at the boundary. A claim is live, released,
expired (unbound past `orch.claimTtlMs`) or ended (every member bound to a terminal goal);
the state is derived on each read, never stored.

## 6. Contracts and core interfaces
The schemas of section 4.5 (spec, Interfaces and contracts). They are an interface milestone, not a `freeze: true` card: T1-ORCH-CONTRACT runs in W1 beside LANES and EFFORT-RULE, and SELECT and LEDGER depend on it.

## Files that change
- src/core/types.ts
- src/core/orch.ts (new)
- src/core/roles.ts
- src/loop/controller.ts
- src/probes/cpu.ts (new)
- src/state/orch-ledger.ts (new)
- src/config.ts
- src/cli/main.ts
- bench/baseline.json
- templates/aidlc.config.json
- aidlc.config.json
- .claude/skills/orch/SKILL.md (new)
- templates/claude/skills/orch/SKILL.md (new)
- docs/OPERATIONS.md
- docs/ARCHITECTURE.md
- README.md
- CLAUDE.md
- templates/CLAUDE.aidlc.md
- changelog.d/T1-ORCH-CONTRACT.md (new), one new fragment per card
- tests/core/orch.test.ts (new)
- tests/infra/orch-ledger.test.ts (new)
- tests/surface/orch-cli.test.ts (new)
- tests/surface/templates.test.ts

## Order of work
1. Contract schemas, lane target with CPU probe and config, and the baseline effort move (W1, three lanes).
2. Selector and ledger record (W2, two lanes).
3. Groups and the claim check; ledger bind and release (W3, two lanes).
4. CLI `aidlc orch`; ledger hold, unhold and verdict (W4, two lanes).
5. CLI `claim`, `bind`, `release`.
6. CLI `hold`, `unhold`, `holds`.
7. `aidlc orch agree`, then its timeout, replay, manual verdict and config.
8. Skill and docs.
Drafting split three cards to keep each `src/` card within 150 (2026-12-05): LEDGER into
LEDGER, LEDGER-LIFE and LEDGER-VERDICT; CLI into CLI and CLAIM-CLI; AGREE into AGREE and AGREE-2.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T1-ORCH-CONTRACT | MUST | orch schemas in `src/core/types.ts` [R16 R18 schema part] | - | W1 | - |
| T1-ORCH-LANES | MUST | `laneTarget`, `sampleCpuBusy`, `orch` config keys, bench ceiling [R1-R5] | - | W1 | - |
| T1-ORCH-EFFORT-RULE | MUST | `baselineEffort` in `roles.ts`, controller calls it [R15] | - | W1 | - |
| T1-ORCH-SELECT | MUST | `selectOrch`: readiness, lane count, disjoint items, model and effort [R6-R9 R13 R14] | T1-ORCH-CONTRACT, T1-ORCH-LANES, T1-ORCH-EFFORT-RULE | W2 | - |
| T1-ORCH-LEDGER | MUST | ledger record, leaf-lock section, `recordClaim`, bench ceiling [R16 R18 store part] | T1-ORCH-CONTRACT, T1-ORCH-LANES | W2 | - |
| T1-ORCH-GROUPS | MUST | small-bug groups, item ids, `liveClaims`, `admitClaim` [R10-R12 R21 R22 R24 pure part] | T1-ORCH-SELECT | W3 | - |
| T1-ORCH-LEDGER-LIFE | MUST | ledger bind, release with force reason, record schema check [R17 R23 R25 R41 store part] | T1-ORCH-LEDGER | W3 | - |
| T1-ORCH-CLI | MUST | `aidlc orch` directive, lazy load [R19 R20 R24] | T1-ORCH-GROUPS, T1-ORCH-LEDGER | W4 | - |
| T1-ORCH-LEDGER-VERDICT | MUST | ledger hold, unhold, verdict, disagreement section, `latestVerdict` [R26 R27 R32 R35 store part] | T1-ORCH-LEDGER-LIFE | W4 | - |
| T1-ORCH-CLAIM-CLI | MUST | `orch claim`, `bind`, `release`, caller side of R17 [R17 R21-R23 R25 R41] | T1-ORCH-CLI, T1-ORCH-LEDGER-LIFE | W5 | - |
| T1-ORCH-HOLDS-CLI | MUST | `hold`, `unhold`, `holds` [R26-R28] | T1-ORCH-CLAIM-CLI, T1-ORCH-LEDGER-VERDICT | W6 | - |
| T1-ORCH-AGREE | MUST | `aidlc orch agree`: stdin closed, verdicts, exit codes [R29-R33 R37] | T1-ORCH-HOLDS-CLI, T1-ORCH-LEDGER-VERDICT | W7 | - |
| T1-ORCH-AGREE-2 | MUST | timeout message, replay, manual `--verdict`, this repo's `orch.agree` config [R34-R36] | T1-ORCH-AGREE | W8 | - |
| T1-ORCH-SKILL | MUST | `orch` skill both trees, docs, commands list [R38-R40] | T1-ORCH-AGREE-2 | W9 | - |

## Risks
- Bench: T1-ORCH-LANES adds two `src/` files and T1-ORCH-LEDGER one, so both change
  `bench/baseline.json`; LEDGER depends on LANES and they never run together. Owner ruling of
  2026-12-05: each raises `startFsCalls` by hand by the least that passes (the measured count less the
  allowance 25 of `bench/baseline.json`, the T0-PATH-MATCH-CORE precedent) and names the ruling in
  its PR body (docs/OPERATIONS.md, Loop benchmark).
- Review pools on this repository: R3 pools admit 4, the ship pool `default` admits 2 (owner
  ruling 2026-12-05). A new repository starts at 1 per pool.
- `src/core/orch.ts` is changed by LANES, SELECT and GROUPS in sequence; `src/cli/main.ts` by
  CLI, HOLDS-CLI and AGREE in sequence.
- Lesson of 2026-12-03: a card that changes `src/cli/main.ts` puts `tests/surface/cli-cwd-paths.test.ts` in its DoD.

## Proof
- Each card's DoD output and R3 pass.
- The minimal loop of section 2 run on main after T1-ORCH-AGREE, output kept as goal evidence.

## 10. After merge
none this version (development-only target)
