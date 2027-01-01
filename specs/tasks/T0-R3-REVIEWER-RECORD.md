---
id: T0-R3-REVIEWER-RECORD
title: Record each primary R3 change and the evidence or owner decision behind it (issue 1649)
status: merged
branch: T0-R3-REVIEWER-RECORD
worktree: D:\wt\AIDLC\T0-R3-REVIEWER-RECORD
allow_paths:
  - bench/reviewer.json
  - tests/surface/reviewer-record.test.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-R3-REVIEWER-RECORD.md
  - specs/tasks/T0-R3-REVIEWER-RECORD.md
dod_command: npm run typecheck && node --test tests/surface/reviewer-record.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The surface test shall match the record fingerprint to SHA-256 of the JSON array of primary formal command, effort and rendered fixed formal prompt with LF-normalised REVIEW.md.
  - R2. The fixed prompt shall cover the optional inputs in the issue 1649 trial, including prior findings, delta, advisory notes, attempt proof, mutant evidence, RED tests and lessons.
  - R3. The test shall reject missing or malformed records, blank reasons, unknown verdicts, worse and inconclusive.
  - R4. For better or no-measurable-difference, the test shall require beforeSha256 and afterSha256 as distinct lower-case 64-digit hexadecimal report digests.
  - R5. For not measured, the test shall require nonblank owner and decisionRef strings and absent report digests.
  - R6. The first record shall state not measured, owner Asun28, the issue 1649 decision URL and the 2026-12-28 decision against retesting the previous model.
  - R7. Operations shall state (a) the record fields, (b) the primary-only scope, (c) the fixture update rule, (d) the limit of the check and (e) owner approval before any paid comparison.
  - R8. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. tests/surface/reviewer-record.test.ts :: `model, effort, policy and prompt affect the fingerprint, CRLF and maxWorkers do not` [R1] [R2] [dod arm 2]
  - 2. tests/surface/reviewer-record.test.ts :: `record rejects stale or absent evidence and accepts both measured verdicts with distinct report digests` [R3] [R4] [dod arm 2]
  - 3. tests/surface/reviewer-record.test.ts :: `an unmeasured change needs an owner decision and no report digests` [R5] [dod arm 2]
  - 4. Reviewer-verified against the diff, the first record names the owner, date, decision and issue 1649 URL. [R6]
  - 5. Reviewer-verified against the diff, the guide and OPERATIONS_SECTION agree on all five statements and the changelog has one line. [R7] [R8]
  - 6. Typecheck including check:tree passes. [R1] [dod arm 1]
depends_on: []
budget: 100
tdd: true
sweep: "On b46cda8b the reviewer bench practice stands in docs/OPERATIONS.md (Reviewer bench), pinned whole by OPERATIONS_SECTION in tests/surface/review-bench.test.ts."
forbid:
  - network
  - credentials
  - paid model calls
  - changes to production review or CI workflows
non_goals:
  - Report authentication, automatic promotion, historical reruns, fallback, base-sync and writer fingerprinting
  - Changes to compareTrials, the CLI or the model configuration
doc_sync: docs/OPERATIONS.md
---

# T0-R3-REVIEWER-RECORD

## Deliverable

A primary R3 change leaves a record. Use the [fixed review](https://github.com/Asun28/AIDLC/issues/1649) and extend it for new optional inputs. Recompute the digest locally. Use fingerprint, verdict and reason as required keys. CI checks the declaration only. A failed comparison cannot become an unmeasured change.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1660. Checked again by decision D24 on b46cda8b.

- The guide says today that no gate enforces the bench practice, and that a change is kept only with one of two verdicts. Both sentences become false with the record, so the card changes them (R7).
- The first record states the owner's decision of 2026-12-28, as the issue gives it. The card starts no comparison and no model call.
