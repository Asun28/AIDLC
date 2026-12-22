# Review history of docs/OPERATIONS.md

This file keeps the passages of review rules that left `docs/OPERATIONS.md` under issue 1342. The guide states each current rule without them.

## Quota holds

From section "Pre-review (R2)" of `docs/OPERATIONS.md` at a833ce6c, each sentence as the guide stated it. The guide keeps each rule, its card and its issue, without the past clause.

- "The word rule reads the delay of a `retry after <n>` in the text with its unit as a whole word in any letter case (card T0-PARSE-GUARD-FOLLOWUPS): `ms`, `msec`, `msecs`, `millis`, `millisecond` and `milliseconds` are milliseconds, `m`, `min`, `mins`, `minute` and `minutes` are minutes, and a seconds word, no unit or any other word is seconds, so `retry after 30 milliseconds` waits 30 ms where it used to wait 30 minutes."
- "The word rule also holds on a billing state, `insufficient balance` and `payment required` in the spellings the separators split (card T0-R2-BILLING-HOLD): a reviewer whose account has no balance, such as the DeepSeek CLI answering `ERROR 402: ... Insufficient Balance`, is a quota hold with `via text: Insufficient Balance` in its reasons, so the R2 gate waits and spends neither a round nor the no-verdict retry, where the round used to be a `tool_error` no-verdict round (issue #92); a bare `402` and a status of 402 do not hold."
- "The word rule also holds on the phrase `hit your <name> limit`, with one to three words as the name, `limit` or `limits` at its end and no letter or digit joined to either end (card T0-CLI-LIMIT-HOLD): the Claude CLI at a model limit exits 1 with `You've hit your Fable limit · resets 1pm (Pacific/Auckland). ...` on stdout, and that review is a quota hold with `via text: hit your Fable limit` in its reasons, where it was a `tool_error` no-verdict review that spent the no-verdict retry (issue 385)."

## Other review passages

From section "Pre-review (R2)" of `docs/OPERATIONS.md` at 0caf0da5, each passage as the guide stated it, after the card that added it. The guide keeps each rule and its card.

- Card T0-QUOTA-FALSE-HOLD-2: "The same separators make `retryAfter`, `tooManyRequests`, `usageLimit` and the `_` forms such as `rate_limit` and `too_many_requests` hold, which no pattern matched before that card."
- Card T0-SHIP-HOLD-OUTCOME: "A hold set by such a ship left its request in `retry-after` after the card had closed; once the hold passed, the pool admitted that request as running, and nothing completed it."

From section "Findings and dispositions" of `docs/OPERATIONS.md` at 0caf0da5, each passage as the guide stated it, after the card that added it.

- Card T0-REPAIR-FORMS-RETIRE: "Card T0-REPAIR-FORMS-RETIRE removed a third sentence, from card T0-REPAIR-FORMS, that asked for each input form and failure path of the repair hunks with its test; the recount and the decision are section 2 of `docs/reliability/rule-retirement.md`."
