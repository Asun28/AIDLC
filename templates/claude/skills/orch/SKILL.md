---
name: orch
description: >-
  The orchestrator loop over `aidlc orch` and the lane procedure for each
  implementer subagent. Use when the owner asks this session to orchestrate
  lanes or to run the ready cards in parallel. Never inside a lane.
---
# orch: keep the lanes busy through `aidlc orch`

`aidlc orch` prints one JSON directive and writes no file. Its `kind` is
`dispatch`, `wait` or `idle`. Each item names its `id`, `cards`, `model` and
`effort`. The CLI starts no agent: this session starts the lanes. Each lane
runs its cards through the goal loop, the card loop, the DoD and R3.

## Orchestrator loop
1. Run `aidlc orch` and read `kind`.
2. On `dispatch`, for each item, run `aidlc orch claim ITEM`, then `aidlc orch agree ITEM`, in this session, before starting that item's lane.
3. If `aidlc orch claim` exits 1, skip the item.
4. On agree (exit 0), start a fresh implementer subagent for the first member card of the item, at the item's `model` and `effort`, with the lane procedure, ITEM, that card as CARD, the claim `generation` as N, and this session's id as `AIDLC_SESSION`.
5. When a lane ends with the goal of its CARD terminal and the item has a later member card, start a fresh implementer subagent for the next member card with the same ITEM, N, `model`, `effort` and session id.
6. On disagree (exit 2), start no lane: the cards are held.
7. If `aidlc orch agree` exits 1, run `aidlc orch release ITEM --generation N` and start no lane.
8. When a lane ends, or every 10 minutes, run `aidlc orch --brief` again.
9. When `unattended` is not empty or `unattendedCount` is above 0, before you wait, run `aidlc orch`, `aidlc status` and the `show` command of each entry of `unattended`. Skip the goal of a lane that this session still runs. Take over a goal only if its entry has a `show` command, a `claim` whose item names all its `cards`, and an empty `unreadable`, its deadline is not past, and none of its `cards` is in `holds` or has a `stop` other than `ownership`. Then run `aidlc goal takeover GOAL`, `aidlc card takeover CARD --goal GOAL` for each expired card lease of another session, and start a fresh lane that runs `aidlc next --goal GOAL` in place of steps 2 and 3 of the lane procedure. In any other case, or when a takeover exits 1, start no lane and ask the owner once whether to take the goal over, extend it or cancel it. Extend or cancel a goal, or continue a card, only on the owner's instruction, or under a delegation that the owner gave and the record names. On `wait` or `idle`, wait, then run `aidlc orch --brief` again; only the owner ends this loop.

## Lane procedure
The orchestrator gives the lane ITEM, CARD, the claim generation N, the model, the
effort and the session id. The lane claims no item and asks for no
agreement.
1. Run every command with `AIDLC_SESSION` set to the id the orchestrator gave.
2. For CARD only: `aidlc goal new CARD --card CARD`, then `aidlc orch bind ITEM --card CARD --goal GOAL --generation N`, then `aidlc next --goal GOAL` until the goal is terminal.
3. On any stop before the goal of CARD is terminal, run `aidlc orch release ITEM --generation N`.
4. When the goal of CARD is terminal, report and end. Take no other card.

Bind each goal as soon as `aidlc goal new` prints it. A claim with no bound
member expires after `orch.claimTtlMs`. A member goal that stops ends the
lane, and the unstarted members become ready again.

## Rules
- Every lane is a fresh agent: never a fork of this session, and never an
  agent that has worked on another card.
- A message to a lane concerns only its own CARD, such as an owner ruling or
  an unhold of that card. Send another card's work to a new lane.
- Every agreement goes through `aidlc orch agree`. Start no agreement
  reviewer by hand.
- When `orch.agree.command` is empty, record the verdict the session
  obtained with `aidlc orch agree ITEM --verdict agree|disagree --reason TEXT`.
- `aidlc orch holds` lists the held cards and their reasons.
- Run `aidlc orch unhold CARD --reason TEXT` only on the owner's instruction in the session.
- A ruling, an amendment and a review pool limit above 1 also need the owner.
- This session may open a goal for each item that `aidlc orch` dispatches.
