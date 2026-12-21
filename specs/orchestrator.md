---
slug: orchestrator
title: An orchestrator session keeps 3 to 5 lanes busy, sized by CPU, each lane taking the next ready card or a group of small bugs, with Codex agreement before a lane starts and a hold on disagreement
intent: intent/orchestrator.md
status: accepted
created: 2026-12-05T00:00:00Z
skills_applied: [grilling]
---

# Spec: An orchestrator session keeps 3 to 5 lanes busy, sized by CPU, each lane taking the next ready card or a group of small bugs, with Codex agreement before a lane starts and a hold on disagreement
From intent: intent/orchestrator.md. Status: accepted. Skills applied: grilling.
Revision 3: closes Codex round 1 (findings 1 to 10) and round 2 (findings 2, 4, 7, 11, 12, 13), 2026-12-05.

## Requirements (EARS)
Lanes and CPU
- R1. The function `laneTarget` of `src/core/orch.ts` shall return `maxLanes` for a CPU busy percentage below 40, the larger of `maxLanes - 1` and `minLanes` from 40 to 70 inclusive, and `minLanes` above 70.
- R2. The function `sampleCpuBusy` of `src/probes/cpu.ts` shall return the busy percentage of all logical CPUs from the difference of two `os.cpus()` readings one interval apart, with the reader and the wait injected.
- R3. IF the two readings differ in CPU count or give a total time difference of 0, THEN the function `sampleCpuBusy` shall return 100.
- R4. The schema `ProjectConfig` shall hold the integers `orch.minLanes` (default 3) and `orch.maxLanes` (default 5), `orch.claimTtlMs` (default 1800000), `orch.agree.command` (default `[]`) and `orch.agree.timeoutMs` (default 600000).
- R5. IF `orch.minLanes` is below 1, `orch.maxLanes` is above 16 or `orch.minLanes` is above `orch.maxLanes`, THEN the schema `ProjectConfig` shall refuse the configuration.

Selection (pure, `src/core/orch.ts`)
- R6. The function `selectOrch` shall take `Card[]` of `src/core/types.ts`, the merged card ids, the non-terminal goals with their card lists, the live claims, the status of each goal a live claim binds, the holds, the lane target, the small-bug budget limit, the implementer model and the effort ladder, and import nothing outside `src/core/`.
- R7. The function `selectOrch` shall count as ready each card with status `todo`, no `superseded_by` field, every `depends_on` id merged, no non-terminal goal that lists it, no hold that names it, and no live claim that names it.
- R8. The function `selectOrch` shall count the running lanes as the live claims plus the non-terminal goals that no live claim binds.
- R9. The function `selectOrch` shall set the free lanes to the lane target less the running lanes, and to 0 when that difference is below 0.
- R10. The function `selectOrch` shall make a small-bug group of up to 3 ready cards, in registry order, that each hold a `diagnosis` field and a `budget` at or below the limit and share a group key.
- R11. The group key of a card shall be the first path segment after `src/` of its first `allow_paths` entry under `src/` in code-unit order, and a card with no such entry forms an item of its own.
- R12. The item id shall be the card id for one card, and `group:` followed by the member ids in code-unit order joined by `+` for a group.
- R13. The function `selectOrch` shall return at most the free lane count of items, and leave out an item with a card that is not `resourcesDisjoint` with a card of a running lane or of an item already chosen; a live claim member bound to a terminal goal is not such a card.
- R14. The item shall name its member cards, the implementer model, and the highest effort that `baselineEffort` of `src/core/roles.ts` gives its members.
- R15. The function `baselineEffort` shall hold the rule `GoalController` applies at `src/loop/controller.ts:458`, and the controller keeps a stored `run.effort.baseline` before it.

Ledger (`src/state/orch-ledger.ts`)
- R16. The orch ledger shall be one record, `STATE/orch/ledger.json`, parsed with its zod schema, that holds the claims, the holds and the agreement verdicts, each change written in one `updateJson` section.
- R17. The orch ledger section shall take no other lock, and start while the process holds no goal, card-run, lease or journal lock.
- R18. The claim record shall hold the item id, the member ids, the session, the claim time, a generation, and for each member the goal id once bound.

Commands (`src/cli/main.ts`)
- R19. The command `aidlc orch` shall print one JSON directive with `kind` `dispatch`, `wait` or `idle`, the CPU busy percentage, the lane target, the running and free lanes, the items, the holds and the reasons, and write no file. WHERE `--lane-cap N` is given, with N an integer from 1 to 16, the lane target shall be the smaller of the `laneTarget` result and N (card T0-ORCH-LANE-CAP).
- R20. The command `aidlc orch` shall resolve the session without creating `STATE/session-default`.
- R21. WHEN `aidlc orch claim ITEM` runs, the ledger section shall rebuild the item from the current registry, goals and ledger, and record the claim only when the same item id is ready with the same members and is `resourcesDisjoint` with every live claim member not bound to a terminal goal and every non-terminal goal.
- R22. IF the claim check of R21 fails, THEN the command `aidlc orch claim` shall exit 1, name the failing check, and write nothing.
- R23. The command `aidlc orch bind ITEM --card CARD --goal GOAL --generation N` shall record GOAL for the member CARD of the live claim of the acting session at generation N.
- R41. IF GOAL does not exist, is terminal or does not list CARD, or CARD is already bound to another goal, or the claim is not live at generation N, THEN the command `aidlc orch bind` shall exit 1, name the failing check, and write nothing.
- R24. The function `liveClaims` of `src/core/orch.ts` shall take the ledger, the time, `orch.claimTtlMs` and a status of each bound goal (`open`, `terminal` or `missing`), and return each claim that is not released, not ended by R26 or R32, has a member that is unbound or bound to a goal that is not `terminal`, and, when no member is bound, is younger than `orch.claimTtlMs`.
- R25. The command `aidlc orch release ITEM` shall end the claim only for the session that holds it, or with `--force --reason TEXT`.
- R26. The command `aidlc orch hold ITEM --reason TEXT` shall record one hold per member card with the item id, the reason, the session and the time, and end the claim of the item in the same section.
- R27. The command `aidlc orch unhold CARD --reason TEXT` shall remove the hold of CARD and keep the reason and the session in the ledger.
- R28. The command `aidlc orch holds` shall print the holds.

Agreement
- R29. WHEN `orch.agree.command` is set, the command `aidlc orch agree ITEM` shall run it as an argv array through the runner of `src/probes/exec.ts`, write the item prompt to its stdin and close stdin.
- R30. The item prompt shall hold the member cards' text, the cards of the running lanes but no live claim member bound to a terminal goal, after them the lines `== running goal <id> ==` and `Goal <id> lists no card, so its scope is unknown.` for each open goal that no live claim binds and that lists no card, and the reply contract `{"verdict":"agree"|"disagree","reason":TEXT}` as the last stdout line.
- R31. WHEN the verdict is `agree`, the command `aidlc orch agree` shall record the verdict with the item and the claim generation and exit 0.
- R32. WHEN the verdict is `disagree`, the command `aidlc orch agree` shall record the verdict, record the holds of R26 with the verdict reason, end the claim in one ledger section, and exit 2.
- R33. IF the command exits non-zero, gives no verdict line or gives a malformed one, THEN the command `aidlc orch agree` shall record nothing and exit 1.
- R34. IF the agreement command has not exited after `orch.agree.timeoutMs`, THEN the command `aidlc orch agree` shall end its process tree, record nothing and exit 1 with the message `agreement timed out`.
- R35. WHEN the ledger holds a verdict for ITEM at the latest claim generation of ITEM, live or ended, the command `aidlc orch agree` shall print that verdict, run no command, write nothing, and exit 0 for `agree` and 2 for `disagree`, before the check of R37.
- R36. WHEN `orch.agree.command` is empty, the command `aidlc orch agree ITEM --verdict agree|disagree --reason TEXT` shall record the verdict the session obtained, with the effects of R31 or R32.
- R37. IF the ledger holds no verdict for ITEM at its latest claim generation and the session does not hold the live claim of ITEM, THEN the command `aidlc orch agree` shall exit 1 and write nothing.
- R42. WHEN `--metrics` is given and the command of R29 is about to start, the command `aidlc orch agree ITEM` shall first write one line `{"otherLanes":L,"memberCards":M,"promptBytes":B}` to standard error. L is the live claims other than the claim of ITEM plus the open goals no live claim binds; M is the member card ids of the claim of ITEM; B is the UTF-8 bytes of the prompt (card T0-ORCH-AGREE-METRICS).

Skill
- R38. The `orch` skill under `templates/claude/skills/` and `.claude/skills/` shall give the orchestrator loop and the lane procedure, and `aidlc init` installs it.
- R39. The `orch` skill shall send every agreement through `aidlc orch agree`, and name no hand-run `codex exec` whose stdin is left open.
- R40. The `orch` skill shall run `aidlc orch unhold` only on the owner's instruction in the session.

## Design
Layers. `src/core/orch.ts` holds `laneTarget`, `selectOrch`, `itemId` and the pure claim
check `admitClaim` that R21 runs. It imports only `src/core/` (`types.ts`, `arc.ts`,
`roles.ts`). The CLI passes `MAX_CODE_CARD_BUDGET` of `src/artifacts/card.ts` as the
small-bug limit. `src/probes/cpu.ts` samples CPU. `src/state/orch-ledger.ts` owns the
ledger record and its `updateJson` sections. `os.loadavg()` is not used: it returns zeros on
Windows.

One record. Claims, holds and verdicts share `STATE/orch/ledger.json`, so a disagreement
writes the holds and ends the claim in one section (Codex finding 5). The section is a leaf
lock: it nests in no other lock and takes none.

Claim lifetime. A claim reserves its cards between `claim` and the first `goal new`. Only a
claim with no member bound expires, after `orch.claimTtlMs`; a lane that crashed before
`goal new` frees its lane then. A bound claim ends only when every member is bound and every
bound goal is terminal (R24), so a group with an unstarted member stays claimed;
a bound goal that cannot be found (`missing`) keeps the claim live. `bind` checks the goal
and the member first (R41), so a binding to an unrelated terminal goal cannot end a claim.
The CLI reads the goal statuses and passes `liveClaims` to `selectOrch` and `admitClaim`. Generation fencing: `bind`, `agree` and
`release` name the claim generation they read, and a claim replaced since is refused.

Groups. The item id lists every member (R12), so `group:A+B` never names another set. A
hold is per card, so a later regrouping still skips a held card. A group lane runs its
members one after another, one goal each: `aidlc goal new CARD --card CARD`, `aidlc orch bind`,
then `aidlc next --goal GOAL` until the goal is terminal. A member whose goal stops ends the
lane; the lane releases the claim, and the unstarted members become ready again.

Lane accounting. A live claim is one lane, bound or not. A non-terminal goal that no live
claim binds is one lane, so work started outside orch counts (R8).

Main flow of the orchestrator:
1. Run `aidlc orch`. On `dispatch`, for each item run `aidlc orch claim ITEM`.
2. Run `aidlc orch agree ITEM`. On agree, start one implementer subagent at the item's model
   and effort with the lane procedure. On disagree the cards are held.
3. When a lane ends or every 10 minutes, run `aidlc orch` again. On `wait` or `idle`, wait.

## Interfaces and contracts
`OrchDirective` (zod, `src/core/types.ts`):
`{ kind: 'dispatch'|'wait'|'idle', cpuBusy: number, lanes: { target, running, free },
items: OrchItem[], holds: OrchHold[], reasons: string[] }`.
The brief view of `aidlc orch --brief`, printed after the `OrchDirective` parse:
`{ kind, cpuBusy, lanes, items, reasons, holdCount: number }`, where `holdCount` is the number of holds.
`aidlc orch [--brief] --lane-cap <n>` puts the smaller of the CPU target and `n`, 1 to 16, in `lanes.target`; it adds no field.
`OrchItem`: `{ id, kind: 'card'|'group', cards: CardId[], model, effort }`.
`OrchLedger`: `{ claims: OrchClaim[], holds: OrchHold[], verdicts: OrchVerdict[],
unholds: OrchUnhold[] }`, with `OrchClaim` `{ item, cards, session, at, generation,
goals: Record<CardId, goalId>, ended?: { at, by, cause: 'release'|'hold'|'disagree', reason? } }`,
`OrchVerdict` `{ item, generation, verdict, reason, by, at }` and `OrchHold`
`{ card, item, reason, by, at }`, and `OrchUnhold` `{ card, reason, by, at }`. The generation of an item counts its claims from 1.
Exit codes of `aidlc orch agree`: 0 agree, 2 disagree, 1 no verdict or refused.
`wait`: free lanes are 0. `idle`: free lanes above 0 and no item.

## Data model and migration impact
One new record, `STATE/orch/ledger.json`. No existing record changes. No migration.

## Flagged concerns (route to policy owners)
- Review pools on this repository: the R3 pools `default/codex` and `default/codex-base-sync`
  admit 4 (set 2026-12-01) and the ship pool `default` admits 2 (owner ruling 2026-12-05).
  A new repository starts every pool at 1 (`docs/OPERATIONS.md`, Review pools); its lanes
  queue at review until the owner sets a limit.
- `npm run bench -- --check` runs in CI. Owner ruling of 2026-12-05: each card that adds a
  `src/` file raises `startFsCalls` in `bench/baseline.json` by hand.

## Non-goals
- `aidlc orch` and its subcommands open no goal and spawn no agent; only `orch agree` runs a
  process, the configured agreement command.
- GitHub issues labelled `bug` are not work items; a card is.
- No change to the goal machine, the card machine, DoD or R3.

## Acceptance
- 1. `laneTarget` rows for 0, 39.9, 40, 70, 70.1 and 100 percent, for `minLanes` equal to `maxLanes`, and for 3 and 4. [R1]
- 2. `sampleCpuBusy` with two scripted readings, with a CPU count change, and with a zero total difference. [R2] [R3]
- 3. Config tests: the defaults, a fractional `minLanes`, `minLanes` 0, `maxLanes` 17 and `minLanes` above `maxLanes`. [R4] [R5]
- 4. `tests/surface/layers.test.ts` passes with `src/core/orch.ts`. [R6]
- 5. `selectOrch` table: a card with an open dependency, a card an open goal lists, a held card, a claimed card and a ready card. [R7]
- 6. `selectOrch` lane rows: a bound claim and its goal count 1; an unbound claim counts 1; a goal outside orch counts 1; a target of 3 with 5 running gives 0 free. [R8] [R9]
- 7. `selectOrch` groups 4 small-bug cards of `src/state/` into `group:` of the first 3 and one single item; a card with two `src/` dirs takes the first in code-unit order; a card with no `src/` path is single. [R10] [R11] [R12]
- 8. `selectOrch` with 2 free lanes and 3 ready cards returns 2 items, and skips a card whose `allow_paths` overlap a running card. [R13]
- 9. Each item carries the implementer model and the effort of `baselineEffort`; a group carries the highest; the controller test of the stored baseline passes unchanged. [R14] [R15]
- 10. Ledger tests: claim, refused claim for the same item, for an overlapping card and for a stale group, bind, bind refused for a missing goal, a terminal goal, a goal without the card, a rebinding and a stale generation, live and expired claims, release by owner and by another session, `--force`, hold and unhold, and a ledger section run inside no other lock. [R16] [R17] [R18] [R21] [R22] [R23] [R41] [R24] [R25] [R26] [R27] [R28]
- 11. Two concurrent `claim` processes for the same item: one records, one exits 1. [R16] [R21]
- 12. A CLI test runs `aidlc orch` on a fixture with a scripted CPU sample and finds the directive, no new file in the state directory and no `session-default`. [R19] [R20]
- 13. `aidlc orch agree` with a scripted command for agree (exit 0), disagree (exit 2), non-zero exit and malformed output (exit 1); a second agree after agree and a second agree after disagree print the stored verdict, start no process and exit 0 and 2; `--verdict` with an empty command; agree from a session without the claim. [R29] [R30] [R31] [R32] [R33] [R35] [R36] [R37]
- 14. A command that reads stdin to its end before it prints a verdict is recorded; a command that never exits is ended at a 2 s `orch.agree.timeoutMs` and nothing is recorded. [R29] [R34]
- 15. `tests/surface/templates.test.ts` finds the skill in both trees, identical, with `aidlc orch agree`, no `codex exec` line, and `unhold` named only on the owner's instruction. [R38] [R39] [R40]
