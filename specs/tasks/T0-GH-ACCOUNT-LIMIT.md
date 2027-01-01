---
id: T0-GH-ACCOUNT-LIMIT
title: "Distinguish authentication, permission and rate limits (#1690)"
status: todo
branch: T0-GH-ACCOUNT-LIMIT
worktree: D:\wt\AIDLC\T0-GH-ACCOUNT-LIMIT
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh-account-limit.test.ts
  - changelog.d/T0-GH-ACCOUNT-LIMIT.md
  - specs/tasks/T0-GH-ACCOUNT-LIMIT.md
dod_command: npm run typecheck && node --test tests/infra/gh-account-limit.test.ts tests/infra/github-ship-account.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN exit 1 finishes on 403 or 429, read only the trusted status, top-level message or exact gh diagnostic. Identify secondary by explicit text, primary by zero remaining or the issue prefix, unspecified by 429 or a positive Retry-After. Explicit denials take precedence.
  - R2. Keep exit 4 including timeout and completed exit 1 with anchored 401 or trusted 401 as auth. Other timeouts and null exit cannot wait.
acceptance:
  - 1. tests/infra/gh-account-limit.test.ts :: Replay gh: API rate limit exceeded for user ID <id> ... (HTTP 403), ordinary 403, 403 with reset only, secondary with and without retry, hint-only 403, 429 and 502. Reject ambiguous status, embedded 429 and a denial beside a hint. [R1] [dod arm 2]
  - 2. tests/infra/gh-account-limit.test.ts :: Exit 4, including timeout, and a completed exit 1 with an exact 401 diagnostic remain auth. A timed-out exit 1, 502 and bare 403 stay unavailable. An explicit refusal wins even beside Retry-After. [R2] [dod arm 2]
  - 3. Clean typecheck and one card-specific changelog fragment. [R1] [R2] [dod arm 1] [dod arm 2]
depends_on: [T0-GH-ACCOUNT-HTTP]
budget: 120
tdd: true
sweep: "The CLI diagnostic in #1690 currently falls through to unavailable like a permission refusal."
forbid: ["Paid calls", "Live writes in tests", "Weaker existing assertions", "Exceeding 120 changed lines"]
non_goals: ["Reviving past terminal stops", "Extending the card deadline"]
diagnosis:
  root_cause: "The CLI diagnostic in #1690 currently falls through to unavailable like a permission refusal."
doc_sync: "No operations text change in this slice and changelog.d/T0-GH-ACCOUNT-LIMIT.md"
---

# T0-GH-ACCOUNT-LIMIT

## Deliverable

Distinguish authentication, permission and rate limits. Related to #1690.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1692.

- The classifier is a private function of src/probes/gh.ts and sets one typed field of the result of `GhProbe.account` with headers. No new file and no new exported value: `module-map.test.ts` and `export-importers.test.ts` refuse both here.
- The ship still asks without headers, so its stop does not change. Only the first three steps of the chain of issue 1690 run on 2027-01-01.
