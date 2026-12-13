# Commands driven
The check drives `card attempt` (a success at BUILD), `review pre`
(an R2 pass), `review r3` (an R3 pass), `card next` at SHIP after the R3
pass (ship to CLOSE; its `CARD_STATE` BUILD to CLOSE is owed in the CLOSE
write and appended after it, through the runner's write wrappers
`updateRun` and `saveRun`, so that append is a fault point after the
write),
`card next` at SHIP past the card deadline
(STOP/time) and `card close --followups` at CLOSE: a card-run write of
`followupPending`, the issue submission, a NOTE append and a card-run
write of the issue. Its recovery runs the same close again and
submits nothing once the pending record is stored; a submission that
never reached GitHub ends without an issue, by
`card close --skip-followups`. The check also drives `card next` at a CI
WAIT whose `ciWait` names an owner generation one above the run's (STOP/ci,
the `ciWait` kept) and `card next` at a CI WAIT that passes its stops
(`resumeCi` merges; CLOSE with no `ciWait` and no review-pool request);
both stages seed the `ciWait`. Stage I drives `card next` at SHIP whose ship
ends `ci-timeout` with checks pending on PR 42: the failed-result write
stores the CI WAIT, and its end is CLOSE after one ship and one `resumeCi` call. Invariants I1 to I6 and the liveness comparison are in the
test file and in docs/OPERATIONS.md, Fault-point check. Stage J drives
`card next` at SHIP whose ship ends `dod-failed` once: the failed-result write
owes the refutation `ATTEMPT_FINISHED`, and its end is CLOSE after a second success ships.
Two tests fail the `PRE_REVIEW_DECIDED` append of `card next` after the
write that drops an expired R2 round and the write that stores the
residual hand-off of exhausted R2 rounds (`onExhausted: ship`); the next
`card next` appends the event once.
Two tests fail each card-run write and journal append of
`review dispute` and `review accept` in turn; after each fault, the next
`card next` journals the event once if the disposition is stored, else
never.
