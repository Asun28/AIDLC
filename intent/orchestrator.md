---
slug: orchestrator
title: An orchestrator session keeps 3 to 5 lanes busy, sized by CPU, each lane taking the next ready card or a group of small bugs, with Codex agreement before a lane starts and a hold on disagreement
author: asun28 (owner)
status: accepted
created: 2026-12-05T00:00:00Z
source: human
---

# Intent: An orchestrator session keeps 3 to 5 lanes busy, sized by CPU, each lane taking the next ready card or a group of small bugs, with Codex agreement before a lane starts and a hold on disagreement
Author: asun28 (owner). Status: accepted.

## Problem
The owner ran waves 5 and 6 by hand. One Claude Code session acted as the orchestrator. It
kept 3 to 5 subagent lanes running, picked each lane's card, grouped small fixes, asked Codex
to agree before a lane started, and held a lane on disagreement. The owner's request of
2026-12-05: "you are Orchestrator and always monitoring number 3-5 subagents according cpu to
do, each agents to dynmically run "aidlc next" card or group fix small bugs and then ask codex
for agreement if conflict then on hold for later". The owner asked for a command like
`aidlc next` and a skill that `aidlc init` installs.

Facts from main at bbe04868:

- `aidlc next` and `aidlc run` drive one goal. No command picks work across goals or cards.
- 148 card files under `specs/tasks/` hold `status: todo`. No command lists the ones whose
  `depends_on` are merged and that no open goal runs.
- The held items of a wave live in claude-mem work state (`queuedCards`, `heldIssues`), not in
  `.aidlc/`. A new session or another machine does not see them.
- Two todo cards whose `allow_paths` overlap can run in two lanes at once. `aidlc cards impact`
  lists the overlap for one card; nothing checks it across lanes.
- `os.loadavg()` returns `[0, 0, 0]` on Windows. A CPU rule must sample `os.cpus()` times.
  This host has 16 logical CPUs and 68 GB of memory.

## Proposed outcome
1. `aidlc orch` prints one JSON directive for the orchestrator, as `aidlc next` does for a
   goal: the lane target (3 to 5, from a CPU sample), the lanes running, and for each free
   lane one work item. An item is one ready card or one group of small bugs.
2. A lane claims its item through the CLI, so two lanes never take the same item and never
   take two items whose `allow_paths` overlap.
3. Before a lane starts its item, Codex is asked to agree. A disagreement records a hold with
   Codex's reason. `aidlc orch` skips a held item until the owner releases it.
4. Each work item names the model and effort its lane agent runs at. The values come from
   the rules that already pick them: `src/core/roles.ts` for the model and the effort ladder
   of `src/core/effort.ts` for the card's tier and attempt. A group of small bugs takes the
   rule of its largest card.
5. Holds live under `.aidlc/orch/`, so every session on the checkout sees them.
6. A skill, installed by `aidlc init`, tells the orchestrator session the loop: run
   `aidlc orch`, start one subagent per free lane, wait for a lane to end, repeat.

## Affected users and systems
The owner and the orchestrator session. `src/cli/main.ts`, a new pure selector under
`src/core/`, the state layer under `src/state/`, `templates/claude/skills/` and
`.claude/skills/`, `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`.

## Constraints
- Every existing gate stays: each lane runs its card through goal, card loop, DoD and R3.
- `aidlc orch` starts no process and calls no model. Only `aidlc orch agree` runs a process, the configured agreement command. The session spawns agents.
- Provider and reviewer commands are argv arrays.
- The skill files under `templates/claude/` and `.claude/` stay identical.

## Decisions (owner, 2026-12-05)
- D1. Lanes: a CPU busy sample of about 1 s; busy below 40% gives 5 lanes, 40% to 70% gives 4,
  above 70% gives 3. `orch.minLanes` and `orch.maxLanes` in `aidlc.config.json` override 3 and 5.
- D2. Small bugs: ready todo cards with a `diagnosis` field and a budget of at most 150 lines.
  Up to 3 such cards that share a top-level `src/` directory form one group, one lane.
- D3. Codex agreement: asked once, before a lane starts its item. A disagreement is a conflict
  and records a hold with Codex's reason. Two items whose resources overlap are never
  dispatched together; aidlc decides that, not Codex. R3 is unchanged.
- D4. Authority: an orchestrator session started with the skill may open a goal for each item
  that `aidlc orch` dispatches, without asking. Releasing a hold, a ruling, an amendment and a
  review pool limit above 1 still need the owner.

## Open questions
none
