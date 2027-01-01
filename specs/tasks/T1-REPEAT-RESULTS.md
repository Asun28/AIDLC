---
id: T1-REPEAT-RESULTS
title: "Separate redundant reads from required polling"
status: todo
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
  - R1. For Read, Grep or Glob with identical normalised inputs, the latest eligible output shall yield one 100-byte repeat for A,A,B with 100-byte A and none for A,B,A.
  - R2. Only earlier complete successes within 20 distinct calls in the same session, stream and directory shall qualify, excluding distance 21, overlapping reads, changed inputs, intervening writes and unknown effects.
  - R3. The classifier shall deduplicate identical events and count ambiguous IDs, retries, errors, missing and truncated results separately, with five confirmed CI waits counting as five polls and zero redundant reads.
  - R4. Results shall contain only aggregated counts and UTF-8 byte totals, excluding raw identifiers, paths, inputs and outputs.
acceptance:
  - 1. tests/surface/repeat-results.test.ts :: only the latest completed output can match [R1] [dod arm 2]
  - 2. tests/surface/repeat-results.test.ts :: distance twenty is inclusive and mutation invalidates outstanding reads [R2] [dod arm 2]
  - 3. tests/surface/repeat-results.test.ts :: poll evidence and incomplete pairs stay separate [R3] [dod arm 2]
  - 4. tests/surface/repeat-results.test.ts :: non-ASCII reads count bytes without leaking payloads [R4] [dod arm 2]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 108
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - Synthetic normalised events only. No log ingestion, execution of logged text, production guard, caching, tool blocking or conversion of candidate bytes into dollars.
---

# T1-REPEAT-RESULTS

## Deliverable

Count candidate redundant read bytes only when the paired successful outputs also match within the same session and observation window.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1639.
