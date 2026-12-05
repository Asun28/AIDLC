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
4. On agree (exit 0), start one implementer subagent at the item's `model` and `effort`, with the lane procedure, ITEM, the claim `generation` as N, and this session's id as `AIDLC_SESSION`.
5. On disagree (exit 2), start no lane: the cards are held.
6. If `aidlc orch agree` exits 1, run `aidlc orch release ITEM --generation N` and start no lane.
7. When a lane ends, or every 10 minutes, run `aidlc orch` again.
8. On `wait` or `idle`, wait, then run `aidlc orch` again; only the owner ends this loop.

## Lane procedure
The orchestrator gives the lane ITEM, the claim generation N, the model, the
effort and the session id. The lane claims no item and asks for no
agreement.
1. Run every command with `AIDLC_SESSION` set to the id the orchestrator gave.
2. For each member card, in order: `aidlc goal new CARD --card CARD`, then `aidlc orch bind ITEM --card CARD --goal GOAL --generation N`, then `aidlc next --goal GOAL` until the goal is terminal.
3. On any stop before every member goal is terminal, run `aidlc orch release ITEM --generation N`.

Bind each goal as soon as `aidlc goal new` prints it. A claim with no bound
member expires after `orch.claimTtlMs`. A member goal that stops ends the
lane, and the unstarted members become ready again.

## Rules
- Every agreement goes through `aidlc orch agree`. Start no agreement
  reviewer by hand.
- When `orch.agree.command` is empty, record the verdict the session
  obtained with `aidlc orch agree ITEM --verdict agree|disagree --reason TEXT`.
- `aidlc orch holds` lists the held cards and their reasons.
- Run `aidlc orch unhold CARD --reason TEXT` only on the owner's instruction in the session.
- A ruling, an amendment and a review pool limit above 1 also need the owner.
- This session may open a goal for each item that `aidlc orch` dispatches.
