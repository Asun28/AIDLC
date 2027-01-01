---
id: T0-GH-ACCOUNT-HTTP
title: "`GhProbe.account` can read the response headers of its one lookup (issues 1691 and 1693)"
status: merged
branch: T0-GH-ACCOUNT-HTTP
worktree: D:\wt\AIDLC\T0-GH-ACCOUNT-HTTP
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh-account-limit.test.ts
  - changelog.d/T0-GH-ACCOUNT-HTTP.md
  - specs/tasks/T0-GH-ACCOUNT-HTTP.md
sweep: "On a9d7ecd8 `account()` in src/probes/gh.ts has two callers: `login()` in the same file and the ship in src/delivery/github-ship.ts. Both keep the call without headers."
dod_command: npm run typecheck && node --test tests/infra/gh-account-limit.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-publish.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE the caller asks for headers, `account` shall run `gh api user -q .login -i` exactly once, with the working directory, the 60000 ms limit and the two emptied token variables of today.
  - R2. WHEN that output holds one status line and one header block, `account` shall return the login from the body alone, and the HTTP status with the values of `Date`, `Retry-After`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`.
  - R3. IF the output holds a second response block, a repeated header of R2 with another value, a malformed value or a blank login, THEN `account` shall return no login and no header value.
  - R4. `login()`, and `account()` without the request for headers, shall keep their command and their results.
  - R5. No returned text shall hold another header, a cookie or the raw response.
acceptance:
  - 1. tests/infra/gh-account-limit.test.ts :: one call with the command, the directory, the limit and the two emptied variables of R1 [R1] [dod arm 2]
  - 2. tests/infra/gh-account-limit.test.ts :: LF and CRLF, HTTP/1.1 and HTTP/2.0, and a 200 with zero remaining each give the login alone; a line of the body that looks like a header changes nothing [R2] [dod arm 2]
  - 3. tests/infra/gh-account-limit.test.ts :: each case of R3 gives no login and no header value [R3] [dod arm 2]
  - 4. tests/infra/gh-account-limit.test.ts :: without the request the command is `gh api user -q .login`; tests/infra/github-ship-account.test.ts and tests/infra/github-ship-publish.test.ts pass with no line changed [R4] [dod arm 2]
  - 5. tests/infra/gh-account-limit.test.ts :: a cookie and an unknown header of the fixture are in no returned field [R5] [dod arm 2]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
diagnosis:
  root_cause: "`account()` trims the whole standard output as the login. With `-i` the output also holds the status line and the headers, so the limit headers cannot be read today."
forbid:
  - a second request, a call of `/rate_limit`, a sleep or a live call in a test
  - a new file under src/ and a new exported value
non_goals:
  - "The decision whether a failure is a request limit: T0-GH-ACCOUNT-LIMIT."
  - A change of the ship, of its sentinels or of a stop.
---

# T0-GH-ACCOUNT-HTTP

## Deliverable
A caller of `GhProbe.account` can ask for the response headers and gets the login and the limit values from one request. No caller asks for them yet.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issues 1691 and 1693.

- The owner raised the budget from 110 to 120 on 2027-01-01 and admitted a sixth and last R3 decision. The repair: U+2028 or U+2029 in a header that the reader does not use refuses no response.
- The two issues are one card. The reader alone would be an exported function that nothing imports, and `tests/surface/export-importers.test.ts` refuses that.
- The reader is a private function of src/probes/gh.ts. A new file would need `docs/ARCHITECTURE.md` (`tests/surface/module-map.test.ts`), which another card holds.
- The tests reach the reader through `GhProbe` and a scripted runner.
- `gh` prints the status line and the headers of a failed request to standard output as well. Check this form with `gh api --help` and the source of gh before the first test. Record a real 403 only if one occurs by itself; cause none.
