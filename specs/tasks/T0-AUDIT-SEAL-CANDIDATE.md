---
id: T0-AUDIT-SEAL-CANDIDATE
title: "Refuse stale candidate evidence before sealing a manifest"
status: merged
branch: T0-AUDIT-SEAL-CANDIDATE
worktree: D:\wt\AIDLC\T0-AUDIT-SEAL-CANDIDATE
allow_paths:
  - src/cli/main.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - tests/scenarios/seal-binding.test.ts
  - tests/scenarios/seal-binding.preload.ts
  - changelog.d/T0-AUDIT-SEAL-CANDIDATE.md
  - specs/tasks/T0-AUDIT-SEAL-CANDIDATE.md
sweep: "On b46cda8b src/cli/main.ts has one append of `MANIFEST_SEALED` (L2011), inside the section of `EvidenceStore.seal`. `Journal.seal` of src/state/journal.ts (T0-JOURNAL-SEAL-SNAPSHOT) has no caller, and `mergeDigests` of src/audit/verifier.ts gives the comparison set. On d075e20c docs/ARCHITECTURE.md L233 names `Journal.append` twice for the append of the seal event; no other sentence of docs/ does."
resources:
  - audit-cli
dod_command: npm run typecheck && node --test tests/scenarios/seal-binding.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For bound evidence the CLI shall accept any exact successful merge digest for that card, using the final digest only with no card merges, including for entries without a card.
  - R2. The CLI shall reject missing, blank and unequally spaced bindings by ID without a seal, retaining equal nonblank spaces, earlier-candidate history, legitimate resealing and replacement of stale unsealed evidence.
  - R3. When B succeeds before the append lock and A has no successful merge, the seal of A shall fail without changing the manifest or adding a seal event, preserving B and refusing a broken chain.
  - R4. The guide shall document (a) merge precedence and exact matching, (b) correcting unsealed evidence and (c) the limit of the two-file guarantee.
  - R5. `docs/ARCHITECTURE.md` (the evidence store, `EvidenceStore.seal`) shall name `Journal.seal` as the append of the `MANIFEST_SEALED` event and as the holder of the journal lock.
  - R6. When candidate-bound evidence names a card with a successful merge in another letter case or with outer spaces, the CLI shall refuse the seal by ID, whatever digest the evidence has.
acceptance:
  - 1. tests/scenarios/seal-binding.test.ts :: a known card mismatch cannot use the final fallback [R1] [dod arm 2]
  - 2. tests/scenarios/seal-binding.test.ts :: spaces are significant and stale evidence is replaceable [R2] [R6] [dod arm 2]
  - 3. tests/scenarios/seal-binding.test.ts :: a late successful merge invalidates the pending seal [R3] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
  - 7. Reviewer-verified against the diff: both places of R5 name `Journal.seal`, and the rest of that paragraph is unchanged. [R5]
depends_on:
  - T0-JOURNAL-SEAL-SNAPSHOT
budget: 110
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No claim of crash-atomicity across two files, no external signing and no historical resealing.
---

# T0-AUDIT-SEAL-CANDIDATE

## Deliverable

Known candidate mismatches must be corrected before a seal event is appended. Concurrent changes must be reflected in the validated snapshot used for the comparison.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1730. Checked again by decision D24 on b46cda8b.

- The command calls `Journal.seal` and compares in its `accept`. `accept` takes no lock.
- `Journal.seal` refuses a journal that is not stored as an append writes it. The lane names in the pull request what that means for the seal of an old goal, and the guide says it under R4.
- Run the skill verify-card-run-writes only if its coverage record names a changed file.
- R5, acceptance 7 and docs/ARCHITECTURE.md come from decision D26 of 2027-01-01, under the same delegation: the change makes that sentence false. The budget rises from 98 to 110. The counted draft has 97 lines with this change, and 13 are left for rows or repairs that the review asks for. The ceiling of the issue is 120.
- The refusal of a new seal for a stored manifest with a digest that its card did not merge is the purpose of R1 and R2. `aidlc audit verify` already blocks such a manifest. A sealed one keeps its seal and its audit result. The pull request says this.
- R6 was added before the first attempt: `aidlc audit verify` compares card ids exactly, so evidence of T0-A under the name `t0-a` took the final digest although T0-A had merged another one, and the goal read `independently-verified`. The verifier stays as it is. The final draft has 100 lines.
- PR text: `Closes #1730`.
