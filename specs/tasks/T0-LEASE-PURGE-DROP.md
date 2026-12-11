---
id: T0-LEASE-PURGE-DROP
title: "`LeaseStore.purgeReleased`, which no code under src/, bench/ or bin/ calls and which would restart a lease at generation 0, is removed"
status: merged
branch: T0-LEASE-PURGE-DROP
worktree: D:\wt\AIDLC\T0-LEASE-PURGE-DROP
allow_paths:
  - src/coordination/lease.ts
  - tests/infra/lease.test.ts
  - tests/scenarios/health-op.test.ts
  - tests/scenarios/two-windows.test.ts
  - changelog.d/T0-LEASE-PURGE-DROP.md
  - specs/tasks/T0-LEASE-PURGE-DROP.md
dod_command: npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `LeaseStore` shall have no `purgeReleased` method.
  - R2. The test of two-windows.test.ts that relied on `purgeReleased` to restart a lease at generation 0 shall delete the released file of the key with `unlinkSync` and keep its assertions.
  - R3. `changelog.d/T0-LEASE-PURGE-DROP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease.test.ts` asserts that `'purgeReleased' in LeaseStore.prototype` is false. RED on the base. [R1] [dod arm 2]
  - 2. `git grep -n purgeReleased -- src bench bin` finds nothing, and under tests/ it finds only the assertion of acceptance 1 (reviewer-verified against the diff). The base lease.test.ts lines that call it (the end of the re-acquire test and the test "purging a released lease takes its lock") are removed, and so is the `purgeReleased` override of `CountingLeases` in health-op.test.ts. [R1]
  - 3. `tests/scenarios/two-windows.test.ts` replaces the one `purgeReleased` call with `unlinkSync(fx.leases.releasedFile(key(id)))`; its generation assertions and refusal texts are unchanged and pass. [R2] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed. [R1] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R3. [R3] [dod arm 2]
depends_on: [T0-LEASE-RELEASED-DIR]
budget: 50
tdd: true
sweep: "git grep -n purgeReleased at main 1b6a2e3f: src/coordination/lease.ts:150 (the method); tests/infra/lease.test.ts:115-119 and :164-177; tests/scenarios/health-op.test.ts:370-373 (`CountingLeases` override); tests/scenarios/two-windows.test.ts:1299. No caller under src/, bench/ or bin/. No match in docs/, README.md or templates/. Merged cards that name it (T0-HEALTH-OP-SIGNALS) are records and stay unchanged. `tests/surface/public-surface.txt` lists `LeaseStore`, not its methods."
non_goals:
  - "any other `LeaseStore` method, including `list`, which also has no caller under src/"
  - "the text of merged cards that name `purgeReleased`"
hygiene: "Owner decision of 2026-12-06 on issue 583: released leases move to `leases/released/`, so generations are kept. A method that deletes a released record contradicts that, and nothing calls it. Checked on 2026-12-06 against the ten newest lessons of docs/LESSONS.md. The RED receipt is the complete TAP output (T0-SWEEP3-METHODS). TEMP, TMP and saved output go to a scratch directory of this lane outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE)."
---

# T0-LEASE-PURGE-DROP

From issue 583. Card 2 of 2, after T0-LEASE-RELEASED-DIR.

## Deliverable
`LeaseStore` has no method that deletes a released lease record.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the prototype check passes; the two-windows generation test passes with the released file deleted by hand.
