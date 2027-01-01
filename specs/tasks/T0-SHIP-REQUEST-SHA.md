---
id: T0-SHIP-REQUEST-SHA
title: "Match an explicit candidate SHA to the head before ordinary shipment"
status: merged
branch: T0-SHIP-REQUEST-SHA
worktree: D:\wt\AIDLC\T0-SHIP-REQUEST-SHA
allow_paths:
  - src/delivery/github-ship.ts
  - src/delivery/ship.ts
  - tests/infra/pr-summary.test.ts
  - tests/infra/github-ship.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-REQUEST-SHA.md
  - specs/tasks/T0-SHIP-REQUEST-SHA.md
sweep: Compared publish and run in github-ship.ts. Publish checks HEAD at L423–426. Run guards CI resume at L529 but ordinary shipment still reaches PR lookup after L543.
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For a supplied empty or different SHA in ordinary local or remote mode, the adapter shall refuse before PR reads, writes, base sync, push or merge even with optional verdicts.
  - R2. For a ruling on A and a pass on HEAD B, a request for A shall report both identities and refuse shipment while preserving valid PR text for B.
  - R3. Matching, omitted and explicitly undefined SHAs shall keep their normal paths, including prior verdict diagnostics, CI resume, publish checks and review after a base change.
  - R4. `docs/ARCHITECTURE.md` (GitHubShipPath) and the comment on `candidateSha` in `src/delivery/ship.ts` shall state (a) that a given SHA must equal HEAD, (b) which local effects come before the check and (c) the existing retry or stop for a stale verdict.
acceptance:
  - 1. tests/infra/github-ship.test.ts :: a mismatched request never reaches PR lookup or sync [R1] [dod arm 2]
  - 2. tests/infra/pr-summary.test.ts :: a ruling cannot move the requested candidate [R2] [dod arm 2]
  - 3. tests/infra/github-ship.test.ts :: legacy requests and guarded resume retain precedence [R3] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
  - 7. Reviewer-verified against the diff: in `tests/infra/pr-summary.test.ts` only the expectation for a request with another SHA changes, from a pull request to a refusal. This is the contract change of R1, decided on 2027-01-01. [R1] [R2]
  - 8. Reviewer-verified against the diff: in `tests/scenarios/t0-flow.test.ts` only the fixture `NoisyGitHubShipPath` changes. It passes `candidateSha: undefined` to `super.ship`, so the test still reaches a merge that the runner cannot verify. No expectation of that file changes. [R1] [R3]
depends_on: []
budget: 86
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - This slice leaves pre-check local add and commit behaviour intact. It provides no guarantee of a read-only checkout.
---

# T0-SHIP-REQUEST-SHA

## Deliverable

An explicit candidateSha must match the resolved commit for ordinary GitHub shipment before PR activity, base sync, push or local merge.

## Decision

Option A of issue 1725, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
