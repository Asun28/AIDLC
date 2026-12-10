---
id: T0-LANE-FRESH-AGENT
title: "Each card gets a fresh implementer subagent: a group item gets one lane per member card, and no lane is a fork or an agent that ran another card"
status: merged
allow_paths:
  - .claude/skills/orch/SKILL.md
  - templates/claude/skills/orch/SKILL.md
  - .claude/skills/aidlc-loop/arc.md
  - templates/claude/skills/aidlc-loop/arc.md
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - docs/OPERATIONS.md
  - tests/surface/lane-fresh-agent.test.ts
  - tests/surface/templates.test.ts
  - changelog.d/T0-LANE-FRESH-AGENT.md
  - specs/tasks/T0-LANE-FRESH-AGENT.md
dod_command: npm run typecheck && node --test tests/surface/lane-fresh-agent.test.ts tests/surface/templates.test.ts tests/surface/budget-doc.test.ts tests/surface/guard-sweep.test.ts tests/infra/stray-processes.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In both copies of `skills/orch/SKILL.md`, step 4 of Orchestrator loop shall read "On agree (exit 0), start a fresh implementer subagent for the first member card of the item, at the item's `model` and `effort`, with the lane procedure, ITEM, that card as CARD, the claim `generation` as N, and this session's id as `AIDLC_SESSION`."
  - R2. A new step 5 of Orchestrator loop, after R1, shall read "When a lane ends with the goal of its CARD terminal and the item has a later member card, start a fresh implementer subagent for the next member card with the same ITEM, N, `model`, `effort` and session id." The later steps keep their text and order.
  - R3. Step 2 of Lane procedure shall read "For CARD only: `aidlc goal new CARD --card CARD`, then `aidlc orch bind ITEM --card CARD --goal GOAL --generation N`, then `aidlc next --goal GOAL` until the goal is terminal." Step 3 shall read "On any stop before the goal of CARD is terminal, run `aidlc orch release ITEM --generation N`." A new step 4 shall read "When the goal of CARD is terminal, report and end. Take no other card."
  - R4. The Rules section of `skills/orch/SKILL.md` shall hold two new bullets. (a) "Every lane is a fresh agent: never a fork of this session, and never an agent that has worked on another card." (b) "A message to a lane concerns only its own CARD, such as an owner ruling or an unhold of that card. Send another card's work to a new lane."
  - R5. In both copies of `skills/aidlc-loop/arc.md`, the bullet that starts "Start an implementer subagent with the `run-card` directive's `effort` as its effort" shall add ", fresh per card (no fork, no reuse)" after "as its effort". Each copy stays at most 4500 bytes and ASCII.
  - R6. In both copies of `agents/implementer.md`, a new line after the line that starts "You own one card:" shall read "You start fresh on this card. When its goal is terminal or stopped, report and end; take no other card, also when a message asks for it."
  - R7. In `docs/OPERATIONS.md`, the first sentence of the orch section shall read "`aidlc orch` lets one session keep several lanes busy, each lane one fresh implementer subagent on one member card of an item (goal orchestrator, cards T1-ORCH-*)." A new sentence after it shall read "A group item runs its member cards in order, one fresh lane each, under one claim (card T0-LANE-FRESH-AGENT)."
  - R8. `changelog.d/T0-LANE-FRESH-AGENT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/lane-fresh-agent.test.ts`. For both copies of `skills/orch/SKILL.md`, the statements of R1, R2 and R3 lie once each, in order, in their sections (Orchestrator loop steps 4 and 5, Lane procedure steps 2 to 4), white space made one space; the two bullets of R4 lie once each in Rules. RED on main: the statements are absent. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file. Lane procedure of both orch copies does not contain "For each member card" and does not contain "every member goal". RED on main: both phrases are present. [R3] [dod arm 2]
  - 3. Same file. Both copies of `skills/aidlc-loop/arc.md` contain "as its effort, fresh per card (no fork, no reuse); its agent file names its model." once. Both copies of `agents/implementer.md` hold the line of R6 directly after the line that starts "You own one card:". RED on main. [R5] [R6] [dod arm 2]
  - 4. Same file. `docs/OPERATIONS.md` holds the two sentences of R7 once each and no longer holds "each lane one implementer subagent on one item". RED on main. [R7] [dod arm 2]
  - 5. `tests/surface/templates.test.ts`, describe "the orch skill (T1-ORCH-SKILL)": the `LOOP` constant takes the statements of R1 and R2 in place of the old step 4, and the `LANE` constant takes the three statements of R3 in place of the old steps 2 and 3. No other line of that file changes, and no assertion is removed. Its acceptance 1 (byte-identical copies, ASCII, at most 4500 bytes) and the arc.md pin at line 377 pass unchanged. [R1] [R2] [R3] [R5] [dod arm 2]
  - 6. Every other test of the DoD files passes with no line changed, among them the five `aidlc-loop` byte caps, `tests/surface/guard-sweep.test.ts` acceptance 1 and `tests/surface/budget-doc.test.ts` acceptance 4 on `agents/implementer.md`. [R5] [R6] [dod arm 2]
  - 7. Reviewer-verified against the diff: the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R8]
  - 8. The typecheck passes. [dod arm 1]
depends_on: []
budget: 130
tdd: true
diagnosis:
  root_cause: "`skills/orch/SKILL.md` step 4 starts one implementer subagent per item, and Lane procedure step 2 has that one lane run every member card of a group item in order. Card B of a group therefore runs in the agent that built card A, with card A's context. No rule forbids sending a later card to an earlier implementer by message, or starting a lane as a fork of the orchestrating session. `skills/aidlc-loop/SKILL.md:72-73` forbids forks for helpers (search, fetch) only. Reference: mattpocock/skills PR 1342 and PR 1341 require a fresh implementer per ticket and fresh context for every subagent."
  same_class: "The R3 reviewer is an external command (Codex) and carries no implementer context. REVIEW-FIX stays with the card's own implementer, which holds only that card's context; this card keeps that. Messages that resume a lane on its own card after an owner ruling stay allowed (R4 b)."
sweep: "Main 5edf1e06. Claims: `liveClaims` (`src/core/orch.ts:77-83`) keeps a claim live while any member is unbound or bound to a non-terminal goal, and `readyItems` skips a card that a live claim names, so the next member of a group is not re-dispatched between two lanes; no code change is needed. `git grep -n -E 'implementer subagent|each lane one'` in `.claude`, `templates`, `docs` and `tests`: orch SKILL.md:4-5 and :19, arc.md:27, OPERATIONS.md:72 (unchanged, effort text) and :1034, templates.test.ts:377 (arc.md pin, kept whole by R5) and :1278-1279 (LOOP and LANE, updated by acceptance 5). Byte sizes at main: orch SKILL.md 2661 of 4500, arc.md 4438 of 4500 (R5 adds 36), aidlc-loop SKILL.md 4496 of 4500 (not changed). `agents/implementer.md` tests anchor on the step 2, step 3 and report lines (guard-sweep, budget-doc), not on line numbers. No card of the four-goals plan touches these files; `src/loop/card-runner.ts` is not touched."
forbid: [network, credentials]
non_goals:
  - "enforcement in code (a hook or a CLI check that detects a reused agent): the CLI does not see agent identity; a follow-up issue if the text rule proves not enough"
  - "the merge, review or verify agents: unchanged"
  - "REVIEW-FIX by the card's own implementer: unchanged"
  - "grouping rules of `aidlc orch` (small-bug groups up to 3): unchanged"
  - "`skills/aidlc-loop/SKILL.md` effort section: unchanged (no byte headroom)"
hygiene: "Owner request 2026-12-10 after a comparison with mattpocock/skills PR 1342. Not prototyped yet. Estimated diff: orch SKILL.md 2 x about 18, arc.md 2 x 2, implementer.md 2 x 1, OPERATIONS.md 2, new test about 60, templates.test.ts 4, fragment 1: about 111 lines; budget 130."
---

# T0-LANE-FRESH-AGENT

## Deliverable
Every card runs in a fresh implementer subagent. A group item gets one lane per member card, in order, under one claim. No lane is a fork, and no agent that worked on one card takes another.

## Context
`aidlc orch` can dispatch a group of up to 3 small bugs as one item. The orch skill starts one implementer subagent for the item, and that lane runs each member card in turn. Card B then runs with card A's context. Nothing forbids sending a later card to an earlier implementer by message, or starting a lane as a fork. The claim of an item already stays live until every member goal is terminal, so the orchestrator can start a fresh lane per member with the same claim generation. The change is skill text, agent text and the doc sentence, pinned by tests.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/lane-fresh-agent.test.ts tests/surface/templates.test.ts tests/surface/budget-doc.test.ts tests/surface/guard-sweep.test.ts tests/infra/stray-processes.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; every other DoD test passes with no line changed.

## PR summary

### What
The orch skill now starts one fresh implementer subagent for each card. A group item gets one lane per member card, in order, under one claim.

### Why / Intent
Before this change, one lane ran every member card of a group item. Card B then ran with the context of card A. Code enforcement was not taken, because the CLI does not see agent identity.

### How / Behaviour
Orchestrator loop step 4 starts a lane for the first member card. New step 5 starts a new lane for the next member card. Lane procedure runs CARD only, then reports and ends. Two Rules bullets forbid forks, reuse and messages about another card. Read in this order: `skills/orch/SKILL.md`, `agents/implementer.md`, `skills/aidlc-loop/arc.md`, `docs/OPERATIONS.md`.

### System impact
Each member card of a group item starts with an empty agent context. A group item now takes one lane start per member card.
CLI/API/state compatibility: Not applicable: text only.
Performance and resource lifetime: Not applicable: text only.
Concurrency and locking: The claim stays live while a member is unbound or bound to an open goal (`liveClaims`). So the next member is not dispatched twice; no code changes.

### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none reach logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
New `tests/surface/lane-fresh-agent.test.ts` pins each new statement in both copies, in its section and order. The `LOOP` and `LANE` constants of `tests/surface/templates.test.ts` take the new steps; no assertion was removed.
Failure cases: Thirteen text mutants (duplicates, wrong order, wrong section, old phrases, one copy changed) each fail the new test.
Evidence and verification limits: The DoD ran in the card worktree on Windows; see Attempt evidence. The full suite and the build run in CI.

### Risk
Low: the change is skill, agent and doc text.
Failure and detection: A session that ignores the text reuses an agent; no check detects that.
Rollback and state recovery: Revert the merge commit. No state is left behind.

### Ownership
Card T0-LANE-FRESH-AGENT, goal g-20261210101904-7ba0c5.

### Docs
`docs/OPERATIONS.md` (Orchestrator section), the orch skill, `arc.md` and the implementer agent, both copies each.

## Attempt evidence
Build attempt 1. RED receipt `5286ed83:tests/surface/lane-fresh-agent.test.ts` (acceptance 1 failed: R1 absent; acceptance 2 failed: Lane procedure holds "For each member card"; acceptance 3 failed: arc.md lacks "fresh per card"; acceptance 4 failed: R7 sentence absent).

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` in `tests/surface/lane-fresh-agent.test.ts` | pass (failed at RED) |
| 2 | `acceptance 2` in `tests/surface/lane-fresh-agent.test.ts` | pass (failed at RED) |
| 3 | `acceptance 3` in `tests/surface/lane-fresh-agent.test.ts`; arc.md 4476 bytes, copies `cmp` identical | pass (failed at RED) |
| 4 | `acceptance 4` in `tests/surface/lane-fresh-agent.test.ts` | pass (failed at RED) |
| 5 | describe "the orch skill (T1-ORCH-SKILL)" in `tests/surface/templates.test.ts`; only the `LOOP` and `LANE` lines changed (2 added, 2 deleted) | pass |
| 6 | the other DoD files, no line changed | pass |
| 7 | `changelog.d/T0-LANE-FRESH-AGENT.md`, one line; `tests/surface/changelog-fragments.test.ts` | pass |
| 8 | `npm run typecheck` | exit 0 |

Guard sweep (each guard of the new test, loosened by a text mutant that only the guard catches; every mutant restored):

| Guard | Mutant | Failing test |
|---|---|---|
| R1 once | R1 also written as a Rules bullet | acceptance 1 |
| step order | step 5 line before step 4 line | acceptance 1 |
| step number | step 5 renumbered 6 | acceptance 1 |
| both copies | Lane step 4 removed from the template copy only | acceptance 1 |
| Rules section | R4 (a) moved to Lane procedure | acceptance 1 |
| old phrase absent | "every member goal" in Lane prose | acceptance 2 |
| old phrase absent | "For each member card" in Lane prose, template copy | acceptance 2 |
| arc phrase once | phrase written twice in arc.md | acceptance 3 |
| directly after | blank line between "You own one card:" and the R6 line | acceptance 3 |
| R6 once | R6 line repeated at the end | acceptance 3 |
| R7 adjacent | a sentence between the two R7 sentences | acceptance 4 |
| R7 once | second R7 sentence repeated | acceptance 4 |
| old sentence absent | old lane sentence re-added | acceptance 4 |
| Lane section not empty | equivalent: a missing Lane section already fails acceptance 1, so no input reaches acceptance 2 alone | acceptance 1 |

Budget: 123 of 130 lines outside the card file.

DoD run (Windows, card worktree, before the attempt record):
```
npm run typecheck: exit 0 (tsc clean; check:tree 459 pass, 0 fail)
node --test <8 DoD files>: exit 0
# tests 166
# suites 23
# pass 165
# fail 0
# cancelled 0
# skipped 1   (stray-processes "elsewhere: ps ..." # SKIP POSIX only, pre-existing)
# todo 0
```
