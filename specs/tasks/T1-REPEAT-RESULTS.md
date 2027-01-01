---
id: T1-REPEAT-RESULTS
title: "Separate redundant reads from required polling"
status: merged
branch: T1-REPEAT-RESULTS
worktree: D:\wt\AIDLC\T1-REPEAT-RESULTS
allow_paths:
  - bench/outcome/repeat-results.ts
  - tests/surface/repeat-results.test.ts
  - changelog.d/T1-REPEAT-RESULTS.md
  - specs/tasks/T1-REPEAT-RESULTS.md
dod_command: npm run typecheck && node --test tests/surface/repeat-results.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. A Read, Grep or Glob call N shall count as one redundant read, with the UTF-8 bytes of its own output, only if N is a complete success and its output equals the output of two matched calls. These are the same call that started last before N and the same call that ended last before N started. They can be one call. "Same call" means an earlier call with the tool, normalised input, session, stream and directory of N. With a 100-byte A, the outputs A,A,B give 1 read and 100 bytes, A,B,A give 0 and 0, and A,A,A give 2 and 200.
  - R2. The classifier shall search only the 20 distinct calls of any tool before N in the session, stream and directory of N, so a difference of 20 in call number qualifies and 21 does not. Each matched call shall be a complete success that ended before N started. One that is not shall not be skipped for an older call, and N is then not redundant. N is also not redundant if a call with a write or an unknown effect, on any input and in any session, stream or directory, is active between the start of a matched call and the end of N. Such a call is active from its start to its result, also an error result, or to the end of the list if it has no result. Its effect is the one it declares. Without a declared effect, Read, Grep and Glob have none and each other tool has an unknown one, also when the call is a poll.
  - R3. Identical events shall count once, at the first position. An ID is ambiguous unless its events in the whole list are one call and then at most one result. Each ambiguous ID shall count once as ambiguous, and its calls count in no other counter than the number of calls. It has an unknown effect from its first event, or from the start of the list if that event is a result, to the end of the list, or to its last result if it has no call. Each other call shall have exactly one class, the first that applies of missing (no result), error, truncated, poll (the result carries explicit CI WAIT evidence) and complete success. In addition to its class, a call of any tool shall count as a retry if the same call that ended last before it started, within the 20 calls of R2, has the class error. Five confirmed CI waits shall count as five polls and zero redundant reads.
  - R4. The result shall be one flat object of nine numbers, namely calls, ambiguous IDs, retries, errors, missing, truncated, polls, redundant reads and redundant bytes. It shall hold no identifier, path, input or output.
acceptance:
  - 1. tests/surface/repeat-results.test.ts :: only the latest completed output can match - rows 1a to 1e below [R1] [R2] [dod arm 2]
  - 2. tests/surface/repeat-results.test.ts :: distance twenty is inclusive and mutation invalidates outstanding reads - rows 2a to 2h below [R2] [dod arm 2]
  - 3. tests/surface/repeat-results.test.ts :: poll evidence and incomplete pairs stay separate - rows 3a to 3g below [R3] [R2] [dod arm 2]
  - 4. tests/surface/repeat-results.test.ts :: non-ASCII reads count bytes without leaking payloads - row 4a below [R4] [dod arm 2]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 118
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - Synthetic normalised events only. No log ingestion, execution of logged text, production guard, caching, tool blocking or conversion of candidate bytes into dollars.
  - No count of the reads that R2 excludes because of an effect or an overlap.
---

# T1-REPEAT-RESULTS

## Deliverable

Count candidate redundant read bytes only when the paired successful outputs also match within the same session and observation window.

## Rows

A is a 100-byte output. Each event list is in the order of the list. "0" and "100" are redundant bytes.

| Row | Events | Expected |
|---|---|---|
| 1a | Outputs A,A,B / A,B,A / A,A,A, for each of Read, Grep and Glob | 1 read, 100 / 0, 0 / 2, 200 |
| 1b | Bash twice with A and declared effect none | 0 |
| 1c | Calls 1 and 2 overlap, the result of 2 comes before the result of 1, then read 3 returns A. Outputs of 1 and 2: A and B / B and A | 0 / 0 |
| 1d | As 1c, both outputs A | 100 |
| 1e | Read 1 returns A. Call 3 starts while call 2 is open and returns A. Call 2 returns B / A | 0 / 100, from call 2 alone |
| 2a | 19 / 20 other calls between two equal reads | 100 / 0 |
| 2b | 20 other calls in another stream between them | 100 |
| 2c | The second read differs in session, stream, directory, input or tool, or declares a write | 0 each |
| 2d | The second read starts before the result of the first | 0 |
| 2e | A write, and a call with no declared effect, between the reads: in the same place, in another session, stream or directory. Its result is an error | 0 each |
| 2f | The same two calls inside the first read / inside the second read | 0 each |
| 2g | The same two calls start before the first read and never end | 0 each |
| 2h | The same two calls end before the first read starts, and others start after the second read ends | 100 each |
| 3a | Five CI waits, the whole list twice, then an equal read | 6 calls, 5 polls, 0 |
| 3b | A Bash poll with no declared effect between two equal reads | 3 calls, 1 poll, 0 |
| 3c | A, an error that is also truncated, A, A | 4 calls, 1 error, 1 retry, 1 read, 100 |
| 3d | A, a truncated poll, A, a call with no result, A | 5 calls, 1 truncated, 1 missing, 0 |
| 3e | Between two equal reads, one ambiguous ID with another input: a result with no call / one call and two results / two calls in two sessions and one result / a result before its call | 1 ambiguous ID and 0 each |
| 3f | A result with no call: inside the second read / before both reads / after both reads | 0 / 100 / 0 |
| 3g | An error, then the same call with two different results | 2 calls, 1 error, 1 ambiguous ID, no retry |
| 4a | Two equal reads of a 9-byte output with 2-, 3- and 4-byte characters | 1 read, 9 bytes, each value a number |

Rows 3a, 3c, 3d, 3e and 3g compare the whole result object, so they also hold the nine fields of R4.

## Decisions

Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1639.

Amended by decision agent D19, under the same delegation, before any code of the card:

- The number decides whether a guard is needed. A number that is too high would support a guard that refuses a necessary read, so each doubtful case gives no redundant read. The byte total is a lower bound.
- The issue allows a match only with the latest same call and forbids a search past a different result. A failed, truncated, open or missing call is therefore not skipped.
- A call after an error is a retry and never a redundant read. R1 already gives this result, so it needs no exception.
- A write in one session invalidates the reads of each other session in the list. A caller that knows that sessions share no files passes them in separate lists.
- Budget 118 instead of 108. A draft that holds each row has 115 changed lines with the changelog fragment. Count again before the first review. Over 120, stop for a new decision, and drop no row to fit.
