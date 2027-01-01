---
id: T0-GH-ACCOUNT-LIMIT
title: "`GhProbe.account` names the request limit that stopped its lookup (issue 1692)"
status: merged
branch: T0-GH-ACCOUNT-LIMIT
worktree: D:\wt\AIDLC\T0-GH-ACCOUNT-LIMIT
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh-account-limit.test.ts
  - changelog.d/T0-GH-ACCOUNT-LIMIT.md
  - specs/tasks/T0-GH-ACCOUNT-LIMIT.md
dod_command: npm run typecheck && node --test tests/infra/gh-account-limit.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-publish.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a lookup with headers ends with exit 1, not timed out, and the reader returns status 403 or 429, `account` shall return `limit` as the first row of the table "Decision table" that applies says, and no `limit` where no row names one.
  - R2. The decision shall read only the closed list of inputs in this card. Each message that the list does not name shall count as a refusal.
  - R3. Exit 4, timed out or not, and exit 1 with the `gh` line for HTTP 401 shall stay a lookup without login and without `unavailable`. Exit 1 with a returned status 401 shall give the same.
  - R4. A lookup without headers, one that timed out, one without an exit code, one with another exit code and one whose response the reader refuses shall return no `limit`.
  - R5. `unavailable` shall keep its text, and no returned field shall hold text of the response.
acceptance:
  - 1. tests/infra/gh-account-limit.test.ts :: `T0-GH-ACCOUNT-LIMIT acceptance 1` - the message of issue 1690, a secondary limit with and without Retry-After, a 403 with only a hint, a 429, an ordinary 403, a 403 with only a reset time, a refusal beside both hints, a message that holds `HTTP 429`, a 502 and a 503. Also the `gh` line behind other lines, and four forms that are not in the list. RED with the test alone. [R1] [R2] [dod arm 2]
  - 2. tests/infra/gh-account-limit.test.ts :: `T0-GH-ACCOUNT-LIMIT acceptance 2` - exit 4 with and without a timeout, a status 401 with and without a message, a timeout, no exit code, exit 2, two responses in one output and a lookup without headers. RED with the test alone. [R3] [R4] [R5] [dod arm 2]
  - 3. The five tests of T0-GH-ACCOUNT-HTTP, tests/infra/github-ship-account.test.ts and tests/infra/github-ship-publish.test.ts pass with no line changed. [R3] [R5] [dod arm 2]
  - 4. Attempt evidence - wrong versions of `accountLimit`, each alone, and the row that fails for each - any line in place of the first `gh` line, no check of the status at the end of the line, the headers read beside a message, no exit code check, a 429 that needs a message. [R1] [R2]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: [T0-GH-ACCOUNT-HTTP]
budget: 90
tdd: true
diagnosis:
  root_cause: "`account()` returns the text `gh api user exit 1` for a request limit and for a missing right alike, so a caller cannot tell whether a wait helps."
sweep: "On 79335512 `account()` has two callers, `login()` in src/probes/gh.ts and the ship in src/delivery/github-ship.ts. Both ask without headers."
forbid:
  - a second request, a call of `/rate_limit`, a sleep or a live call in a test
  - a new file under src/ and a new exported value
  - a change of an existing assertion
non_goals:
  - "A message with other words. GitHub can change its text; the lookup then ends as it does today, without `limit`. The same holds for a list of refusals: none is kept."
  - "A 403 with a message that is not in the list, beside zero remaining or Retry-After. It counts as a refusal."
  - "The length of the wait: T0-GH-WAIT-CLOCK."
  - A change of the ship, of its sentinels or of a stop.
doc_sync: "No text of docs/OPERATIONS.md changes: no command and no stop changes. changelog.d/T0-GH-ACCOUNT-LIMIT.md"
---

# T0-GH-ACCOUNT-LIMIT

## Deliverable
A caller that asks `GhProbe.account` for headers also learns whether a request limit of GitHub stopped the lookup, and which one. No caller asks yet.

## Closed list of inputs
1. The exit code and `timedOut` of the one `gh` call.
2. `http.status` of the reader of T0-GH-ACCOUNT-HTTP.
3. `http.headers['x-ratelimit-remaining']` and `http.headers['retry-after']` of the same reader, which has checked their form.
4. The first line of standard error that starts with `gh: `, in exactly three forms, where `<status>` is input 2:
   - `gh: API rate limit exceeded<any text> (HTTP <status>)`
   - `gh: You have exceeded a secondary rate limit<any text> (HTTP <status>)`
   - `gh: HTTP <status>`, which gh prints when the response has no message.

Nothing else is read: not the body, not another line, not `Date` or `X-RateLimit-Reset`.

## Decision table
The first row that applies decides. Inputs 1 and 2 hold before: exit 1, no timeout, status 403 or 429.

| Input | `limit` |
|---|---|
| first form of the line | `primary` |
| second form of the line | `secondary` |
| third form, and zero remaining | `primary` |
| status 429, whatever the line says | `unspecified` |
| third form, and Retry-After other than 0 | `unspecified` |
| anything else | none |

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z: option A of issue 1692. Corrected by decision D42 of the same day, under the delegation of 19:25Z, before the first run of this card.

- The registered text read a "top-level message". The reader returns the status and four headers and, by its own acceptance 5, no text of the response. gh 2.87.0 prints the same message on standard error (`parseErrorResponse` and `processResponse` in pkg/cmd/api/api.go), so the line is the only text input.
- The registered text let "explicit denials" win and gave no list of them. Such a list stays open. Here the limits are listed and every other message is a refusal, so a refusal wins without a list. The result of each case of issue 1692 stays the same.
- The guide of GitHub says that zero remaining marks the primary limit, that a secondary limit has a message of its own, and that the status is 403 or 429 for both.
- `accountLimit` is a private function of src/probes/gh.ts. A new file would need docs/ARCHITECTURE.md, and a new exported value needs an importer.
- T0-GH-WAIT-CLOCK gets `limit` and the headers. It reads the reset time itself.
- The ship still asks without headers, so its stop does not change.
